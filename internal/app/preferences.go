package app

import (
	"context"
	"database/sql"
	"errors"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/lifei6671/github-downloader/internal/library"
	"github.com/lifei6671/github-downloader/internal/network"
)

type Workspace struct {
	Page, Order string
	Category    int64
}

type Preferences struct {
	PauseSubscriptions         bool
	RestoreWorkspace           bool
	Workspace                  Workspace
	Theme, Language, Directory string
	Mapping, CloseToTray       bool
	DoHProviders               network.DoHSelection
	RefreshMinutes, MaxActive  int
	MaxBytesPerSecond          int64
	Library                    library.Schedule
	Relays                     []network.RelayChoice
	AssetOrder                 network.AssetOrder
	CustomRelays               []string
	CustomMirrors              []string
	Segments                   int
	AutoAppUpdate              bool
	ProjectCacheHours          int
}

func Defaults() Preferences {
	return Preferences{Theme: themeSystem, Language: languageChinese, Mapping: true, RefreshMinutes: DefaultRefreshMinutes, MaxActive: DefaultMaxActive, Segments: DefaultSegments, AutoAppUpdate: true, ProjectCacheHours: DefaultProjectCacheHours, Library: library.Schedule{Auto: true, CheckHours: DefaultCheckHours, MetadataDays: DefaultMetadataDays}, Relays: network.DefaultRelayList(), AssetOrder: network.DefaultAssetOrder()}
}

func ProjectCacheHoursOptions() []int { return slices.Clone(projectCacheHoursOptions) }

func (p Preferences) withDefaults() Preferences {
	p.Relays = slices.Clone(p.Relays)
	p.CustomRelays = slices.Clone(p.CustomRelays)
	if p.ProjectCacheHours == emptyCount {
		p.ProjectCacheHours = DefaultProjectCacheHours
	}
	if len(p.CustomRelays) > 0 {
		hasCustomChoice := false
		for _, choice := range p.Relays {
			if strings.HasPrefix(choice.ID, "custom:") {
				hasCustomChoice = true
				break
			}
		}
		if !hasCustomChoice {
			presetHosts := map[string]bool{}
			for _, source := range network.RelaySources() {
				presetHosts[strings.ToLower(source.Host)] = true
			}
			seen := map[string]bool{}
			clean := make([]string, 0, len(p.CustomRelays))
			for _, raw := range p.CustomRelays {
				if len(clean) >= network.MaxCustomRelays || !network.ValidCustomRelay(raw) {
					continue
				}
				id, err := network.CustomRelayID(raw)
				if err != nil || seen[id] {
					continue
				}
				host := strings.TrimPrefix(id, "custom:")
				if presetHosts[host] {
					continue
				}
				seen[id] = true
				clean = append(clean, raw)
				p.Relays = append(p.Relays, network.RelayChoice{ID: id, Enabled: true})
			}
			p.CustomRelays = clean
		}
	}
	return p
}
func (p Preferences) valid() bool {
	if !p.AssetOrder.Valid() {
		return false
	}
	if len(p.CustomRelays) > network.MaxCustomRelays {
		return false
	}
	known := map[string]bool{}
	presetHosts := map[string]bool{}
	for _, src := range network.RelaySources() {
		known[src.ID] = true
		presetHosts[strings.ToLower(src.Host)] = true
	}
	customIDs := map[string]bool{}
	for _, raw := range p.CustomRelays {
		if !network.ValidCustomRelay(raw) {
			return false
		}
		id, err := network.CustomRelayID(raw)
		if err != nil || known[id] || customIDs[id] {
			return false
		}
		if presetHosts[strings.TrimPrefix(id, "custom:")] {
			return false
		}
		customIDs[id] = true
		known[id] = true
	}
	for _, mirror := range p.CustomMirrors {
		if !network.ValidMirror(mirror) {
			return false
		}
	}
	remaining := map[string]bool{}
	for id := range known {
		remaining[id] = true
	}
	for _, v := range p.Relays {
		if !remaining[v.ID] {
			return false
		}
		delete(remaining, v.ID)
	}
	for id := range customIDs {
		if remaining[id] {
			return false
		}
	}
	return slices.Contains([]string{themeSystem, themeLight, themeDark}, p.Theme) &&
		(p.Language == languageChinese || p.Language == languageEnglish) &&
		(p.Directory == emptyString || filepath.IsAbs(p.Directory)) &&
		slices.Contains([]int{ManualRefresh, DefaultRefreshMinutes, HourlyRefreshMinutes, SlowRefreshMinutes}, p.RefreshMinutes) &&
		slices.Contains([]int{1, 2, 4, 8}, p.Segments) &&
		slices.Contains([]int{UnlimitedActive, MinActive, DefaultMaxActive}, p.MaxActive) &&
		(p.MaxBytesPerSecond == UnlimitedBandwidth || p.MaxBytesPerSecond >= MinBandwidth) &&
		slices.Contains([]int{FastCheckHours, DefaultCheckHours, SlowCheckHours}, p.Library.CheckHours) &&
		slices.Contains([]int{FastMetadataDays, DefaultMetadataDays, SlowMetadataDays}, p.Library.MetadataDays) &&
		slices.Contains(projectCacheHoursOptions, p.ProjectCacheHours)
}

type preferences struct {
	mu       sync.RWMutex
	value    storedPreferences
	baseline bool
}

// Keep the channel boundary in the same write as the preference. UI drafts
// only own Preferences and cannot roll this timestamp back on a later save.
type storedPreferences struct {
	Preferences
	PreviewEnabledAt time.Time `json:",omitzero"`
	AutoAppUpdateSet bool      `json:"auto_app_update_set,omitempty"`
}

func (a *App) Preferences() Preferences {
	return a.subscriptionPreferences().Preferences
}

func (a *App) subscriptionPreferences() storedPreferences {
	a.prefs.mu.RLock()
	defer a.prefs.mu.RUnlock()
	return a.prefs.value
}

func (a *App) load(ctx context.Context) error {
	saved := struct {
		storedPreferences
		UseAliDoH    *bool
		DoHProvider  string
		DoHProviders *network.DoHSelection
	}{storedPreferences: storedPreferences{Preferences: Defaults()}}
	if err := a.Store.Get(ctx, preferencesKey, &saved); err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	p := saved.Preferences.withDefaults()
	if !saved.AutoAppUpdateSet {
		p.AutoAppUpdate = true
	}
	if p.Segments == 0 {
		p.Segments = DefaultSegments
	}
	// Old builds saved a master switch even when individual choices were inactive.
	if saved.UseAliDoH == nil || *saved.UseAliDoH {
		switch {
		case saved.DoHProviders != nil:
			p.DoHProviders = *saved.DoHProviders
		case saved.DoHProvider != emptyString:
			for i, name := range network.DoHProviders() {
				p.DoHProviders[i] = name == saved.DoHProvider
			}
		case saved.UseAliDoH != nil:
			p.DoHProviders[firstIndex] = true
		}
	}
	if !p.valid() {
		return errors.New(errMsgInvalidSavedPreferences)
	}
	saved.Preferences = p
	a.apply(saved.storedPreferences)
	return nil
}

func (a *App) Save(ctx context.Context, p Preferences) error {
	p = p.withDefaults()
	if !p.RestoreWorkspace {
		p.Workspace = Workspace{}
	}
	if !p.valid() {
		return errors.New(errMsgInvalidPreferences)
	}
	a.prefs.mu.Lock()
	defer a.prefs.mu.Unlock()
	saved := storedPreferences{Preferences: p, PreviewEnabledAt: a.prefs.value.PreviewEnabledAt, AutoAppUpdateSet: true}
	if p.Library.IncludePrereleases && !a.prefs.value.Library.IncludePrereleases {
		saved.PreviewEnabledAt = time.Now().UTC()
	}
	if err := a.Store.Put(ctx, preferencesKey, saved); err != nil {
		return err
	}
	a.apply(saved)
	return nil
}

func (a *App) apply(p storedPreferences) {
	old := a.prefs.value
	if a.Network.MappingEnabled() != (p.Mapping && !a.prefs.baseline) {
		a.Network.SetMappingEnabled(p.Mapping && !a.prefs.baseline)
	}
	if err := a.Network.SetCustomRelays(p.CustomRelays); err != nil {
		a.Network.SetCustomRelays(nil)
	}
	a.Network.SetRelayList(p.Relays)
	if err := a.Network.SetMirrors(p.CustomMirrors); err != nil {
		_ = a.Network.SetMirrors(nil)
	}
	if p.Segments > 0 {
		a.Downloads.SetSegments(p.Segments)
	}
	if !a.prefs.baseline {
		a.Network.SetAssetOrder(p.AssetOrder)
	}
	a.Downloads.SetBytesPerSecond(p.MaxBytesPerSecond)
	a.Downloads.SetMaxActive(p.MaxActive)
	channelChanged := old.Library.IncludePrereleases != p.Library.IncludePrereleases
	if old.Library.Auto && (!p.Library.Auto || channelChanged) {
		a.Library.Interrupt()
	}
	a.prefs.value = p
	if channelChanged {
		a.Library.Notify()
	}
}

func (a *App) MappingDue() bool {
	p := a.Preferences()
	return p.Mapping && !a.prefs.baseline && p.RefreshMinutes > ManualRefresh && time.Since(a.Hosts.Snapshot().ConfirmedAt) > time.Duration(p.RefreshMinutes)*time.Minute
}

// RunMaintenance is scoped to the desktop lifetime. Manual actions use their
// own contexts. A stalled repository must not delay the next mapping update.
func (a *App) RunMaintenance(ctx context.Context, report func(error), runner SubscriptionRunner) {
	var wg sync.WaitGroup
	defer wg.Wait()
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	var retry time.Time
	for {
		if a.MappingDue() && time.Now().After(retry) {
			if err := a.Hosts.Refresh(ctx); err != nil {
				retry = time.Now().Add(refreshRetryMinutes * time.Minute)
			}
		}
		if ctx.Err() != nil {
			return
		}
		wg.Go(func() {
			if err := a.RefreshCatalog(ctx, false); err != nil && !errors.Is(err, context.Canceled) {
				report(err)
			}
		})
		wg.Go(func() {
			if err := a.Library.CheckWithSubscriptions(ctx, a.Preferences().Library, false, allEntries, nil, func(ctx context.Context) error {
				now := time.Now().UTC()
				if err := a.RunHistoryJobs(ctx, runner, now); err != nil {
					return err
				}
				return a.CheckSubscriptions(ctx, allEntries, false, runner, now)
			}); err != nil && !errors.Is(err, context.Canceled) {
				report(err)
			}
		})
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		case <-a.wake:
		}
	}
}
func (a *App) Wake() {
	select {
	case a.wake <- struct{}{}:
	default:
	}
}

const (
	DefaultCheckHours        = 12
	DefaultMaxActive         = 3
	DefaultMetadataDays      = 7
	DefaultRefreshMinutes    = 30
	FastCheckHours           = 6
	FastMetadataDays         = 3
	HourlyRefreshMinutes     = 60
	ManualRefresh            = 0
	MinActive                = 2
	MinBandwidth             = 1024
	SlowCheckHours           = 24
	SlowMetadataDays         = 14
	SlowRefreshMinutes       = 360
	UnlimitedActive          = 0
	UnlimitedBandwidth       = 0
	allEntries               = 0
	refreshRetryMinutes      = 5
	DefaultProjectCacheHours = 12
)

var projectCacheHoursOptions = []int{3, 6, 12, 24, 168}

const DefaultSegments = 4
