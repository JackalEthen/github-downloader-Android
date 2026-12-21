// Package mobile exposes the shared Go core to the Android WebView shell.
// Every call crosses the bridge as JSON text; long operations are blocking
// and report progress through the Callback interface.
package mobile

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/lifei6671/github-downloader/internal/app"
	authsvc "github.com/lifei6671/github-downloader/internal/auth/github"
	"github.com/lifei6671/github-downloader/internal/downloader"
	"github.com/lifei6671/github-downloader/internal/github"
	"github.com/lifei6671/github-downloader/internal/library"
	"github.com/lifei6671/github-downloader/internal/network"
	"github.com/lifei6671/github-downloader/internal/store"
)

// Callback receives asynchronous progress. Kind is a stable event name and
// payload is a JSON object.
type Callback interface {
	OnEvent(kind string, payload string)
}

// Platform is implemented by the Android shell. OpenURL launches the system
// browser; the Vault methods persist secrets through the Android Keystore.
type Platform interface {
	OpenURL(url string) error
	VaultGet(service string, key string) (string, error)
	VaultSet(service string, key string, value string) error
	VaultDelete(service string, key string) error
}

const (
	methodSettingsGet       = "settings.get"
	methodSettingsSet       = "settings.set"
	methodCategoriesList    = "categories.list"
	methodCategoriesSave    = "categories.save"
	methodCategoriesReorder = "categories.reorder"
	methodCategoriesDelete  = "categories.delete"
	methodLibraryCards      = "library.cards"
	methodLibraryAdd        = "library.add"
	methodLibraryChange     = "library.change"
	methodLibraryCheck      = "library.check"
	methodQueryRelease      = "query.release"
	methodReleasesList      = "releases.list"
	methodReadmeGet         = "readme.get"
	methodBrowserOpen       = "browser.open"
	methodDownloadsList     = "downloads.list"
	methodDownloadsAdd      = "downloads.add"
	methodDownloadsRun      = "downloads.run"
	methodDownloadsPause    = "downloads.pause"
	methodDownloadsCancel   = "downloads.cancel"
	methodDownloadsClear    = "downloads.clear"
	methodDiagnosticsRun    = "diagnostics.run"
	methodDiagnosticsLast   = "diagnostics.last"
	methodHostsRefresh      = "hosts.refresh"
	methodUpdateCheck       = "update.check"
	methodUpdateDownload    = "update.download"
	methodStarsStart        = "stars.start"
	methodStarsMore         = "stars.more"
	methodStarsImport       = "stars.import"
	methodAccountStatus     = "account.status"
	methodAccountConnect    = "account.connect"
	methodAccountAccept     = "account.accept"
	methodAccountCancel     = "account.cancel"
	methodAccountDisconnect = "account.disconnect"
	methodAccountManage     = "account.manage"
	methodSubscriptionGet   = "subscription.get"
	methodSubscriptionSet   = "subscription.set"
	methodSubscriptionCheck = "subscription.check"
	methodCatalogView       = "catalog.view"
	methodCatalogAdd        = "catalog.add"
	methodCatalogAddApp     = "catalog.add_app"
	methodMaintenanceRun    = "maintenance.run"
	eventTask               = "task"
	eventCheck              = "check"
	eventExport             = "export"
	eventUpdateReady        = "update.ready"
	actionPinApp            = "pin_app"
	actionUnpinApp          = "unpin_app"
	actionRemoveApp         = "remove_app"
	actionResumeTracking    = "resume_tracking"
	actionStopTracking      = "stop_tracking"
	downloadSubdirectory    = "dl"
	updateSubdirectory      = "updates"
	updateOwner             = "JackalEthen"
	updateRepo              = "github-downloader-Android"
	apkExtension            = ".apk"
	unknownSize             = -1
	privateDirectoryMode    = 0o700
	themeSystem             = "theme_system"
	themeLight              = "theme_light"
	themeDark               = "theme_dark"
	languageChinese         = "zh-Hans"
	languageEnglish         = "en"
	textNotStarted          = "core is not started"
	textMissingStartArgs    = "callback and data directory are required"
	textUnknownMethod       = "unknown bridge method"
	textInvalidCategoryID   = "invalid category"
	textUnknownAction       = "unknown library action"
	textEmptyURL            = "download URL is required"
	textEmptyTaskID         = "task id is required"
	textMissingPreview      = "start a star preview first"
	textNoBrowser           = "browser bridge is unavailable"
	mimeAPK                 = "application/vnd.android.package-archive"
	mimeZIP                 = "application/zip"
	mimeGzip                = "application/gzip"
	mimeText                = "text/plain"
	mimeOctet               = "application/octet-stream"
	extGzipShort            = ".gz"
	extTGZ                  = ".tgz"
	extTar                  = ".tar"
	extZIP                  = ".zip"
	extTXT                  = ".txt"
	extAPK                  = ".apk"
	extDMG                  = ".dmg"
	extEXE                  = ".exe"
	extMSI                  = ".msi"
	extDeb                  = ".deb"
	extRPM                  = ".rpm"
	extAppImage             = ".appimage"
	extSHA256               = ".sha256"
	extSHA256SUMS           = "sha256sums"
	downloadDirLabel        = "Download/GitHub Downloader"
	millisecond             = float64(time.Millisecond)
)

var (
	mu                  sync.Mutex
	application         *app.App
	applicationContext  context.Context
	applicationDir      string
	applicationVersion  string
	applicationCallback Callback
	activePreview       *library.StarPreview
	platformMu          sync.RWMutex
	platform            Platform
	backgroundMu        sync.Mutex
)

// SetPlatform installs the Android browser and credential storage bridge.
func SetPlatform(p Platform) {
	platformMu.Lock()
	platform = p
	platformMu.Unlock()
	if p == nil {
		authsvc.SetVaultBridge(nil, nil, nil)
		return
	}
	authsvc.SetVaultBridge(p.VaultGet, p.VaultSet, p.VaultDelete)
}

// SetOAuthApp supplies the user's GitHub OAuth App credentials. It must be
// called before Start opens the account service.
func SetOAuthApp(id string, secret string) {
	authsvc.SetOAuthApp(strings.TrimSpace(id), strings.TrimSpace(secret))
}

func openBrowser(url string) error {
	platformMu.RLock()
	p := platform
	platformMu.RUnlock()
	if p == nil {
		return errors.New(textNoBrowser)
	}
	return p.OpenURL(url)
}

// Start opens the core against dataDir. Calling it again (for example after
// the activity is recreated while the process lives) simply rebinds the
// callback so events follow the new WebView.
func Start(callback Callback, dataDir string, version string) error {
	mu.Lock()
	defer mu.Unlock()
	if application != nil {
		if callback != nil {
			applicationCallback = callback
		}
		return nil
	}
	if callback == nil || strings.TrimSpace(dataDir) == "" {
		return errors.New(textMissingStartArgs)
	}
	ctx := context.Background()
	opened, err := app.Open(ctx, dataDir, false)
	if err != nil {
		return err
	}
	opened.EnableAccount(ctx)
	application, applicationContext, applicationDir, applicationVersion, applicationCallback = opened, ctx, dataDir, version, callback
	return nil
}

// Shutdown closes the core database and download engine.
func Shutdown() error {
	mu.Lock()
	defer mu.Unlock()
	if application == nil {
		return nil
	}
	err := application.Close()
	application = nil
	applicationCallback = nil
	activePreview = nil
	return err
}

// Call dispatches one bridge method and returns a JSON document.
func Call(method string, args string) (string, error) {
	mu.Lock()
	a := application
	ctx := applicationContext
	dataDir := applicationDir
	version := applicationVersion
	mu.Unlock()
	if a == nil {
		return "", errors.New(textNotStarted)
	}
	var result any
	var err error
	switch method {
	case methodSettingsGet:
		result, err = settingsGet(a, ctx, dataDir, version)
	case methodSettingsSet:
		result, err = settingsSet(a, ctx, dataDir, version, args)
	case methodCategoriesList:
		result, err = categoriesList(a, ctx)
	case methodCategoriesSave:
		result, err = categoriesSave(a, ctx, args)
	case methodCategoriesReorder:
		result, err = categoriesReorder(a, ctx, args)
	case methodCategoriesDelete:
		result, err = categoriesDelete(a, ctx, args)
	case methodLibraryCards:
		result, err = libraryCards(a, ctx)
	case methodLibraryAdd:
		result, err = libraryAdd(a, ctx, args)
	case methodLibraryChange:
		result, err = libraryChange(a, ctx, args)
	case methodLibraryCheck:
		result, err = libraryCheck(a, ctx, args)
	case methodQueryRelease:
		result, err = queryRelease(a, ctx, args)
	case methodReleasesList:
		result, err = releasesList(a, ctx, args)
	case methodReadmeGet:
		result, err = readmeGet(a, ctx, args)
	case methodBrowserOpen:
		err = browserOpen(ctx, args)
	case methodDownloadsList:
		result = downloadViews(a.Downloads.Tasks())
	case methodDownloadsAdd:
		result, err = downloadsAdd(a, ctx, dataDir, args)
	case methodDownloadsRun:
		result, err = downloadsRun(a, ctx, args)
	case methodDownloadsPause:
		result, err = downloadsPause(a, args)
	case methodDownloadsCancel:
		result, err = downloadsCancel(a, ctx, args)
	case methodDownloadsClear:
		result, err = downloadsClear(a, ctx)
	case methodDiagnosticsRun:
		result, err = diagnosticsRun(a, ctx)
	case methodDiagnosticsLast:
		result, err = diagnosticsLast(a, ctx)
	case methodHostsRefresh:
		result, err = hostsRefresh(a, ctx)
	case methodUpdateCheck:
		result, err = updateCheck(a, ctx, version)
	case methodUpdateDownload:
		result, err = updateDownload(a, ctx, dataDir, args)
	case methodStarsStart:
		result, err = starsStart(a, ctx, args)
	case methodStarsMore:
		result, err = starsMore(ctx)
	case methodStarsImport:
		result, err = starsImport(a, ctx, args)
	case methodAccountStatus:
		result = accountStatus(a)
	case methodAccountConnect:
		result, err = accountConnect(a, ctx, args)
	case methodAccountAccept:
		result, err = accountAccept(a, ctx, args)
	case methodAccountCancel:
		a.Account.Cancel()
		result = accountStatus(a)
	case methodAccountDisconnect:
		err = a.Account.Disconnect(ctx)
		result = accountStatus(a)
	case methodAccountManage:
		result, err = accountManage(a)
	case methodSubscriptionGet:
		result, err = subscriptionGet(a, ctx, args)
	case methodSubscriptionSet:
		result, err = subscriptionSet(a, ctx, args)
	case methodSubscriptionCheck:
		result, err = subscriptionCheck(a, ctx, dataDir, args)
	case methodCatalogView:
		result, err = catalogViewCall(a, ctx)
	case methodCatalogAdd:
		result, err = catalogAddSource(a, ctx, args)
	case methodCatalogAddApp:
		err = catalogAddApp(a, ctx, args)
		if err == nil {
			result = map[string]bool{"ok": true}
		}
	case methodMaintenanceRun:
		result = maintenanceRun(a, ctx, dataDir, version)
	default:
		return "", errors.New(textUnknownMethod + ": " + method)
	}
	if err != nil {
		return "", err
	}
	encoded, err := json.Marshal(result)
	if err != nil {
		return "", err
	}
	return string(encoded), nil
}

func emit(kind string, value any) {
	mu.Lock()
	cb := applicationCallback
	mu.Unlock()
	if cb == nil {
		return
	}
	encoded, err := json.Marshal(value)
	if err != nil {
		return
	}
	cb.OnEvent(kind, string(encoded))
}

func decodeArgs(args string, target any) error {
	if strings.TrimSpace(args) == "" {
		return nil
	}
	return json.Unmarshal([]byte(args), target)
}

// ---------- settings ----------

type dohView struct {
	Name    string `json:"name"`
	Enabled bool   `json:"enabled"`
}

type choiceOptions struct {
	Themes         []string `json:"themes"`
	Languages      []string `json:"languages"`
	RefreshMinutes []int    `json:"refresh_minutes"`
	MaxActive      []int    `json:"max_active"`
	CheckHours     []int    `json:"check_hours"`
	MetadataDays   []int    `json:"metadata_days"`
	Segments       []int    `json:"segments"`
}

type settingsView struct {
	Version           string        `json:"version"`
	DataDir           string        `json:"data_dir"`
	DownloadDir       string        `json:"download_dir"`
	Theme             string        `json:"theme"`
	Language          string        `json:"language"`
	Directory         string        `json:"directory"`
	Mapping           bool          `json:"mapping"`
	RefreshMinutes    int           `json:"refresh_minutes"`
	MaxActive         int           `json:"max_active"`
	MaxBytesPerSecond int64         `json:"max_bytes_per_second"`
	Auto              bool          `json:"auto"`
	IncludePrerelease bool          `json:"include_prereleases"`
	CheckHours        int           `json:"check_hours"`
	MetadataDays      int           `json:"metadata_days"`
	DoH               []dohView     `json:"doh"`
	Fallback          bool          `json:"fallback"`
	HostsConfirmedAt  time.Time     `json:"hosts_confirmed_at"`
	CustomRelays      []string      `json:"custom_relays"`
	CustomMirrors     []string      `json:"custom_mirrors"`
	Segments          int           `json:"segments"`
	AutoAppUpdate     bool          `json:"auto_app_update"`
	Repo              string        `json:"repo"`
	Recent            []string      `json:"recent"`
	Options           choiceOptions `json:"options"`
}

func settingsGet(a *app.App, ctx context.Context, dataDir string, version string) (settingsView, error) {
	p := a.Preferences()
	view := settingsView{
		Version: version, DataDir: dataDir, DownloadDir: downloadDirLabel,
		Theme: p.Theme, Language: p.Language, Directory: p.Directory,
		Mapping: p.Mapping, RefreshMinutes: p.RefreshMinutes, MaxActive: p.MaxActive,
		MaxBytesPerSecond: p.MaxBytesPerSecond,
		Auto:              p.Library.Auto, IncludePrerelease: p.Library.IncludePrereleases,
		CheckHours: p.Library.CheckHours, MetadataDays: p.Library.MetadataDays,
		Fallback: a.Network.FallbackEnabled(), HostsConfirmedAt: a.Hosts.Snapshot().ConfirmedAt, CustomRelays: p.CustomRelays,
		CustomMirrors: p.CustomMirrors, Segments: p.Segments, AutoAppUpdate: p.AutoAppUpdate, Repo: updateOwner + "/" + updateRepo,
		Options: choiceOptions{
			Themes:         []string{themeSystem, themeLight, themeDark},
			Languages:      []string{languageChinese, languageEnglish},
			RefreshMinutes: []int{app.ManualRefresh, app.DefaultRefreshMinutes, app.HourlyRefreshMinutes, app.SlowRefreshMinutes},
			MaxActive:      []int{app.MinActive, app.DefaultMaxActive, app.UnlimitedActive},
			CheckHours:     []int{app.FastCheckHours, app.DefaultCheckHours, app.SlowCheckHours},
			MetadataDays:   []int{app.FastMetadataDays, app.DefaultMetadataDays, app.SlowMetadataDays},
			Segments:       []int{1, 2, 4, 8},
		},
	}
	providers := network.DoHProviders()
	for i, name := range providers {
		view.DoH = append(view.DoH, dohView{Name: name, Enabled: p.DoHProviders[i]})
	}
	recent, err := a.Recent(ctx)
	if err != nil {
		return settingsView{}, err
	}
	view.Recent = recent
	return view, nil
}

type settingsPatch struct {
	Theme             *string   `json:"theme"`
	Language          *string   `json:"language"`
	Mapping           *bool     `json:"mapping"`
	RefreshMinutes    *int      `json:"refresh_minutes"`
	MaxActive         *int      `json:"max_active"`
	MaxBytesPerSecond *int64    `json:"max_bytes_per_second"`
	Auto              *bool     `json:"auto"`
	IncludePrerelease *bool     `json:"include_prereleases"`
	CheckHours        *int      `json:"check_hours"`
	MetadataDays      *int      `json:"metadata_days"`
	DoHIndex          *int      `json:"doh_index"`
	Fallback          *bool     `json:"fallback"`
	CustomRelays      *[]string `json:"custom_relays"`
	CustomMirrors     *[]string `json:"custom_mirrors"`
	Segments          *int      `json:"segments"`
	AutoAppUpdate     *bool     `json:"auto_app_update"`
}

func settingsSet(a *app.App, ctx context.Context, dataDir string, version string, args string) (settingsView, error) {
	var patch settingsPatch
	if err := decodeArgs(args, &patch); err != nil {
		return settingsView{}, err
	}
	p := a.Preferences()
	if patch.Theme != nil {
		p.Theme = *patch.Theme
	}
	if patch.Language != nil {
		p.Language = *patch.Language
	}
	if patch.Mapping != nil {
		p.Mapping = *patch.Mapping
	}
	if patch.RefreshMinutes != nil {
		p.RefreshMinutes = *patch.RefreshMinutes
	}
	if patch.MaxActive != nil {
		p.MaxActive = *patch.MaxActive
	}
	if patch.MaxBytesPerSecond != nil {
		p.MaxBytesPerSecond = *patch.MaxBytesPerSecond
	}
	if patch.Auto != nil {
		p.Library.Auto = *patch.Auto
	}
	if patch.IncludePrerelease != nil {
		p.Library.IncludePrereleases = *patch.IncludePrerelease
	}
	if patch.CheckHours != nil {
		p.Library.CheckHours = *patch.CheckHours
	}
	if patch.MetadataDays != nil {
		p.Library.MetadataDays = *patch.MetadataDays
	}
	if patch.DoHIndex != nil {
		providers := network.DoHProviders()
		if *patch.DoHIndex < 0 || *patch.DoHIndex >= len(providers) {
			return settingsView{}, errors.New("invalid DoH provider")
		}
		for i := range providers {
			p.DoHProviders[i] = i == *patch.DoHIndex
		}
	}
	if patch.CustomRelays != nil {
		clean := make([]string, 0, len(*patch.CustomRelays))
		for _, item := range *patch.CustomRelays {
			if item = strings.TrimSpace(item); item != "" {
				clean = append(clean, item)
			}
		}
		p.CustomRelays = clean
	}
	if patch.CustomMirrors != nil {
		clean := make([]string, 0, len(*patch.CustomMirrors))
		for _, item := range *patch.CustomMirrors {
			if item = strings.TrimSpace(item); item != "" {
				clean = append(clean, item)
			}
		}
		p.CustomMirrors = clean
	}
	if patch.Segments != nil {
		p.Segments = *patch.Segments
	}
	if patch.AutoAppUpdate != nil {
		p.AutoAppUpdate = *patch.AutoAppUpdate
	}
	if err := a.Save(ctx, p); err != nil {
		return settingsView{}, err
	}
	if patch.Fallback != nil {
		if err := a.SetFallback(ctx, *patch.Fallback); err != nil {
			return settingsView{}, err
		}
	}
	return settingsGet(a, ctx, dataDir, version)
}

// ---------- categories ----------

type categoryView struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Icon      string `json:"icon"`
	Color     string `json:"color"`
	SortOrder int    `json:"sort_order"`
}

func toCategoryView(c store.Category) categoryView {
	return categoryView{ID: c.ID, Name: c.Name, Icon: c.Icon, Color: c.Color, SortOrder: c.SortOrder}
}

func categoriesList(a *app.App, ctx context.Context) ([]categoryView, error) {
	items, err := a.Library.Categories(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]categoryView, 0, len(items))
	for _, item := range items {
		result = append(result, toCategoryView(item))
	}
	return result, nil
}

type categoryArgs struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Icon      string `json:"icon"`
	Color     string `json:"color"`
	SortOrder int    `json:"sort_order"`
}

func categoriesSave(a *app.App, ctx context.Context, args string) (categoryView, error) {
	var input categoryArgs
	if err := decodeArgs(args, &input); err != nil {
		return categoryView{}, err
	}
	saved, err := a.Library.SaveCategory(ctx, store.Category{ID: input.ID, Name: input.Name, Icon: input.Icon, Color: input.Color, SortOrder: input.SortOrder})
	if err != nil {
		return categoryView{}, err
	}
	return toCategoryView(saved), nil
}

type categoryOrderArgs struct {
	IDs []int64 `json:"ids"`
}

func categoriesReorder(a *app.App, ctx context.Context, args string) ([]categoryView, error) {
	var input categoryOrderArgs
	if err := decodeArgs(args, &input); err != nil {
		return nil, err
	}
	items, err := a.Library.Categories(ctx)
	if err != nil {
		return nil, err
	}
	byID := make(map[int64]store.Category, len(items))
	for _, item := range items {
		byID[item.ID] = item
	}
	ordered := make([]store.Category, 0, len(input.IDs))
	for _, id := range input.IDs {
		if item, ok := byID[id]; ok {
			ordered = append(ordered, item)
		}
	}
	if err := a.Library.OrderCategories(ctx, ordered); err != nil {
		return nil, err
	}
	return categoriesList(a, ctx)
}

type idArgs struct {
	ID int64 `json:"id"`
}

func categoriesDelete(a *app.App, ctx context.Context, args string) (bool, error) {
	var input idArgs
	if err := decodeArgs(args, &input); err != nil {
		return false, err
	}
	if input.ID <= 0 {
		return false, errors.New(textInvalidCategoryID)
	}
	if _, err := a.Library.DeleteCategory(ctx, input.ID); err != nil {
		return false, err
	}
	return true, nil
}

// ---------- library ----------

type assetView struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Size      int64  `json:"size"`
	URL       string `json:"url"`
	SHA256    string `json:"sha256"`
	UpdatedAt string `json:"updated_at"`
}

type releaseView struct {
	Tag         string      `json:"tag"`
	Name        string      `json:"name"`
	PublishedAt time.Time   `json:"published_at"`
	Prerelease  bool        `json:"prerelease"`
	Draft       bool        `json:"draft"`
	URL         string      `json:"url"`
	Body        string      `json:"body"`
	Assets      []assetView `json:"assets"`
}

func toAssetView(asset github.Asset) assetView {
	return assetView{ID: asset.ID, Name: asset.Name, Size: asset.Size, URL: asset.URL, SHA256: asset.SHA256(), UpdatedAt: asset.UpdatedAt}
}

func toReleaseView(release github.Release) releaseView {
	view := releaseView{Tag: release.Tag, Name: release.Name, PublishedAt: release.PublishedAt, Prerelease: release.Prerelease, Draft: release.Draft, URL: release.URL, Body: release.Body, Assets: make([]assetView, 0, len(release.Assets))}
	for _, asset := range release.Assets {
		view.Assets = append(view.Assets, toAssetView(asset))
	}
	return view
}

type historyView struct {
	Tag         string    `json:"tag"`
	Path        string    `json:"path"`
	Size        int64     `json:"size"`
	Verified    bool      `json:"verified"`
	CompletedAt time.Time `json:"completed_at"`
	TaskID      string    `json:"task_id"`
}

type cardView struct {
	ID           int64        `json:"id"`
	RepositoryID int64        `json:"repository_id"`
	Repo         string       `json:"repo"`
	Name         string       `json:"name"`
	CategoryID   int64        `json:"category_id"`
	Pinned       bool         `json:"pinned"`
	Tracking     bool         `json:"tracking"`
	Subscribed   bool         `json:"subscribed"`
	AddedAt      time.Time    `json:"added_at"`
	State        string       `json:"state"`
	Problem      string       `json:"problem"`
	Candidate    string       `json:"candidate"`
	Checked      time.Time    `json:"checked"`
	Version      string       `json:"version"`
	Latest       releaseView  `json:"latest"`
	Downloaded   *historyView `json:"downloaded,omitempty"`
	HistoryCount int          `json:"history_count"`
}

func libraryCards(a *app.App, ctx context.Context) ([]cardView, error) {
	policy := a.Preferences().Library
	cards, err := a.Library.Cards(ctx, policy)
	if err != nil {
		return nil, err
	}
	result := make([]cardView, 0, len(cards))
	for _, card := range cards {
		view := cardView{
			ID: card.ID, RepositoryID: card.RepositoryID, Repo: card.Repo, Name: card.Name(), CategoryID: card.CategoryID,
			Pinned: card.Pinned, Tracking: card.Tracking, Subscribed: card.Subscribed,
			AddedAt: card.AddedAt, State: card.State, Problem: card.Problem, Candidate: card.Candidate,
			Checked: card.Checked, Version: policy.Version(card.Latest, card.History),
			Latest: toReleaseView(card.Latest), HistoryCount: len(card.History),
		}
		if last := card.Last(); last.TaskID != "" {
			view.Downloaded = &historyView{Tag: last.Tag, Path: last.Path, Size: last.Size, Verified: last.Verified, CompletedAt: last.CompletedAt, TaskID: last.TaskID}
		}
		result = append(result, view)
	}
	return result, nil
}

type addArgs struct {
	Input    string `json:"input"`
	Category int64  `json:"category"`
}

func libraryAdd(a *app.App, ctx context.Context, args string) (map[string]int64, error) {
	var input addArgs
	if err := decodeArgs(args, &input); err != nil {
		return nil, err
	}
	q, err := github.Parse(input.Input)
	if err != nil {
		return nil, err
	}
	q.Tag = ""
	q.AssetURL = ""
	id, err := a.Library.Add(ctx, q, input.Category)
	if err != nil {
		return nil, err
	}
	return map[string]int64{"id": id}, nil
}

type changeArgs struct {
	ID     int64  `json:"id"`
	Action string `json:"action"`
}

func libraryChange(a *app.App, ctx context.Context, args string) (bool, error) {
	var input changeArgs
	if err := decodeArgs(args, &input); err != nil {
		return false, err
	}
	switch input.Action {
	case actionPinApp, actionUnpinApp, actionRemoveApp, actionResumeTracking, actionStopTracking:
	default:
		return false, errors.New(textUnknownAction)
	}
	if err := a.Library.Change(ctx, input.ID, input.Action); err != nil {
		return false, err
	}
	return true, nil
}

type checkArgs struct {
	ID     int64 `json:"id"`
	Manual bool  `json:"manual"`
}

type checkProgressView struct {
	Current int64  `json:"current"`
	Done    int    `json:"done"`
	Total   int    `json:"total"`
	Failed  int    `json:"failed"`
	Waiting int    `json:"waiting"`
	Repo    string `json:"repo,omitempty"`
	Kind    string `json:"kind,omitempty"`
	Reason  string `json:"reason,omitempty"`
}

func libraryCheck(a *app.App, ctx context.Context, args string) (bool, error) {
	var input checkArgs
	if err := decodeArgs(args, &input); err != nil {
		return false, err
	}
	policy := a.Preferences().Library
	err := a.Library.Check(ctx, policy, input.Manual, input.ID, func(p library.Progress) {
		progress := checkProgressView{Current: p.Current, Done: p.Done, Total: p.Total, Failed: p.Failed, Waiting: p.Waiting}
		if p.Issue != nil {
			progress.Repo = p.Issue.Repo
			progress.Kind = p.Issue.Kind
			progress.Reason = p.Issue.Reason
		}
		emit(eventCheck, progress)
	})
	return err == nil, err
}

// ---------- query ----------

type queryArgs struct {
	Input   string `json:"input"`
	Refresh bool   `json:"refresh"`
}

type queryResult struct {
	Repo    string      `json:"repo"`
	Release releaseView `json:"release"`
	Recent  []string    `json:"recent"`
}

func queryRelease(a *app.App, ctx context.Context, args string) (queryResult, error) {
	var input queryArgs
	if err := decodeArgs(args, &input); err != nil {
		return queryResult{}, err
	}
	q, err := github.Parse(input.Input)
	if err != nil {
		return queryResult{}, err
	}
	release, err := a.Query(ctx, q, input.Refresh)
	if err != nil {
		return queryResult{}, err
	}
	if release.Body == "" && !input.Refresh {
		fullQuery := q
		fullQuery.ForceBody = true
		if full, fullErr := a.LookupRelease(ctx, fullQuery, true); fullErr == nil {
			release = full
		}
	}
	recent, err := a.Recent(ctx)
	if err != nil {
		return queryResult{}, err
	}
	return queryResult{Repo: q.Owner + "/" + q.Repo, Release: toReleaseView(release), Recent: recent}, nil
}

// ---------- downloads ----------

type taskView struct {
	ID             string    `json:"id"`
	Name           string    `json:"name"`
	URL            string    `json:"url"`
	Size           int64     `json:"size"`
	Committed      int64     `json:"committed"`
	Transferred    int64     `json:"transferred"`
	BytesPerSecond int64     `json:"bytes_per_second"`
	State          string    `json:"state"`
	Path           string    `json:"path"`
	Error          string    `json:"error"`
	SHA256         string    `json:"sha256"`
	FinalSHA256    string    `json:"final_sha256"`
	Verified       bool      `json:"verified"`
	Source         string    `json:"source"`
	CreatedAt      time.Time `json:"created_at"`
	CompletedAt    time.Time `json:"completed_at"`
	Owner          string    `json:"owner"`
	Repo           string    `json:"repo"`
	Tag            string    `json:"tag"`
}

func taskToView(t downloader.Task) taskView {
	progress := t.Committed
	if t.Transferred > progress {
		progress = t.Transferred
	}
	name := ""
	if t.Path != "" {
		name = filepath.Base(t.Path)
	}
	if name == "" || name == "." {
		name = filepath.Base(strings.TrimRight(t.Resource.URL, "/"))
	}
	return taskView{
		ID: t.ID, Name: name, URL: t.Resource.URL, Size: t.Resource.Size,
		Committed: progress, Transferred: t.Transferred, BytesPerSecond: t.BytesPerSecond,
		State: t.State, Path: t.Path, Error: t.Error, SHA256: t.Resource.SHA256,
		FinalSHA256: t.FinalSHA256, Verified: t.Verified(), Source: t.Source,
		CreatedAt: t.CreatedAt, CompletedAt: t.CompletedAt,
		Owner: t.Resource.Owner, Repo: t.Resource.Repo, Tag: t.Resource.Tag,
	}
}

func downloadViews(tasks []downloader.Task) []taskView {
	result := make([]taskView, 0, len(tasks))
	for _, task := range tasks {
		result = append(result, taskToView(task))
	}
	return result
}

type addDownloadArgs struct {
	URL    string `json:"url"`
	SHA256 string `json:"sha256"`
	Size   int64  `json:"size"`
}

func downloadNameFromURL(raw string) string {
	u, err := url.Parse(raw)
	if err != nil {
		return "download"
	}
	name := filepath.Base(u.Path)
	if decoded, decodeErr := url.PathUnescape(name); decodeErr == nil {
		name = decoded
	}
	for _, ch := range `\/:*?"<>|` {
		name = strings.ReplaceAll(name, string(ch), "_")
	}
	name = strings.Map(func(r rune) rune {
		if r < 0x20 || r == 0x7f {
			return -1
		}
		return r
	}, strings.TrimSpace(name))
	if name == "" || name == "." || name == ".." {
		return "download"
	}
	return name
}

func downloadsAdd(a *app.App, ctx context.Context, dataDir string, args string) (taskView, error) {
	var input addDownloadArgs
	if err := decodeArgs(args, &input); err != nil {
		return taskView{}, err
	}
	url := strings.TrimSpace(input.URL)
	if url == "" {
		return taskView{}, errors.New(textEmptyURL)
	}
	digest := strings.ToLower(strings.TrimPrefix(strings.TrimSpace(input.SHA256), "sha256:"))
	size := input.Size
	if size <= 0 {
		size = unknownSize
	}
	dir := filepath.Join(dataDir, downloadSubdirectory)
	if err := os.MkdirAll(dir, privateDirectoryMode); err != nil {
		return taskView{}, err
	}
	name := downloadNameFromURL(url)
	resource := downloader.Resource{URL: url, Size: size, SHA256: digest}
	if digest != "" {
		resource.DigestSource = "official-api"
	}
	task, err := a.Downloads.EnqueueIn(ctx, resource, dir, name)
	if err != nil {
		return taskView{}, err
	}
	view := taskToView(task)
	emit(eventTask, view)
	return view, nil
}

func mimeForName(name string) string {
	lower := strings.ToLower(name)
	switch {
	case strings.HasSuffix(lower, extAPK):
		return mimeAPK
	case strings.HasSuffix(lower, extZIP):
		return mimeZIP
	case strings.HasSuffix(lower, extGzipShort), strings.HasSuffix(lower, extTGZ):
		return mimeGzip
	case strings.HasSuffix(lower, extTXT), strings.HasSuffix(lower, extSHA256), strings.Contains(lower, extSHA256SUMS):
		return mimeText
	case strings.HasSuffix(lower, extEXE), strings.HasSuffix(lower, extMSI), strings.HasSuffix(lower, extDMG), strings.HasSuffix(lower, extDeb), strings.HasSuffix(lower, extRPM), strings.HasSuffix(lower, extAppImage), strings.HasSuffix(lower, extTar):
		return mimeOctet
	default:
		return mimeOctet
	}
}

type exportPayload struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Path string `json:"path"`
	MIME string `json:"mime"`
}

type taskIDArgs struct {
	ID string `json:"id"`
}

func downloadsRun(a *app.App, ctx context.Context, args string) (taskView, error) {
	var input taskIDArgs
	if err := decodeArgs(args, &input); err != nil {
		return taskView{}, err
	}
	if strings.TrimSpace(input.ID) == "" {
		return taskView{}, errors.New("task id is required")
	}
	err := a.Downloads.Run(ctx, input.ID, func(t downloader.Task) {
		emit(eventTask, taskToView(t))
	})
	var found downloader.Task
	for _, task := range a.Downloads.Tasks() {
		if task.ID == input.ID {
			found = task
			break
		}
	}
	view := taskToView(found)
	if err == nil && found.ID != "" && found.State == downloader.StateCompleted {
		if finishErr := a.FinishDownload(ctx, input.ID); finishErr != nil {
			emit(eventTask, view)
			return view, finishErr
		}
		emit(eventTask, view)
		emit(eventExport, exportPayload{ID: found.ID, Name: view.Name, Path: found.Path, MIME: mimeForName(view.Name)})
		return view, nil
	}
	emit(eventTask, view)
	return view, err
}

func downloadsPause(a *app.App, args string) ([]taskView, error) {
	var input taskIDArgs
	if err := decodeArgs(args, &input); err != nil {
		return nil, err
	}
	if strings.TrimSpace(input.ID) == "" {
		return nil, errors.New(textEmptyTaskID)
	}
	if err := a.Downloads.Stop(input.ID); err != nil {
		return nil, err
	}
	tasks := downloadViews(a.Downloads.Tasks())
	emit(eventTask, map[string]any{"list": tasks})
	return tasks, nil
}

func downloadsCancel(a *app.App, ctx context.Context, args string) ([]taskView, error) {
	var input taskIDArgs
	if err := decodeArgs(args, &input); err != nil {
		return nil, err
	}
	if strings.TrimSpace(input.ID) == "" {
		return nil, errors.New(textEmptyTaskID)
	}
	if err := a.Downloads.Cancel(ctx, input.ID); err != nil {
		return nil, err
	}
	tasks := downloadViews(a.Downloads.Tasks())
	emit(eventTask, map[string]any{"list": tasks})
	return tasks, nil
}

func downloadsClear(a *app.App, ctx context.Context) ([]taskView, error) {
	if err := a.ClearCompleted(ctx); err != nil {
		return nil, err
	}
	tasks := downloadViews(a.Downloads.Tasks())
	emit(eventTask, map[string]any{"list": tasks})
	return tasks, nil
}

// ---------- diagnostics ----------

type checkView struct {
	Host         string     `json:"host"`
	Status       int        `json:"status"`
	DurationMS   float64    `json:"duration_ms"`
	At           time.Time  `json:"at"`
	Error        string     `json:"error"`
	SyntheticDNS bool       `json:"synthetic_dns"`
	IP           string     `json:"ip"`
	Route        string     `json:"route"`
	TLSVersion   string     `json:"tls_version"`
	Issuer       string     `json:"issuer"`
	Reused       bool       `json:"reused"`
	DNSMS        float64    `json:"dns_ms"`
	TCPMS        float64    `json:"tcp_ms"`
	TLSMS        float64    `json:"tls_ms"`
	TTFBMS       float64    `json:"ttfb_ms"`
	Baseline     *checkView `json:"baseline,omitempty"`
}

func roundMS(d time.Duration) float64 {
	return math.Round(float64(d)/millisecond*10) / 10
}

func toCheckView(c network.Check) checkView {
	view := checkView{
		Host: c.Host, Status: c.Status, DurationMS: roundMS(c.Duration), At: c.At, Error: c.Error,
		SyntheticDNS: c.SyntheticDNS, IP: c.IP, Route: c.Route, TLSVersion: c.TLSVersion,
		Issuer: c.Issuer, Reused: c.Reused, DNSMS: roundMS(c.DNS), TCPMS: roundMS(c.TCP),
		TLSMS: roundMS(c.TLS), TTFBMS: roundMS(c.TTFB),
	}
	if c.Baseline != nil {
		baseline := toCheckView(*c.Baseline)
		view.Baseline = &baseline
	}
	return view
}

func diagnosticsRun(a *app.App, ctx context.Context) (map[string]any, error) {
	hosts := network.DiagnosticHosts()
	checks := make([]network.Check, 0, len(hosts))
	for _, host := range hosts {
		check := a.Network.CheckEndpoint(ctx, host)
		checks = append(checks, check)
		emit(eventCheck, map[string]any{"check": toCheckView(check)})
	}
	if err := a.SaveChecks(ctx, checks); err != nil {
		return nil, err
	}
	views := make([]checkView, 0, len(checks))
	for _, check := range checks {
		views = append(views, toCheckView(check))
	}
	return map[string]any{"checks": views, "at": time.Now()}, nil
}

func diagnosticsLast(a *app.App, ctx context.Context) (map[string]any, error) {
	checks, err := a.LastChecks(ctx)
	if err != nil {
		return nil, err
	}
	views := make([]checkView, 0, len(checks))
	for _, check := range checks {
		views = append(views, toCheckView(check))
	}
	return map[string]any{"checks": views}, nil
}

func hostsRefresh(a *app.App, ctx context.Context) (map[string]any, error) {
	if err := a.Hosts.Refresh(ctx); err != nil {
		return nil, err
	}
	snap := a.Hosts.Snapshot()
	return map[string]any{"confirmed_at": snap.ConfirmedAt, "fetched_at": snap.FetchedAt, "hosts": len(snap.Entries)}, nil
}

// ---------- software update ----------

type updateCheckView struct {
	Current     string `json:"current"`
	Tag         string `json:"tag"`
	Name        string `json:"name"`
	Size        int64  `json:"size"`
	URL         string `json:"url"`
	SHA256      string `json:"sha256"`
	PageURL     string `json:"page_url"`
	PublishedAt string `json:"published_at"`
	HasUpdate   bool   `json:"has_update"`
	HasAsset    bool   `json:"has_asset"`
}

func updateCheck(a *app.App, ctx context.Context, current string) (updateCheckView, error) {
	release, err := a.GitHub.Fetch(ctx, github.Query{Owner: updateOwner, Repo: updateRepo})
	if err != nil {
		return updateCheckView{}, err
	}
	view := updateCheckView{Current: current, Tag: release.Tag, PageURL: release.URL}
	if !release.PublishedAt.IsZero() {
		view.PublishedAt = release.PublishedAt.Format(time.RFC3339)
	}
	tag := strings.TrimPrefix(strings.TrimPrefix(strings.TrimSpace(release.Tag), "v"), "V")
	version := strings.TrimPrefix(strings.TrimPrefix(strings.TrimSpace(current), "v"), "V")
	view.HasUpdate = tag != "" && version != "" && tag != version
	var fallback *github.Asset
	for i := range release.Assets {
		asset := release.Assets[i]
		lower := strings.ToLower(asset.Name)
		if !strings.HasSuffix(lower, apkExtension) {
			continue
		}
		if strings.Contains(lower, "arm64") || strings.Contains(lower, "aarch64") || strings.Contains(lower, "android") {
			view.Name, view.Size, view.URL, view.SHA256, view.HasAsset = asset.Name, asset.Size, asset.URL, asset.SHA256(), true
			fallback = nil
			break
		}
		if fallback == nil {
			copied := asset
			fallback = &copied
		}
	}
	if !view.HasAsset && fallback != nil {
		view.Name, view.Size, view.URL, view.SHA256, view.HasAsset = fallback.Name, fallback.Size, fallback.URL, fallback.SHA256(), true
	}
	return view, nil
}

type updateReadyView struct {
	Path string `json:"path"`
	Name string `json:"name"`
}

func updateDownload(a *app.App, ctx context.Context, dataDir string, args string) (updateReadyView, error) {
	var input addDownloadArgs
	if err := decodeArgs(args, &input); err != nil {
		return updateReadyView{}, err
	}
	url := strings.TrimSpace(input.URL)
	if url == "" {
		return updateReadyView{}, errors.New(textEmptyURL)
	}
	digest := strings.ToLower(strings.TrimPrefix(strings.TrimSpace(input.SHA256), "sha256:"))
	dir := filepath.Join(dataDir, updateSubdirectory)
	if err := os.MkdirAll(dir, privateDirectoryMode); err != nil {
		return updateReadyView{}, err
	}
	entries, err := os.ReadDir(dir)
	if err == nil {
		for _, entry := range entries {
			if !entry.IsDir() && strings.HasSuffix(strings.ToLower(entry.Name()), apkExtension) {
				_ = os.Remove(filepath.Join(dir, entry.Name()))
			}
		}
	}
	task, err := a.Downloads.Enqueue(ctx, downloader.Resource{URL: url, Size: unknownSize, SHA256: digest}, dir)
	if err != nil {
		return updateReadyView{}, err
	}
	err = a.Downloads.Run(ctx, task.ID, func(t downloader.Task) {
		emit(eventTask, taskToView(t))
	})
	var found downloader.Task
	for _, item := range a.Downloads.Tasks() {
		if item.ID == task.ID {
			found = item
			break
		}
	}
	emit(eventTask, taskToView(found))
	if err != nil {
		return updateReadyView{}, err
	}
	if found.State != downloader.StateCompleted {
		return updateReadyView{}, errors.New("update download did not complete")
	}
	ready := updateReadyView{Path: found.Path, Name: filepath.Base(found.Path)}
	emit(eventUpdateReady, ready)
	return ready, nil
}

// ---------- star import ----------

type starRowView struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Language    string `json:"language"`
	Stars       *int64 `json:"stars,omitempty"`
	Archived    bool   `json:"archived"`
	Fork        bool   `json:"fork"`
	Existing    bool   `json:"existing"`
	Conflict    bool   `json:"conflict"`
}

type starPage struct {
	Rows []starRowView `json:"rows"`
	More bool          `json:"more"`
}

func toStarRows(rows []library.StarRow) []starRowView {
	result := make([]starRowView, 0, len(rows))
	for _, row := range rows {
		result = append(result, starRowView{ID: row.ID, Name: row.Name, Description: row.Description, Language: row.Language, Stars: row.Stars, Archived: row.Archived, Fork: row.Fork, Existing: row.Existing, Conflict: row.Conflict})
	}
	return result
}

type starStartArgs struct {
	User string `json:"user"`
	Mine bool   `json:"mine"`
}

func starsStart(a *app.App, ctx context.Context, args string) (starPage, error) {
	var input starStartArgs
	if err := decodeArgs(args, &input); err != nil {
		return starPage{}, err
	}
	preview, err := a.PreviewStars(ctx, input.User, input.Mine)
	if err != nil {
		return starPage{}, err
	}
	rows, more, err := preview.Next(ctx)
	if err != nil {
		return starPage{}, err
	}
	mu.Lock()
	activePreview = preview
	mu.Unlock()
	return starPage{Rows: toStarRows(rows), More: more}, nil
}

func starsMore(ctx context.Context) (starPage, error) {
	mu.Lock()
	preview := activePreview
	mu.Unlock()
	if preview == nil {
		return starPage{}, errors.New(textMissingPreview)
	}
	rows, more, err := preview.Next(ctx)
	if err != nil {
		return starPage{}, err
	}
	return starPage{Rows: toStarRows(rows), More: more}, nil
}

type starImportArgs struct {
	IDs      []int64 `json:"ids"`
	Category int64   `json:"category"`
}

type importResultView struct {
	Added     int `json:"added"`
	Skipped   int `json:"skipped"`
	Conflicts int `json:"conflicts"`
	Failed    int `json:"failed"`
	Canceled  int `json:"canceled"`
}

func starsImport(a *app.App, ctx context.Context, args string) (importResultView, error) {
	var input starImportArgs
	if err := decodeArgs(args, &input); err != nil {
		return importResultView{}, err
	}
	mu.Lock()
	preview := activePreview
	mu.Unlock()
	if preview == nil {
		return importResultView{}, errors.New(textMissingPreview)
	}
	result, err := a.ImportStars(ctx, preview, input.IDs, input.Category)
	view := importResultView{Added: result.Added, Skipped: result.Skipped, Conflicts: result.Conflicts, Failed: result.Failed, Canceled: result.Canceled}
	if err != nil {
		return view, err
	}
	return view, nil
}

// ---------- account ----------

type accountView struct {
	Status        string `json:"status"`
	ID            int64  `json:"id"`
	Login         string `json:"login"`
	PendingLogin  string `json:"pending_login"`
	Persistent    bool   `json:"persistent"`
	Active        bool   `json:"active"`
	CanReopen     bool   `json:"can_reopen"`
	CleanupFailed bool   `json:"cleanup_failed"`
}

func accountStatus(a *app.App) accountView {
	s := a.Account.Snapshot()
	return accountView{Status: string(s.Status), ID: s.ID, Login: s.Login, PendingLogin: s.PendingLogin,
		Persistent: s.Persistent, Active: s.Active, CanReopen: s.CanReopen, CleanupFailed: s.CleanupFailed}
}

func accountLanguage(raw string) string {
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(raw)), "zh") {
		return languageChinese
	}
	return languageEnglish
}

func accountConnect(a *app.App, ctx context.Context, args string) (accountView, error) {
	var input struct {
		Language string `json:"language"`
	}
	if strings.TrimSpace(args) != "" {
		if err := json.Unmarshal([]byte(args), &input); err != nil {
			return accountView{}, err
		}
	}
	err := a.Account.Connect(ctx, accountLanguage(input.Language), openBrowser)
	return accountStatus(a), err
}

func accountAccept(a *app.App, ctx context.Context, args string) (accountView, error) {
	var input struct {
		Session bool `json:"session"`
	}
	if strings.TrimSpace(args) != "" {
		if err := json.Unmarshal([]byte(args), &input); err != nil {
			return accountView{}, err
		}
	}
	err := a.Account.Accept(ctx, input.Session)
	return accountStatus(a), err
}

func accountManage(a *app.App) (accountView, error) {
	err := a.Account.Manage(openBrowser)
	return accountStatus(a), err
}
