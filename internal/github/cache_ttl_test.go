package github

import (
	"testing"
	"time"
)

func TestPreviewFreshUsesConfigurableCacheTTL(t *testing.T) {
	ctx := t.Context()
	at := time.Now().Add(-90 * time.Minute)
	c := Client{CacheTTL: func() time.Duration { return 2 * time.Hour }}
	if !c.PreviewFresh(ctx, "acme", "tool", at) {
		t.Fatal("expected fresh with two hour TTL")
	}
	c.CacheTTL = func() time.Duration { return time.Hour }
	if c.PreviewFresh(ctx, "acme", "tool", at) {
		t.Fatal("expected stale with one hour TTL")
	}
	if !c.PreviewFreshWithin(ctx, "acme", "tool", at, 2*time.Hour) {
		t.Fatal("expected fresh with explicit TTL")
	}
	if c.PreviewFreshWithin(ctx, "acme", "tool", time.Now(), 0) {
		t.Fatal("expected stale with zero TTL")
	}
}
