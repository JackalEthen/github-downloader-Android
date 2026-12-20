package network

import (
	"net/url"
	"testing"
)

func TestParseCustomRelay(t *testing.T) {
	good := []string{"https://mirror.example", "https://mirror.example/", "HTTPS://Mirror.Example/"}
	for _, raw := range good {
		source, err := parseCustomRelay(raw)
		if err != nil || source.Host != "mirror.example" || source.ID != "custom:mirror.example" || source.Group != source.ID {
			t.Fatalf("parse %q: %+v %v", raw, source, err)
		}
	}
	bad := []string{"", "http://mirror.example", "https://mirror.example/path", "https://mirror.example:8443", "https://u:p@mirror.example", "https://mirror.example/?q=1", "https://mirror.example/#x"}
	for _, raw := range bad {
		if _, err := parseCustomRelay(raw); err == nil {
			t.Fatalf("accepted %q", raw)
		}
	}
}

func TestSetCustomRelaysRegistersStates(t *testing.T) {
	service, _ := relayFixture(t, 0, nil)
	if err := service.SetCustomRelays([]string{"https://mirror.example", "https://gh-proxy.org", "https://mirror.example"}); err != nil {
		t.Fatal(err)
	}
	sources := service.allRelaySources()
	if len(sources) != RelayCount+1 || sources[len(sources)-1].ID != "custom:mirror.example" {
		t.Fatalf("unexpected sources: %+v", sources)
	}
	if service.relays["custom:mirror.example"] == nil || RelayName("custom:mirror.example") != "mirror.example" {
		t.Fatal("custom relay state missing")
	}
	u, err := url.Parse("https://mirror.example/" + assetTestURL)
	if err != nil || service.validateServiceRelayURL(u) != nil {
		t.Fatalf("custom relay URL rejected: %v", err)
	}
	if err := service.SetCustomRelays([]string{"http://bad.example"}); err == nil {
		t.Fatal("invalid relay accepted")
	}
	if len(service.allRelaySources()) != RelayCount+1 {
		t.Fatal("invalid update replaced previous list")
	}
	if err := service.SetCustomRelays(nil); err != nil {
		t.Fatal(err)
	}
	if service.relays["custom:mirror.example"] != nil || len(service.allRelaySources()) != RelayCount {
		t.Fatal("custom relay not removed")
	}
}
