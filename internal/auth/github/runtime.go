package github

import "sync"

// Runtime OAuth application credentials supplied by the Android shell before
// the core opens. Empty or invalid values keep the account service unconfigured.
var (
	runtimeMu     sync.RWMutex
	runtimeConfig Config
)

// SetOAuthApp replaces the runtime OAuth application configuration. It is
// intended to be called before the service is created.
func SetOAuthApp(id, secret string) {
	c := Config{ID: id, Secret: secret}
	runtimeMu.Lock()
	if c.Valid() {
		runtimeConfig = c
	} else {
		runtimeConfig = Config{}
	}
	runtimeMu.Unlock()
}

func configuredRuntime() Config {
	runtimeMu.RLock()
	defer runtimeMu.RUnlock()
	return runtimeConfig
}
