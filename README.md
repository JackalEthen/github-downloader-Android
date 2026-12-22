# GitHub Downloader for Android

[English](README-en.md)

![Platform](https://img.shields.io/badge/platform-Android%2029%2B-3DDC84?logo=android&logoColor=white)
![Architecture](https://img.shields.io/badge/arch-arm64--v8a-555555)
![Version](https://img.shields.io/badge/version-v1.0.0-1D63ED)
![Go](https://img.shields.io/badge/Go-1.27.5-00ADD8?logo=go&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

把 [lifei6671/github-downloader](https://github.com/lifei6671/github-downloader) 的桌面核心移植到 Android 的个人项目：

- `internal/` 复用上游 Go 核心（解析、查询、下载、校验、存储、网络诊断等）。
- 界面是本地 WebView（`assets/www/`，HTML + CSS + vanilla JS），支持中英双语与浅/深主题。
- Java 只负责 WebView 壳、JS 桥、前台服务与通知、MediaStore 导出、APK 安装。

## 与电脑端功能对比

| 功能 | 电脑端 | Android v1.0.0 |
| --- | --- | --- |
| 应用库、分类、搜索、版本查询 | 支持 | 已实现 |
| 项目详情、发行历史、README、附件筛选与下载 | 支持 | 已实现 |
| 收藏导入（星标预览与选择） | 支持 | 已实现 |
| 更新检查、启动自检、应用内自更新 | 支持 | 已实现 |
| 下载引擎、断点续传、SHA-256 校验 | 支持 | 已实现 |
| 后台下载、通知、暂停/取消 | 支持 | 已实现（Android 前台服务） |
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
- **下载**：Go 下载到应用私有目录，完成后 Java 导出到 `Download/GitHub Downloader/`；活跃任务使用前台服务 + 聚合通知，支持暂停/取消，中断后保留断点。
- **网络**：统一管理预置与自定义线路，支持排序、启停、单个测速和一键测速；提供 Hosts、DoH、IP 地址库、本地优选和网络诊断，不修改系统网络或代理设置。
- **自更新**：检查并下载 GitHub Release APK，经系统安装器安装；需授权「安装未知应用」。Release 构建需保持同一签名，配置在 `android/keystore.properties`（已加入 `.gitignore`）。
- **账号**：支持 GitHub OAuth 登录（PKCE + 本机回环回调）或直接填写 PAT 令牌，凭证保存在 Android Keystore；登录后 API 请求使用账号配额，并支持导入“我的星标”。与原项目一致，仅访问公开仓库，不支持私有仓库。



## 说明

- `go.mod` 来自上游，仍声明未使用的 `github.com/egoist/mygo`；`cmd/`、`internal/ui` 未移植。