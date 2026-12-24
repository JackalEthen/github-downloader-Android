<h1 align="center">GitHub Downloader for Android</h1>

[中文](README.md)

![Platform](https://img.shields.io/badge/platform-Android%2029%2B-3DDC84?logo=android&logoColor=white)
![Architecture](https://img.shields.io/badge/arch-arm64--v8a-555555)
![Version](https://img.shields.io/badge/version-v1.0.11-1D63ED)
![Go](https://img.shields.io/badge/Go-1.27.5-00ADD8?logo=go&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

A personal Android port of [lifei6671/github-downloader](https://github.com/lifei6671/github-downloader):

- `internal/` reuses the upstream Go core (parsing, queries, downloads, verification, storage, network diagnostics, and more).
- The UI is a local WebView app (`assets/www/`, HTML + CSS + vanilla JS) with Chinese/English UI and light/dark themes.
- The core and background services run in a separate `:core` process (Go core, download/keep-alive foreground services, database), while the main process only hosts the UI; swiping the recent task away does not stop core downloads, notifications, or exports.
- Java handles the WebView shell, JS bridge, cross-process messaging, foreground services and notifications, MediaStore export, and APK installation.

## Feature Comparison with Desktop

| Feature | Desktop | Android v1.0.11 |
| --- | --- | --- |
| App library, category tags, search, version query | Supported | Implemented (query results can be added directly) |
| App card management | Supported | Implemented (swipe to move/delete, long-press drag to reorder) |
| Project details, release history, README, asset filter/download | Supported | Implemented |
| Star import (preview, selection and category assignment) | Supported | Implemented |
| Update checks, startup check, in-app self-update | Supported | Implemented |
| Download engine, resume support, SHA-256 verification | Supported | Implemented |
| Background downloads, notifications, pause/cancel | Supported | Implemented (core-process foreground service; survives swiping the UI task away) |
| Background keep-alive and OEM permission shortcuts | — | Implemented (core process, anti-freeze widget, auto-start/background shortcuts) |
| Auto-download subscriptions and asset rules | Supported | Implemented |
| Software catalog | Supported | Implemented |
| Route/mirror management, custom routes, probe-all | Supported | Implemented (up to 8 custom HTTPS routes) |
| Hosts, DoH, IP address library, local selection, diagnostics | Supported | Implemented (one silent diagnostic pass on startup) |
| Backup/restore, WebDAV backup | Supported | Implemented |
| GitHub login (rate-limit quota, import my stars) | Supported | Implemented (OAuth or PAT; credentials in Android Keystore) |
| Private repository access | Not supported (public repositories only) | Not supported (same as upstream) |
| Release signing configuration | Supported | Implemented (auto-signed via `android/keystore.properties`) |

## Build

Requirements: Windows, Go 1.27.5, JDK 17+, Android SDK 36 + NDK; Gradle is downloaded by the script.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
# Release (auto-signed from android/keystore.properties):
powershell -ExecutionPolicy Bypass -File scripts\build.ps1 -Release
# Reuse existing core.aar and install on a connected device:
powershell -ExecutionPolicy Bypass -File scripts\build.ps1 -SkipBind -Install
```

Output: debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`; release APK at `android/app/build/outputs/apk/release/app-release.apk`.

## Bridge Contract

- Go exports `mobile.Start / Call / Shutdown`; Java calls `Mobile`, and results/events return through `window.__nativeResult` and `window.__nativeEvent`.
- JS calls `AndroidHost.call(method, jsonArgs)`; arguments and results are JSON strings. `update.install` and `app.exit` are handled natively by Java.
- See `mobile/mobile.go` for the full method list.

## Runtime Behavior

- **Startup**: checks for an app update once on launch (then reports how many apps can be updated) and silently runs one network diagnostic pass.
- **App library**: add, rename, delete, and reorder category tags; deleting a tag migrates apps using the core's built-in category rules, while upgrades and star imports preserve or resolve categories. Query results can be added directly to the library. Swipe an app card to move it to another tag or delete it, and long-press and drag to reorder.
- **Downloads**: the Go core downloads to the app-private directory in `:core`, then the core exports completed files to `Download/GitHub Downloader/`; active tasks use a `:core` foreground service with `dataSync` notifications, while progress reminders, pause/cancel, and checkpoint retention are all handled by the core process and continue after the recent UI task is swiped away; pause/cancel keeps checkpoints.
- **Background & keep-alive**: the Go core, download foreground service, background check service, Alarm/Job fallbacks, and anti-freeze home widget run in `:core`, so removing the UI task does not affect downloads, notifications, or exports. They restore after boot, unlock, app updates, and charger connect/disconnect; the background check page provides shortcuts for auto-start, notification permission, battery optimization, background activity, and hidden-from-recents. On ColorOS and similar systems, still allow auto-start and background activity as prompted; adding the home widget and keeping "Hide from recents" on improves survival further.
- **Network**: preset and custom routes are managed in one list with ordering, enable/disable, per-route probing, and probe-all; includes Hosts, DoH, IP address library, local selection, and network diagnostics without changing system networking or proxy settings.
- **Self-update**: checks and downloads a GitHub Release APK, then launches the system installer; requires "install unknown apps" permission. Release builds must keep the same signing key configured in `android/keystore.properties` (ignored by git).
- **Account**: sign in with GitHub OAuth (PKCE + local loopback callback) or paste a PAT; credentials stay in the Android Keystore. Signed-in API requests use the account quota and can import "My stars" into matching categories. As in upstream, only public repositories are supported.



## Notes

- `go.mod` comes from upstream and still declares the unused `github.com/egoist/mygo`; `cmd/` and `internal/ui` were not ported.
