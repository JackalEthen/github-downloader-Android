# GitHub Downloader for Android

把 [lifei6671/github-downloader](https://github.com/lifei6671/github-downloader) 的桌面核心移植到 Android 的个人项目：

- **逻辑复用**：`internal/` 原样复用上游 Go 核心（解析、查询、星标、下载引擎、断点续传、校验、SQLite 存储、网络诊断等）。
- **表现层重写**：WebView 里跑纯本地 `assets/www/`（HTML + CSS + vanilla JS，无打包器、无远程页面），视觉沿用设计稿「Cobalt Mist Glass / 方向 A」的浅/深双主题。
- **薄平台层**：5 个 Java 文件负责 WebView 壳、JS 桥、前台服务 + 通知、MediaStore 导出、APK 安装与更新检查入口。

## 目录

```
internal/          上游 Go 核心（internal/ui 已移除）
locales/           上游语言文件
mobile/mobile.go   gomobile 门面：Start / Call / Shutdown + 事件回调
android/           Gradle 工程（AGP 8.10.1，minSdk 29，compileSdk 36，仅 arm64-v8a）
  app/src/main/assets/www/   全部界面（index.html / app.css / app.js）
  app/src/main/java/com/lifei6671/githubdownloader/
scripts/build.ps1  一键构建脚本（gomobile bind + Gradle）
design/            设计过程产物（原型、截图、决策记录）
```

## 构建

环境要求（Windows）：

- Go（`go.mod` 要求 1.27.5，脚本设置 `GOTOOLCHAIN=auto` 自动下载工具链）
- JDK 17+（`JAVA_HOME` 指向 JDK 21 也可以）
- Android SDK（platform 36、build-tools、platform-tools）+ 任意 NDK（脚本自动选 `ANDROID_HOME\ndk` 下最新版本）
- 无需预装 Gradle：脚本会下载 Gradle 8.11.1 到 `.tools/`

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
# 复用已有 core.aar、装到已连接设备：
powershell -ExecutionPolicy Bypass -File scripts\build.ps1 -SkipBind -Install
```

流程：

1. 缺 `gomobile` 时 `go install golang.org/x/mobile/cmd/gomobile@latest`；缺 `golang.org/x/mobile` 模块时 `go get`。
2. `gomobile bind -target=android/arm64 -androidapi 29 -javapkg=com.lifei6671.gd -o android/app/libs/core.aar ./mobile`
3. 脚本读取生成的 `classes.jar`，若 gomobile 产出的 Java 包名不是 `com.lifei6671.gd.mobile`，自动改写 5 个 Java 文件的 import。
4. `gradle assembleDebug` → `android/app/build/outputs/apk/debug/app-debug.apk`

首次构建可能遇到：

- 工具链/依赖下载慢或超时 → 配 `GOPROXY`、给 Go 和 Gradle 网络代理；`go mod tidy` 可清掉不再使用的 `github.com/egoist/mygo` 依赖。
- `ANDROID_HOME` 缺失 → 手动设置环境变量或创建 `android/local.properties` 写 `sdk.dir=...`。
- Gradle 下载失败 → 装 Gradle 8.11.1+ 到 PATH，脚本会优先使用 PATH 里的 `gradle`。
- AGP/compileSdk 版本警告 → 升级 AGP 到 8.11+ 或改用已安装的 SDK 版本（改 `android/build.gradle` 与 `android/app/build.gradle`）。

## 桥接约定

Kotlin/Java 与 Go 之间只传 JSON 字符串：

- Go 导出：`mobile.Start(callback, dataDir, version)`、`mobile.Call(method, args) (string, error)`、`mobile.Shutdown()`；`Callback.OnEvent(kind, payload)`。
- Java 侧 `com.lifei6671.gd.mobile.Mobile` / `Callback`（gomobile 生成的静态 `start/call/shutdown` 与 `onEvent`）。
- JS 侧：`AndroidHost.call(method, jsonArgs)` 返回自增请求 id；Java 在工作线程调用 `Mobile.call`，结果经 `window.__nativeResult(id, ok, payload)` 回传；Go 事件经 `window.__nativeEvent(kind, payload)` 回传。
- 原生处理的方法：`update.install`、`app.exit`（不经过 Go）。

方法：`settings.get/set`、`categories.list/save/delete`、`library.cards/add/change/check`、`query.release`、`downloads.list/add/run/pause/cancel/clear`、`diagnostics.run/last`、`hosts.refresh`、`update.check/download`、`stars.start/more/import`。

事件：`task`（进度/状态）、`check`（库检查或诊断项）、`export`（下载完成待导出到公共目录）、`update.ready`（APK 已就绪待安装）、`notice`。

## 运行时行为

- **存储**：Go 把下载写到应用私有目录 `files/dl/`、更新 APK 到 `files/updates/`；完成后 Java 用 MediaStore 把文件复制到 `Download/GitHub Downloader/`，用 SharedPreferences 记录已导出的任务 id 去重。
- **后台下载**：有活跃任务时启动前台服务（`dataSync` 类型）+ 单条聚合进度通知，支持暂停/取消；任务全部结束即停服务。超过 5 小时 30 分发出「系统可能停止下载」提醒；超过 6 小时服务按 Android 15 `onTimeout` 停止，未完成任务保留断点，下次打开应用自动继续。
- **自更新**：`update.check` 查 `lifei6671/github-downloader` 最新 Release 的 `.apk`，与当前 `versionName` 比较；`update.download` 在后台线程下载并校验后发 `update.ready`；`update.install` 通过 `ApkProvider` + `ACTION_VIEW` 触发系统安装（需授权「安装未知应用」）。
- **凭证**：`internal/auth/github` 的系统钥匙串拆成 `!android`（原 go-keyring）与 `android`（桩，返回未找到），Android 上账号登录/Cookie 暂不可用。
- **权限**：`INTERNET`、`ACCESS_NETWORK_STATE`、`FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_DATA_SYNC`、`POST_NOTIFICATIONS`、`REQUEST_INSTALL_PACKAGES`。

## 已交付范围与后续

已覆盖 8 屏：我的应用（含概览摘要条弹层）、版本查询、下载任务、应用设置、项目详情、收藏导入、连接概览、网络诊断；包含应用查询/添加/更新检查/下载、应用制作者其它项目、星标项目预览与选择导入、分类管理、网络诊断与 Host 刷新、自动更新检查/下载/安装、中英双语、浅/深主题。

留待 Phase 2：GitHub OAuth 与私有仓库 Cookie、Keystore 存凭证、桌面版 catalog / 自动下载订阅、设置页里的 release 签名配置（当前仅 debug 构建；自更新安装要求后续版本保持同一签名）。

## 说明

- `go.mod` 为上游原样复制，仍声明 `github.com/egoist/mygo` 但核心未引用；`cmd/`、`internal/ui` 未复制。
- 方向 A 的 8 屏交互原型与截图见 `design/demos/dir-1.html`、`design/shots/dir-1.png`。
