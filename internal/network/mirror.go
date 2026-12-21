package network

import (
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const (
	maxMirrors         = 8
	errMsgCustomMirror = "mirror must be an https origin such as https://mirror.example"
)

type mirrorSource struct {
	base string
}

func parseMirror(raw string) (string, error) {
	text := strings.TrimSpace(raw)
	if text == "" {
		return emptyString, errors.New(errMsgCustomMirror)
	}
	u, err := url.Parse(text)
	if err != nil || u.Scheme != httpsScheme || u.Host == "" || u.User != nil || u.RawQuery != emptyString || u.Fragment != emptyString {
		return emptyString, errors.New(errMsgCustomMirror)
	}
	if u.Path != emptyString && u.Path != slash {
		return emptyString, errors.New(errMsgCustomMirror)
	}
	host := strings.ToLower(u.Hostname())
	if host == emptyString || (u.Port() != emptyString && u.Port() != httpsPort) || strings.ContainsAny(host, " /\\?#@") {
		return emptyString, errors.New(errMsgCustomMirror)
	}
	return u.Scheme + "://" + u.Host, nil
}

// ValidMirror reports whether raw is an acceptable custom metadata mirror origin.
func ValidMirror(raw string) bool {
	_, err := parseMirror(raw)
	return err == nil
}

func (s *Service) SetMirrors(raw []string) error {
	sources := make([]mirrorSource, 0, len(raw))
	seen := make(map[string]bool, len(raw))
	for _, item := range raw {
		if strings.TrimSpace(item) == "" {
			continue
		}
		base, err := parseMirror(item)
		if err != nil {
			return err
		}
		if seen[base] {
			continue
		}
		if len(sources) >= maxMirrors {
			return errors.New("too many custom mirrors")
		}
		seen[base] = true
		sources = append(sources, mirrorSource{base: base})
	}
	s.mu.Lock()
	s.mirrors = sources
	s.mu.Unlock()
	return nil
}

func (s *Service) initMirrors() {
	t := http.DefaultTransport.(*http.Transport).Clone()
	t.Proxy = nil
	t.DisableCompression = true
	t.TLSHandshakeTimeout = handshakeSeconds * time.Second
	t.ResponseHeaderTimeout = responseHeaderSeconds * time.Second
	t.MaxConnsPerHost = relayIdlePerHost
	t.MaxIdleConns = relayIdleConnections
	t.MaxResponseHeaderBytes = headerLimitKiB << kibShift
	s.mirrorTransport = t
	s.mirrorClient = &http.Client{Transport: t, CheckRedirect: func(req *http.Request, via []*http.Request) error {
		if len(via) >= relayRedirectLimit || req.URL.Scheme != httpsScheme || req.URL.User != nil {
			return errors.New(errMsgRelayRedirectRefused)
		}
		return nil
	}}
}

func (s *Service) mirrorCandidates() []mirrorSource {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]mirrorSource(nil), s.mirrors...)
}

func (s *Service) mirrorEligible(req *http.Request) bool {
	if req.Method != http.MethodGet && req.Method != http.MethodHead {
		return false
	}
	ctx := req.Context()
	if ctx.Value(assetRouteKey{}) != nil || ctx.Value(setupKey{}) != nil || ctx.Value(firstHopKey{}) != nil {
		return false
	}
	for name := range req.Header {
		if strings.EqualFold(name, headerAuthorization) || strings.EqualFold(name, headerCookie) || strings.EqualFold(name, headerProxyAuthorization) {
			return false
		}
	}
	return len(s.mirrorCandidates()) > emptyCount
}

func (s *Service) doMirror(req *http.Request) (*http.Response, error) {
	candidates := s.mirrorCandidates()
	if len(candidates) == emptyCount {
		return nil, errors.New(errMsgCustomMirror)
	}
	lastErr := error(errors.New(errMsgCustomMirror))
	for _, mirror := range candidates {
		target := mirror.base + slash + req.URL.String()
		next, err := http.NewRequestWithContext(req.Context(), req.Method, target, nil)
		if err != nil {
			lastErr = err
			continue
		}
		for _, name := range []string{headerAccept, "Accept-Language", "X-GitHub-Api-Version"} {
			if value := req.Header.Get(name); value != emptyString {
				next.Header.Set(name, value)
			}
		}
		next.Header.Set(headerUserAgent, userAgent)
		next.Header.Set(headerAcceptEncoding, identityEncoding)
		res, err := s.mirrorClient.Do(next)
		if err != nil {
			lastErr = err
			continue
		}
		if res.StatusCode >= http.StatusInternalServerError || res.StatusCode == http.StatusTooManyRequests {
			if closeErr := res.Body.Close(); closeErr != nil {
				lastErr = closeErr
			} else {
				lastErr = fmt.Errorf("mirror returned HTTP %d", res.StatusCode)
			}
			continue
		}
		return res, nil
	}
	return nil, lastErr
}

func (s *Service) Do(req *http.Request) (*http.Response, error) {
	if err := validateRequest(req); err != nil {
		return nil, err
	}
	res, err := s.do(req, nil)
	if !s.mirrorEligible(req) {
		return res, err
	}
	if err == nil && res != nil && res.StatusCode < http.StatusInternalServerError && res.StatusCode != http.StatusTooManyRequests {
		return res, nil
	}
	original := res
	mirrored, mirrorErr := s.doMirror(req)
	if mirrorErr == nil {
		if original != nil {
			_ = original.Body.Close()
		}
		return mirrored, nil
	}
	if original != nil {
		return original, nil
	}
	return nil, errors.Join(err, mirrorErr)
}
