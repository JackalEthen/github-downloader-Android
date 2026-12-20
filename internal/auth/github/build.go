//go:build !oauthdev

package github

func desktopConfig() Config {
	if c := configuredRuntime(); c.Valid() {
		return c
	}
	return Config{clientID, clientSecret}
}
