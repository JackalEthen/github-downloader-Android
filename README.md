<h1 align="center">GitHub Downloader for Android</h1>

[English](README-en.md)

![Platform](https://img.shields.io/badge/platform-Android%2029%2B-3DDC84?logo=android&logoColor=white)
![Architecture](https://img.shields.io/badge/arch-arm64--v8a-555555)
![Version](https://img.shields.io/badge/version-v1.0.11-1D63ED)
![Go](https://img.shields.io/badge/Go-1.27.5-00ADD8?logo=go&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

把 [lifei6671/github-downloader](https://github.com/lifei6671/github-downloader) 的桌面核心移植到 Android 的个人项目：

- `internal/` 复用上游 Go 核心（解析、查询、下载、校验、存储、网络诊断等）。
- 界面是本地 WebView（`assets/www/`，HTML + CSS + vanilla JS），支持中英双语与浅/深主题。
- 核心与后台服务运行在独立 `:core` 进程（Go 核心、下载/保活前台服务、数据库），主进程只承载界面；划掉最近任务后核心下载、通知与导出仍可继续。
- Java 负责 WebView 壳、JS 桥、双进程通信、前台服务与通知、MediaStore 导出、APK 安装。

## 与电脑端功能对比

| 功能 | 电脑端 | Android v1.0.11 |
| --- | --- | --- |
| 应用库、分类标签、搜索、版本查询 | 支持 | 已实现（查询结果可直接添加） |
| 应用卡片管理 | 支持 | 已实现（左滑切换标签/删除、长按拖拽排序） |
| 项目详情、发行历史、README、附件筛选与下载 | 支持 | 已实现 |
| 收藏导入（星标预览、选择与分类归档） | 支持 | 已实现 |
| 更新检查、启动自检、应用内自更新 | 支持 | 已实现 |
| 下载引擎、断点续传、SHA-256 校验 | 支持 | 已实现 |
| 后台下载、通知、暂停/取消 | 支持 | 已实现（核心进程前台服务；划掉界面任务仍继续） |
| 后台保活与 OEM 权限入口 | — | 已实现（核心进程、防冻结小组件、自启动/后台运行快捷入口） |
| 自动下载订阅与附件筛选规则 | 支持 | 已实现 |
| 软件源（catalog） | 支持 | 已实现 |
| 线路/镜像管理、自定义线路、一键测速 | 支持 | 已实现（自定义线路最多 8 条，仅 HTTPS） |
| Hosts、DoH、IP 地址库、本地优选、网络诊断 | 支持 | 已实现（启动自动诊断一次） |
| 备份恢复、WebDAV 备份 | 支持 | 已实现 |
| GitHub 登录（提升 API 配额、导入我的星标） | 支持 | 已实现（OAuth 或 PAT；凭证存 Android Keystore） |
| 私有仓库访问 | 不支持（仅公开仓库） | 不支持（同原项目） |
| Release 签名配置 | 支持 | 已实现（`android/keystore.properties` 自动签名） |

## 构建

环境：Windows、Go 1.27.5、JDK 17+、Android SDK 36 + NDK；Gradle 由脚本自动下载。

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
# Release（读取 android/keystore.properties 自动签名）：
powershell -ExecutionPolicy Bypass -File scripts\build.ps1 -Release
# 复用已有 core.aar 并安装到设备：
powershell -ExecutionPolicy Bypass -File scripts\build.ps1 -SkipBind -Install
```

产物：Debug 为 `android/app/build/outputs/apk/debug/app-debug.apk`，Release 为 `android/app/build/outputs/apk/release/app-release.apk`。

## 桥接约定

- Go 导出 `mobile.Start / Call / Shutdown`，Java 通过 `Mobile` 调用；结果和事件经 `window.__nativeResult`、`window.__nativeEvent` 回传。
- JS 用 `AndroidHost.call(method, jsonArgs)`，参数和结果均为 JSON 字符串；`update.install`、`app.exit` 由 Java 原生处理。
- 完整方法清单见 `mobile/mobile.go`。

## 运行时行为

- **启动**：进入应用后自动检查一次应用更新（完成后提示可更新数量），并静默执行一次网络诊断。
- **应用库**：支持分类标签新增、重命名、删除与排序；删除标签时由核心按内置分类规则迁移应用，升级与收藏导入时保持/解析分类；查询结果可直接添加到应用库。应用卡片支持左滑切换标签、删除，以及长按拖拽排序。
- **下载**：Go 核心在 `:core` 进程下载到应用私有目录，完成后由核心导出到 `Download/GitHub Downloader/`；活跃任务使用 `:core` 前台服务与 `dataSync` 通知，进度提醒、暂停/取消和断点保留均在核心进程处理，划掉最近任务后仍可继续；取消/暂停后保留断点。
- **后台与保活**：Go 核心、下载前台服务、后台检查服务、Alarm/Job 兜底与防冻结桌面小部件位于 `:core` 进程，主界面被划掉不影响下载、通知与导出。开机、解锁、应用更新和充电插拔后自动恢复；后台检查页提供自启动、通知权限、电池优化、后台运行与最近任务隐藏入口。ColorOS 等系统仍需按提示手动允许自启动与后台运行，添加桌面小部件并保留「隐藏在最近任务中」可进一步提高存活率。
- **网络**：统一管理预置与自定义线路，支持排序、启停、单个测速和一键测速；提供 Hosts、DoH、IP 地址库、本地优选和网络诊断，不修改系统网络或代理设置。
- **自更新**：检查并下载 GitHub Release APK，经系统安装器安装；需授权「安装未知应用」。Release 构建需保持同一签名，配置在 `android/keystore.properties`（已加入 `.gitignore`）。
- **账号**：支持 GitHub OAuth 登录（PKCE + 本机回环回调）或直接填写 PAT 令牌，凭证保存在 Android Keystore；登录后 API 请求使用账号配额，并支持导入“我的星标”并按分类归档。与原项目一致，仅访问公开仓库，不支持私有仓库。



## 说明

- `go.mod` 来自上游，仍声明未使用的 `github.com/egoist/mygo`；`cmd/`、`internal/ui` 未移植。