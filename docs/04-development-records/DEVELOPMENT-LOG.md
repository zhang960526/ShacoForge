# 开发日志

STATUS = PLACEHOLDER / CONTENT_PENDING

开发记录的占位入口。

## 2026-11-26 · V22-GROUP-CHAT-EXPERIENCE-01

群聊插件从 0.4.3 更新至 0.5.0，增加成员操作悬浮、按群归属的运行统计、尾部分页与发言导航、引用原文和用户消息复制。隔离 RC3 核对了三位成员的原生投影、1,268 条消息的按需加载、压缩后引用、停止、审批及队列。交付安装包供 Owner 在正式客户端验收。[体验优化与验证回执](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-EXPERIENCE-01/report.md)

## 2026-11-24 · V2.2 S2 核心群聊 0.1.0

Owner 已关闭 S1，恢复 S2 实施授权。新增独立 Host/Client Bundle，完成群聊创建、工作区记录、原生设置中的共享角色管理及按稳定成员 ID 投递。隔离 RC3 实测正文并发、跨成员公开事实、文件审批和冷重开，S2 交 Owner 验收。[S2 核心群聊回执](../../../Shaco-Forge-Test/runs/V22-S2-CORE-GROUP-CHAT-01/report.md)

## 2026-11-22 · 自动化任务 0.3.0

按已有计划 UUID 保存多个任务，以来源会话归组。A 的顶部目录打开独立任务资源页，继续使用 RC3 后台执行会话和原生子 Agent。隔离环境实测结果、试跑异常与交付包见[开发验证记录](../../../Shaco-Forge-Test/runs/V20-SINGLE-CHAT-TASKS-01/report.md)。

## 2026-11-22 · 自动化任务 0.3.1

恢复主进度条并加入上下切换，沿用任务详情编辑与执行。顶部目录通过 RC3 原生导航打开已有执行会话，来源标题可返回 A。两任务实测覆盖主栏和详情执行、暂停恢复、会话往返、B 输入框收发以及刷新后的栏宽对齐。[主对话](../../../Shaco-Forge-Test/runs/V20-TASK-CHAT-NAV-01/main-final.png) · [任务对话](../../../Shaco-Forge-Test/runs/V20-TASK-CHAT-NAV-01/task-chat.png) · [实测脚本](../../../Shaco-Forge-Test/runs/V20-TASK-CHAT-NAV-01/verify.mjs)


## V20-STORAGE-CLEANUP-01（2026-11-24 14:25，Asia/Shanghai）

- 在 `Shaco-Forge-Test/artifacts/` 下删除 18 个历史 `win-unpacked` 目录，分别属于 `S2-integrated`、`S2-builtin`、`S2-acct`、`S2-pixel`、`S2-trim`、`S2-ws`、`S5-belt`、`S5-card`、`S5-hide`、`S5-line`、`S5-pix`、`S5-theme`、`S5-set`、`S5-set2`、`S5-catalog`、`S5-plugins`、`S5-ink`、`S5-ink2`。目录外的测试报告、日志及 builder 记录保留；历史报告中的这些产物路径记录当时事实，现已不再在线。
- 已删除文件的逻辑大小合计 20,301,637,401 字节；C 盘可用空间从 3,526,792,318,976 字节变为 3,547,123,601,408 字节，净增 20,331,282,432 字节。可用空间差包含同期其他系统活动，不等同于逐文件实际分配量；未测得逐文件分配量。
- 保留运行中的 `artifacts/S5-userplugins/win-unpacked`、`artifacts/S5-01/shaco-forge-0.1-win-x64-unsigned.exe`、轻像素 UI 0.1.20 和 Automation 0.5.8 最新封包、固定 RC3 上游归档、当前开发与构建工作树、Git 历史备份和关键 Evidence。未删除 node_modules、源码树或插件包。
- 正式产品 HEAD 及原有未提交文件经清理后核对不变；未重新构建或执行完整产品测试。其他历史大型候选及链接用途未充分确认，保留待后续核对。此记录不构成阶段关闭。


## V20-STORAGE-CLEANUP-02（2026-11-24 14:36，Asia/Shanghai）

- 删除 `Shaco-Forge-Test/artifacts/RC3-retry01/attempt-03` 和 `RC3-retry01/final/win-unpacked`：两份各 1,127,460,037 字节，均为旧试包生成目录。两者 EXE SHA-256 为 `a1b0f5a69e6d469802f7dbff9c4608c49b64d1f1db4dc4d4e7d7e7dfc45a48c9`，ASAR SHA-256 为 `3dc08c5a741120397ff45ad0ad50823ad48d27184a39b3f52e750a6e81d03692`；原 Smoke 日志、验证 JSON 与报告保留。
- 删除 `artifacts/S4-ins/win-unpacked`（1,127,723,218 字节）、旧安装器 `artifacts/S4-ins/shaco-forge-0.2.2-rc.3-win-x64-unsigned.exe`（322,940,844 字节，SHA-256 `0520f62312ca28a8305239b0a79da3262ee3b3edaf6a75403b125699e97365a5`）及其 `.blockmap`（334,856 字节）。保留 S4 安装器产物记录及测试报告。删除 `artifacts/S5-01/win-unpacked`（1,127,723,321 字节），S5-01 正式安装器保留。上述路径均相对 `Shaco-Forge-Test/`。
- 删除 `runs/V20-PROFILE-DEFAULT-PLUGINS-01/b/apps/desktop/resources/default-plugins/` 中重复的轻像素 0.1.16 与 Automation 0.5.7 tgz，以及 `runs/V20-PROFILE-DEFAULT-PLUGINS-01/shaco-forge-shaco-automation-0.5.7.tgz`；保留 `runs/V20-LIGHT-PIXEL-SHARED-CONTROLS-01/` 和 `runs/V20-PLAN-TITLE-01/` 对应同 SHA-256 封包，以及当前 Desktop 随包副本。删除任务临时目录 `V20-GITHUB-PATCH-AUDIT`（6,350,879 字节），其内容是已保留补丁中封包的检查解包副本。
- 删除资产合计逻辑大小 4,840,396,747 字节；C 盘可用空间从 3,558,518,132,736 字节变为 3,563,305,054,208 字节，观测净增 4,786,921,472 字节，含同期其他系统活动，未测逐文件磁盘分配量。
- 保留正在运行的 `S5-userplugins/win-unpacked`、S5-01 安装器、最新轻像素 0.1.20 和 Automation 0.5.8 封包、Desktop 随包 0.1.16/0.5.7、固定 RC3 上游及正式打包和开发工作树与依赖、旧 Git 备份、快照和测试证据。预检工作树含未提交 Desktop 修改，未清理；开发启动指南引用的独立 Runtime 和缓存继续保留。历史报告中指向已清理产物的路径保留当时含义，产物现已不在线。

## 2026-11-24 · 旧主题退役与业务视觉解耦

V22-UI-THEME-DECOUPLING-01 移除 Braun 源码 Bundle。Desktop 最末装配补丁清理旧 Profile 的依赖、启用项及待恢复安装清单，并随包提供自动化 0.5.9 和轻像素 0.1.21。已完成首次安装的 Profile 保留用户选择。独立目录正向复放及反向检查通过，四类 Profile 的安装与重试检查通过。[装配及封包 SHA-256](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/assembly.json)

自动化保留状态、ARIA、布局与操作，轻像素负责折角、背卡、离散进度、通知及详情外观。以 S5-userplugins 正式 Electron 和相同隔离数据对照，任务卡、铃铛、目录、通知、展开筛选及详情编辑六张截图完全一致。实测 Host 暂停与继续、通知标读跳转、草案保存和任务切换。另验 RC3 明暗默认外观、主题关闭与两个 Bundle 独立加载。交 Owner 验收。[视觉对照](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/visual-comparison.json) · [Electron 功能回执](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/desktop-candidate/result.json) · [自动化独立验证](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/auto-only/result.json) · [主题独立验证](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/pixel-only/result.json)

## 2026-11-27 · RC3 原生提示词精简 STP 01B

已装配七个原生模块。在相同历史前缀和双工具面上，当前系统提示从 3,577 降到 1,019 个字符，完整空目录撤销从 459 降到 126 个字符。Windows 目录包、包内 Smoke、普通及 PTC 组装和定向用例通过。新版 Token 用量待实测。[验收回执](../../../Shaco-Forge-Test/runs/SF-RC3-PROMPT-CONTEXT-IMPLEMENTATION-01/REPORT.md)

## 2026-11-27 · V2.2 Desktop 最终装配

SF-BUILTIN-PLUGIN-POLICY-FINAL-01 复用安装级品牌保护和 Profile 首装回执，交付 ShacoForge 目录候选 S5-builtin-01b。S-Pixel 0.1.27 为系统插件，S-Auto 0.5.9 与 S-Group 0.6.1 为可管理的默认业务插件，S-Codex 0.2.1 按需独立安装。官方构建、包内 Smoke、新旧隔离 Profile 启动及 Host 管理接口检查通过。旧轻像素停用覆盖下的品牌回退已纠正并复验。[验收记录](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/desktop-acceptance.json) · [封包清单](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/final-package-check.json)
