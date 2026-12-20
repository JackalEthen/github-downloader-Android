# GitHub Downloader Android · 设计 Spec

- 产品：GitHub Release 下载器 Android 版，保留桌面版核心（查询、下载、我的应用、分类、收藏导入、诊断、IP 优选）
- 受众：在手机上管理 GitHub 开源工具版本、下载安装包的开发者与开源用户
- 平台：Android 10+，412×892 基准机身，arm64
- 视觉：沿用 Cobalt Mist Glass（雾面玻璃、钴蓝主色、Alata + Instrument Sans + Red Hat Mono、20px 外卡圆角）
- 输出：每方向 1 个 HTML，平铺 6 个可交互界面（我的应用 / 项目详情 / 收藏导入 / 版本查询 / 下载任务 / 设置）
- 内容：真实仓库与真实版本号（localsend、neovim、rustdesk、ripgrep、sing-box、zed、Motrix、jq），示例数据在展示板标注
- 约束：不做登录、不做软件源、不做自动订阅（Phase 2）；下载落系统「下载」目录
