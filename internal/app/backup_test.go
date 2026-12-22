package app

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strings"
	"testing"

	"github.com/lifei6671/github-downloader/internal/assetmatch"
	"github.com/lifei6671/github-downloader/internal/github"
	"github.com/lifei6671/github-downloader/internal/store"
)

func backupTestApp(t *testing.T) *App {
	t.Helper()
	a, err := Open(t.Context(), t.TempDir(), true)
	if err != nil {
		t.Fatal(err)
	}
	a.GitHub.HTTP = fakeAPI(func(req *http.Request) (*http.Response, error) {
		parts := strings.Split(strings.Trim(req.URL.Path, "/"), "/")
		if len(parts) < 3 || parts[0] != "repos" {
			return &http.Response{StatusCode: http.StatusNotFound, Header: make(http.Header), Body: io.NopCloser(strings.NewReader("{}"))}, nil
		}
		owner, name := parts[1], parts[2]
		var id int64 = 100
		for _, b := range []byte(owner + "/" + name) {
			id += int64(b)
		}
		body := fmt.Sprintf(`{"id":%d,"full_name":"%s/%s","private":false,"visibility":"public","stargazers_count":5,"default_branch":"main"}`, id, owner, name)
		return &http.Response{StatusCode: http.StatusOK, Header: make(http.Header), Body: io.NopCloser(strings.NewReader(body))}, nil
	})
	t.Cleanup(func() { _ = a.Close() })
	return a
}

func backupTestRepo(t *testing.T, a *App, repo string) int64 {
	t.Helper()
	q, err := github.Parse(repo)
	if err != nil {
		t.Fatal(err)
	}
	id, err := a.Library.Add(t.Context(), q, 0)
	if err != nil {
		t.Fatal(err)
	}
	return id
}

func backupTestSubscription(t *testing.T, a *App, entryID int64, rule assetmatch.Rule) {
	t.Helper()
	entries, err := a.Store.Library(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	var repoID int64
	for _, entry := range entries {
		if entry.ID == entryID {
			repoID = entry.RepositoryID
		}
	}
	if repoID <= 0 {
		t.Fatal("missing repository id")
	}
	sub, err := a.Subscription(t.Context(), entryID, repoID)
	if err != nil {
		t.Fatal(err)
	}
	sub.Enabled = true
	sub.Mode = ModeAll
	if _, err := a.SaveSubscription(t.Context(), sub, []assetmatch.Rule{rule}, nil); err != nil {
		t.Fatal(err)
	}
}

func TestBackupExportStripsDeviceFieldsAndKeepsSubscriptions(t *testing.T) {
	ctx := t.Context()
	a := backupTestApp(t)
	deviceDir := filepath.Join(t.TempDir(), "downloads")
	p := Defaults()
	p.Directory = deviceDir
	p.RestoreWorkspace = true
	p.Workspace = Workspace{Page: "apps", Order: "name", Category: 2}
	p.ProjectCacheHours = 24
	if err := a.Save(ctx, p); err != nil {
		t.Fatal(err)
	}
	cat, err := a.Library.SaveCategory(ctx, store.Category{Name: "My Tools", Icon: "folder", Color: "blue"})
	if err != nil {
		t.Fatal(err)
	}
	if cat.ID <= 0 {
		t.Fatal(cat)
	}
	entryID := backupTestRepo(t, a, "acme/tool")
	if err := a.Library.Change(ctx, entryID, "pin_app"); err != nil {
		t.Fatal(err)
	}
	backupTestSubscription(t, a, entryID, assetmatch.Rule{
		ID: "auto", Name: "Auto download", Enabled: true, Policy: assetmatch.All,
		Extension: ".APK", Include: []string{" arm64 "},
	})
	data, err := a.ExportBackup(ctx, "v9.9.9")
	if err != nil {
		t.Fatal(err)
	}
	if data.Settings.Directory != "" || data.Settings.RestoreWorkspace || data.Settings.Workspace != (Workspace{}) || data.Settings.ProjectCacheHours != 24 {
		t.Fatal(data.Settings)
	}
	if data.AppVersion != "v9.9.9" || len(data.Apps) != 1 {
		t.Fatal(data)
	}
	app := data.Apps[0]
	if app.Repo != "acme/tool" || !app.Pinned || !app.Tracking || app.Subscription == nil {
		t.Fatal(app)
	}
	if app.Subscription.Mode != string(ModeAll) || app.Subscription.Extension != "apk" || len(app.Subscription.Include) != 1 || app.Subscription.Include[0] != "arm64" {
		t.Fatal(app.Subscription)
	}
	foundCat := false
	for _, category := range data.Categories {
		if category.Name == "My Tools" {
			foundCat = true
		}
	}
	if !foundCat {
		t.Fatal("custom category missing")
	}
	raw, err := json.Marshal(data)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(raw), deviceDir) {
		t.Fatal(string(raw))
	}
	summary := data.Summary()
	if summary.Categories != len(data.Categories) || summary.Apps != 1 || summary.Subscriptions != 1 || !summary.HasSettings {
		t.Fatal(summary)
	}
}

func TestBackupParseNormalizesAndRejectsInvalid(t *testing.T) {
	src := Defaults()
	src.Directory = filepath.Join("C:", "Users", "someone", "Downloads")
	src.RestoreWorkspace = true
	src.Workspace = Workspace{Page: "apps", Order: "custom", Category: 7}
	src.ProjectCacheHours = 0
	valid := BackupData{
		Version:    BackupVersion,
		Settings:   src,
		Categories: []BackupCategory{{Name: "Tools", Icon: "", Color: ""}},
		Apps:       []BackupApp{{Repo: "Acme/Tool", Category: "tools", Pinned: true, Tracking: false}},
	}
	raw, err := json.Marshal(valid)
	if err != nil {
		t.Fatal(err)
	}
	parsed, err := ParseBackup(raw)
	if err != nil {
		t.Fatal(err)
	}
	if parsed.Settings.Directory != "" || parsed.Settings.RestoreWorkspace || parsed.Settings.Workspace != (Workspace{}) || parsed.Settings.ProjectCacheHours != DefaultProjectCacheHours {
		t.Fatal(parsed.Settings)
	}
	if len(parsed.Categories) != 1 || parsed.Categories[0].Icon != "folder" || parsed.Apps[0].Repo != "Acme/Tool" || parsed.Apps[0].Category != "Tools" {
		t.Fatal(parsed)
	}
	cases := map[string]BackupData{
		"version":        {Version: 2, Settings: src},
		"category":       {Version: BackupVersion, Settings: src, Categories: []BackupCategory{{Name: "Tools"}, {Name: "tools"}}},
		"unknown":        {Version: BackupVersion, Settings: src, Categories: []BackupCategory{{Name: "Tools"}}, Apps: []BackupApp{{Repo: "acme/tool", Category: "Missing"}}},
		"duplicate repo": {Version: BackupVersion, Settings: src, Apps: []BackupApp{{Repo: "acme/tool"}, {Repo: "ACME/Tool"}}},
		"repo url":       {Version: BackupVersion, Settings: src, Apps: []BackupApp{{Repo: "https://github.com/acme/tool/releases/tag/v1"}}},
		"mode":           {Version: BackupVersion, Settings: src, Apps: []BackupApp{{Repo: "acme/tool", Subscription: &BackupSubscription{Mode: "everything"}}}},
	}
	for name, bad := range cases {
		data, err := json.Marshal(bad)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := ParseBackup(data); err == nil {
			t.Fatalf("%s: expected error", name)
		}
	}
	if _, err := ParseBackup(nil); err == nil {
		t.Fatal("empty accepted")
	}
	if _, err := ParseBackup(make([]byte, maxBackupBytes+1)); err == nil {
		t.Fatal("oversized accepted")
	}
}

func TestApplyBackupMergeAndOverwrite(t *testing.T) {
	ctx := t.Context()
	a := backupTestApp(t)
	oldID := backupTestRepo(t, a, "acme/old")
	backup := BackupData{
		Version: BackupVersion,
		Settings: func() Preferences {
			p := Defaults()
			p.Language = languageEnglish
			p.ProjectCacheHours = 24
			return p
		}(),
		Categories: []BackupCategory{{Name: "Tools", Icon: "terminal", Color: "blue"}},
		Apps: []BackupApp{{
			Repo: "acme/newone", Category: "Tools", Pinned: true, Tracking: false,
			Subscription: &BackupSubscription{Enabled: true, Mode: string(ModeAll), Extension: "apk", Include: []string{"arm64"}},
		}},
	}
	result, err := a.ApplyBackup(ctx, backup, "merge")
	if err != nil {
		t.Fatal(err)
	}
	if result.Settings || result.AppsAdded != 1 || result.AppsSkipped != 0 || result.AppsFailed != 0 || result.Categories != 1 || result.Subscriptions != 1 {
		t.Fatal(result)
	}
	if a.Preferences().Language != languageChinese {
		t.Fatal("merge changed settings")
	}
	entries, err := a.Store.Library(ctx)
	if err != nil || len(entries) != 2 {
		t.Fatal(entries, err)
	}
	var newEntry store.Entry
	foundCategory := false
	for _, entry := range entries {
		if entry.ID == oldID {
			continue
		}
		newEntry = entry
	}
	categories, err := a.Library.Categories(ctx)
	if err != nil {
		t.Fatal(err)
	}
	for _, category := range categories {
		if category.Name == "Tools" && category.ID == newEntry.CategoryID {
			foundCategory = true
		}
	}
	if !foundCategory || !newEntry.Pinned || newEntry.Tracking {
		t.Fatal(newEntry, categories)
	}
	sub, err := a.Subscription(ctx, newEntry.ID, newEntry.RepositoryID)
	if err != nil {
		t.Fatal(err)
	}
	if !sub.Enabled || sub.Mode != ModeAll || len(sub.Rules()) != 1 || sub.Rules()[0].Extension != "apk" || len(sub.Rules()[0].Include) != 1 || sub.Rules()[0].Include[0] != "arm64" {
		t.Fatal(sub)
	}
	result, err = a.ApplyBackup(ctx, backup, "merge")
	if err != nil || result.AppsSkipped != 1 || result.AppsAdded != 0 || result.Categories != 0 {
		t.Fatal(result, err)
	}

	result, err = a.ApplyBackup(ctx, backup, "overwrite")
	if err != nil {
		t.Fatal(err)
	}
	if !result.Settings || result.AppsAdded != 1 || result.AppsSkipped != 0 || result.Categories != 1 || result.Subscriptions != 1 {
		t.Fatal(result)
	}
	if a.Preferences().Language != languageEnglish || a.Preferences().ProjectCacheHours != 24 {
		t.Fatal(a.Preferences())
	}
	entries, err = a.Store.Library(ctx)
	if err != nil || len(entries) != 1 || entries[0].Repo != "acme/newone" {
		t.Fatal(entries, err)
	}
	categories, err = a.Library.Categories(ctx)
	if err != nil || len(categories) != 1 || categories[0].Name != "Tools" {
		t.Fatal(categories, err)
	}
	if _, err := a.ApplyBackup(ctx, backup, "unknown"); err == nil {
		t.Fatal("invalid mode accepted")
	}
}
