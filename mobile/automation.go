package mobile

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/lifei6671/github-downloader/internal/app"
	"github.com/lifei6671/github-downloader/internal/assetmatch"
	"github.com/lifei6671/github-downloader/internal/downloader"
)

const (
	autoUpdateCheckedKey = "mobile_auto_update_checked"
	autoUpdatePeriod     = 24 * time.Hour
)

type subscriptionView struct {
	EntryID      int64    `json:"entry_id"`
	RepositoryID int64    `json:"repository_id"`
	Enabled      bool     `json:"enabled"`
	Mode         string   `json:"mode"`
	Channel      string   `json:"channel"`
	Extension    string   `json:"extension"`
	Include      []string `json:"include"`
	Exclude      []string `json:"exclude"`
	AnyKeyword   bool     `json:"any_keyword"`
	MaxFiles     int      `json:"max_files"`
	MaxBytes     int64    `json:"max_bytes"`
}

type subscriptionInput struct {
	EntryID      int64  `json:"entry_id"`
	RepositoryID int64  `json:"repository_id"`
	Enabled      bool   `json:"enabled"`
	Mode         string `json:"mode"`
	Extension    string `json:"extension"`
	Include      string `json:"include"`
	Exclude      string `json:"exclude"`
	AnyKeyword   bool   `json:"any_keyword"`
}

type subscriptionCheckResult struct {
	Subscription subscriptionView `json:"subscription"`
	Status       subStatusView    `json:"status"`
	Exported     []exportPayload  `json:"exported"`
	Error        string           `json:"error,omitempty"`
}

type subStatusView struct {
	Scanned    int      `json:"scanned"`
	Remaining  int      `json:"remaining"`
	Historical bool     `json:"historical"`
	ScannedAt  string   `json:"checked"`
	Tasks      []string `json:"tasks"`
	Failed     []int64  `json:"failed"`
	Reason     string   `json:"reason"`
}

type appUpdateNotice struct {
	Tag      string `json:"tag"`
	Name     string `json:"name"`
	Size     int64  `json:"size"`
	URL      string `json:"url"`
	SHA256   string `json:"sha256"`
	HasAsset bool   `json:"has_asset"`
}

type maintenanceResult struct {
	Exported []exportPayload  `json:"exported"`
	Update   *appUpdateNotice `json:"update,omitempty"`
	Error    string           `json:"error,omitempty"`
}

func splitKeywords(raw string) []string {
	fields := strings.FieldsFunc(raw, func(r rune) bool {
		return r == ',' || r == '，' || r == '\n' || r == '\r'
	})
	out := make([]string, 0, len(fields))
	for _, field := range fields {
		if s := strings.TrimSpace(field); s != "" {
			out = append(out, s)
		}
	}
	return out
}

func subscriptionViewOf(s app.Subscription) subscriptionView {
	view := subscriptionView{
		EntryID: s.EntryID, RepositoryID: s.RepositoryID, Enabled: s.Enabled,
		Mode: string(s.Mode), Channel: string(s.Channel), MaxFiles: s.MaxFiles, MaxBytes: s.MaxBytes,
	}
	rules := s.Rules()
	if len(rules) > 0 {
		r := rules[len(rules)-1]
		view.Extension = r.Extension
		view.Include = append([]string(nil), r.Include...)
		view.Exclude = append([]string(nil), r.Exclude...)
		view.AnyKeyword = r.AnyKeyword
	}
	return view
}

func subscriptionStatusView(a *app.App, ctx context.Context, repoID int64) subStatusView {
	if repoID <= 0 {
		return subStatusView{}
	}
	result, err := a.SubscriptionStatus(ctx, repoID)
	if err != nil {
		return subStatusView{}
	}
	view := subStatusView{
		Scanned: result.Scanned, Remaining: result.Remaining, Historical: result.Historical,
		Tasks: result.Tasks, Failed: result.Failed, Reason: string(result.Reason),
	}
	if !result.Checked.IsZero() {
		view.ScannedAt = result.Checked.UTC().Format(time.RFC3339)
	}
	return view
}

func subscriptionGet(a *app.App, ctx context.Context, args string) (subscriptionView, error) {
	var input subscriptionInput
	if err := decodeArgs(args, &input); err != nil {
		return subscriptionView{}, err
	}
	if input.EntryID <= 0 || input.RepositoryID <= 0 {
		return subscriptionView{}, errors.New("entry and repository are required")
	}
	s, err := a.Subscription(ctx, input.EntryID, input.RepositoryID)
	if err != nil {
		return subscriptionView{}, err
	}
	return subscriptionViewOf(s), nil
}

func subscriptionSet(a *app.App, ctx context.Context, args string) (subscriptionView, error) {
	var input subscriptionInput
	if err := decodeArgs(args, &input); err != nil {
		return subscriptionView{}, err
	}
	if input.EntryID <= 0 || input.RepositoryID <= 0 {
		return subscriptionView{}, errors.New("entry and repository are required")
	}
	s, err := a.Subscription(ctx, input.EntryID, input.RepositoryID)
	if err != nil {
		return subscriptionView{}, err
	}
	s.Enabled = input.Enabled
	if input.Mode == string(app.ModeAll) {
		s.Mode = app.ModeAll
	} else {
		s.Mode = app.ModeLatest
	}
	rule := assetmatch.Rule{
		ID: "auto", Name: "Auto download", Enabled: true, Policy: assetmatch.All,
		Extension: strings.TrimPrefix(strings.ToLower(strings.TrimSpace(input.Extension)), "."),
		Include:   splitKeywords(input.Include), Exclude: splitKeywords(input.Exclude),
		AnyKeyword: input.AnyKeyword,
	}
	s, err = a.SaveSubscription(ctx, s, []assetmatch.Rule{rule}, nil)
	if err != nil {
		return subscriptionView{}, err
	}
	return subscriptionViewOf(s), nil
}

func subscriptionCheck(a *app.App, ctx context.Context, dataDir, args string) (subscriptionCheckResult, error) {
	var input subscriptionInput
	if err := decodeArgs(args, &input); err != nil {
		return subscriptionCheckResult{}, err
	}
	if input.EntryID <= 0 || input.RepositoryID <= 0 {
		return subscriptionCheckResult{}, errors.New("entry and repository are required")
	}
	backgroundMu.Lock()
	defer backgroundMu.Unlock()
	runner := mobileSubscriptionRunner(a, ctx, dataDir)
	checkErr := a.CheckSubscriptions(ctx, input.EntryID, true, runner, time.Now().UTC())
	exported, taskErr := runQueuedTasks(a, ctx, true)
	result := subscriptionCheckResult{Exported: exported, Error: firstError(checkErr, taskErr)}
	if s, err := a.Subscription(ctx, input.EntryID, input.RepositoryID); err == nil {
		result.Subscription = subscriptionViewOf(s)
	}
	result.Status = subscriptionStatusView(a, ctx, input.RepositoryID)
	return result, nil
}

func mobileSubscriptionRunner(a *app.App, ctx context.Context, dataDir string) app.SubscriptionRunner {
	dir := filepath.Join(dataDir, downloadSubdirectory)
	return app.SubscriptionRunner{
		Directory: func(string) (string, error) {
			if err := os.MkdirAll(dir, privateDirectoryMode); err != nil {
				return "", err
			}
			return dir, nil
		},
		Notify: func(app.SubscriptionResult) {},
	}
}

func firstError(errs ...error) string {
	for _, err := range errs {
		if err != nil && !errors.Is(err, context.Canceled) {
			return err.Error()
		}
	}
	return ""
}

func nonAndroidAssetName(name string) bool {
	lower := strings.ToLower(strings.TrimSpace(name))
	for _, ext := range []string{".exe", ".msi", ".dmg", ".pkg", ".deb", ".rpm", ".appimage", ".ipa"} {
		if strings.HasSuffix(lower, ext) {
			return true
		}
	}
	return false
}

func runQueuedTasks(a *app.App, ctx context.Context, notifyExport bool) ([]exportPayload, error) {
	tasks := a.Downloads.Tasks()
	exported := []exportPayload{}
	var first error
	for _, task := range tasks {
		if task.ID == "" || task.State != downloader.StateQueued {
			continue
		}
		if task.SubscriptionIntentID != "" && nonAndroidAssetName(taskToView(task).Name) {
			if cancelErr := a.Downloads.Cancel(ctx, task.ID); cancelErr != nil && first == nil {
				first = cancelErr
			}
			for _, item := range a.Downloads.Tasks() {
				if item.ID == task.ID {
					emit(eventTask, taskToView(item))
					break
				}
			}
			continue
		}
		err := a.Downloads.Run(ctx, task.ID, func(t downloader.Task) {
			emit(eventTask, taskToView(t))
		})
		var found downloader.Task
		for _, item := range a.Downloads.Tasks() {
			if item.ID == task.ID {
				found = item
				break
			}
		}
		if err != nil {
			if first == nil {
				first = err
			}
			emit(eventTask, taskToView(found))
			continue
		}
		if found.State == downloader.StateCompleted {
			view := taskToView(found)
			if finishErr := a.FinishDownload(ctx, found.ID); finishErr != nil && first == nil {
				first = finishErr
			}
			emit(eventTask, view)
			payload := exportPayload{ID: found.ID, Name: view.Name, Path: found.Path, MIME: mimeForName(view.Name)}
			if notifyExport {
				emit(eventExport, payload)
			}
			exported = append(exported, payload)
		} else {
			emit(eventTask, taskToView(found))
		}
	}
	return exported, first
}

func autoUpdateDue(a *app.App, ctx context.Context, now time.Time) bool {
	var last int64
	if err := a.Store.Get(ctx, autoUpdateCheckedKey, &last); err != nil {
		return true
	}
	if last <= 0 || now.Unix() < last {
		return true
	}
	return now.Unix()-last >= int64(autoUpdatePeriod/time.Second)
}

func maintenanceRun(a *app.App, ctx context.Context, dataDir string, version string) maintenanceResult {
	backgroundMu.Lock()
	defer backgroundMu.Unlock()
	result := maintenanceResult{Exported: []exportPayload{}}
	p := a.Preferences()
	auto := p.Library.Auto
	autoUpdate := p.AutoAppUpdate
	if !auto && !autoUpdate {
		return result
	}
	var errs []error
	if auto {
		if a.MappingDue() {
			if err := a.Hosts.Refresh(ctx); err != nil {
				errs = append(errs, err)
			}
		}
		if err := a.Network.CheckLocalNetwork(ctx); err != nil {
			errs = append(errs, err)
		}
		if err := a.RefreshCatalog(ctx, false); err != nil {
			errs = append(errs, err)
		}
		runner := mobileSubscriptionRunner(a, ctx, dataDir)
		if err := a.Library.CheckWithSubscriptions(ctx, p.Library, false, 0, nil, func(ctx context.Context) error {
			now := time.Now().UTC()
			if err := a.RunHistoryJobs(ctx, runner, now); err != nil {
				return err
			}
			return a.CheckSubscriptions(ctx, 0, false, runner, now)
		}); err != nil {
			errs = append(errs, err)
		}
		emit(eventLibrary, map[string]bool{"ok": true})
		exported, err := runQueuedTasks(a, ctx, false)
		if err != nil {
			errs = append(errs, err)
		}
		result.Exported = exported
	}
	if autoUpdate && strings.TrimSpace(version) != "" {
		now := time.Now().UTC()
		if autoUpdateDue(a, ctx, now) {
			if check, checkErr := updateCheck(a, ctx, version); checkErr == nil {
				if check.HasUpdate {
					result.Update = &appUpdateNotice{Tag: check.Tag, Name: check.Name, Size: check.Size, URL: check.URL, SHA256: check.SHA256, HasAsset: check.HasAsset}
				}
				if err := a.Store.Put(ctx, autoUpdateCheckedKey, now.Unix()); err != nil {
					errs = append(errs, err)
				}
			}
		}
	}
	result.Error = firstError(errs...)
	return result
}

// ---------- catalog ----------

type catalogPackageView struct {
	SourceID    int64  `json:"source_id"`
	PackageID   string `json:"package_id"`
	Hash        string `json:"hash"`
	Name        string `json:"name"`
	Repo        string `json:"repo"`
	Description string `json:"description"`
	Category    string `json:"category"`
	Status      string `json:"status"`
	ReleaseTag  string `json:"release_tag"`
}

type catalogSourceView struct {
	ID       int64                `json:"id"`
	Name     string               `json:"name"`
	Local    bool                 `json:"local"`
	Reason   string               `json:"reason"`
	Revision int32                `json:"revision"`
	Packages []catalogPackageView `json:"packages"`
}

type catalogView struct {
	Sources []catalogSourceView `json:"sources"`
}

func catalogViewCall(a *app.App, ctx context.Context) (catalogView, error) {
	sources, err := a.Store.CatalogSources(ctx)
	if err != nil {
		return catalogView{}, err
	}
	view := catalogView{Sources: make([]catalogSourceView, 0, len(sources))}
	for _, s := range sources {
		item := catalogSourceView{ID: s.ID, Name: s.Name, Local: s.Local, Reason: s.Reason, Revision: s.Revision, Packages: []catalogPackageView{}}
		cv, err := a.CatalogView(ctx, s.ID)
		if err != nil {
			view.Sources = append(view.Sources, item)
			continue
		}
		for _, ci := range cv.Items {
			pkg := catalogPackageView{
				SourceID: s.ID, PackageID: ci.Package.ID, Hash: ci.Package.Hash(),
				Name: ci.Package.Name, Repo: ci.Package.Repository.Owner + "/" + ci.Package.Repository.Name,
				Description: ci.Package.Description, Category: ci.Package.Category, Status: string(ci.Display.Status),
			}
			if ci.Display.Release != nil {
				pkg.ReleaseTag = ci.Display.Release.Tag
			}
			item.Packages = append(item.Packages, pkg)
		}
		view.Sources = append(view.Sources, item)
	}
	return view, nil
}

type catalogAddArgs struct {
	Input string `json:"input"`
}

func catalogAddSource(a *app.App, ctx context.Context, args string) (catalogView, error) {
	var input catalogAddArgs
	if err := decodeArgs(args, &input); err != nil {
		return catalogView{}, err
	}
	target := strings.TrimSpace(input.Input)
	if target == "" {
		target = "lifei6671/github-downloader-registry"
	}
	preview, err := a.PreviewCatalog(ctx, target)
	if err != nil {
		if errors.Is(err, app.ErrExistingCatalog) {
			return catalogViewCall(a, ctx)
		}
		return catalogView{}, err
	}
	if err := a.ConfirmCatalog(ctx, preview); err != nil {
		return catalogView{}, err
	}
	return catalogViewCall(a, ctx)
}

type catalogAddAppArgs struct {
	SourceID  int64  `json:"source_id"`
	PackageID string `json:"package_id"`
	Hash      string `json:"hash"`
	Category  int64  `json:"category"`
}

func catalogAddApp(a *app.App, ctx context.Context, args string) error {
	var input catalogAddAppArgs
	if err := decodeArgs(args, &input); err != nil {
		return err
	}
	if input.SourceID <= 0 || strings.TrimSpace(input.PackageID) == "" || strings.TrimSpace(input.Hash) == "" {
		return errors.New("catalog package is required")
	}
	return a.AddCatalogApp(ctx, app.CatalogChoice{SourceID: input.SourceID, PackageID: input.PackageID, Hash: input.Hash}, input.Category)
}
