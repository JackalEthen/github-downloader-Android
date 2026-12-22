package app

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/lifei6671/github-downloader/internal/assetmatch"
	"github.com/lifei6671/github-downloader/internal/github"
	"github.com/lifei6671/github-downloader/internal/library"
	"github.com/lifei6671/github-downloader/internal/store"
)

const (
	BackupVersion   = 1
	maxBackupBytes  = 5 << 20
	maxBackupCats   = 200
	maxBackupApps   = 1000
	backupIconColor = 32
)

type BackupCategory struct {
	Name      string `json:"name"`
	Icon      string `json:"icon"`
	Color     string `json:"color"`
	SortOrder int    `json:"sort_order"`
}

type BackupSubscription struct {
	Enabled    bool     `json:"enabled"`
	Mode       string   `json:"mode"`
	Extension  string   `json:"extension,omitempty"`
	Include    []string `json:"include,omitempty"`
	Exclude    []string `json:"exclude,omitempty"`
	AnyKeyword bool     `json:"any_keyword,omitempty"`
}

type BackupApp struct {
	Repo         string              `json:"repo"`
	Category     string              `json:"category,omitempty"`
	Pinned       bool                `json:"pinned"`
	Tracking     bool                `json:"tracking"`
	Subscription *BackupSubscription `json:"subscription,omitempty"`
}

type BackupData struct {
	Version    int              `json:"version"`
	ExportedAt time.Time        `json:"exported_at,omitempty"`
	AppVersion string           `json:"app_version,omitempty"`
	Settings   Preferences      `json:"settings"`
	Categories []BackupCategory `json:"categories"`
	Apps       []BackupApp      `json:"apps"`
}

type BackupSummary struct {
	Version       int    `json:"version"`
	ExportedAt    string `json:"exported_at,omitempty"`
	AppVersion    string `json:"app_version"`
	Categories    int    `json:"categories"`
	Apps          int    `json:"apps"`
	Subscriptions int    `json:"subscriptions"`
	HasSettings   bool   `json:"has_settings"`
}

type BackupResult struct {
	Mode                string `json:"mode"`
	Categories          int    `json:"categories"`
	AppsAdded           int    `json:"apps_added"`
	AppsSkipped         int    `json:"apps_skipped"`
	AppsFailed          int    `json:"apps_failed"`
	Subscriptions       int    `json:"subscriptions"`
	SubscriptionsFailed int    `json:"subscriptions_failed"`
	Settings            bool   `json:"settings"`
}

func (b BackupData) Summary() BackupSummary {
	summary := BackupSummary{Version: b.Version, AppVersion: b.AppVersion, Categories: len(b.Categories), Apps: len(b.Apps), HasSettings: true}
	if !b.ExportedAt.IsZero() {
		summary.ExportedAt = b.ExportedAt.UTC().Format(time.RFC3339)
	}
	for _, app := range b.Apps {
		if app.Subscription != nil {
			summary.Subscriptions++
		}
	}
	return summary
}

func (a *App) ExportBackup(ctx context.Context, version string) (BackupData, error) {
	p := a.Preferences()
	p.Directory = emptyString
	p.RestoreWorkspace = false
	p.Workspace = Workspace{}
	result := BackupData{Version: BackupVersion, ExportedAt: time.Now().UTC(), AppVersion: version, Settings: p, Categories: []BackupCategory{}, Apps: []BackupApp{}}
	categories, err := a.Library.Categories(ctx)
	if err != nil {
		return BackupData{}, err
	}
	names := make(map[int64]string, len(categories))
	for _, category := range categories {
		names[category.ID] = category.Name
		result.Categories = append(result.Categories, BackupCategory{Name: category.Name, Icon: category.Icon, Color: category.Color, SortOrder: category.SortOrder})
	}
	entries, err := a.Store.Library(ctx)
	if err != nil {
		return BackupData{}, err
	}
	for _, entry := range entries {
		app := BackupApp{Repo: entry.Repo, Category: names[entry.CategoryID], Pinned: entry.Pinned, Tracking: entry.Tracking}
		s, err := a.Subscription(ctx, entry.ID, entry.RepositoryID)
		if err == nil {
			if rules := s.Rules(); len(rules) > 0 {
				rule := rules[len(rules)-1]
				app.Subscription = &BackupSubscription{Enabled: s.Enabled, Mode: string(s.Mode), Extension: rule.Extension, Include: append([]string(nil), rule.Include...), Exclude: append([]string(nil), rule.Exclude...), AnyKeyword: rule.AnyKeyword}
			}
		} else if !errors.Is(err, sql.ErrNoRows) {
			return BackupData{}, err
		}
		result.Apps = append(result.Apps, app)
	}
	return result, nil
}

func ParseBackup(data []byte) (BackupData, error) {
	if len(data) == 0 {
		return BackupData{}, errors.New("invalid backup: empty file")
	}
	if len(data) > maxBackupBytes {
		return BackupData{}, errors.New("backup_too_large")
	}
	var b BackupData
	if err := json.Unmarshal(data, &b); err != nil {
		return BackupData{}, errors.New("invalid backup: malformed JSON")
	}
	return validateBackup(b)
}

func validateBackup(b BackupData) (BackupData, error) {
	if b.Version != BackupVersion {
		return BackupData{}, errors.New("invalid backup: unsupported version")
	}
	p := b.Settings.withDefaults()
	p.Directory = emptyString
	p.RestoreWorkspace = false
	p.Workspace = Workspace{}
	if !p.valid() {
		return BackupData{}, errors.New("invalid backup: settings")
	}
	b.Settings = p
	if len(b.Categories) > maxBackupCats {
		return BackupData{}, errors.New("invalid backup: too many categories")
	}
	if len(b.Apps) > maxBackupApps {
		return BackupData{}, errors.New("invalid backup: too many apps")
	}
	seenCats := make(map[string]string, len(b.Categories))
	cats := make([]BackupCategory, 0, len(b.Categories))
	for _, category := range b.Categories {
		name := strings.TrimSpace(category.Name)
		if name == emptyString || library.CategoryNameTooLong(name) || strings.ContainsAny(name, "\r\n\x00") {
			return BackupData{}, errors.New("invalid backup: category name")
		}
		key := strings.ToLower(name)
		if _, exists := seenCats[key]; exists {
			return BackupData{}, errors.New("invalid backup: duplicate category")
		}
		seenCats[key] = name
		icon := strings.TrimSpace(category.Icon)
		if icon == emptyString {
			icon = "folder"
		}
		if utf8.RuneCountInString(icon) > backupIconColor || strings.ContainsAny(icon, "\r\n\x00") || strings.ContainsAny(icon, "\"'<>") {
			return BackupData{}, errors.New("invalid backup: category icon")
		}
		color := strings.TrimSpace(category.Color)
		if utf8.RuneCountInString(color) > backupIconColor || strings.ContainsAny(color, "\r\n\x00") || strings.ContainsAny(color, "\"'<>") {
			return BackupData{}, errors.New("invalid backup: category color")
		}
		cats = append(cats, BackupCategory{Name: name, Icon: icon, Color: color})
	}
	b.Categories = cats
	seenRepos := map[string]bool{}
	apps := make([]BackupApp, 0, len(b.Apps))
	for _, app := range b.Apps {
		repo := strings.TrimSpace(app.Repo)
		q, err := github.Parse(repo)
		if err != nil || q.Tag != emptyString || q.AssetURL != emptyString {
			return BackupData{}, errors.New("invalid backup: repository")
		}
		canonical := q.Owner + "/" + q.Repo
		key := strings.ToLower(canonical)
		if seenRepos[key] {
			return BackupData{}, errors.New("invalid backup: duplicate repository")
		}
		seenRepos[key] = true
		category := strings.TrimSpace(app.Category)
		if category != emptyString {
			actual, ok := seenCats[strings.ToLower(category)]
			if !ok {
				return BackupData{}, errors.New("invalid backup: unknown category")
			}
			category = actual
		}
		next := BackupApp{Repo: canonical, Category: category, Pinned: app.Pinned, Tracking: app.Tracking}
		if app.Subscription != nil {
			sub, err := validateBackupSubscription(app.Subscription)
			if err != nil {
				return BackupData{}, err
			}
			next.Subscription = &sub
		}
		apps = append(apps, next)
	}
	b.Apps = apps
	return b, nil
}

func validateBackupSubscription(input *BackupSubscription) (BackupSubscription, error) {
	mode := strings.ToLower(strings.TrimSpace(input.Mode))
	if mode == emptyString {
		mode = string(ModeLatest)
	}
	if mode != string(ModeLatest) && mode != string(ModeAll) {
		return BackupSubscription{}, errors.New("invalid backup: subscription mode")
	}
	clean := func(values []string) []string {
		out := make([]string, 0, len(values))
		for _, value := range values {
			if value = strings.TrimSpace(value); value != emptyString {
				out = append(out, value)
			}
		}
		return out
	}
	rule := assetmatch.Rule{
		ID: "auto", Name: "Auto download", Enabled: true, Policy: assetmatch.All,
		Extension: strings.TrimPrefix(strings.ToLower(strings.TrimSpace(input.Extension)), "."),
		Include:   clean(input.Include), Exclude: clean(input.Exclude), AnyKeyword: input.AnyKeyword,
	}
	normalized, err := assetmatch.NormalizeRules([]assetmatch.Rule{rule})
	if err != nil {
		return BackupSubscription{}, errors.New("invalid backup: subscription rule")
	}
	rule = normalized[0]
	return BackupSubscription{Enabled: input.Enabled, Mode: mode, Extension: rule.Extension, Include: rule.Include, Exclude: rule.Exclude, AnyKeyword: rule.AnyKeyword}, nil
}

func (a *App) ApplyBackup(ctx context.Context, input BackupData, mode string) (BackupResult, error) {
	if mode != "merge" && mode != "overwrite" {
		return BackupResult{}, errors.New("invalid backup mode")
	}
	b, err := validateBackup(input)
	if err != nil {
		return BackupResult{}, err
	}
	result := BackupResult{Mode: mode}
	entries, err := a.Store.Library(ctx)
	if err != nil {
		return result, err
	}
	if mode == "overwrite" {
		if err := a.Save(ctx, b.Settings); err != nil {
			return result, err
		}
		result.Settings = true
		for _, entry := range entries {
			if err := a.Library.Change(ctx, entry.ID, "remove_app"); err != nil {
				return result, err
			}
		}
		existing, err := a.Library.Categories(ctx)
		if err != nil {
			return result, err
		}
		for _, category := range existing {
			if _, err := a.Library.DeleteCategory(ctx, category.ID); err != nil {
				return result, err
			}
		}
		entries = nil
	}
	existingCats, err := a.Library.Categories(ctx)
	if err != nil {
		return result, err
	}
	catIDs := make(map[string]int64, len(existingCats)+len(b.Categories))
	for _, category := range existingCats {
		catIDs[strings.ToLower(category.Name)] = category.ID
	}
	for _, category := range b.Categories {
		key := strings.ToLower(category.Name)
		if _, ok := catIDs[key]; ok {
			continue
		}
		saved, err := a.Library.SaveCategory(ctx, store.Category{Name: category.Name, Icon: category.Icon, Color: category.Color})
		if err != nil {
			return result, err
		}
		catIDs[key] = saved.ID
		result.Categories++
	}
	existingRepos := make(map[string]bool, len(entries))
	for _, entry := range entries {
		existingRepos[strings.ToLower(entry.Repo)] = true
	}
	type pendingSubscription struct {
		entryID int64
		repo    string
		sub     BackupSubscription
	}
	var pending []pendingSubscription
	for _, app := range b.Apps {
		if existingRepos[strings.ToLower(app.Repo)] {
			result.AppsSkipped++
			continue
		}
		q, err := github.Parse(app.Repo)
		if err != nil {
			result.AppsFailed++
			continue
		}
		var categoryID int64
		if app.Category != emptyString {
			categoryID = catIDs[strings.ToLower(app.Category)]
		}
		id, err := a.Library.Add(ctx, q, categoryID)
		if errors.Is(err, library.ErrAlreadyAdded) {
			result.AppsSkipped++
			continue
		}
		if err != nil {
			result.AppsFailed++
			continue
		}
		result.AppsAdded++
		existingRepos[strings.ToLower(app.Repo)] = true
		if app.Pinned {
			if err := a.Library.Change(ctx, id, "pin_app"); err != nil {
				result.AppsFailed++
				continue
			}
		}
		if !app.Tracking {
			if err := a.Library.Change(ctx, id, "stop_tracking"); err != nil {
				result.AppsFailed++
				continue
			}
		}
		if app.Subscription != nil {
			pending = append(pending, pendingSubscription{entryID: id, repo: app.Repo, sub: *app.Subscription})
		}
	}
	if len(pending) > 0 {
		current, err := a.Store.Library(ctx)
		if err != nil {
			return result, err
		}
		byRepo := make(map[string]store.Entry, len(current))
		for _, entry := range current {
			byRepo[strings.ToLower(entry.Repo)] = entry
		}
		for _, item := range pending {
			entry, ok := byRepo[strings.ToLower(item.repo)]
			if !ok || entry.RepositoryID <= 0 {
				result.SubscriptionsFailed++
				continue
			}
			sub, err := a.Subscription(ctx, entry.ID, entry.RepositoryID)
			if err != nil {
				result.SubscriptionsFailed++
				continue
			}
			sub.Enabled = item.sub.Enabled
			if item.sub.Mode == string(ModeAll) {
				sub.Mode = ModeAll
			} else {
				sub.Mode = ModeLatest
			}
			rule := assetmatch.Rule{
				ID: "auto", Name: "Auto download", Enabled: true, Policy: assetmatch.All,
				Extension: item.sub.Extension, Include: item.sub.Include, Exclude: item.sub.Exclude, AnyKeyword: item.sub.AnyKeyword,
			}
			if _, err := a.SaveSubscription(ctx, sub, []assetmatch.Rule{rule}, nil); err != nil {
				result.SubscriptionsFailed++
				continue
			}
			result.Subscriptions++
		}
	}
	a.Library.Notify()
	return result, nil
}
