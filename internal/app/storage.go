package app

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
)

type StorageUsage struct {
	Project int64 `json:"project"`
	Network int64 `json:"network"`
	Icons   int64 `json:"icons"`
	Logs    int64 `json:"logs"`
	Total   int64 `json:"total"`
}

func (a *App) StorageUsage(ctx context.Context) (StorageUsage, error) {
	sizes, err := a.Store.SettingSizes(ctx)
	if err != nil {
		return StorageUsage{}, err
	}
	var usage StorageUsage
	for key, size := range sizes {
		switch {
		case projectSettingKey(key):
			usage.Project += size
		case networkSettingKey(key):
			usage.Network += size
		case strings.HasPrefix(key, "library_icon/"):
			usage.Icons += size
		}
	}
	icons, err := directorySize(filepath.Join(a.dataDir, "icons"))
	if err != nil {
		return StorageUsage{}, err
	}
	logs, err := directorySize(a.LogDirectory())
	if err != nil {
		return StorageUsage{}, err
	}
	usage.Icons += icons
	usage.Logs = logs
	usage.Total = usage.Project + usage.Network + usage.Icons + usage.Logs
	return usage, nil
}

func (a *App) ClearStorage(ctx context.Context, groups []string) (StorageUsage, error) {
	sizes, err := a.Store.SettingSizes(ctx)
	if err != nil {
		return StorageUsage{}, err
	}
	var keys []string
	for _, group := range groups {
		switch group {
		case "project":
			for key := range sizes {
				if projectSettingKey(key) {
					keys = append(keys, key)
				}
			}
		case "network":
			for key := range sizes {
				if networkSettingKey(key) {
					keys = append(keys, key)
				}
			}
		case "icons":
			for key := range sizes {
				if strings.HasPrefix(key, "library_icon/") {
					keys = append(keys, key)
				}
			}
		case "logs":
		default:
			return StorageUsage{}, errors.New("invalid storage group")
		}
	}
	if len(keys) > 0 {
		if err := a.Store.DeleteSettings(ctx, keys); err != nil {
			return StorageUsage{}, err
		}
	}
	for _, group := range groups {
		switch group {
		case "network":
			if err := a.Hosts.ClearCache(ctx); err != nil {
				return StorageUsage{}, err
			}
			if err := a.Hosts.ClearOverrides(ctx); err != nil {
				return StorageUsage{}, err
			}
			if err := a.Network.ClearLocal(ctx, emptyString); err != nil {
				return StorageUsage{}, err
			}
		case "icons":
			if err := clearDirectoryFiles(filepath.Join(a.dataDir, "icons")); err != nil {
				return StorageUsage{}, err
			}
		case "logs":
			if err := a.ClearLogs(); err != nil {
				return StorageUsage{}, err
			}
		}
	}
	if len(groups) > 0 {
		// The in-memory resets above rewrite small empty records; remove them too.
		sizes, err = a.Store.SettingSizes(ctx)
		if err != nil {
			return StorageUsage{}, err
		}
		var leftover []string
		for _, group := range groups {
			for key := range sizes {
				if group == "project" && projectSettingKey(key) || group == "network" && networkSettingKey(key) || group == "icons" && strings.HasPrefix(key, "library_icon/") {
					leftover = append(leftover, key)
				}
			}
		}
		if err := a.Store.DeleteSettings(ctx, leftover); err != nil {
			return StorageUsage{}, err
		}
	}
	return a.StorageUsage(ctx)
}

func projectSettingKey(key string) bool {
	for _, prefix := range []string{"release/", "release-page/", "release-preview-refresh/", "repository/", "repository_metadata/", "release_repository/", "readme/"} {
		if strings.HasPrefix(key, prefix) {
			return true
		}
	}
	return false
}

func networkSettingKey(key string) bool {
	return key == "hosts" || key == "candidate_overrides" || key == "network_request_budget" ||
		key == "network.diagnostics.last.v1" || key == "desktop_update_feed" || strings.HasPrefix(key, "network.")
}

func directorySize(dir string) (int64, error) {
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return 0, nil
	}
	if err != nil {
		return 0, err
	}
	var total int64
	for _, entry := range entries {
		if !entry.Type().IsRegular() {
			continue
		}
		info, err := entry.Info()
		if err != nil {
			if errors.Is(err, os.ErrNotExist) {
				continue
			}
			return 0, err
		}
		total += info.Size()
	}
	return total, nil
}

func clearDirectoryFiles(dir string) error {
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	for _, entry := range entries {
		if !entry.Type().IsRegular() {
			continue
		}
		if err := os.Remove(filepath.Join(dir, entry.Name())); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
	}
	return nil
}
