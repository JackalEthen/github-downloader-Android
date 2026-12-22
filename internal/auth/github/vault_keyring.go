//go:build !android

package github

import "github.com/zalando/go-keyring"

var errVaultNotFound = keyring.ErrNotFound

func vaultGet(service, key string) (string, error) { return keyring.Get(service, key) }
func vaultSet(service, key, value string) error    { return keyring.Set(service, key, value) }
func vaultDelete(service, key string) error        { return keyring.Delete(service, key) }

// SetVaultBridge is Android-only; the desktop uses the OS keyring above.
func SetVaultBridge(get func(service, key string) (string, error), set func(service, key, value string) error, del func(service, key string) error) {
}
