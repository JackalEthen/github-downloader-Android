package mobile

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path"
	"strings"
	"time"

	"github.com/lifei6671/github-downloader/internal/app"
)

const (
	backupSettingsKey   = "backup_webdav"
	backupVaultService  = "backup"
	backupVaultKey      = "webdav_password"
	defaultWebdavPath   = "/github-downloader/backup.json"
	maxBackupFileBytes  = 5 << 20
	webdavTimeout       = 30 * time.Second
	webdavMaxPathLength = 512
)

var (
	errWebDAVNotConfigured = errors.New("webdav_not_configured")
	errWebDAVAuthFailed    = errors.New("webdav_auth_failed")
	errWebDAVMissing       = errors.New("webdav_backup_missing")
)

type backupExportView struct {
	Filename string `json:"filename"`
	Content  string `json:"content"`
}

type backupPreviewArgs struct {
	Data string `json:"data"`
}

type backupApplyArgs struct {
	Data string `json:"data"`
	Mode string `json:"mode"`
}

type webdavConfig struct {
	URL      string `json:"url"`
	Username string `json:"username"`
	Path     string `json:"path"`
}

type webdavInput struct {
	URL      string `json:"url"`
	Username string `json:"username"`
	Password string `json:"password"`
	Path     string `json:"path"`
}

type webdavView struct {
	URL         string `json:"url"`
	Username    string `json:"username"`
	Path        string `json:"path"`
	PasswordSet bool   `json:"password_set"`
}

type webdavUploadView struct {
	Path string `json:"path"`
	Size int    `json:"size"`
}

type webdavDownloadView struct {
	Data string `json:"data"`
	Size int    `json:"size"`
}

func platformVault() Platform {
	platformMu.RLock()
	defer platformMu.RUnlock()
	return platform
}

func webdavPassword() string {
	p := platformVault()
	if p == nil {
		return ""
	}
	value, err := p.VaultGet(backupVaultService, backupVaultKey)
	if err != nil {
		return ""
	}
	return value
}

func backupExport(a *app.App, ctx context.Context, version string) (backupExportView, error) {
	data, err := a.ExportBackup(ctx, version)
	if err != nil {
		return backupExportView{}, err
	}
	encoded, err := json.MarshalIndent(data, "", "  ")
	if err != nil {
		return backupExportView{}, err
	}
	name := "github-downloader-backup-" + time.Now().UTC().Format("20060102-150405") + ".json"
	return backupExportView{Filename: name, Content: string(encoded)}, nil
}

func backupPreview(args string) (app.BackupSummary, error) {
	var input backupPreviewArgs
	if err := decodeArgs(args, &input); err != nil {
		return app.BackupSummary{}, err
	}
	data, err := app.ParseBackup([]byte(input.Data))
	if err != nil {
		return app.BackupSummary{}, err
	}
	return data.Summary(), nil
}

func backupApply(a *app.App, ctx context.Context, args string) (app.BackupResult, error) {
	var input backupApplyArgs
	if err := decodeArgs(args, &input); err != nil {
		return app.BackupResult{}, err
	}
	data, err := app.ParseBackup([]byte(input.Data))
	if err != nil {
		return app.BackupResult{}, err
	}
	return a.ApplyBackup(ctx, data, input.Mode)
}

func loadWebdavConfig(a *app.App, ctx context.Context) (webdavConfig, error) {
	cfg := webdavConfig{Path: defaultWebdavPath}
	err := a.Store.Get(ctx, backupSettingsKey, &cfg)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return webdavConfig{}, err
	}
	if strings.TrimSpace(cfg.Path) == "" {
		cfg.Path = defaultWebdavPath
	}
	return cfg, nil
}

func webdavViewOf(cfg webdavConfig) webdavView {
	return webdavView{URL: cfg.URL, Username: cfg.Username, Path: cfg.Path, PasswordSet: webdavPassword() != ""}
}

func webdavGet(a *app.App, ctx context.Context) (webdavView, error) {
	cfg, err := loadWebdavConfig(a, ctx)
	if err != nil {
		return webdavView{}, err
	}
	return webdavViewOf(cfg), nil
}

func normalizeWebdavConfig(input webdavInput) (webdavConfig, error) {
	rawURL := strings.TrimSpace(input.URL)
	rawPath := strings.TrimSpace(input.Path)
	cfg := webdavConfig{URL: rawURL, Username: strings.TrimSpace(input.Username), Path: rawPath}
	if _, err := validateWebdavBase(cfg.URL); err != nil {
		return webdavConfig{}, err
	}
	cleanPath, err := normalizeWebdavPath(cfg.Path)
	if err != nil {
		return webdavConfig{}, err
	}
	cfg.Path = cleanPath
	return cfg, nil
}

func validateWebdavBase(raw string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return nil, errors.New("invalid WebDAV URL: HTTPS origin required")
	}
	if strings.ContainsAny(u.Host, "\r\n\x00 ") {
		return nil, errors.New("invalid WebDAV URL")
	}
	return u, nil
}

func normalizeWebdavPath(raw string) (string, error) {
	value := strings.TrimSpace(raw)
	if value == "" || strings.ContainsAny(value, "\r\n\x00") || len(value) > webdavMaxPathLength {
		return "", errors.New("invalid WebDAV path")
	}
	if !strings.HasPrefix(value, "/") {
		value = "/" + value
	}
	for _, segment := range strings.Split(value, "/") {
		if segment == ".." {
			return "", errors.New("invalid WebDAV path")
		}
	}
	cleaned := path.Clean(value)
	if cleaned == "/" || cleaned == "." || strings.HasSuffix(value, "/") {
		return "", errors.New("invalid WebDAV path: file path required")
	}
	return cleaned, nil
}

func webdavURL(cfg webdavConfig, remotePath string) (string, error) {
	base, err := validateWebdavBase(cfg.URL)
	if err != nil {
		return "", err
	}
	target := *base
	target.Path = strings.TrimRight(base.Path, "/") + remotePath
	target.RawPath = ""
	target.RawQuery = ""
	target.Fragment = ""
	return target.String(), nil
}

func webdavClient() *http.Client {
	return &http.Client{
		Timeout: webdavTimeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 3 {
				return errors.New("too many WebDAV redirects")
			}
			if req.URL.Scheme != "https" || req.URL.Host != via[0].URL.Host {
				return errors.New("WebDAV redirect refused")
			}
			return nil
		},
	}
}

func webdavRequest(ctx context.Context, method, target string, body io.Reader, cfg webdavConfig, password string) (*http.Request, error) {
	req, err := http.NewRequestWithContext(ctx, method, target, body)
	if err != nil {
		return nil, err
	}
	if cfg.Username != "" || password != "" {
		req.SetBasicAuth(cfg.Username, password)
	}
	return req, nil
}

func webdavStatusError(res *http.Response) error {
	switch res.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		return errWebDAVAuthFailed
	case http.StatusNotFound:
		return errWebDAVMissing
	default:
		return fmt.Errorf("webdav_http_%d", res.StatusCode)
	}
}

func webdavResolve(a *app.App, ctx context.Context, input webdavInput) (webdavConfig, string, error) {
	saved, err := loadWebdavConfig(a, ctx)
	if err != nil {
		return webdavConfig{}, "", err
	}
	cfg := saved
	password := input.Password
	if strings.TrimSpace(input.URL) != "" {
		cfg, err = normalizeWebdavConfig(input)
		if err != nil {
			return webdavConfig{}, "", err
		}
	}
	if strings.TrimSpace(cfg.URL) == "" {
		return webdavConfig{}, "", errWebDAVNotConfigured
	}
	if _, err := validateWebdavBase(cfg.URL); err != nil {
		return webdavConfig{}, "", err
	}
	cleanPath, err := normalizeWebdavPath(cfg.Path)
	if err != nil {
		return webdavConfig{}, "", err
	}
	cfg.Path = cleanPath
	if password == "" {
		password = webdavPassword()
	}
	return cfg, password, nil
}

func webdavSave(a *app.App, ctx context.Context, args string) (webdavView, error) {
	var input webdavInput
	if err := decodeArgs(args, &input); err != nil {
		return webdavView{}, err
	}
	cfg, err := normalizeWebdavConfig(input)
	if err != nil {
		return webdavView{}, err
	}
	if err := a.Store.Put(ctx, backupSettingsKey, cfg); err != nil {
		return webdavView{}, err
	}
	if input.Password != "" {
		p := platformVault()
		if p == nil {
			return webdavView{}, errors.New("keystore_write_failed")
		}
		if err := p.VaultSet(backupVaultService, backupVaultKey, input.Password); err != nil {
			return webdavView{}, errors.New("keystore_write_failed")
		}
	}
	return webdavViewOf(cfg), nil
}

func webdavTest(a *app.App, ctx context.Context, args string) (bool, error) {
	var input webdavInput
	if err := decodeArgs(args, &input); err != nil {
		return false, err
	}
	cfg, password, err := webdavResolve(a, ctx, input)
	if err != nil {
		return false, err
	}
	requestCtx, cancel := context.WithTimeout(ctx, webdavTimeout)
	defer cancel()
	target, err := webdavURL(cfg, "")
	if err != nil {
		return false, err
	}
	client := webdavClient()
	check := func(method string, header map[string]string) (int, error) {
		req, err := webdavRequest(requestCtx, method, target, nil, cfg, password)
		if err != nil {
			return 0, err
		}
		for key, value := range header {
			req.Header.Set(key, value)
		}
		res, err := client.Do(req)
		if err != nil {
			return 0, err
		}
		defer res.Body.Close()
		_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
		if res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden {
			return res.StatusCode, errWebDAVAuthFailed
		}
		return res.StatusCode, nil
	}
	status, err := check(http.MethodOptions, nil)
	if err == nil && status >= 200 && status < 300 {
		return true, nil
	}
	if err != nil && !errors.Is(err, errWebDAVAuthFailed) {
		return false, err
	}
	if err != nil {
		return false, err
	}
	if status != http.StatusMethodNotAllowed && status != http.StatusNotImplemented {
		return false, fmt.Errorf("webdav_http_%d", status)
	}
	status, err = check("PROPFIND", map[string]string{"Depth": "0"})
	if err != nil {
		return false, err
	}
	if status >= 200 && status < 300 {
		return true, nil
	}
	return false, fmt.Errorf("webdav_http_%d", status)
}

func webdavMkdirs(ctx context.Context, client *http.Client, cfg webdavConfig, password string) error {
	dir := path.Dir(cfg.Path)
	if dir == "." || dir == "/" {
		return nil
	}
	segments := strings.Split(strings.Trim(dir, "/"), "/")
	current := ""
	for _, segment := range segments {
		current += "/" + segment
		target, err := webdavURL(cfg, current)
		if err != nil {
			return err
		}
		req, err := webdavRequest(ctx, "MKCOL", target, nil, cfg, password)
		if err != nil {
			return err
		}
		res, err := client.Do(req)
		if err != nil {
			return err
		}
		_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
		closeErr := res.Body.Close()
		if res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden {
			return errWebDAVAuthFailed
		}
		if closeErr != nil {
			return closeErr
		}
	}
	return nil
}

func webdavPut(a *app.App, ctx context.Context, data []byte) (webdavUploadView, error) {
	cfg, password, err := webdavResolve(a, ctx, webdavInput{})
	if err != nil {
		return webdavUploadView{}, err
	}
	if len(data) > maxBackupFileBytes {
		return webdavUploadView{}, errors.New("backup_too_large")
	}
	requestCtx, cancel := context.WithTimeout(ctx, webdavTimeout)
	defer cancel()
	target, err := webdavURL(cfg, cfg.Path)
	if err != nil {
		return webdavUploadView{}, err
	}
	client := webdavClient()
	if err := webdavMkdirs(requestCtx, client, cfg, password); err != nil {
		return webdavUploadView{}, err
	}
	req, err := webdavRequest(requestCtx, http.MethodPut, target, bytes.NewReader(data), cfg, password)
	if err != nil {
		return webdavUploadView{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	res, err := client.Do(req)
	if err != nil {
		return webdavUploadView{}, err
	}
	defer res.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
	if res.StatusCode == http.StatusNotFound {
		return webdavUploadView{}, fmt.Errorf("webdav_http_%d", res.StatusCode)
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return webdavUploadView{}, webdavStatusError(res)
	}
	return webdavUploadView{Path: cfg.Path, Size: len(data)}, nil
}

func backupWebdavUpload(a *app.App, ctx context.Context, version string) (webdavUploadView, error) {
	exported, err := backupExport(a, ctx, version)
	if err != nil {
		return webdavUploadView{}, err
	}
	return webdavPut(a, ctx, []byte(exported.Content))
}

func backupWebdavDownload(a *app.App, ctx context.Context) (webdavDownloadView, error) {
	cfg, password, err := webdavResolve(a, ctx, webdavInput{})
	if err != nil {
		return webdavDownloadView{}, err
	}
	requestCtx, cancel := context.WithTimeout(ctx, webdavTimeout)
	defer cancel()
	target, err := webdavURL(cfg, cfg.Path)
	if err != nil {
		return webdavDownloadView{}, err
	}
	req, err := webdavRequest(requestCtx, http.MethodGet, target, nil, cfg, password)
	if err != nil {
		return webdavDownloadView{}, err
	}
	res, err := webdavClient().Do(req)
	if err != nil {
		return webdavDownloadView{}, err
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return webdavDownloadView{}, webdavStatusError(res)
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxBackupFileBytes+1))
	if err != nil {
		return webdavDownloadView{}, err
	}
	if len(data) > maxBackupFileBytes {
		return webdavDownloadView{}, errors.New("backup_too_large")
	}
	return webdavDownloadView{Data: string(data), Size: len(data)}, nil
}
