package app

import (
	"testing"

	"github.com/lifei6671/github-downloader/internal/network"
)

func TestPreferencesLegacyCustomRelaysMergeIntoRouteList(t *testing.T) {
	p := Defaults()
	p.CustomRelays = []string{"https://mirror.example", "https://mirror.example", "https://gh-proxy.org"}
	p = p.withDefaults()
	if len(p.CustomRelays) != 1 || p.CustomRelays[0] != "https://mirror.example" {
		t.Fatalf("legacy custom relays not cleaned: %+v", p.CustomRelays)
	}
	last := p.Relays[len(p.Relays)-1]
	if len(p.Relays) != network.RelayCount+1 || last.ID != "custom:mirror.example" || !last.Enabled {
		t.Fatalf("legacy custom relay missing from ordered list: %+v", p.Relays)
	}
	if !p.valid() {
		t.Fatal("migrated preferences rejected")
	}
	q := Defaults()
	q.CustomRelays = []string{"https://mirror.example"}
	if q.valid() {
		t.Fatal("custom relay definition accepted without a route entry")
	}
	q.Relays = append(q.Relays, network.RelayChoice{ID: "custom:mirror.example", Enabled: true})
	if !q.valid() {
		t.Fatal("unified custom route rejected")
	}
}
