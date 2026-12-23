package mobile

import (
	"context"
	"testing"
	"time"

	"github.com/lifei6671/github-downloader/internal/app"
)

func TestAutoUpdateDue(t *testing.T) {
	ctx := context.Background()
	a, err := app.Open(ctx, t.TempDir(), true)
	if err != nil {
		t.Fatal(err)
	}
	defer a.Close()
	now := time.Unix(1_700_000_000, 0).UTC()
	if !autoUpdateDue(a, ctx, now) {
		t.Fatal("first check should be due")
	}
	if err := a.Store.Put(ctx, autoUpdateCheckedKey, now.Unix()); err != nil {
		t.Fatal(err)
	}
	if autoUpdateDue(a, ctx, now.Add(autoUpdatePeriod-time.Second)) {
		t.Fatal("check should be throttled before 24 hours")
	}
	if !autoUpdateDue(a, ctx, now.Add(autoUpdatePeriod)) {
		t.Fatal("check should be due after 24 hours")
	}
	if !autoUpdateDue(a, ctx, now.Add(-time.Second)) {
		t.Fatal("clock rollback should allow a check")
	}
}
