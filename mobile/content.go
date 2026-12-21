package mobile

import (
	"context"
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

func browserOpen(ctx context.Context, args string) error {
	var input openURLArgs
	if err := decodeArgs(args, &input); err != nil {
		return err
	}
	parsed, err := url.Parse(strings.TrimSpace(input.URL))
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" {
		return errors.New("unsupported URL")
	}
	return openBrowser(parsed.String())
}

type readmeArgs struct {
	Owner string `json:"owner"`
	Repo  string `json:"repo"`
}

type readmeView struct {
	Owner   string `json:"owner"`
	Repo    string `json:"repo"`
	Content string `json:"content"`
}

const maxReadmeBytes = 2 << 20

func readmeGet(a *app.App, ctx context.Context, args string) (readmeView, error) {
	var input readmeArgs
	if err := decodeArgs(args, &input); err != nil {
		return readmeView{}, err
	}
	q, err := github.Parse(strings.TrimSpace(input.Owner) + "/" + strings.TrimSpace(input.Repo))
	if err != nil {
		return readmeView{}, err
	}
	requestCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	endpoint := fmt.Sprintf("https://api.github.com/repos/%s/%s/readme", q.Owner, q.Repo)
	req, err := http.NewRequestWithContext(requestCtx, http.MethodGet, endpoint, nil)
	if err != nil {
		return readmeView{}, err
	}
	req.Header.Set("Accept", "application/vnd.github.raw+json")
	res, err := a.GitHub.HTTP.Do(req)
	if err != nil {
		return readmeView{}, err
	}
	defer res.Body.Close()
	if err := network.CheckStatus(res); err != nil {
		return readmeView{}, err
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxReadmeBytes+1))
	if err != nil {
		return readmeView{}, err
	}
	if len(data) > maxReadmeBytes {
		return readmeView{}, errors.New("README is too large")
	}
	return readmeView{Owner: q.Owner, Repo: q.Repo, Content: string(data)}, nil
}
