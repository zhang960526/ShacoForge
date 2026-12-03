# Shaco Forge 当前状态

STATUS = INITIALIZED / OWNER_ACCEPTED

## ShacoForge 0.1 发布基线 · 2026-12-03

Windows x64 发行版本为 0.1，技术版本为 0.1.0，沿用 `com.shacoforge.desktop` 与固定 Harness `0.2.2-rc.3`。随包版本为 S-Pixel 0.1.27、S-Auto 0.5.14、S-Group 0.6.1，S-Codex 0.2.1 由独立仓提供。S-Pixel 默认加载并隐藏，S-Auto 与 S-Group 在新 Profile 首装并启用。业务插件的停用和卸载选择由 Profile 持久化。发布交 Architecture Owner 验收。[安装包发布记录](https://github.com/zhang960526/ShacoForge/releases) · [Windows 装配清单](../../apps/desktop/patches/README.md)

## 当前 Windows Desktop 基线 · 2026-11-27

ShacoForge 当前候选为 `S5-builtin-01b/win-unpacked/ShacoForge.exe`，固定底座为 DeepSeek Harness `0.2.2-rc.3`，沿用原 App ID 及数据目录。

- S-Pixel 0.1.27 随 Runtime 加载，默认启用，普通插件页隐藏，Host 拒绝停用及卸载。
- S-Auto 0.5.9 和 S-Group 0.6.1 在新 Profile 首次离线安装并启用，已有 Profile 尊重原安装和启停选择。
- S-Codex 0.2.1 源码保留，可独立安装。Desktop 默认包未携带该插件或 Codex CLI，已有独立安装继续沿用。

SF-BUILTIN-PLUGIN-POLICY-FINAL-01 的官方构建、包内 Smoke 和实际 Desktop 隔离验收通过。验收覆盖新 Profile 和含历史插件、模型配置及用户数据的旧 Profile。当前阶段源码交 Architecture Owner 验收。[构建回执](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/build-result.json) · [Desktop 验收](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/desktop-acceptance.json)

## GitHub 源码与插件发布仓库

SF-STANDALONE-PLUGIN-REPOSITORIES-01 将产品主仓从 Shaco-Forge 改名为 [ShacoForge](https://github.com/zhang960526/ShacoForge)，保留仓库 ID 1469601266、Private 属性及默认 main 分支。本地产品目录沿用原路径，origin 指向 https://github.com/zhang960526/ShacoForge.git。

主仓是三个业务插件的唯一源码维护来源。[S-Auto](https://github.com/zhang960526/S-Auto)、[S-Group](https://github.com/zhang960526/S-Group) 和 [S-Codex](https://github.com/zhang960526/S-Codex) 是对应的私有发布仓。首期从主仓提交 fc67f7b1d38c5b7f3b4a502e90e5ef6e42878eea 的插件子目录导出。构建、安装和后续单向同步命令见各发布仓 README。S-Pixel 沿用主仓装配。

## V2.2 多 Agent 聊天室 · 2026-11-25

Owner 已接受 0.3.1 并关闭 S4 开发范围，正式 Desktop 升级兼容性留待产品验收。S3 群聊 0.4.0 已实现按稳定成员身份有限接话、原生停止、可撤回队列、群内审批和成员管理。隔离宿主验证了三成员真实六次接话、0.3.1 旧群成员 Session 的侧栏隐藏与启停恢复，以及 S4 长会话回归。S2、S3 保持开放，交 Owner 验收。[S3 安装包与运行证据](../../../Shaco-Forge-Test/runs/V22-S3-GROUP-COLLABORATION-01/report.md)

群聊 0.3.1 已完成公共压缩保真纠偏。三个 Desktop 审计反例经真实模型及 QA 副本恢复核对，保留了建议、示例、必要理由和观察者归属；新提交批保存长度、原文回退数量及可得的原生辅助 Token 用量。旧群副本的两个 C 和六个成员索引保持有效。[安装包及保真回执](../../../Shaco-Forge-Test/runs/V22-S4-COMPRESSION-FIDELITY-01/report.md)

Owner 提前授权 S4。群聊 0.3.0 已解除长历史拒发，接入逐消息公共压缩、双 Checkpoint 和按冻结范围分页的只读工具。隔离 RC3 真模型验证覆盖 8540 字符旧历史续聊、定向并行场景、冷重开、原生压缩后补缺及压缩故障时的工作区读写。Owner 确认保留原生文件与终端权限，以群历史工具为本轮隔离验收范围。S2、S4 保持开放，交 Owner 验收。[S4 回执与安装包](../../../Shaco-Forge-Test/runs/V22-S4-CONTEXT-COMPRESSION-01/report.md)

群聊 0.2.0 与轻像素 0.1.27 已验证群级原生权限、按目标成员发送附件、项目引用及压缩选路覆盖。输入栏和侧栏群菜单已更新，S2 交 Owner 验收，保持开放。[工作区能力及运行证据](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-WORKSPACE-CAPABILITY-01/report.md)

## V2.2 多 Agent 聊天室 · 2026-11-24

Owner 已核验并接受规范主体。[V2.2 多Agent聊天室产品设计规范 V1.0](../01-product/SHACO-FORGE-V22-MULTI-AGENT-CHAT-SPEC-V1.0.md) 已按 Owner 最终决定同步群删除、共享角色、公共压缩默认配置及 AI 接话派发条件。Owner 已关闭 V2.2 S1，确认四张 UI 设计图并恢复 S2 实施授权。独立群聊插件 0.1.0 已在隔离 RC3 中完成真实模型两轮、原生审批和冷重开验证，S2 交 Owner 验收，保持开放。[S2 核心群聊回执](../../../Shaco-Forge-Test/runs/V22-S2-CORE-GROUP-CHAT-01/report.md)

群聊 0.1.1 与轻像素 0.1.22 已完成主题解耦纠偏。隔离 RC3 验证覆盖群聊独立明暗、轻像素启停及普通聊天和 Automation 视觉对照。S2 保持开放。[纠偏回执与安装包](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-THEME-DECOUPLING-01/report.md)

## 当前自有插件 · 2026-11-24

`V22-UI-THEME-DECOUPLING-01` 已实施，交 Owner 验收。产品自有 Bundle 为轻像素 0.1.21 和自动化 0.5.9。Braun 源码已退役，历史补丁继续按原顺序复放。最终装配补丁在首次安装和重试前清理旧包声明，并保留个人启停选择。

自动化独立加载时使用 RC3 默认明暗主题。正式 Electron 的隔离 Profile 中，六组轻像素截图与改动前逐图一致。当前用户的安装版本由其 Profile 管理。[视觉对照](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/visual-comparison.json) · [装配验证](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/assembly.json)

## 初始化时的工程基线

- V2.x 工程基线已建立。
- V2.0 开发准入已获 Owner 批准。
- V2.0 产品尚未完成。
- V2.1 和 V2.2 尚未开始。
- Architecture Owner 接受本轮政策字节同步、Document Rules、Document Map、Current State 和 QA README：RESULT = PASS，DIRECTION = ALIGNED。本次接受限于上述治理同步，不构成完整治理冻结（FULL_GOVERNANCE_FREEZE = NO）；protected 权限验证仍为 NOT_TESTED。

## V2.0 Desktop 定制架构

- Architecture Owner 正式裁决 `OWNER_DECISION = ACCEPTED`、`DIRECTION = ALIGNED`、`SCHEME_C = OWNER_ACCEPTED` 和 `PORTABLE_PLUGIN_DESIGN = ACCEPTED_STATIC_DESIGN`。方案采用通用 Harness UI 插件、各项目独立 Profile、Shaco 专属薄 Desktop Shell 和按需最小 Web 入口 Patch。首版兼容边界为固定 RC3。Windows 原生 Shell 职责由 Shaco Desktop Shell 承担。[Desktop 定制架构设计](../03-plans/V2.0/V20-DESKTOP-PLUGIN-CUSTOMIZATION-DESIGN-DRAFT.md)
- 原设计独审保留 `FAIL`（P0=0、P1=1、P2=2）。独立 Delta Review 确认外置 Bundle 构建、Host/Client 产物映射、lazy-CJS factory 和加载身份的设计纠偏通过（`P1_01_DELTA_REVIEW = PASS`）。Architecture Owner 正式裁决 `P1_01 = CLOSED / DESIGN_SCOPE_ONLY`。当前 `P0_OPEN = 0`、`P1_OPEN_IN_DESIGN = 0`、`P2_DEFERRED = 4`。[原独审 FAIL](../../../Shaco-Forge-Test/runs/V20-DESKTOP-CUSTOMIZATION-DESIGN-REVIEW-01/review.md) · [独立 Delta Review PASS](../../../Shaco-Forge-Test/runs/V20-PORTABLE-UI-PLUGIN-DESIGN-DELTA-REVIEW-01/review.md)
- 四项 P2 保留至相关实施或文档任务。
  - `P2-01` 区分正常卸载后的原生 fallback 与异常 Slot 占位。
  - `P2-02` 定向修正历史 R02/R07 源码引用。
  - `P2-03` 保留名 `desktop` 的 Profile 使用匹配 Desktop 的 CLI 或获准的 Profile-local 装配。
  - `P2-04` 区分受信本地 Profile YAML 与已解析展示字段的白名单校验边界。
- `FIRST_IMPLEMENTATION_SLICE_DESIGN_READY = YES`。`V20-S1-02B-PORTABLE-PLUGIN-SOURCE-01` 获准实施首片源码及静态验证。`IMPLEMENTATION_DETAILS = PENDING_VALIDATION`、`RUNTIME_VALIDATION_PENDING = YES`。

## V2.0 S1

- S1-00 = CLOSED，S1-01 = CLOSED。
- `S1_02A = BLOCKED`，COLD_INSTALL = NOT_RUN，DEPENDENCY_CLOSURE = NOT_ESTABLISHED。
- `PLUGIN_SOURCE_REVIEW = PASS / STATIC`。[插件源码静态审查](../../../Shaco-Forge-Test/runs/V20-S1-02B-PORTABLE-PLUGIN-CODE-REVIEW-01/review.md)
- Architecture Owner 接受独立构建和封包结果。`PLUGIN_ISOLATED_BUILD = PASS`、`PLUGIN_PACKAGE_OUTPUT = PASS`、`LOCKFILE_PROMOTION = PASS`。插件包级锁固定 tsdown 0.22.2 和 Rolldown 1.1.8。固定 RC3 根锁使用 Rolldown 1.1.1，此差异属于独立构建工具链。[构建复验回执](../../../Shaco-Forge-Test/runs/V20-PORTABLE-PLUGIN-ISOLATED-BUILD-RECHECK-01/evidence/result.json)。退役前的包级锁可由 Git 修订 `5af6595:bundles/harness-ui-customization/pnpm-lock.yaml` 查阅。
- `RUNTIME_LOAD = NOT_TESTED`、`HOT_SWAP_RUNTIME_VERIFIED = NO`。
- `S1_02B = IN_PROGRESS`。S1-02B 装配与 S1-03 验证仍待执行，`S1_CLOSURE = NO`。
- `V20-S1-02A-NETWORK-RECOVERY-01` 核验到 Worker 仍指向 `127.0.0.1:7897`。宿主监听和 Worker 可达性待核验，本轮未重发 Registry 请求。
- 下一门禁为确认现有代理的宿主监听和可达性，再在相应 Worker 中完成一次有界代理 HEAD。冷安装仍须完成固定依赖与 Windows x64 闭包审查、安装进程停止、写入与容量控制、有效环境与锁校验，并通过独立审查。

## V2.0 UI 工作流程

- `UI_WORKFLOW = OWNER_APPROVED_PLAN`；[UI 设计规范](../01-product/SHACO-FORGE-UI-DESIGN-SPEC.md)规定真实插件验证、原版采集、用户模板确认、分片实施与最终验收。上述 S1 构建、封包及锁同步结果不代表真实装载通过。`UI_TEMPLATE = NOT_PROVIDED`、`UI_BASELINE_CAPTURE = NOT_STARTED`、`UI_PLUGIN_CLOSURE = NO`。

- `OFFICIAL_RC3_WORKSPACE_VISIBILITY = PASS`。复用本机官方 RC3 安装，一次正常启动请求后确认原版 Workspace、Sidebar 和聊天区可见，窗口留给用户查看。使用已有 Profile，未采集截图。`SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED`。[启动验证](../../../Shaco-Forge-Test/runs/V20-UI01-EXISTING-RC3-LAUNCH-01/report.md)

- `RC3_ACTIVE_WORKTREE_STATUS = VERIFIED_ARCHIVE_EXTRACTED`；`RC3_ACTIVE_WORKTREE_PATH = C:\Project\Shaco-Forge-V2.0\Shaco-Forge-Test\runs\V20-S1-RC3-ACTIVE-WORKTREE-01\source`；`SOURCE_BASIS = FROZEN_ARCHIVE`；`SOURCE_GIT_METADATA = ABSENT`；`UPSTREAM_SOURCE_UNCHANGED = YES`。`DEPENDENCY_INSTALL = NOT_RUN`、`DESKTOP_BUILD = NOT_RUN`、`RUNTIME_LOAD = NOT_TESTED`；`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。

- `V20-UI01-RC3-DEV-REUSE-PATH-CORRECTIVE-01`：Owner 将唯一测试快照文件名差异限定裁决为 `ACCEPTED_LIMITED_NON_RUNTIME_PATH_DIFFERENCE`，不声明源码整树完全一致。历史依赖和构建产物已独立迁移；一次官方开发启动在准备项目依赖链接时遇到 `EPERM` 并退出，Workspace 未显示。pnpm 运行前自动安装校验尝试因无 TTY 中止，未完成冷安装。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`、`SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED`。

- `V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01`：开发进程已配置 `verifyDepsBeforeRun=false`，junction 与 Windows 长路径问题通过活动源码中的 TEST_ONLY 开发脚本适配处理，变更待独立 Review。短路径 Primary Runtime 自检通过；Electron 主进程加载前触发 `EXCEPTION_BREAKPOINT`，Workspace 和 Sidebar 未验证。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`、`SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED`。

- `V20-UI01-ELECTRON-STARTUP-CORRECTIVE-01`：TEST_ONLY 资源监控候选修复通过 9 项定向测试；Electron 崩溃根因及上一轮完整后代进程状态仍未确认，未重复启动。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`、`SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED`。

- 用户在普通 Windows PowerShell 报告：未发现匹配活动源码或上一任务路径的进程、四个已记录 PID 或指定调试端口监听；该快照不能排除已脱离或重新归属的后代。Electron 异常原因和完整进程树状态仍未确认，未重复开发启动。

- `V20-UI01-ELECTRON-ENV-COMPARISON-01` 经 Owner 接受（`PASS / ALIGNED`）。同一 Electron 44.7.0 空白探针在 Codex 受限环境触发 `0x80000003`，在获准的普通 Windows 交互会话进入 Ready 并以 0 退出。沿用隔离 Profile 与现有 TEST_ONLY 适配后，`RC3_DEVELOPMENT_LAUNCH = PASS`、`WORKSPACE_VISIBLE = YES`、`SIDEBAR_VISIBLE = YES`，窗口已保留。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`、`SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED`。 [启动指南](../06-testing-acceptance/V20-RC3-DEVELOPMENT-DESKTOP-STARTUP.md) · [成功 Evidence](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/report.md)

- `V20-UI01-SHACO-PLUGIN-RUNTIME-01` 实测 `SHACO_PLUGIN_RUNTIME_LOAD = PASS`，限 RC3 项目开发版的品牌名称 Slot。隔离 Profile 使用原生安装，配置后经应用与 Host 重启显示 Shaco Forge。同一窗口中禁用恢复原生品牌，重新启用恢复 Shaco Forge。原版 Sidebar 与聊天基础交互通过，窗口已保留。待 Architecture Owner 审阅。 [装载证据](../../../Shaco-Forge-Test/runs/V20-UI01-SHACO-PLUGIN-RUNTIME-01/report.md)

- `V20-UI-BRAND-VISUAL-01` 首轮外观候选 `0.2.0` 已构建封包，用户指定 Logo 及 Workspace 配色已通过候选包定向测试。项目隔离 Profile 的真实装载、禁用回退与重新启用待切换候选包验证，视觉确认待用户。 `S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [候选证据](../../../Shaco-Forge-Test/runs/V20-UI-BRAND-VISUAL-01/report.md)

- V1 产品 Logo 和 Workspace 参考图已归档。候选 `0.3.0` 沿用 `shaco-symbol.svg`，应用 V1 Workspace 配色与字体层级。构建、封包及启停定向测试通过，待真实装载和用户视觉确认。 [素材证据](../../../Shaco-Forge-Test/runs/V20-UI-BRAND-ASSETS-V1-01/report.md) · [样式候选证据](../../../Shaco-Forge-Test/runs/V20-UI-BRAND-STYLE-V1-01/report.md)

- `V20-UI-V1-RUNTIME-IDENTITY-01`：隔离 Profile 落盘插件和当前已打开 Workspace 的已解析 Client 对应 `0.3.4` 封包；当前生效样式与该候选一致，Host 已解析入口与封包一致。用户称所附截图为 0.3.4，截图瞬间的窗口 target 未独立绑定。历史 `0.1.0` 实测与 `0.3.3` 临时样式预览分别保持原有限定，不代表 0.3.4 功能验收。Architecture Owner 随后接受该版本的 UI V1 视觉效果。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。[运行身份核验](../../../Shaco-Forge-Test/runs/V20-UI-V1-RUNTIME-IDENTITY-01/report.md)

- Architecture Owner 已裁决 `APPROVED_UI_PLUGIN = 0.3.4`、`UI_V1_OWNER_VISUAL_ACCEPTANCE = PASS`、`UI_V1_VISUAL_STATUS = CLOSED`。关闭范围仅覆盖 UI V1 视觉验收。`UI_PLUGIN_CLOSURE = NO`。 [UI V1 设计与验收](../01-product/SHACO-FORGE-UI-DESIGN-SPEC.md)
- `V20-S1-DESKTOP-SHELL-BRAND-01` 已形成方案 C 的 Windows Shell 补丁候选。固定 RC3 归档复放和定向验证通过，覆盖品牌名、窗口与托盘图标、About、独立数据根及外部协议隔离。`APP_ID_STATUS = OWNER_DECISION_PENDING`，`SHELL_RUNTIME = NOT_TESTED`。候选待独立审查，目录试包依 Runtime Assembly 门禁。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。[Shell 补丁](../../apps/desktop/patches/README.md) · [任务证据](../../../Shaco-Forge-Test/runs/V20-S1-DESKTOP-SHELL-BRAND-01/report.md)

- `V20-S1-SHELL-POLICY-CORRECTIVE-01`：Windows unsigned Shell 候选已实施强制更新策略隔离及开发路径对齐，固定 RC3 复放和定向测试通过，待独立 Delta Review；原 Shell 独审 `FAIL / MINOR_DRIFT` 保留。试包 ID 规则 `invalid.<随机十六进制标识>.shacoforge`，具体值待后续确定。`PACKAGED_MANIFEST = NOT_TESTED`、`SHELL_RUNTIME = NOT_TESTED`、`SHELL_CLOSED = NO`、`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。[纠偏证据](../../../Shaco-Forge-Test/runs/V20-S1-SHELL-POLICY-CORRECTIVE-01/report.md) · [原独审](../../../Shaco-Forge-Test/runs/V20-S1-DESKTOP-SHELL-BRAND-INDEPENDENT-REVIEW-01/report.md)


- Architecture Owner 已裁决 `SHELL_PATCH_CANDIDATE = OWNER_ACCEPTED`、`SHELL_POLICY_DELTA_REVIEW = PASS`、`DIRECTION = ALIGNED`。接受的补丁 SHA-256 为 `a72e9b2b78c0eb1169717e1d71b721cb6f19c541907dbd61d059607274a283e6`，范围限源码、配置、补丁复放与定向验证。上述原独审 FAIL 为历史结论。`PACKAGED_MANIFEST = NOT_TESTED`、`SHELL_RUNTIME = NOT_TESTED`、`SHELL_CLOSED = NO`。 [Shell Delta 独审](../../../Shaco-Forge-Test/runs/V20-S1-SHELL-POLICY-DELTA-REVIEW-01/report.md)
- `V20-S1-DIRECTORY-PACKAGE-ADMISSION-PATH-01` 判定 `DIRECTORY_PACKAGE_ADMISSION = NO_GO`。先完成 S1-02A 冷安装准入与依赖闭包，再经单独授权正式装配。已有固定 RC3 的真实本地 Git 对象，干净 checkout 待核。当前 Worker 缺包装所需的 VS C++ 探测入口，获准宿主的 VS/SDK、试包配置和精确 App ID 待核。强制 ASAR 冒烟仍查找官方旧 EXE 名称，须经 Owner 授权纠偏。下一项为 S1-02A 安装准入纠偏与独审。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [目录包准入 Evidence](../../../Shaco-Forge-Test/runs/V20-S1-DIRECTORY-PACKAGE-ADMISSION-PATH-01/report.md)
- `V20-S1-RC3-OFFICIAL-PACKAGING-MINIMAL-ADAPT-01` 核对了非发行目录试包入口 `pnpm run package:desktop:win:x64:unsigned --dir`。新增独立 Packaging Patch，使官方 Smoke 复用 Windows 产品名 `Shaco Forge.exe`，正反复放及定向检查通过。目录包和真实包内 Smoke 均未执行。当前 `EXPERIMENTAL_PACKAGE_TRIAL = NOT_READY`，待 Owner 授权隔离试包并落实固定 Git checkout、宿主 VS/SDK、试包配置与依赖获取隔离。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [试包路径 Evidence](../../../Shaco-Forge-Test/runs/V20-S1-RC3-OFFICIAL-PACKAGING-MINIMAL-ADAPT-01/report.md)
- `V20-S1-OFFICIAL-PACKAGING-PREFLIGHT-01` 已核对隔离 RC3 Git checkout、应用两份批准的补丁及正式资源，并准备一次性 App ID。官方 `--dir --check` 实际退出 `1`，首个阻断为 `vswhere.exe ENOENT`。15 份锁定 Primary Runtime 归档已迁入私有缓存，完整依赖及缓存闭包待验证。非发行目录试包准入为 `NO_GO`，完整构建为 `NOT_TESTED`。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [试包前置检查 Evidence](../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-PACKAGING-PREFLIGHT-01/report.md)
- 经用户授权安装 VS 2022 Build Tools 17.14、MSVC v143 x64/x86 与 Windows SDK 26100。官方 `vswhere` 能识别实例，SDK 头文件及 x86/x64 库已核对。原隔离 RC3 checkout 的官方 `--dir --check` 复跑退出 `0`，已解除上述工具链阻断。完整目录构建和实际包内 Smoke 仍为 `NOT_TESTED`，正式 S1 门禁继续适用。 [安装及复跑证据](../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-PACKAGING-PREFLIGHT-01/vs2022-toolchain/report.md)
- `V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01` 已准备任务专属的固定 RC3 Git checkout，应用两份已核验补丁及品牌资源，13 个源码链接已验。完整构建的写入范围、后代收尾和容量停止边界尚未得到验证，结论为 `BLOCKED_BEFORE_BUILD`，构建次数为 `0`。完整依赖尚待迁入核验，无目录试包产物。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [试包准入证据](../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/report.md)
- `V20-S1-MINIMAL-PACKAGING-EXECUTION-PLAN-01` 已测量候选资产，选定输入约 3.07 GiB 已分配，已知项共存场景约 4.13 GiB 逻辑量，完整峰值和 9 GiB 是否足够仍为 `UNKNOWN`。已核验 Electron ZIP 可复用，官方仍需获取原始 checksum。无害 Windows Job 三代进程停止测试通过。建议由 Owner 先批准限容 NTFS 卷、受限身份和 Job 的载体验证，当前 `EXPERIMENTAL_BUILD = NO_GO`。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [最小执行方案与测量](../../../Shaco-Forge-Test/runs/V20-S1-MINIMAL-PACKAGING-EXECUTION-PLAN-01/report.md)
- `V20-S1-ISOLATED-BUILD-CARRIER-VALIDATION-01` 在创建 VHDX 前阻断。当前低完整性令牌无卷管理权限，Windows Storage CIM 只读查询失败。未创建或挂载镜像，卷内外写入、容量及卷内 Job 收尾待核验，依赖未迁入。待 Owner 提供任务专属限容 NTFS 卷及受限执行身份。完整构建未执行。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [载体预检证据](../../../Shaco-Forge-Test/runs/V20-S1-ISOLATED-BUILD-CARRIER-VALIDATION-01/report.md)
- `V20-S1-NORMAL-DESKTOP-PACKAGING-01` 依 Owner 最新授权，非发行开发试包改用普通隔离工作区，取消 VHDX、硬配额及进程专项门禁。完成依赖迁移，在普通非管理员通道实际执行一次官方 `unsigned --dir`，workspace build 因品牌资源测试与共享 locale 的 TypeScript 错误退出 `1`。单独兼容补丁通过正反复放、Host/Client 定向编译及打包测试，完整目录包和官方 Smoke 待重跑。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [首次构建与定向复验](../../../Shaco-Forge-Test/runs/V20-S1-NORMAL-DESKTOP-PACKAGING-01/report.md)
- `V20-S1-DESKTOP-PACKAGING-RETRY-01` 复用原试包树，补齐构建 PATH 中的系统 PowerShell，分别用可复放补丁修正 Python RECORD 深路径核验和 Windows unsigned 短输出路径。本轮第四次官方 `unsigned --dir` 退出 `0`，官方包后 Smoke 退出 `0`。已核对 `Shaco Forge.exe`、ASAR、App ID、升级配置隔离及 Runtime，GUI 冷启动为 `NOT_TESTED`。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [重跑和产物证据](../../../Shaco-Forge-Test/runs/V20-S1-DESKTOP-PACKAGING-RETRY-01/report.md)
- `V20-S1-SHACO-PROFILE-BRAND-DEFAULT-01` 已在 Windows Shaco Shell 的原生 Profile 初始化入口增加默认 `brandName: Shaco Forge`，仅适用于新 Profile。既有配置、重复启动及原生 bundle 启停的定向测试通过，通用 UI 插件 0.3.4 延续现有包。本次修正的重打包和 GUI 冷启动为 `NOT_TESTED`。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [Profile 默认值证据](../../../Shaco-Forge-Test/runs/V20-S1-SHACO-PROFILE-BRAND-DEFAULT-01/report.md)
- `V20-S2-AUTO-ENTER-WORKSPACE-01` 已实现 Windows Shaco Shell 在 Host 就绪后自动进入 Workspace，无账号和 API Key 的定向启动验证通过。显式登录、失败恢复和退出的定向测试通过。可复放补丁叠加在 Profile 品牌默认值之后，两项的合并打包及新 Profile GUI 冷启动仍为 `NOT_TESTED`。 [自动进入 Workspace 证据](../../../Shaco-Forge-Test/runs/V20-S2-AUTO-ENTER-WORKSPACE-01/report.md)
- `V20-S2-DESKTOP-INTEGRATED-BUILD-01` 合并 Profile 默认品牌和 Workspace 自动进入补丁，Windows x64 unsigned 目录构建及官方包内 Smoke 均退出 `0`。全新独立 Profile 实测无账号、无 API Key 直接进入 Workspace，并自动写入 `brandName: Shaco Forge`。原生离线安装启用固定 0.3.4 后，真实 renderer 的 Logo、名称、配色通过。原运行窗口和 Profile 未操作。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [合并构建与 GUI 验证](../../../Shaco-Forge-Test/runs/V20-S2-DESKTOP-INTEGRATED-BUILD-01/report.md)
- `V20-S2-BUILTIN-BRAND-INTEGRATION-01` 已生成新的 Windows x64 unsigned 目录候选，官方构建和 Smoke 均退出 `0`。全新无凭据隔离 Profile 实测首次显示 Workspace 前品牌已就绪，内置 0.3.4 无需手动安装或启用。侧栏及 Settings 清单隐藏通过，实际 Host 拒绝停用、卸载及替换，原窗口、Profile 和旧产物保留。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [内置品牌实测](../../../Shaco-Forge-Test/runs/V20-S2-BUILTIN-BRAND-INTEGRATION-01/report.md)
- `V20-S2-ACCOUNT-UI-REMOVAL-01` 已形成 Windows 专属账号入口补丁，定向测试和正反复放通过。工作区保留设置、反馈及模型配置，隐藏客户可见的登录／退出、余额、购买和用途引导。中性错误提示及 Host 认证保留，账号退出或过期后继续显示工作区。新补丁未打包，真实 GUI 待验证。`S1_02A = BLOCKED`、`S1_02B = IN_PROGRESS`、`S1_CLOSURE = NO`。 [账号入口实现与验证](../../../Shaco-Forge-Test/runs/V20-S2-ACCOUNT-UI-REMOVAL-01/report.md)
- `V20-S2-ACCOUNT-UI-GUI-ACCEPTANCE-01` 已生成独立 Windows x64 unsigned 目录候选，官方构建和包后 Smoke 均退出 `0`。全新无账号无 Key 的隔离 Profile 实测直接进入 Workspace，内置 0.3.4 首帧生效。「更多」仅显示设置和反馈，Settings／Models 可访问，账号、余额、充值及用途入口未显示，Provider／API Key／Base URL 可访问。异常分支复用已通过的定向测试。本轮无真实凭据或模型调用。`S1_02A=BLOCKED`、`S1_02B=IN_PROGRESS`、`S1_CLOSURE=NO`、`S2_CLOSURE=NO`。 [验收证据](../../../Shaco-Forge-Test/runs/V20-S2-ACCOUNT-UI-GUI-ACCEPTANCE-01/report.md)
- `V20-S2-PIXEL-DEFAULT-INTEGRATION-01` 已生成独立 S2-pixel Windows x64 unsigned 候选。内置轻像素 UI 0.1.8 替换 0.3.4，浅色环境在无显式偏好时默认启用。官方构建和包内 Smoke 退出 `0`。全新隔离 Profile 验证首屏、两处列表隐藏、Host 管理保护和左下角齿轮直达设置。正式门禁保持原状态。 [集成与真实 GUI](../../../Shaco-Forge-Test/runs/V20-S2-PIXEL-DEFAULT-INTEGRATION-01/report.md)
- `V20-S4-WINDOWS-INSTALLER-CANDIDATE-01` 已生成 Windows x64 非发行未签名 NSIS 候选，官方构建及包内 Runtime Smoke 退出 `0`。源码补丁栈完整复放，包内确认 Shaco 标识、轻像素 UI 0.1.8 与最新助手身份。宿主未安装，VM 真实安装、启动与卸载验收待进行，各阶段正式状态不变。 [安装器与验证证据](../../../Shaco-Forge-Test/runs/V20-S4-WINDOWS-INSTALLER-CANDIDATE-01/report.md)
- `V20-S4-VM-INSTALL-ACCEPTANCE-01` 在 Fresh-Windows-11 通过 SSH 完成干净安装、首次启动、独立注册、卸载和数据保留验收。与原版同时安装时，单独卸载 Shaco Forge 也退出 `0`，DeepSeek 主进程继续运行，注册、`dsh://` 和抽检文件不变，Shaco 三处测试数据保留。宿主未安装或卸载，各阶段正式状态不变。 [VM 验收证据](../../../Shaco-Forge-Test/runs/V20-S4-VM-INSTALL-ACCEPTANCE-01/report.md)
- `V20-S5-RELEASE-READINESS-01` 复核 S4 未签名候选和补丁身份一致，正式发布仍为 `NO_GO`。有效缺口为 S1 正式冷装配与闭包、S2/S3 候选回执归并或补证、S4 正式身份、签名、更新回滚及许可，以及同一候选的独立 Review 和 Owner 裁决。各阶段状态保持原样。 [正式交付就绪审阅](../../../Shaco-Forge-Test/runs/V20-S5-RELEASE-READINESS-01/report.md)
- `V20-S5-MINIMAL-DELIVERY-BASELINE-01` 已固定 S4 未签名 NSIS 可用候选，复核 15 份补丁、产物及 VM 回执一致。依 Owner 最新决定，V2.0 交付范围不含更新或升级回滚。公开发行仍待正式版本和 App ID、签名、分发许可及既有门禁回执。受保护 Contract 未改，各阶段状态保持原样。 [最小交付基线](../../../Shaco-Forge-Test/runs/V20-S5-MINIMAL-DELIVERY-BASELINE-01/report.md)
- `V20-S5-FORMAL-IDENTITY-LICENSE-01` 已完成源码定向验证：Windows 正式 App ID `com.shacoforge.desktop` 对应产品 `2.0.0`，内部保留 RC3。既有 S4 安装器哈希不变。已盘点实际随包许可，部分依赖声明覆盖、品牌素材公开分发归属及签名主体待证。首发范围仍仅全新安装，各阶段正式状态不变。 [正式身份和许可核对](../../../Shaco-Forge-Test/runs/V20-S5-FORMAL-IDENTITY-LICENSE-01/report.md)
- `V20-S5-SHACO-01-INSTALLER-01` 依 Owner 最新决定，Windows 首发对外版本改为 `0.1`，技术版本 `0.1.0`，App ID `com.shacoforge.desktop`，内部仍为 RC3。新未签名 x64 NSIS 已构建，官方 Smoke 通过，旧 S4 保留。来宾存在旧验收 AppData，新身份 VM 验收为 `NOT_TESTED`。各阶段正式状态不变。 [0.1 构建证据](../../../Shaco-Forge-Test/runs/V20-S5-SHACO-01-INSTALLER-01/report.md)
- `V20-S5-SHACO-01-VM-ACCEPTANCE-01` 在 Fresh-Windows-11 干净基线通过 SSH 实测 Shaco Forge 0.1 安装、首次启动、独立 App ID 注册、卸载和三处数据保留。安装及卸载退出 `0`。本来宾未装原版，0.1 共存实测仍为 `NOT_TESTED`，原版目录及 `dsh://` 注册状态保持不变。各阶段正式状态保持原样。 [0.1 VM 验收](../../../Shaco-Forge-Test/runs/V20-S5-SHACO-01-VM-ACCEPTANCE-01/report.md)
- `V20-S5-DISTRIBUTION-LICENSE-01` 已核对 0.1 实际安装器和随包声明，独立补齐 5 份已核验许可原文。剩余第三方声明和 Logo、像素素材及字体子集来源的覆盖有缺证，`LICENSE_READY=NO`，公开下载待 Owner 裁决。各阶段正式状态不变。 [分发许可审阅](../../../Shaco-Forge-Test/runs/V20-S5-DISTRIBUTION-LICENSE-01/report.md)
- `V20-S5-GITHUB-DEFAULT-BRANCH-01` 已将 GitHub 产品仓库的默认分支由 `main` 切换至 `release/shaco-0.1-source`（`bb7cd8cb17e354b741309673ced93d67bfc3010f`）。GitHub REST 设置与远端 Git `HEAD` 均已验证，原 `main` 仍指向 `e62295c2e782099bfbbb5ffd8aa6e2dd5182221e`。 [现归档为 Shaco-Forge-0.1-Archive](https://github.com/zhang960526/Shaco-Forge-0.1-Archive)

## Shaco 计划插件

- `V20-SHACO-PLAN-MINIMAL-01`：独立 Bundle 0.1.0 在产品 RC3 运行时的隔离 Web Workspace 与真实模型完成两步验收。原会话生成草案，用户改选执行者后由原生 subagent 执行一次，父会话收到结果，重新打开窗口显示 2/2。安装版 Electron 内装载待验证，交 Architecture Owner 验收。[闭环回执](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-MINIMAL-01/report.md)

- `V20-SHACO-PLAN-SIDEBAR-01`：Shaco 计划 0.1.2 在隔离 RC3 Workspace 验证草案生成后自动打开右侧「计划详情」，关闭后可手动重开并编辑执行。真实两步计划均完成，S2 使用改选的原生子 Agent；另以固定快照核对当前步骤 5/9 及旧版平铺显示。[验证回执](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-SIDEBAR-01/result.json)
- `V20-SHACO-PLAN-FLOAT-01`：Shaco 计划 0.1.3 在隔离 RC3 轻像素 Workspace 中以固定步骤快照验证对话标签下的进度卡、右侧 STP 详情、草案编辑及窄栏布局。Host 构建产物与 0.1.2 一致。[UI 验证](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-FLOAT-01/result.json) · [实测截图](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-FLOAT-01/workspace.png)
- `V20-SHACO-PLAN-STEP-EDIT-01`：0.1.5 在隔离 RC3 轻像素 Workspace 通过草案步骤只读预览、单步取消与持久化保存、重开读回和过期修改拒绝测试。[验证回执](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-STEP-EDIT-01/result.json)
- `V20-SHACO-PLAN-PAUSE-01`：0.1.8 本地 Git 恢复点为 `1da0550`。0.1.9 在独立 RC3 Workspace 通过步骤边界暂停／继续的真实三步验收：S2 原生子 Agent 收尾后停在 2/3，原父会话接纳一次恢复消息并完成 S3；重复继续没有新增委派。[运行回执](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-PAUSE-01/result.json) · [会话日志核对](../../../Shaco-Forge-Test/runs/V20-SHACO-PLAN-PAUSE-01/audit.json)
- `V20-DUAL-SESSION-CAPABILITY-01`：隔离 RC3 双根会话研究验证了同一活跃子 Agent 在 S3 内串行工具边界暂停／继续，以及 A 与 B 的关联问答。A 页面经 QA 展示适配器可回答 B 的原生审批；本地 spawn 子 Agent 的审批在委派策略 `never` 下被拒绝。整体 PARTIAL，未实施正式双 Session 改造，待 Architecture Owner 裁决。[能力验证报告](../../../Shaco-Forge-Test/runs/V20-DUAL-SESSION-CAPABILITY-01/report.md)
- `V20-DUAL-SESSION-FIRST-01`：Shaco 计划 0.2.0 在隔离 RC3 Workspace 通过双根会话实测。确认后并发重复请求只创建一个同工作区的执行会话 B；A 留在原位并在 B 活动期间回复普通问题；B 使用确认时的模型配置，原生委派一次子 Agent，两个会话共用计划进度和步骤边界暂停／继续。[验收报告](../../../Shaco-Forge-Test/runs/V20-DUAL-SESSION-FIRST-01/report.md)
- `V20-SINGLE-CHAT-TASKS-01`：自动化插件 0.3.0 在隔离 RC3 Web Workspace 通过单主对话、双任务并行可见、按任务打开详情、暂停／继续和真实子 Agent 验证。已绑定 B 在普通工作区列表中隐藏。安装版待复测。[验证记录](../../../Shaco-Forge-Test/runs/V20-SINGLE-CHAT-TASKS-01/report.md)
- `V20-TASK-CHAT-NAV-01`：0.3.1 恢复 A 消息列同宽进度条，可切换并控制多个任务。「查看计划详情」打开可编辑草案的右侧标签；顶部任务目录进入可聊天的 B，左侧普通会话行隐藏。隔离 RC3 Web 实测通过，安装版待手动更新。[验收结果](../../../Shaco-Forge-Test/runs/V20-TASK-CHAT-NAV-01/result.json)
- 自动化插件 0.3.2 将进度集中在 A 的消息列，按任务数露出最多两层背卡。右侧保留计划编辑与执行。真实双任务控制和 1 至 4 项的固定状态视觉验证通过。[验证记录](../../../Shaco-Forge-Test/runs/V20-PLAN-STACK-UI-01/design-qa.md)
- 自动化插件 0.3.3 缩小主对话进度卡并加入轻投影和上下切换动效。同宽三计划卡高由 128 px 降至 101 px。隔离 RC3 实测双向 200 ms、卡面 8 px、背卡 2 px，快速连续切换及减少动态效果设置通过。[动画与尺寸验证](../../../Shaco-Forge-Test/runs/V20-PLAN-CARD-MOTION-01/visual-result.json) · [双任务验证](../../../Shaco-Forge-Test/runs/V20-PLAN-CARD-MOTION-01/result.json)
- 自动化插件 0.3.4 将主卡翻页调整为 260 ms 三段过渡。隔离 RC3 的不同进度快照验证了两个翻页方向、背卡 2 px 阶梯、控制器位置、快速连点及减少动态效果。[浏览器采样](../../../Shaco-Forge-Test/runs/V20-PLAN-PIXEL-TURN-01/visual-result.json)
- 自动化插件 0.3.5 的主卡用砖红像素格标记已完成步骤，运行前沿三个灰块以 1.4 秒循环。暂停冻结，失败保留完成比例，全部完成后满格静止。步骤填充和上下切换均为 200 ms。隔离 RC3 用固定快照验证五种状态及窄栏显示。[动态预览](../../../Shaco-Forge-Test/runs/V20-PLAN-PIXEL-METER-01/pixel-progress.gif) · [测试结果](../../../Shaco-Forge-Test/runs/V20-PLAN-PIXEL-METER-01/visual-result.json)
- `V20-AUTOMATION-SLICE2`：0.4.0 在隔离 RC3 Web 以真实模型验证同一活进程、本地子 Agent 的 S3 内安全暂停。按钮和来源对话自然语言两次均在第 4 项收尾后停稳，原 childId、runId 恢复并完成 5–10，追加零重复。多任务隔离、异常身份及 Slice 1 回归通过，交 Architecture Owner 验收。[执行证据](../../../Shaco-Forge-Test/runs/V20-AUTOMATION-SLICE2/report.md)
- `V20-AUTOMATION-SLICE2` 安装版 0.4.0 手动验收通过（2026-11-22）。A 以自然语言在同一 S3 的 `04.txt`、`07.txt` 收尾后两次停稳，恢复后分别从 `05.txt`、`08.txt` 继续。两次的 childId、runId 一致；启动和完成日志各为 01–10 顺序十行，零缺失、零重复。S1–S4 全部完成，S4 判定 `FILE_CHECK_PASS`。[两次暂停时间线与身份、文件证据](../../../Shaco-Forge-Test/runs/V20-AUTOMATION-SLICE2/report.md#安装版-040-手动验收)
- `V20-AUTOMATION-SLICE3`：自动化插件 0.5.0 在隔离 RC3 验证了 A 只读查询、向指定 B 的 queue／显式 steer 问答，以及 A 处理 B 的原生审批。核对了多任务和请求 ID 隔离、迟到回答、允许／拒绝／取消／到期及本地子 Agent 原生 never 拒绝。步内暂停恢复回归通过；现有 Electron 包独立 Profile 实测了真实问答与允许一次。交 Architecture Owner 验收。[实施与证据](../../../Shaco-Forge-Test/runs/V20-AUTOMATION-SLICE3/report.md)
- 自动化插件 0.5.1 在来源对话 A 的顶部按会话汇总六类任务通知。悬浮或点击铃铛展开，点击通知标为已读并进入对应 B，任务红点与铃铛共用持久化未读状态。隔离 RC3 双任务实测覆盖真实问题、审批、完成及受阻，通知处理期间 A 原生会话日志逐字节一致。[双任务实测](../../../Shaco-Forge-Test/runs/V20-TASK-NOTIFICATIONS-01/result.json) · [六类通知样式样本](../../../Shaco-Forge-Test/runs/V20-TASK-NOTIFICATIONS-01/six-types-preview.png)
- 自动化插件 0.5.2 将未读角标和红点限定在通知菜单。通知使用两行摘要；点击后 A 的计划详情定位原文，任务菜单仍可进入 B。真实问题和审批在通知标读后仍待处理，A 日志保持一致。隔离 RC3 使用轻像素主题 0.1.14 验证三个菜单的阶梯尖角、长标题与窄窗口。[布局核对](../../../Shaco-Forge-Test/runs/V20-NOTICE-MENU-LAYOUT-01/visual-result.json) · [真实任务验证](../../../Shaco-Forge-Test/runs/V20-NOTICE-MENU-LAYOUT-01/live/result.json)
- 自动化插件 0.5.3 更新通知筛选器：漏斗按钮与选项为 12.5px，选项行高 31px，选中使用浅暖灰及深灰勾选。隔离 RC3 验证八项筛选、内部滚动、键盘选择和 Escape 收起。[实测截图](../../../Shaco-Forge-Test/runs/V20-NOTICE-FILTER-01/filter-open.png) · [验证结果](../../../Shaco-Forge-Test/runs/V20-NOTICE-FILTER-01/visual-result.json)
- 自动化插件 0.5.4 将通知条目与自动化任务列表接到同一执行对话入口。点击未读通知后只标读该条并进入对应 B；进度卡上的「计划详情」单独打开右侧标签。隔离 RC3 在两个历史执行会话上验证了六类通知的跳转。[验证结果](../../../Shaco-Forge-Test/runs/V20-NOTICE-OPEN-SESSION-01/visual-result.json)
- 自动化插件 0.5.5 将 B 发起的权限审批限定在 B 的原生对话界面处理。A 通过铃铛提醒，点击通知仅标读并进入对应 B。隔离 RC3 实测允许一次和拒绝，两个决定均记在 B；允许的测试标记仅写入一次。[验收记录](../../../Shaco-Forge-Test/runs/V20-NOTICE-APPROVE-IN-B-01/result.json)
- 自动化插件 0.5.6 允许执行主控 B 在收到当前委派步骤的子 Agent 结束回执后，于同一步骤发起原生提问或为具体文件操作申请权限。隔离 RC3 中，用户从 A 的铃铛进入 B，选择“保留两份”后旧文件和新副本均核对通过。另两次原生写入申请分别验证了允许后写入、拒绝后受阻且文件未创建。三次运行的子 Agent 均保留原生审批策略。[原生会话与工具回执](../../../Shaco-Forge-Test/runs/V20-DELEGATED-HANDOFF-01/native-audit.json) · [准入边界验证](../../../Shaco-Forge-Test/runs/V20-DELEGATED-HANDOFF-01/boundaries.json)
- 自动化插件 0.5.7 在提交草案时一并生成计划短标题。用户指定的名称优先，完整目标和步骤标题分别保留。隔离 RC3 实测同一 A 创建两个计划，分别沿用指定名称和自动起名，进度卡、计划详情、任务列表、完成通知、B 会话名称及任务切换均核对通过。已有计划可继续按原目标显示。[双计划验证结果](../../../Shaco-Forge-Test/runs/V20-PLAN-TITLE-01/live/result.json)
- Windows 普通插件目录版 `S5-userplugins` 默认安装轻像素 UI 0.1.16 和自动化任务 0.5.7。正式 Profile 已完成启动；隔离 Profile 的包内 Host 已验证两者启停、卸载、重启保留和替换安装。[管理验证](../../../Shaco-Forge-Test/runs/V20-PROFILE-DEFAULT-PLUGINS-01/management-check.json)


## GitHub 独立仓库迁移（进行中）

- `V20-GITHUB-STANDALONE-REPOSITORY-INIT-CONTINUE = IMPLEMENTED / OWNER_ACCEPTANCE_PENDING`：原仓库已改名并归档为 `zhang960526/Shaco-Forge-0.1-Archive`，Repository ID `1383290823`；默认分支及原分支、Tag 指向保持。新私有独立仓库 `zhang960526/Shaco-Forge` 的 Repository ID 为 `1469601266`，`main` 已推送唯一无父初始提交 `f86840753c1cb8039792b493798ebf440b236fcc`，远程树已核验。
- 已有 `Shaco-Forge-Legacy` 与 `Shaco-Forge-Development` 未修改。正式开发目录 `C:\Project\Shaco-Forge-V2.0\Shaco-Forge` 已切换至新仓库独立历史，当时的 `origin` 为 `https://github.com/zhang960526/Shaco-Forge.git`，`main` 跟踪 `origin/main`。旧 Git 元数据及索引保存在 `C:\Project\Shaco-Forge-V2.0\V20-GITHUB-FINALIZE-BACKUP\old-product-original.git`，独立源码快照保留。此记录待 Architecture Owner 验收，不标记 CLOSED。
- 本仓库为 Private，保留上游及字体许可声明；Shaco 自有源码及素材的许可范围仍以各自明确声明为准。固定 RC3 上游和完整 Runtime 需按源码说明准备；本次迁移未重建 Desktop 或重跑自动化功能测试。

- `SF-RC3-PROMPT-CONTEXT-IMPLEMENTATION-01` 已进入 Windows 补丁链并生成 `S5-prompt-01b` 目录包。同前缀回放和定向功能验证通过，交 Architecture Owner 验收。[回执](../../../Shaco-Forge-Test/runs/SF-RC3-PROMPT-CONTEXT-IMPLEMENTATION-01/REPORT.md)
