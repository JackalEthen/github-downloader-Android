package app

import (
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestStorageUsageAndClear(t *testing.T) {
	ctx := t.Context()
	dir := t.TempDir()
	a, err := Open(ctx, dir, true)
	if err != nil {
		t.Fatal(err)
	}
	defer a.Close()
	projectValue := strings.Repeat("p", 100)
	iconDBValue := strings.Repeat("i", 40)
	networkValue := strings.Repeat("n", 70)
	mustPut := func(key string, value any) {
		t.Helper()
		if err := a.Store.Put(ctx, key, value); err != nil {
			t.Fatal(err)
		}
	}
	mustPut("release/example/tool", projectValue)
	mustPut("readme/example/tool/zh", "readme")
	mustPut("library_icon/example", iconDBValue)
	mustPut("network.local_preference.v1", networkValue)
	mustPut("release_keep", "keep")
	iconDir := filepath.Join(dir, "icons")
	if err := os.MkdirAll(iconDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(iconDir, "one.png"), []byte("icon-bytes"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(a.LogDirectory(), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(a.LogDirectory(), "app.log"), []byte("log-bytes"), 0o644); err != nil {
		t.Fatal(err)
	}
	usage, err := a.StorageUsage(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if usage.Project < int64(len(projectValue)) || usage.Icons < int64(len(iconDBValue)+len("icon-bytes")) ||
		usage.Network < int64(len(networkValue)) || usage.Logs != int64(len("log-bytes")) || usage.Total != usage.Project+usage.Network+usage.Icons+usage.Logs {
		t.Fatal(usage)
	}
	cleared, err := a.ClearStorage(ctx, []string{"project"})
	if err != nil {
		t.Fatal(err)
	}
	if cleared.Project != 0 || cleared.Network == 0 || cleared.Icons == 0 || cleared.Logs == 0 {
		t.Fatal(cleared)
	}
	for _, key := range []string{"release/example/tool", "readme/example/tool/zh"} {
		var value string
		if err := a.Store.Get(ctx, key, &value); !errors.Is(err, sql.ErrNoRows) {
			t.Fatalf("%s still present: %v", key, err)
		}
	}
	var keep string
	if err := a.Store.Get(ctx, "release_keep", &keep); err != nil || keep != "keep" {
		t.Fatal(keep, err)
	}
	cleared, err = a.ClearStorage(ctx, []string{"icons"})
	if err != nil {
		t.Fatal(err)
	}
	if cleared.Icons != 0 || cleared.Logs == 0 {
		t.Fatal(cleared)
	}
	if _, err := os.Stat(filepath.Join(iconDir, "one.png")); !errors.Is(err, os.ErrNotExist) {
		t.Fatal(err)
	}
	var leftover string
	if err := a.Store.Get(ctx, "library_icon/example", &leftover); !errors.Is(err, sql.ErrNoRows) {
		t.Fatal(err)
	}
	cleared, err = a.ClearStorage(ctx, []string{"logs"})
	if err != nil {
		t.Fatal(err)
	}
	if cleared.Logs != 0 {
		t.Fatal(cleared)
	}
	if _, err := os.Stat(filepath.Join(a.LogDirectory(), "app.log")); !errors.Is(err, os.ErrNotExist) {
		t.Fatal(err)
	}
	cleared, err = a.ClearStorage(ctx, []string{"network"})
	if err != nil {
		t.Fatal(err)
	}
	if cleared.Network != 0 || cleared.Total != 0 {
		t.Fatal(cleared)
	}
	if err := a.Store.Get(ctx, "network.local_preference.v1", &leftover); !errors.Is(err, sql.ErrNoRows) {
		t.Fatal(err)
	}
	if err := a.Store.Get(ctx, "release_keep", &keep); err != nil || keep != "keep" {
		t.Fatal(keep, err)
	}
	if _, err := a.ClearStorage(ctx, []string{"invalid"}); err == nil {
		t.Fatal("invalid group accepted")
	}
}
