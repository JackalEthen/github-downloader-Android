//go:build android

package github

import (
	"errors"
	"sync"
)

// Android has no OS keyring. The Java shell installs a bridge backed by an
// Android Keystore AES key before the account service is used.
var errVaultNotFound = errors.New("credential not found")

var (
	vaultMu        sync.RWMutex
	vaultBridgeGet func(service, key string) (string, error)
	vaultBridgeSet func(service, key, value string) error
	vaultBridgeDel func(service, key string) error
)

// SetVaultBridge installs the credential storage callbacks.
func SetVaultBridge(
	get func(service, key string) (string, error),
	set func(service, key, value string) error,
	del func(service, key string) error,
) {
	vaultMu.Lock()
	vaultBridgeGet, vaultBridgeSet, vaultBridgeDel = get, set, del
	vaultMu.Unlock()
}

func vaultGet(service, key string) (string, error) {
	vaultMu.RLock()
	get := vaultBridgeGet
	vaultMu.RUnlock()
	if get == nil {
		return "", errVaultNotFound
	}
	value, err := get(service, key)
	if err != nil || value == "" {
		return "", errVaultNotFound
	}
	return value, nil
}

func vaultSet(service, key, value string) error {
	vaultMu.RLock()
	set := vaultBridgeSet
	vaultMu.RUnlock()
	if set == nil {
		return ErrStorage
	}
	if err := set(service, key, value); err != nil {
		return ErrStorage
	}
	return nil
}

func vaultDelete(service, key string) error {
	vaultMu.RLock()
	del := vaultBridgeDel
	vaultMu.RUnlock()
	if del == nil {
		return errVaultNotFound
	}
	return del(service, key)
}
