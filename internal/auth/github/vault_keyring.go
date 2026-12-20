//go:build !android

package github

import "github.com/zalando/go-keyring"

var errVaultNotFound = keyring.ErrNotFound

func vaultGet(service, key string) (string, error) { return keyring.Get(service, key) }
func vaultSet(service, key, value string) error    { return keyring.Set(service, key, value) }
func vaultDelete(service, key string) error        { return keyring.Delete(service, key) }
