package mobile

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/lifei6671/github-downloader/internal/app"
	"github.com/lifei6671/github-downloader/internal/github"
	"github.com/lifei6671/github-downloader/internal/network"
)

type releasesListArgs struct {
	Owner string `json:"owner"`
	Repo  string `json:"repo"`
	Page  int    `json:"page"`
}

type releasesListView struct {
	Owner string        `json:"owner"`
	Repo  string        `json:"repo"`
	Page  int           `json:"page"`
	More  bool          `json:"more"`
	Items []releaseView `json:"items"`
}

func releasesList(a *app.App, ctx context.Context, args string) (releasesListView, error) {
	var input releasesListArgs
	if err := decodeArgs(args, &input); err != nil {
		return releasesListView{}, err
	}
	q, err := github.Parse(strings.TrimSpace(input.Owner) + "/" + strings.TrimSpace(input.Repo))
	if err != nil {
		return releasesListView{}, err
	}
	page := input.Page
	if page < 1 {
		page = 1
	}
	list, err := a.GitHub.MenuReleases(ctx, q.Owner, q.Repo, page, github.ReleasesPageSize)
	if err != nil {
		return releasesListView{}, err
	}
	view := releasesListView{Owner: q.Owner, Repo: q.Repo, Page: page, More: list.More, Items: make([]releaseView, 0, len(list.Items))}
	for _, release := range list.Items {
		view.Items = append(view.Items, toReleaseView(release))
	}
	return view, nil
}

type openURLArgs struct {
	URL string `json:"url"`
}

const browserReachTimeout = 4 * time.Second

func browserOpen(a *app.App, ctx context.Context, args string) error {
	var input openURLArgs
	if err := decodeArgs(args, &input); err != nil {
		return err
	}
	parsed, err := url.Parse(strings.TrimSpace(input.URL))
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" {
		return errors.New("unsupported URL")
	}
	target := parsed.String()
	if !browserTargetReachable(a, ctx, parsed) && isGitHubWebURL(parsed) {
		for _, raw := range a.Preferences().CustomMirrors {
			mirror := strings.TrimRight(strings.TrimSpace(raw), "/")
			if network.ValidMirror(mirror) {
				target = mirror + "/" + target
				break
			}
		}
	}
	return openBrowser(target)
}

func isGitHubWebURL(u *url.URL) bool {
	host := strings.ToLower(u.Hostname())
	return host == "github.com" || host == "www.github.com"
}

func browserTargetReachable(a *app.App, ctx context.Context, target *url.URL) bool {
	checkCtx, cancel := context.WithTimeout(ctx, browserReachTimeout)
	defer cancel()
	if isGitHubWebURL(target) && a != nil && a.Network != nil {
		check := a.Network.CheckEndpoint(checkCtx, "github.com")
		return check.Error == "" && check.Status >= 200 && check.Status < 500
	}
	req, err := http.NewRequestWithContext(checkCtx, http.MethodHead, target.String(), nil)
	if err != nil {
		return false
	}
	client := &http.Client{Timeout: browserReachTimeout, CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}
	res, err := client.Do(req)
	if err != nil {
		return false
	}
	_ = res.Body.Close()
	return res.StatusCode < http.StatusInternalServerError
}

type readmeArgs struct {
	Owner    string `json:"owner"`
	Repo     string `json:"repo"`
	Refresh  bool   `json:"refresh"`
	Language string `json:"language"`
}

type readmeView struct {
	Owner   string `json:"owner"`
	Repo    string `json:"repo"`
	Content string `json:"content"`
	Path    string `json:"path,omitempty"`
}

type readmeCache struct {
	Owner     string    `json:"owner"`
	Repo      string    `json:"repo"`
	Language  string    `json:"language"`
	Path      string    `json:"path"`
	Content   string    `json:"content"`
	FetchedAt time.Time `json:"fetched_at"`
}

const maxReadmeBytes = 2 << 20

func readmeLanguage(value string) string {
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(value)), "en") {
		return "en"
	}
	return "zh"
}

func readmeCacheKey(owner, repo, lang string) string {
	return "readme/v2/" + strings.ToLower(owner) + "/" + strings.ToLower(repo) + "/" + lang
}

func readmeGet(a *app.App, ctx context.Context, args string) (readmeView, error) {
	var input readmeArgs
	if err := decodeArgs(args, &input); err != nil {
		return readmeView{}, err
	}
	q, err := github.Parse(strings.TrimSpace(input.Owner) + "/" + strings.TrimSpace(input.Repo))
	if err != nil {
		return readmeView{}, err
	}
	lang := readmeLanguage(input.Language)
	key := readmeCacheKey(q.Owner, q.Repo, lang)
	var cached readmeCache
	cacheErr := a.Store.Get(ctx, key, &cached)
	cachedOK := cacheErr == nil
	if cachedOK && !input.Refresh && a.GitHub.PreviewFresh(ctx, q.Owner, q.Repo, cached.FetchedAt) {
		return readmeView{Owner: q.Owner, Repo: q.Repo, Content: cached.Content, Path: cached.Path}, nil
	}
	requestCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	path, content, err := fetchReadme(requestCtx, a, q, lang)
	if err != nil {
		if cachedOK && cached.Content != "" {
			return readmeView{Owner: q.Owner, Repo: q.Repo, Content: cached.Content, Path: cached.Path}, nil
		}
		return readmeView{}, err
	}
	entry := readmeCache{Owner: q.Owner, Repo: q.Repo, Language: lang, Path: path, Content: content, FetchedAt: time.Now()}
	if err := a.Store.Put(ctx, key, entry); err != nil {
		return readmeView{}, err
	}
	return readmeView{Owner: q.Owner, Repo: q.Repo, Content: content, Path: path}, nil
}

func fetchReadme(ctx context.Context, a *app.App, q github.Query, lang string) (string, string, error) {
	path := ""
	if entries, err := readmeRootEntries(ctx, a, q); err == nil {
		path = pickReadme(entries, lang)
	}
	if path != "" {
		content, err := readmeContents(ctx, a, q, path)
		if err == nil {
			return path, content, nil
		}
	}
	content, err := readmeDefault(ctx, a, q)
	if err != nil {
		return "", "", err
	}
	return "README", content, nil
}

func readmeRootEntries(ctx context.Context, a *app.App, q github.Query) ([]string, error) {
	endpoint := fmt.Sprintf("https://api.github.com/repos/%s/%s/contents/", q.Owner, q.Repo)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	res, err := a.GitHub.HTTP.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if err := network.CheckStatus(res); err != nil {
		return nil, err
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxReadmeBytes+1))
	if err != nil {
		return nil, err
	}
	if len(data) > maxReadmeBytes {
		return nil, errors.New("README directory listing is too large")
	}
	var rows []struct {
		Name string `json:"name"`
		Type string `json:"type"`
	}
	if err := json.Unmarshal(data, &rows); err != nil {
		return nil, err
	}
	var names []string
	for _, row := range rows {
		if row.Type == "file" && row.Name != "" {
			names = append(names, row.Name)
		}
	}
	return names, nil
}

func readmeLanguageTag(name string) string {
	lower := strings.ToLower(strings.TrimSpace(name))
	ext := ""
	for _, candidate := range []string{".markdown", ".md", ".txt"} {
		if strings.HasSuffix(lower, candidate) {
			ext = candidate
			break
		}
	}
	base := strings.TrimSuffix(lower, ext)
	if ext == "" || !strings.HasPrefix(base, "readme") {
		return ""
	}
	rest := strings.TrimLeft(strings.TrimPrefix(base, "readme"), "._- ")
	if rest == "" {
		return "default"
	}
	compact := strings.NewReplacer("-", "", "_", "", ".", "", " ", "").Replace(rest)
	switch {
	case strings.HasPrefix(compact, "zh"), strings.HasPrefix(compact, "cn"),
		strings.HasPrefix(compact, "hans"), strings.HasPrefix(compact, "chs"),
		strings.HasPrefix(compact, "chinese"):
		return "zh"
	case strings.HasPrefix(compact, "en"), strings.HasPrefix(compact, "eng"),
		strings.HasPrefix(compact, "english"):
		return "en"
	}
	return ""
}

func pickReadme(names []string, lang string) string {
	best := ""
	byLower := make(map[string]string, len(names))
	for _, name := range names {
		byLower[strings.ToLower(name)] = name
		if readmeLanguageTag(name) == lang && (best == "" || len(name) < len(best)) {
			best = name
		}
	}
	if best != "" {
		return best
	}
	for _, candidate := range []string{"README.md", "README.markdown", "README.txt"} {
		if actual, ok := byLower[strings.ToLower(candidate)]; ok {
			return actual
		}
	}
	return ""
}

func readmeContents(ctx context.Context, a *app.App, q github.Query, path string) (string, error) {
	endpoint := fmt.Sprintf("https://api.github.com/repos/%s/%s/contents/%s", q.Owner, q.Repo, url.PathEscape(path))
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Accept", "application/vnd.github.raw+json")
	return readmeResponse(req, a)
}

func readmeDefault(ctx context.Context, a *app.App, q github.Query) (string, error) {
	endpoint := fmt.Sprintf("https://api.github.com/repos/%s/%s/readme", q.Owner, q.Repo)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Accept", "application/vnd.github.raw+json")
	return readmeResponse(req, a)
}

func readmeResponse(req *http.Request, a *app.App) (string, error) {
	res, err := a.GitHub.HTTP.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if err := network.CheckStatus(res); err != nil {
		return "", err
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxReadmeBytes+1))
	if err != nil {
		return "", err
	}
	if len(data) > maxReadmeBytes {
		return "", errors.New("README is too large")
	}
	return string(data), nil
}
