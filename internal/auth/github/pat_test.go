package github

import (
	"errors"
	"path/filepath"
	"strings"
	"testing"

	"github.com/lifei6671/github-downloader/internal/store"
)

func patService(t *testing.T) (*Service, *memoryVault, *mockAPI) {
	t.Helper()
	db, err := store.Open(filepath.Join(t.TempDir(), "pat.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	v := &memoryVault{data: map[string]Pair{}}
	n := &mockAPI{}
	// No OAuth App configured: a PAT must still work on its own.
	s := newService(t.Context(), Config{}, db, v, n)
	return s, v, n
}

func TestPATWithoutOAuthConfig(t *testing.T) {
	s, v, n := patService(t)
	defer s.Close()
	token := strings.Repeat("a", 40)
	if err := s.ConnectToken(t.Context(), token); err != nil {
		t.Fatal(err)
	}
	snap := s.Snapshot()
	if snap.Status != Connected || !snap.Token || !snap.Active || snap.Login == "" {
		t.Fatalf("unexpected snapshot after PAT login: %+v", snap)
	}
	res, err := s.Get(t.Context(), snap.Generation, "https://api.github.com/rate_limit")
	if err != nil || res.StatusCode != 200 {
		t.Fatalf("PAT request failed: %v %v", err, res)
	}
	res.Body.Close()
	if len(v.data) != 1 {
		t.Fatalf("expected one stored credential, got %d", len(v.data))
	}
	for _, p := range v.data {
		if p.Refresh != "" || p.Access != token {
			t.Fatalf("stored pair is not token-only: %+v", p)
		}
	}

	restarted := newService(t.Context(), Config{}, s.db, v, n)
	defer restarted.Close()
	if snap := restarted.Snapshot(); snap.Status != Connected || !snap.Token {
		t.Fatalf("PAT did not restore: %+v", snap)
	}
}

func TestPATRejectedTokenRequiresReconnect(t *testing.T) {
	s, _, n := patService(t)
	defer s.Close()
	if err := s.ConnectToken(t.Context(), strings.Repeat("b", 40)); err != nil {
		t.Fatal(err)
	}
	gen := s.Snapshot().Generation
	n.status = 401
	if _, err := s.Get(t.Context(), gen, "https://api.github.com/rate_limit"); !errors.Is(err, ErrReconnect) {
		t.Fatalf("want ErrReconnect, got %v", err)
	}
	snap := s.Snapshot()
	if snap.Status != ReauthRequired || snap.Active || snap.Token {
		t.Fatalf("rejected PAT should require reauth: %+v", snap)
	}
}
