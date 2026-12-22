package network

import (
	"errors"
	"net/url"
	"strings"
)

// Custom relay support lets the user point the third-party download route at
// an additional https mirror root using the same "<base>/<github-url>"
// convention as the compiled relays. Metadata and diagnostics never use it.
const (
	MaxCustomRelays   = 8
	customRelayPrefix = "custom:"
	errMsgCustomRelay = "custom relay must be an https origin such as https://mirror.example"
)

func parseCustomRelay(raw string) (RelaySource, error) {
	text := strings.TrimSpace(raw)
	if text == "" {
		return RelaySource{}, errors.New(errMsgCustomRelay)
	}
	u, err := url.Parse(text)
	if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return RelaySource{}, errors.New(errMsgCustomRelay)
	}
	if u.Path != "" && u.Path != "/" {
		return RelaySource{}, errors.New(errMsgCustomRelay)
	}
	host := strings.ToLower(u.Hostname())
	if host == "" || (u.Port() != "" && u.Port() != "443") || strings.ContainsAny(host, " /\\?#@") {
		return RelaySource{}, errors.New(errMsgCustomRelay)
	}
	id := customRelayPrefix + host
	return RelaySource{ID: id, Name: host, Host: host, Group: id}, nil
}

// SetCustomRelays replaces the user-defined relay list. Invalid input keeps
// the previous list. Duplicate and compiled-relay hosts are ignored.
func (s *Service) SetCustomRelays(raw []string) error {
	sources := make([]RelaySource, 0, len(raw))
	seen := make(map[string]bool, len(raw))
	for _, item := range raw {
		if strings.TrimSpace(item) == "" {
			continue
		}
		source, err := parseCustomRelay(item)
		if err != nil {
			return err
		}
		if seen[source.ID] || relayHost(source.Host) {
			continue
		}
		if len(sources) >= MaxCustomRelays {
			return errors.New("too many custom relays")
		}
		seen[source.ID] = true
		sources = append(sources, source)
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.customRelays = sources
	if s.relays == nil {
		return nil
	}
	for id := range s.relays {
		if strings.HasPrefix(id, customRelayPrefix) {
			delete(s.relays, id)
		}
	}
	base := len(RelaySources())
	for i, source := range sources {
		s.relays[source.ID] = &relayState{slot: make(chan struct{}, signalBuffer), priority: base + i}
	}
	if s.relayWake != nil {
		s.wakeRelaysLocked()
	}
	return nil
}

func (s *Service) relayCatalogLocked() []RelaySource {
	return append(RelaySources(), s.customRelays...)
}

func (s *Service) isCustomRelayHost(host string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, source := range s.customRelays {
		if source.Host == host {
			return true
		}
	}
	return false
}

func (s *Service) isKnownRelayHost(host string) bool {
	return relayHost(host) || s.isCustomRelayHost(host)
}

func (s *Service) validateServiceRelayURL(u *url.URL) error {
	if u == nil || u.Scheme != httpsScheme || !s.isKnownRelayHost(u.Host) || u.User != nil || u.RawQuery != emptyString || u.Fragment != emptyString {
		return errors.New(errMsgUnsupportedRelayEndpoint)
	}
	inner, err := url.Parse(strings.TrimPrefix(u.EscapedPath(), slash))
	if err != nil || inner.Host != githubHost {
		return errors.New(errMsgInvalidRelayAssetPath)
	}
	return validateOriginalAsset(inner)
}

func (s *Service) allRelaySources() []RelaySource {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]RelaySource(nil), s.relayCatalogLocked()...)
}

// CustomRelayID returns the registered ID for a custom relay origin.
func CustomRelayID(raw string) (string, error) {
	source, err := parseCustomRelay(raw)
	if err != nil {
		return "", err
	}
	return source.ID, nil
}

// ValidCustomRelay reports whether raw is an acceptable custom relay origin.
func ValidCustomRelay(raw string) bool {
	_, err := parseCustomRelay(raw)
	return err == nil
}

func (s *Service) hasEnabledCustomRelay() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if !s.relayEnabled {
		return false
	}
	for _, source := range s.customRelays {
		if state := s.relays[source.ID]; state != nil && !state.disabled {
			return true
		}
	}
	return false
}
