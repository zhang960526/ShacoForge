# Shaco Forge V2.0 Desktop 定制架构设计

**当前实现（2026-11-24）**　旧 Braun 插件已退役。自有 Bundle 由轻像素主题与自动化业务插件组成。业务独立使用 RC3 的默认主题，皮肤只覆盖公开的组件部位及状态。下文保留原方案及历史裁决。[组件外观边界](../../../bundles/shaco-v2-light-pixel-ui/README.md) · [当前状态](../../00-governance/SHACO-FORGE-CURRENT-STATE.md)

```ini
TASK_ID = V20-DESKTOP-CUSTOMIZATION-DESIGN-FORMALIZATION-01
OWNER_DECISION_SYNC_TASK_ID = V20-DESKTOP-CUSTOMIZATION-OWNER-DECISION-SYNC-01
OWNER_DECISION = ACCEPTED
DIRECTION = ALIGNED
DESIGN_DOCUMENT_STATUS = OWNER_ACCEPTED / STATIC_DESIGN
ARCHITECTURE_DIRECTION = SCHEME_C / OWNER_ACCEPTED
IMPLEMENTATION_DETAILS = PENDING_VALIDATION
DOCUMENT_REVIEW = DELTA_PASS
PORTABLE_PLUGIN_DESIGN = ACCEPTED_STATIC_DESIGN
P1_01 = CLOSED / DESIGN_SCOPE_ONLY
P1_01_DELTA_REVIEW = PASS
P0_OPEN = 0
P1_OPEN_IN_DESIGN = 0
P2_DEFERRED = 4
FIRST_IMPLEMENTATION_SLICE_DESIGN_READY = YES
FIRST_IMPLEMENTATION_SLICE_EXECUTION_READY = NO
IMPLEMENTATION_AUTHORIZED = NO
RUNTIME_VALIDATION_PENDING = YES
S1_CLOSURE = NO
```

| 项目 | 基线或依据 |
| --- | --- |
| 设计整理日期 | 2026-11-18（Asia/Shanghai） |
| Product HEAD | `fde8153f18da52bf6b6b64487c43162b1b88c3ca` |
| RC3 标签与提交 | `dsh-v0.2.2-rc.3` / `38a6a5c965aa99ab525161efb7cc5cf1fe62fced` |
| 归档 SHA-256 | `b1cbb137575ad9151f0339d43879801572a619c5b2513c6b0b04f2c1893971a2` |
| 上游来源 | [固定上游清单](../../../../Shaco-Forge-Upstream/upstream-manifest.json)，按固定 Git Blob 解读源码 |
| 独立审查 | 原设计独审 `FAIL`。通用外置 UI 插件设计的独立 Delta Review `PASS`。Architecture Owner 正式关闭 P1-01 的设计缺陷，四项 P2 延后处理。[原独审 FAIL](../../../../Shaco-Forge-Test/runs/V20-DESKTOP-CUSTOMIZATION-DESIGN-REVIEW-01/review.md) · [独立 Delta Review PASS](../../../../Shaco-Forge-Test/runs/V20-PORTABLE-UI-PLUGIN-DESIGN-DELTA-REVIEW-01/review.md) |
| 既有研究 | [V20-DESKTOP-PLUGIN-CUSTOMIZATION-RESEARCH-01](../../../../Shaco-Forge-Test/runs/V20-DESKTOP-PLUGIN-CUSTOMIZATION-RESEARCH-01/report.md) |
| 阶段 | S1-00 / S1-01 CLOSED，S1-02A BLOCKED，S1-02B / S1-03 PENDING |

## 1. 决策与产品目标

Architecture Owner 已接受方案 C，即 **通用 Harness UI 插件 + Shaco 项目专属配置 + 薄 Shaco Desktop Shell + 按需最小 Web 入口 Patch**。同一插件包供采用兼容 RC3 扩展面的项目安装和复用。32 项矩阵、实际包解析、组合及发行行为按各自证据状态推进。实施范围需经逐片授权，S1 装配沿用独立门禁。[架构路线图](../../02-architecture/Shaco-Forge-V2x-Architecture-Roadmap-V1.1.md) · [S1 Runtime Assembly Contract 草案](V20-S1-RUNTIME-ASSEMBLY-CONTRACT-DRAFT.md)

Architecture Owner 接受通用外置 UI 插件的静态设计及各项目独立 Profile 的配置方式。首版兼容边界为固定 RC3，Windows 原生 Shell 职责由 Shaco 专属薄 Desktop Shell 承担。首片静态设计已有依据，运行验证待完成，实施须单独获得授权。四项延后事项见当前状态。[Current State](../../00-governance/SHACO-FORGE-CURRENT-STATE.md)

Shaco Forge V2.0 交付独立的 Windows Desktop 产品。它以官方 Desktop 与 Workspace 为基础，在其原生启动链内提供 Shaco 产品身份、入口和工作区外观。保留普通聊天、Session 与历史、Provider 和模型设置、官方 Workspace 主布局、通用工具及插件、Host / Remote / IPC、原生安全和恢复。V2.1 Controller 和 V2.2 多 Agent 业务属于后续版本。

## 2. 四层所有权与连接

| 层 | 职责 | 连接及接口 | 边界与必须保留的行为 |
| --- | --- | --- | --- |
| A. Shaco Desktop Shell | 基于 RC3 Electron Main 装配 Runtime，决定欢迎或进入 Workspace，管理 Windows 原生身份、进程/窗口、数据路径和发行输入 | 原生 ready 后经 `enterWorkspace` 打开 Workspace。通过原生 desktop profile/包集选择固定 Bundle，沿用 builder 文件配置（例如 `DSH_DESKTOP_APP_ID`）。`enterWorkspace`、preload 和 Main 调用链属于 RC3 实现边界 | Shell 拥有原生窗口标题、底色、菜单和托盘。保留启动、单实例、窗口所有权、Host 停止、故障诊断与恢复。Workspace 页面、Provider 认证和 Session 由原有所有者管理 |
| B. Harness Workspace UI | 提供官方布局、聊天、Session 导航、Settings、Models、工具和插件界面 | 使用原生 Client Module registry、Slot 声明及 Theme API。经原生 Desktop boot/Remote 与 Host 通信。必要的构建期 Web 入口 Patch 只作用于挂载前静态文档 | 保留官方 AppFrame、Sidebar 主体、模型设置、会话恢复、偏好和 UI 生命周期。Workspace 扩展只作用于声明的扩展面 |
| C. 通用外置 Harness UI 插件 | 消费项目配置，通过公开 Slot、Theme 和 Client Module 注册、应用并释放 Workspace UI 贡献 | 可外置安装的 Bundle。Profile 提供项目数据，Host 经原生 boot 投影公开字段，Client 消费数据并持有 disposer | Shaco 的名称、Logo 和 Tokens 来自 Shaco 配置。可选页面由插件实现，产品选择由项目持有。原生窗口、账号、Session 和安全沿原层边界 |
| D. Harness Host / Runtime | 原生 Host 进程、Plugin Loader、Provider/凭据、Session、工具、Remote 和安全控制 | Shell 借原生子进程 IPC 接收 ready/停机回执。Workspace 走原生认证代理和 Remote。插件使用官方 Cordis 生命周期和文档化的 Host Service / Remote 注册面 | 复用 RC3 Core、Host Cookie 校验、Remote Peer/资源授权、Provider API Key / OAuth、受信 preload 和 IPC。无需平行 Host、Session Manager 或新的通用插件框架 |

R01–R05、R07、R12–R16、R19 给出连接与安全依据，§10 给出固定源码位置。所有上游差异集中在受控产品构建或 Patch。实施时按差异记录目的、所有者、上游提交、目标文件、Patch 顺序和哈希、回归与回退方法。从干净的固定输入重放时逐条校验，触点漂移则停止应用并审查。按 Bundle → Profile → Shell 原生能力 / Web 入口的职责选用最小路径。要求修改 Harness Core、Provider 内部认证、Session 核心、Host 安全、Remote 权限或 IPC 受信边界时，保留失败证据和最小差分，交 Owner 单独裁决。当前没有已证实的 Core 修改需求。

## 3. 插件优先与 Workspace 定制

### 插件、配置、适配与 Shell

| 边界 | 职责 |
| --- | --- |
| A. 通用插件代码 | 同一包维护 Host 的公开配置投影以及 Client 对公开 Slot、Theme 的注册、应用与释放。S1 贡献一个名称 Slot，S2 才处理 Logo、配色及可选页面。 |
| B. 项目配置 | 项目所有者提供 `brandName`、`logoRef` 和 `themeTokens`，各 profile 保存自己的值。Shaco 维护一份 Shaco 配置，通用包无 Shaco 品牌预置。 |
| C. 项目适配 | 两个兼容 RC3 示例共用原生入口，适配层为空。未来遇到经证据确认的接口差异，再单独评审该项目的最小适配。 |
| D. Desktop Shell | Shaco Windows 原生窗口、欢迎入口、App ID、托盘和发行身份继续由独立 Shell 管理。Web 首文档沿用条件性入口 Patch。 |

支持范围为固定 RC3 或经另行证明等价的同接口、同安全边界的 profile-backed Harness Web/Desktop。项目可共享已核对的包字节，各有独立 Profile 和 Harness home。通用性依赖 RC3 的 Client Module、公开 Slots、Theme、原生 Web 载体与配置注入。包作为受信本地代码装载，配置只携带公开展示数据。

### Bundle 组成、加载与生命周期

1. **应用项目及 Host 组合。** Electron 单实例确认后运行 main。reconcileBackend 先建立隐藏 Workspace 文档导航，再由 DesktopProjectManager 校验 Runtime 描述符与准备保留名为 desktop 的 profile。Host 子进程读取该项目 manifest，按 dsh.profile.bundles 顺序应用各 Bundle 的 dsh.bundle.patch（相对文件名或有序数组），再计算 profile 和 home patch。resolveBundleDir 优先安装锚点，再找 profile，逐个做平台和版本适配。通用包须先可解析再进入组合。base / web 组合由当前 Desktop 预置，Desktop 没有通过 CLI 任意选择 profile 的入口。见 R01、R02、R03。
2. **Cordis Host Plugin 与 Client Module。** Bundle 是行组合，行加载后在 Cordis Context 通过服务依赖和 effect 管理生命周期。活跃 Loader 行所在包用 dsh.client（platform、依赖、immediately 等）和 exports["./client"] 声明浏览器模块。Host ClientModuleRegistry 追踪行增减，构建 graph 和版本化资源，生成 index injections。Host 等 application 就绪后，才通过私有 IPC 交付 Host ready 与 injections。此时 Host 插件已经参与装载。见 R01、R02、R04。
3. **原生欢迎窗与浏览器挂载。** Main 持有 Host 握手结果，经现有 Host 认证后调用 openInitialWindow。Workspace 的 dshDesktopBoot.ready IPC 同时等待 startup，而 startup 要等 openInitialWindow 打开欢迎窗或进入 Workspace。故 Renderer 插件无法在原生欢迎窗决策前参与。欢迎窗加载后，隐藏的 Workspace 可继续拉取、激活 Client Module 和挂载，源码没有要求先点击 Skip 才能加载。不同冷启动下第一次 Window show、BootPage、插件就绪和 AppFrame paint 的相对时间仍待实测。见 R01、R05、R06。
4. **UI Registry 的权限。** ctx.slots.inject 等待声明者，ctx.slots.register 提供指定 Slot、id/key、优先级及生命周期。single 只有一个可见赢家。list/keyed 同位置允许优先级遮盖，较低 priority 值获胜。另用新 id/key 添加贡献。替换的是该 Slot 实际渲染的部件，失去赢家或卸载时可重挂回退。sidebar.brand 只覆盖标记与名称，shell.overlay 只渲染已挂载 Workspace 的 Overlay。main、sidebar.panellist、settings.section 分别由对应所有者消费。root/sidebar 整体替换将失去原有子槽和布局，超出目标。见 R07、R08、R10。
5. **启停、更新、降级。** Bundle 解析、兼容性或 Bundle patch 读取失败会列入 skippedBundles，原选择保留。用户 patch 解析失败可阻断启动。Host 和 Client 对需激活的关键行做审计，非关键 Client 行失败时可保留其他 UI，关键 Client 失败交 Desktop fatal recovery。Web 组合的 HMR 同步期望图并管理浏览器移除和回收，图变化与 Host 清理完成须分别观测。Slot、theme layer 和插件订阅使用各自 disposer。启停不回滚已提交的数据。原生恢复先停 Host，再备份 profile patch 并恢复默认 Bundle 选择，保留包和 home patch。产品打包、跨 release 更新与 profile 内插件更新具有各自的验收边界。见 R03、R04、R05、R16。若通用插件行故障，产品按故障级别保留或恢复官方 Workspace，S1 仍以实际 Shaco 装载身份作为成功条件。

### 已公开的视觉、导航和设置扩展

- **可复用的主题接口。** Client Module 注入 theme，采用 ctx.effect 持有 ctx.theme.overrideTokens(包名, 令牌表) 返还的 disposer。每项提供 light/dark；按注册序逐层覆盖，移除后恢复下面的值。ThemePresenter 把活跃主题、font、color-scheme 写入 body/根节点并订阅 theme/change。优先保留系统跟随与用户偏好。另有 register({ id, colorScheme, tokens, icons })、setTheme，内置 id 不能重复注册。自定义 id 的激活不通过内置 Host preference 持久化。独立图标包若确需主题化才使用已知 SVG sprite id 及其校验；Sidebar Logo 走品牌 Slot，Windows 图标走 Shell 资源。见 R14、R15。
- **颜色覆盖。** Workspace 根画布、一级/二级面板、浮层、文字/弱文字、品牌及状态颜色、边框先从公开的 --dsw-alias-* 与明确消费的 sidebar token 入手。官方 Sidebar、Composer、聊天消息、按钮、Modal、Menu、设置卡各自引用 token，仍有局部固定常量和样式。Menu/Modal 的 body Portal 能继承 body token，独立 Electron window、WebContentsView 及嵌入文档要逐面验证。radius 变量存在 CSS 消费者，运行时 overrideTokens 的形状校验也允许这类名字，但逐个按内部兼容面管理；间距、特定边框宽度、未 token 化的圆角和固定图形，只有实际被产品验收要求覆盖时才改对应 CSS Module 或 Slot 组件。设计首版保留主体间距和布局。见 R14、R15。
- **字体与主题偏好。** 内置 ui-theme Profile 对 light/dark/system 以及 text/code/terminal 字体栈和字号有明确配置。浏览器和 Desktop Workspace 使用同一 Renderer 偏好。Host 结构化 head style、Desktop 静态文档、原生底色和 AppFrame 接管的顺序见 §5。优先用正式主题接口，避免依赖运行时 DOM 查询、全局选择器或截取整棵布局。见 R05、R14、R15、R17。
- **导航与默认入口。** Dashboard 注册同 id 的 sidebar.panellist 与 keyed main。Sidebar 根据注册元数据生成菜单，点击经 layout.selectPanel 校验 key；AppFrame 默认 conversation。设置使用 settings.section / settings.general.item，设置标题使用 settings.header，Launcher 使用 settings.launcher 并调用 owner 提供的 openSettings。可选页面先按 Bundle 或明确的 Loader row 组合裁剪。Sidebar 图标 Slot 渲染 null 不会删掉菜单元数据，隐藏导航也不意味着主面板、快捷键、Host 权限、任务或网络行为已停止。对确需移除的固定入口，在实际所有者做局部变更并单独评审。保持普通启动落原生 Workspace/最近 Session。若后续批准 Dashboard 为默认页，应在 Workspace 恢复规则之后做明确导航且验证恢复优先级。仅在需要改变原生默认规则时才考虑 layout/workspace 的窄 Patch。见 R07、R08、R10、R11。
- **删减及依赖。** ui-brand-official 行可停用，解除 sidebar.brand 及其鲸鱼 hero（官方 Build 才占 Sidebar，所有 profile 都注册鲸鱼）。ui-entry-customization 行可撤掉多个 More 菜单贡献，保留 Plugins 页面和 tools。ui-sidebar-browser/documentpreview/files/terminal 是右侧工具模块，单独裁剪时验证 Tab、快捷键、预览及对应 Host/tool 是否继续运行；默认先保留。保留 ui-layout、ui-sidebar、ui-chat、ui-workspace、ui-settings-general、ui-settings-models、plugin manager 以及所需 base/web Host 行。禁止通过删除整份 web bundle 获取精简界面。见 R03、R08、R10、R11、R18。

通用插件消费项目配置，经公开接口提供 Sidebar Logo 与名称、Workspace 背景及配色、已支持的图标和可选 Dashboard/Settings 贡献。官方模块的裁剪由各项目按 Profile 和 Cordis 行选择，逐项核对依赖和生命周期。隐藏入口只影响可见性。停用 Host 能力需有明确的原生组合边界和独立验证。

## 4. 薄 Shell 与原生安全

Shell 复用 RC3 原生链：单实例 → 校验并装配 Runtime/profile → 启动 Host → 等 ready 和原生认证完成 → 选择原生欢迎窗或 `enterWorkspace`。S1 使用现有合法 Skip。S2 才实施产品默认直入，并检查账号状态变化、应用激活和恢复分支。原生可选配置窗只有明确需求才适配，通常通过 Bundle 进入现有 Models（R01、R05、R06）。

### 欢迎、账号、Provider 与故障入口

| 入口 | 当前决策与跳过条件 | 推荐处理 |
| --- | --- | --- |
| Electron DeepSeek 欢迎窗 | needsWelcome 等于未登录且没有已配置 API Key。hasApiKey 读取可配置 Provider 的引用元数据，代表存在已配置引用。未完成真实 Provider 握手。欢迎窗以自己的 BrowserWindow、文件和 preload 渲染。API Key 成功保存可进入，真实账号流程成功也可进入。R06 | S1 用原生 Skip 验证合法无账号入口。S2 在 ready 后由 Shell 采用产品入口选择，走同一个 enterWorkspace。启动、账号退出/过期回调、激活及取消退出均核查重开 welcome 的分支。保留 Host state 读取的主题、语言与失败行为。 |
| 原生 Skip / Continue | WelcomePage 的 Key Later 经 preload-welcome、受窗口及 mainFrame 限制的 WELCOME_IPC.skip 调用 enterWorkspace。只记本次进程内的 enteredWorkspace，重启可重新出现。S1 按原生界面操作，沿用已受信的 Skip。R06 | 正式产品用明确 Shell 入口策略，复用原工作区进入与错误处理。无需预置 Key、账号状态或伪造进度。 |
| Workspace 欢迎、额度、用途、流程 | 账号 Client 在 Desktop 注册 shell.overlay 的 desktop-onboarding。Controller 仅在真实 credential-stored、未 done 且 settings 可用时显示流程，初始异步 loading 可临时占屏。流程含 welcome → credit → purpose → process/done，具体路径依用途和额度。特定确认允许 Skip，跳过也可能保存设置。signed-out 且已配置 API Key 时可能自动写 done 并应用聊天和开发者选项。R09 | S2 待验证候选为按行停用 ui-settings-account，联动去除 Launcher、Account section、额度 UI 与 Platform 容器的影响一并验收。保留独立 DeepSeek account Host 服务与 Models；若用户要求保留账号管理 UI，再提请 Owner 审查只对该 Workspace Overlay 注册及 Controller 启动加发布选项的局部 UI Patch。单纯占据同 id 可替换显示，Controller 的构造和自动写仍可能运行。 |
| Models 首次引导及显式账号入口 | 模型插件的 browser preview notice 在有 dshDesktop 时不注册。config.credentialOnboarding 控制浏览器自动 Key 引导，桌面通过载体探测禁用自动模式。deepseek-official 步骤仍可由 AccountMenu 显式打开。R09、R11 | 保留 Models 本体。移除 AccountMenu 后核对显式入口消失；浏览器入口若纳入产品边界，用官方 credentialOnboarding 配置处理自动 Key 弹窗。保留 Models 的 Provider 卡和合法配置。需要轻量 Shaco 引导时提供 Settings 或 Dashboard 的可选入口。 |
| Provider API Key / OAuth | API Key 通过 Models 配置及 Host credentials 写入，Renderer 仅获取安全元数据；OAuth 是否可用由具体已装 Provider 声明和登录流程决定。真实模型调用依 Provider 凭据；可以在无配置状态浏览 Workspace 与设置。R12 | 继续使用原生 Models 和适配器，S3 以授权测试凭据核实真实无 DeepSeek 账号的完整回复。发行策略的认证请求是另一个原生入口，需按 S4 发行策略验证。 |
| Host / Remote / IPC | 先在 loopback 启动自有 Host，由 Main 通过启动 URL 获得认证 Cookie。内部代理、WebSocket、受信 preload、窗口/主 frame/Origin、Peer 入场和资源授权决定后续能力。R01、R13 | 保留相应校验。产品启动策略仅选择界面；实例、进程、凭据、协议和授权沿现有接口。 |
| 启动失败或恢复 | Host 或关键 Renderer 故障进入 Main 持有的 native recovery，支持报告、重启、退出及在适用原因下禁用插件。另有 Windows Shell/更新交互。R05、R16 | 复用 recovery 和 stop-before-sanitize，Shell 负责品牌文案与包隔离；正式欢迎策略须覆盖重启和恢复路径。 |

未发现原生欢迎窗的公开开关、Slot、路由或命令行参数。官方 Web 的 credentialOnboarding、profile patches、DSH_CLIENT_TITLE 分属不同接口。产品策略应保留窗口正常显示、激活、焦点和恢复语义，并验证无账号、已有账号、已有 Provider 配置、账号过期四类输入。

### Windows 身份与数据隔离

Renderer 可经现有受校验的桥发送狭窄的外观与菜单请求，Windows titleBarOverlay 颜色能随 Renderer 主题变化。原生菜单声明、动作、窗口标题、任务栏图标、托盘、About、App ID、OS 协议、数据根与安装器由 Main 或打包配置决定。App ID 有 DSH_DESKTOP_APP_ID 文件配置入口。进程 AppUserModelID 与快捷方式实际行为需在 Windows 候选上核验。Electron userData 来自 app.name 默认派生，另有 Harness 的 DSH_HOME、DSH_AGENTS_HOME、desktop profile 与状态路径，需在相关读写和单实例前隔离各根。appId 本身不隔离状态目录。见 R13、R17、R19。

内部 dsh-app://shell 和 dsh-app://app 继续承载隔离文档、静态资源、认证代理和受信 IPC。外部 dsh: 是 OS 入口，分别见 builder 协议元数据和 Main 注册/分派。S1 基础 Shell 装配候选同时关闭两处外部 dsh 注册，S4 再依据发行决策决定专属协议、Windows 参数分派和卸载归属，测试与官方版共存。现有 Windows 外部 URI 命令行分派的产品等价性为 UNKNOWN。见 R13、R19。

Electron userData、sessionData、日志、Harness home、agents home 和 desktop profile 均需核对实际落盘路径及设置顺序。Windows App ID、产品名、安装器元数据和运行中的任务栏分组分别取证。不得继承官方发行配置或默认接管协议。原生恢复继续停止 Host、保存诊断、按适用原因备份用户 profile patch 并恢复默认组合，同时验证原生会话与用户配置保留（R13、R16、R19、R20）。

### 认证与授权不变量

- DeepSeek 账号引导属于可选产品入口。无账号、无 Provider 配置时可进入 Workspace 和设置。真实模型调用仍需原生 Provider API Key 或适用 OAuth，Renderer 只接触允许暴露的元数据。现有真实会话、Provider 配置与凭据的有效性和授权规则继续由原服务裁决（R09、R11、R12）。
- Host 继续监听 loopback，Main 通过原生 launch 握手获得 Cookie，沿原生代理转发并校验绑定窗口、地址和 Origin；WebSocket、Remote Peer 入场以及资源/principal 授权维持原规则（R01、R13）。
- 内部 `dsh-app:`、sandbox、contextIsolation、关闭 nodeIntegration、preload 白名单、导航策略，以及适用 handler 的 sender/WebContents/mainFrame 校验继续使用 RC3。Bundle 不新增 Shell IPC，且不接触 launch URL、Cookie、令牌或任意 Electron 通道。停用 UI 行、变更窗口外观或重新命名外部协议均不改变这些校验（R05、R13、R19）。

## 5. Web 入口与 Shaco 视觉方向

Desktop 静态首文档来自嵌入的 Web dist。HTTP Web 可在首文档包含 Host 的结构化 head style。Desktop 通过 preload boot 异步应用 injections，之后 Client Module 才能贡献 Theme Tokens 和 Slots。S2 若实测存在首帧背景或品牌缺口，优先在受控产品构建分支适配 `apps/web/index.html` 和必要资源。只有既有标题参数无法显式传入时，再处理 Vite 或构建环境的最小投影。上游 Vite 可读取 `DSH_CLIENT_TITLE`，标准本地构建会重建环境，外层传值的效果须验证。入口 Patch 只涵盖初始静态 HTML 品牌、首帧背景、必要文档标题和 favicon/入口资源。聊天、设置、AppFrame 布局及通用组件继续由 Workspace 管理，Web 前端整体复用（R05、R14、R17）。

Shaco 采用 Braun / Dieter Rams 工业设计方向。Workspace 以低饱和浅灰与米白为背景、深灰为正文、少量橙红强调，保留既有主体布局和导航结构，追求简洁、统一和克制。S2 再设计并核验精确 Design Tokens、组件交互状态、浅/深色主题和各页面效果。Windows 原生底色与窗口标题由 Shell 决定，静态文档与 BootPage 初始画布归 Web 入口，挂载后的工作区由 Bundle 通过上游主题接管。用同一候选对照正常偏好、系统主题和保存偏好冲突、恢复路径下的 BrowserWindow → 初始 HTML/BootPage → AppFrame。首个可见帧和接管时序为 RUNTIME_VALIDATION_PENDING（R05、R14、R15、R17、R19）。

## 6. 实施阶段与最小切片

| 阶段 | 实施范围 | 退出门禁 |
| --- | --- | --- |
| S1 独立装配 | 最小通用外置 UI 插件、Shaco 项目配置和一条品牌 Slot。后续按证据补基础 Shell 装配、最小原生身份、数据隔离及外部协议禁用。从固定 RC3 得到独立 Windows x64 目录候选，真实冷启动、手动 Skip 进入官方 Workspace | S1-02A 保持 BLOCKED。冷安装和依赖闭包门禁、S1-02B 实施授权及 S1-03 冷启动验证分别通过，才能提交 S1 Closure 给 Owner。当前 S1-02B / S1-03 PENDING |
| S2 产品 UI | Host ready 后自动直入、账号与用途 UI 精简、完整品牌、主题、背景、已支持的图标替换、Settings、Dashboard。必要时追加最小 Web 入口 Patch | 分片回归入口、组合、副作用、视觉与原生 Workspace。只在证据指向明确缺口时提交窄 UI Patch |
| S3 Provider | 使用经授权的隔离配置和测试凭据，验证 Provider / 模型选择、凭据持久化及实际完整模型回复 | 验证无 DeepSeek 账号仍能配置模型，符合原生认证失败语义，重启后读回有效配置，Evidence 脱敏 |
| S4 Windows 发行 | 安装、官方版共存、应用与卸载身份、快捷方式/任务栏/托盘、协议、更新、回滚、签名和卸载数据策略 | 在干净 Windows/VM 验证安装、签名、独立更新源和更新策略、失败回滚、重启、并存和卸载保留。回读 Windows 实际身份及协议归属 |
| S5 Release 验收 | 正式回归、独立 Review、Release 验收及 Owner Closure | 把同一候选的固定身份、变更、正向/负向证据与 S1–S4 各验收关联。提交独立 Review 和 Owner 决定 |

### S1 首切片 · 同一外置包与一条名称 Slot

独审 P1-01 指向构建接线缺失。RC3 的 pnpm workspace 和根 tsdown 都不自动扫描 `bundles/harness-ui-customization`。仓内 `ui-brand-official` 用包级 `clientBundle`，其无构建阶段入口读 `src/client/index.ts`，workspace Client pass 则读 `lib/types/client/index.js`；原建议的 `src/client.tsx` 及清单不足以产出 RC3 可装载脚本。RC3 cookbook 指明仓外包自行生成同格式的 lazy-CJS。首片选择**包内 tsdown 配置**，复用固定 RC3 的工具与输出契约。完整上游 preset 依赖仓内 helper 和工具，仓外包只实现本片用到的双输出和 factory 包装。将纯文本入口放到 `src/client/index.ts`，无需保留 TSX。改入口路径仍需配置来指定双输出、factory 包装和包名来源（P1-R01–P1-R03）。

#### 包内文件与构建命令

以下六个包内文件相对 `Shaco-Forge/bundles/harness-ui-customization/`。锁文件由获准的依赖准备生成并随源码评审。项目配置输入单列，随 S1-02B 装配授权落入目标 profile。

| 文件 | 类别 | 最小职责 |
| --- | --- | --- |
| `package.json` | Bundle Manifest、构建脚本 | 声明固定包名与版本、构建命令、两个运行入口、Bundle/Client 元数据和打包文件 |
| `cordis.patch.yml` | Bundle 组合 | 一条 `insert` 行，id 为 `harness-ui-customization`，`name` 为裸包名 `@shaco-forge/harness-ui-customization`。配置缺省时无 UI 贡献 |
| `src/index.ts` | Host 源码 | 导出 `apply(ctx, config)`，校验 S1 `brandName` 并通过原生 index-inject 生命周期发布公开 boot 值，无独立 Host 服务 |
| `src/client/index.ts` | Client 源码 | 导出 `inject = ['slots']` 与 `apply`。校验包命名空间的 boot 值，待声明后注册 `sidebar.brand.name`，返回项目名称纯文本，无 React 值依赖 |
| `tsdown.config.ts` | 构建配置 | 一次调用生成 Node ESM 和浏览器 lazy-CJS 两个单入口文件。包名从本包清单读取 |
| `pnpm-lock.yaml` | 生成的构建输入 | 固定 standalone 构建工具和传递闭包及完整性，供 Windows x64 离线复跑 |

另有一份项目受控配置，Shaco 在候选中使用 `$DSH_HOME/profiles/desktop/cordis.patch.yml` 的对应行覆盖。本节两个 YAML 示例是设计输入。包内不持有项目配置，Project B 示例不增加源码文件。

候选身份为 `@shaco-forge/harness-ui-customization@0.1.0`。名字是包发布身份，版本独立于 Shaco 与 DSH。同名同版本只对应同一组批准字节及包哈希，更新用新版本。初始包声明 `engines.dsh = "0.2.2-rc.3"`，拒绝无豁免的不匹配版本。消费项目同时核对 RC3 构建来源和实际扩展面，版本字符串不能证明定制分支接口等价。

获授权后，以隔离的包根为 cwd。使用固定 Node 24.22.1 x64 候选（满足 RC3 的 `>=24.9.0`）、pnpm 11.28.5 及 devDependency `tsdown@0.22.2`。以固定 RC3 锁为来源核对 tsdown、Rolldown 1.1.1 和 Windows x64 绑定，独立包锁固定完整闭包和 integrity。经批准的依赖准备提供闭包，随后按包级锁执行 `pnpm install --offline --frozen-lockfile`，再执行 `pnpm run build`。Manifest 的 `scripts.build` 为 `tsdown --config-loader native --config tsdown.config.ts`。首片复用 tsdown 和 Node 原生配置加载，Host/Client 使用必要的结构类型与无依赖字段校验。运行包无安装期构建脚本。构建闭包和构建执行仍为 `NOT_TESTED`（P1-R02–P1-R04、P1-R08）。

#### 构建与发布映射

首片在干净产物目录验证以下单一配置形态。两路 `clean: false`，避免共用 `lib/` 时互相清除。两路不生成声明或 sourcemap，RC3 允许 Client map 缺省。无动态 import、CSS、资源或共享运行依赖。配置示意仅供实施审查（P1-R03、P1-R05）。

```ts
import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsdown'

const { name } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const common = { outDir: 'lib', clean: false, dts: false, sourcemap: false, fixedExtension: false } as const

export default defineConfig([
  {
    ...common,
    entry: { index: 'src/index.ts' },
    platform: 'node',
    format: 'esm',
    target: 'es2024',
    outputOptions: { entryFileNames: 'index.js', codeSplitting: false },
  },
  {
    ...common,
    entry: { client: 'src/client/index.ts' },
    platform: 'browser',
    format: 'cjs',
    outputOptions: {
      entryFileNames: 'client.js',
      codeSplitting: false,
      banner: () => `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)}, factory: (require) => {`,
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  },
])
```

| Manifest / 产物 | 契约 |
| --- | --- |
| `type: "module"`，`main: "lib/index.js"`，`exports["."]: "./lib/index.js"` | `src/index.ts` 自动生成 `lib/index.js`，原生 Cordis 从 Patch 的裸包名解析并导入 Node ESM |
| `exports["./client"]: "./lib/client.js"` | `src/client/index.ts` 自动生成 `lib/client.js`。这是由 RC3 作为经典脚本下发的 lazy-CJS factory 注册脚本，执行脚本只向 `window.__ModuleLoader__.load` 注册；Client loader 需要时把其 `require` 传入 factory，取回 `module.exports` 中的 `apply` 与 `inject` |
| `exports["./package.json"]: "./package.json"` | 对齐 RC3 包元数据路径，覆盖 Client registry 的非 Node internals 回退解析 |
| `dsh.client` | `platform: "web"`，`inject: ["@deepseek-ai/dsh-client-ui-renderer", "@deepseek-ai/dsh-client-ui-sidebar"]` 记录模块图依赖。Cordis `inject = ['slots']` 与 Slot 声明等待决定服务和 Slot 就绪。首片无 `external`、`immediately` 需求 |
| `dsh.bundle.patch: "./cordis.patch.yml"` | Profile resolver 从已装包目录按相对路径读取 Patch。Bundle 选择、Cordis 行 `name`、Client graph ID、factory ID 和 `package.json.name` 都使用 `@shaco-forge/harness-ui-customization`。行 id 用于 Profile 覆盖与启停 |
| `files: ["cordis.patch.yml", "lib/index.js", "lib/client.js"]` | 本地封包包含 npm 清单和这三个必需成员。源码、构建配置、构建锁和 devDependencies 不进入运行包。Host/Client 两个生成文件均从本次构建输出取用 |

同一 cwd 下用 `pnpm pack --pack-destination "<获准的任务产物目录>"` 生成独立 `.tgz`，核对成员、包名、版本与哈希。构建退出、产物格式和封包成员各自取证。RC3 Host 端 ClientModuleRegistry 从已启用且有 fiber 的 Loader 行追溯该包 manifest，根据 `dsh.client.platform` 查 `exports["./client"]` 并读取成品，使用包名生成 graph。初始组合会报告缺失产物，脚本也须实际注册对应 graph ID（P1-R05–P1-R06）。

#### 原生配置入口与两个项目示例

包内 Patch 只插入一条裸包名行，项目在各自 profile 的 `cordis.patch.yml` 以同一 `id` 和 `name` 覆盖该行的整个 `config`。项目每次变更重述要保留的字段。RC3 按 Bundle → profile → home → 启动覆盖合成。两项目独立 `DSH_HOME`，Desktop 另用独立数据根。共享的只有同哈希只读 tarball 和可复用工具，禁止以共享 home patch 承载品牌参数。

Host `apply(ctx, config)` 校验后复用 `webserver/index-inject`，发 `kind: 'global'` 结构化 JSON 行。键为固定的包命名空间 `@shaco-forge/harness-ui-customization/config`，值只含公开且通过白名单的字段。其事件监听随 Host fiber 清理。HTTP Web 在首文档收集当次注入。Desktop 通过当前 Host 的 ready/boot IPC 接收注入快照。Client 在 boot gate 后校验并读取本页快照，无有效名称时保留原生名称并给出可诊断原因。名称仅作为文本渲染，首片 `sidebar.brand.name` 使用显式 priority `-1`，可压过 RC3 official 默认 `0` 而保留官方贡献；同级第三方冲突须诊断，另有更低值的赢家时以实际渲染确认。Shaco S1 走 unsigned/local，保留官方品牌行和鲸鱼。取证时展开侧栏。首次加载未注入配置的页面在刷新或重启前可以出现模块加载而无品牌渲染。[配置、身份与生命周期证据](../../../../Shaco-Forge-Test/runs/V20-PORTABLE-UI-PLUGIN-DESIGN-01/source-index.md)

S1 两个项目都只验收 `brandName`。下面的 `logoRef` 与 `themeTokens` 是 S2 配置示例，S1 不投影或注册这些字段。Logo 示例使用项目拥有的内嵌小 PNG 数据，后续只允许有大小上限的 PNG 资源、禁止脚本型图片和远程抓取。颜色和背景只使用已有消费者的 Token，接受白名单内 light/dark 十六进制颜色。字段是否提供决定相应公开品牌 Slot 或主题贡献是否启用。后续页面使用约定的 slot 与已实现页面选项，配置不加载任意代码、组件路径或第三方应用。主题贡献按包名调用 `ctx.theme.overrideTokens` 并用 `ctx.effect` 持有 disposer。

**Project A · Shaco Forge**，在其专属 `desktop` profile 中配置。

```yaml
- id: harness-ui-customization
  name: '@shaco-forge/harness-ui-customization'
  config:
    brandName: Shaco Forge
    logoRef: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAD0lEQVR4AQEEAPv/AONfQwOuAYYZF7fLAAAAAElFTkSuQmCC'
    themeTokens:
      --dsw-alias-brand-primary: { light: '#9D3827', dark: '#FF987F' }
      --dsw-alias-bg-base: { light: '#F4F0E8', dark: '#1E2024' }
```

**Project B · Harbor Workbench**，在其专属 RC3 Web profile 中配置。

```yaml
- id: harness-ui-customization
  name: '@shaco-forge/harness-ui-customization'
  config:
    brandName: Harbor Workbench
    logoRef: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAD0lEQVR4AQEEAPv/ACVj6wIkAXSCmGT4AAAAAElFTkSuQmCC'
    themeTokens:
      --dsw-alias-brand-primary: { light: '#284D98', dark: '#A0C2FF' }
      --dsw-alias-bg-base: { light: '#EDF4FF', dark: '#121D32' }
```

两个示例使用同一包名、版本、产物哈希和行 id。不同项目的配置覆盖只写各自 profile，Host 生成各自页面快照。单项目升级须保持 `config` 的已有字段与语义，或为不兼容变更明确迁移及回滚输入；另一项目继续使用原先锁定版本。禁用或移除时由原生 Slot 重选赢家，local 恢复默认名称，official 恢复底层贡献；主题移除当前层后恢复下层 token。实例与隔离行为待真实双项目验收。

#### 外置安装与 Profile 解析

首片交付核对过的本地 tarball。RC3 支持外置安装和引用已装包。获授权后，在另一个项目用与其 RC3 匹配的原生 Plugins 页选绝对路径的 `.tgz`，或在独立目标环境用 `dsh plugin --profile <profile> add "<tarball 绝对路径>" --offline`。CLI 管理 `desktop` 须已初始化并完全退出应用。Shaco S1-02B 继续用批准的 profile-local `file:` 依赖与目标 profile 锁离线物化。保存同一裸包名于 `dsh.profile.bundles`，在官方 base/web 后追加一次。原生 manager 安装默认选择新 Bundle，物化与选择均须回读。

RC3 先以安装锚点，再以 profile 解析 Bundle，按其目录找到 Patch；启用行再从原生解析表找同包 `.`，Client registry 读同包 `./client` 并公布 graph。若安装锚点优先命中别的副本、产物或身份不符、版本拒绝或存在重复活跃来源，停止并记录实际路径和原因。tarball 的版本检查可能发生在安装后并触发还原，项目在安装前另从清单核对已批准的 RC3 范围，禁用版本豁免。落盘安装成功、profile 保存、Host 激活、Client factory 物化与实际 Slot 渲染分别记证。

默认 Desktop profile 初始化负责准备目录。实际包物化另做。官方内置 package set 只选根依赖闭包，后续若确需内置才审装配差异。S1-03 才验证运行载入、原生 Skip 和名称。RC3 原生支持外置成品装载，仓外 lazy-CJS 构建由最小包级配置补齐。本轮 SOURCE BUILD、PACKAGE OUTPUT、PROFILE RESOLUTION、RUNTIME LOAD 均为 `NOT_TESTED`（P1-R06–P1-R07）。

### S1 后续切片 · 基础 Shell 和冷启动

另行授权后，按实际装配缺口决定 Shell 触点。保留既有建议路径 `Shaco-Forge/apps/desktop/patches/rc3-assembly.patch`，候选触点限于 `apps/desktop/src/project-manager.ts` 的默认 profile 插入点、`apps/desktop/src/main.ts` 的独立路径与外部注册、`apps/desktop/scripts/electron-builder-config.mjs` 的目录包身份与协议元数据。复用当前 profile 锁及构建链，重开时核验用户选择保留和组合恢复。发行输入沿用 RC3 文件配置约定，原研究的 `Shaco-Forge/apps/desktop/windows-unsigned.env` 为建议名。实际接线按 RC3 的 `.env.windows` 或受控 preset 约定选定（`apps/desktop/scripts/desktop-package-environment.mjs:60–74`）。

随候选记录无凭据打包输入、私有装配锁与 Runtime 描述符，检查 build-only 与持久 profile 各自用途。只有离线包解析证明存在缺口，才评审 `apps/desktop/scripts/prepare-package-set.ts` / `apps/desktop/scripts/prepare-dsh.ts` 的声明性装配输入适配（R02、R19、R20）。

这批文件进入后续切片。真实冷启动使用新根、固定 Git/归档和本机无模型 Fixture，覆盖原生 Host ready、手动 Skip、Shaco Slot、原生 Workspace、受保护操作负向回归、退出/重启和失败恢复。工具链、Windows native 依赖、VS C++ 探测、代理/依赖锁、写入和进程停止沿现有门禁。首切片无需完整 UI 换肤、自动跳过欢迎页或新 Remote。

### S2 三个后续切片

1. Shell 在正常 ready 后直入并覆盖回开分支。验证 `ui-settings-account` 行裁剪的依赖和受影响的入口后，再决定停用范围。保留 Models。
2. Bundle 完成品牌、官方 hero 裁剪和 Theme Tokens，Shell 负责原生外观。必要时在产品 Web 构建集中补首文档背景、标题和图标，对照冷启动的第一帧与原生主题接管。
3. Bundle 提供 Dashboard、Settings 和导航贡献。回归窗口宽窄、键盘和屏幕阅读器、启停回退与会话恢复。Shaco 可选配置入口优先复用 Models。

每个切片独立记录差分、固定输入、测试回执和 Review。Windows 安装发行实证留在 S4，正式回归与 Owner 验收留在 S5。V2.1 Controller 和 V2.2 多 Agent 业务留在各自版本。

## 7. 32 项文件级变更矩阵

编号和顺序继承研究草案。类别表示本行主归属，配套组合或另阶段事项在该行注明。路径均为固定 RC3 相对路径或 §6 的 Shaco 产品候选路径。R 编号连接到 §10 的实际源码文件和行号。既有能力判定保留在公开替代列。原有 `SHELL_REQUIRED` 与 `UI_PATCH_REQUIRED` 描述所需触点，实际是否实施按主类别、验收缺口及批准切片决定。每行均保留 Core、Provider 内部认证、Session 核心、Host 安全、Remote 权限和 IPC 受信边界。

| 主归属 | 使用范围 |
| --- | --- |
| `PLUGIN_ONLY` | Bundle 以公开 Slot、Theme 或 Client Module 实现 |
| `PROFILE_CONFIG` | 声明式组合、现有设置及内置 Provider 配置 |
| `SHELL_ADAPTATION` | Shell 原生职责或其构建与发行配置 |
| `WEB_ENTRY_PATCH` | 挂载前静态产品文档的必要差异 |
| `UPSTREAM_UI_PATCH_IF_NEEDED` | 确有公开接口缺口时，单独评审对应 UI 所有者的局部差异 |
| `DEFERRED` | 原样复用或保留条件项，等待后续确切需求或实包证据 |

SOURCE_VERIFIED 指 RC3 源码中能定位的接口、实现、调用链或当前组合。RUNTIME_VALIDATION_PENDING 指候选尚未通过运行验证。UNKNOWN 指现有证据不足以判断，不能据静态定位下结论。32 项供后续切片选择和差异审查。

| 编号与主归属 | 功能、源码与必要性 | 最小修改位置 | 公开替代、配置与触点 | 安全影响 | 升级维护成本 | 验收方法与阶段 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · `PROFILE_CONFIG` | 外置包装配及项目配置 R01–R04、P1-R06–P1-R07。固定 tarball，Profile 置于 base/web 后，各项目独立覆盖同一行的 `config` | Bundle 清单与 Patch，目标 profile 的本地依赖、锁、Bundle 选择和一条配置覆盖 | CONFIG_SUPPORTED。RC3 先安装锚点后 profile，按原装载面解析 | 固定版本、哈希、兼容准入与独立 home | 低至中，复核解析优先级、离线闭包及后续装配 | 核对成品和 Profile 解析、两项目包字节一致及配置互斥，S1-02B | SOURCE_VERIFIED / NOT_TESTED / RUNTIME_VALIDATION_PENDING |
| 02 · `PLUGIN_ONLY` | 通用 Host/Client R04–R05、P1-R01–P1-R06。Host 投影公开配置，Client 只贡献独立项目名称 | `src/index.ts` → `lib/index.js`（Node ESM），`src/client/index.ts` → `lib/client.js`（lazy-CJS），包级 tsdown 配置与锁 | PLUGIN_SUPPORTED。裸包名匹配 `./client`、模块 graph 和 factory ID | 沿用受信插件、结构化 boot 注入与模块表，无新增 Host 服务、Remote 或 IPC | 低，复核双入口、factory 与配置投影 | SOURCE BUILD 独立验证，S1-03 实测 Host 行、Client 物化及 Slot | SOURCE_VERIFIED / NOT_TESTED / RUNTIME_VALIDATION_PENDING |
| 03 · `SHELL_ADAPTATION` | 产品直接进 Workspace，原生 needsWelcome R06。S2 必需，以原生 ready 和认证完成为前提。 | main.ts 的启动、账号状态和重新聚焦路径 | SHELL_REQUIRED。Welcome 无插件接口，太晚。配置/组合：无现成选项。Shell / 官方 UI：是 / 否 | 仅选窗口；保留错误回退、退出和授权。 | 中，复核 Main 启动、账号状态及激活调用点。 | 洁净、新旧 profile、重启、过期、恢复；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 04 · `DEFERRED` | 原生 Key Later 与手动 Skip R06。S1 仅复用，变更留给第 03 项的 S2 入口；RC3 实现在 apps/desktop/src/client/WelcomePage.tsx、preload-welcome.ts 与 main.ts。 | S1 复用现有 IPC，S2 用同一 enterWorkspace | SHELL_REQUIRED。Welcome 自有 preload。配置/组合：现有 UI 无需改。Shell / 官方 UI：自动化产品入口需 Shell / 否 | 维持 Welcome IPC sender / mainFrame 校验与原生动作。 | 无源差，升级复核原生按钮和生命周期。 | 不增加权限，按手动按钮验证；S1/S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 05 · `DEFERRED` | 原生自有轻量配置窗（若需要独立窗口）R06。目前无独立窗需求；候选 RC3 文件同在 apps/desktop/src/（WelcomePage.tsx 位于 client/）。 | 优先通过 Bundle 链至 Models；独立窗获批才改 welcome-window.ts、WelcomePage.tsx、locale.ts | SHELL_REQUIRED。Welcome 无插件接口。配置/组合：无。Shell / 官方 UI：是 / 否 | 获批也仍经原生窗口及 Provider 授权。 | 当前无源差；启用后中，复核窗口与 preload。 | 焦点、退出及失败恢复，模型配置仍原生；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 06 · `PROFILE_CONFIG` | Workspace 用途、信用额度引导及进度写入 R09、R18。S2 先验证整行裁剪候选；定位 packages/bundle/web-app/cordis.patch.yml 中 ui-settings-account 与 R09 的注册点。 | Bundle cordis.patch.yml | CONFIG_SUPPORTED。Overlay 可遮盖，时机够，Controller 仍运行。配置/组合：disabled ui-settings-account。Shell / 官方 UI：否 / 否 | 检查 Controller、副作用、账户提示与 Models，保留 Host 认证；隐藏 Overlay 不构成停用。 | 低至中，复核 Loader 行标识与依赖。 | 同时撤 Account section、菜单、额度提示与 Platform 容器，核对 Models 和 Host；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 07 · `UPSTREAM_UI_PATCH_IF_NEEDED` | 保留账户管理时只停用用途 Controller R09。第 06 项不能满足验收且需保留账户管理才评审；范围为 packages/client/ui-settings-account/src/client/index.ts 的 Controller 和 Overlay 启用点。 | ui-settings-account/src/client/index.ts 及必要的发布配置投影 | UI_PATCH_REQUIRED。Overlay 可换显示，未见 Controller 开关。配置/组合：现有表单只有进度字段。Shell / 官方 UI：否 / 有条件 | 保留账号管理及原生权限，核验无被禁止的状态写入。 | 中，易随 onboarding 状态机和注册面漂移。 | 只有 Owner 要求保留官方 Account UI 才立项，验证无进度写且账户流程保留；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 08 · `PROFILE_CONFIG` | Web preview / DeepSeek 自动 Key，显式入口 R09、R11。默认只验证 Desktop 原生行为；Web 进入产品范围时再按 R11 配置。 | Bundle cordis.patch.yml | CONFIG_SUPPORTED。Models 使用设置 Slot，够。配置/组合：credentialOnboarding；桌面自动分支已关闭，显式入口随账号 Launcher 裁剪。Shell / 官方 UI：否 / 否 | 保留合法 Provider 录入和认证，核对显式登录入口。 | 低，核对 Models 配置与载体判定。 | 必须保持 Models；分别测自动与显式；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 09 · `PROFILE_CONFIG` | Provider Key/OAuth 与模型设置 R11–R12。S2 保留入口，S3 按原生 Provider 配置，源码位置 R11、R12。 | 原生配置，Bundle 可提供进入 Models 的导航 | CONFIG_SUPPORTED。Provider、Host credentials 和 Models。配置/组合：按适配器配置。Shell / 官方 UI：否 / 否 | 测试凭据须单独授权；证据仅保留脱敏元数据。 | 低，无上游源差，按 Provider 适配器回归。 | S2 测可达和无 Key 界面，S3 单独验证真实授权与完整回复 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 10 · `PLUGIN_ONLY` | Sidebar 品牌与鲸鱼空会话背景 R07–R08。S1 只消费 `brandName`，标记、鲸鱼与官方行组合留 S2 | 首片 `src/client/index.ts`，项目 Profile 的名称值。S2 才投影 `logoRef` 与其他品牌配置 | PLUGIN_SUPPORTED。RC3 single 槽显式 priority -1，local 保留官方行，Desktop 展开侧栏见名称 | 纯文本且保留新会话与导航 | 低，复核 Slot id、作用域与优先级 | 核验能渲染、展开/折叠、禁用与还原；S1/S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 11 · `PLUGIN_ONLY` | Workspace 背景、一级/二级面、文字/弱文字、品牌与状态 R14–R15。S2 品牌配色的主要实现路径；观察首帧使用第 19 项。 | Bundle `src/theme.ts`，各项目 profile 的 `themeTokens` | PLUGIN_SUPPORTED。overrideTokens；AppFrame 实际接管时序待测。配置/组合：内置偏好可配，定制 token 由代码注册。Shell / 官方 UI：否 / 否 | 状态、错误和权限反馈仍清晰可辨。 | 低，复核公开 token 名和消费点。 | 每 token 光暗值、对比度、系统切换、卸载回退；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 12 · `PLUGIN_ONLY` | 侧栏填充、选中态、边框 R08、R15。S2 只改 R08、R15 已消费的变量。 | Bundle src/theme.ts | PLUGIN_SUPPORTED。已消费的 alias/specific 变量。配置/组合：主题注册。Shell / 官方 UI：否 / 否 | 可辨焦点和选中态，保持导航语义。 | 低，复核 Sidebar token 和状态映射。 | 活跃、hover、焦点与收起，多状态对比；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 13 · `PLUGIN_ONLY` | 气泡、输入框、工具栏、按钮、状态高亮 R15。S2 仅覆盖现有 token/Slot，固定样式的缺口见第 17 项。 | Bundle src/theme.ts、需要时该 Slot 组件 | PLUGIN_SUPPORTED。token 消费及公开局部 Slots。配置/组合：产品 token。Shell / 官方 UI：否 / 否（token 覆盖部分） | 保留模型选择和错误/禁用提示。 | 低，复核原组件 token 消费面。 | 保持布局和模型选择，检查禁用/错误/输入焦点；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 14 · `PLUGIN_ONLY` | 弹窗、菜单、Settings 卡与 Portal R11、R15。S2 只定制 Workspace 内的扩展区；也见 R11 的 SettingsRoot.tsx。 | Bundle src/theme.ts、src/client.tsx | PLUGIN_SUPPORTED。body Portal 继承，标题/设置区 Slot。配置/组合：产品 token。Shell / 官方 UI：否 / 否（Workspace） | 保留焦点限制、键盘退出和状态提示。 | 低，复核 Slots 与 Portal 继承。 | 检查焦点和 Portal，两主题及 iframe 边界；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 15 · `PROFILE_CONFIG` | 字体栈/字号 R14–R15。S2 需要时由 ui-theme 官方配置选择字体。 | Bundle cordis.patch.yml | CONFIG_SUPPORTED。ui-theme 配置及 Boot 投影。配置/组合：是，三类字体。Shell / 官方 UI：Shell 自有字体另管 / 否 | 保留偏好持久化；不改变 Shell 信任。 | 低，复核配置字段和投影。 | 中英文、代码、终端、首启和持久化；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 16 · `PLUGIN_ONLY` | 共享半径与边框 tokens R15。仅在现有 CSS 消费者受产品视觉要求时使用，内部变量需要单独复核。 | Bundle src/theme.ts | PLUGIN_SUPPORTED。Theme 变量对引用者生效。配置/组合：需 Bundle。Shell / 官方 UI：否 / 否 | 边框及状态依然可辨。 | 低至中，按升级复核内部变量。 | 非目录变量逐升级复核；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 17 · `UPSTREAM_UI_PATCH_IF_NEEDED` | 未 token 化的圆角、线宽、间距、硬编码 SVG R15。公开面覆盖不足且有验收差距才评审，示例为 packages/client/ui-chat/src/client/chat/MessageItem.module.css。 | 有验收差距才改对应 CSS Module，例如 MessageItem.module.css | UI_PATCH_REQUIRED。局部 Slot 有范围，固定 CSS 无相应公开接口。配置/组合：无。Shell / 官方 UI：否 / 有条件 | 只改视觉，无新增脚本、权限或通用样式覆盖。 | 中，需维护组件局部差分。 | 先量化差距，避免全局选择器；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 18 · `PLUGIN_ONLY` | 通用 Renderer 图标 R14。S2 仅替换受 API 支持的 sprite symbol，原生图标另见第 28 项。 | Bundle src/theme.ts、必要图标资源 | PLUGIN_SUPPORTED。ThemeDefinition.icons 有 sprite id 校验。配置/组合：自定义主题选择不自动持久化。Shell / 官方 UI：否 / 否（已知 symbol） | 保留图标语义，明确资源许可。 | 低，复核 symbol 集与主题定义。 | symbol 尺寸、对比度、回退、许可；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 19 · `WEB_ENTRY_PATCH` | Web 首个文档底色、文档名、favicon R05、R14、R17。只在静态文档实测需要时落地；评估 apps/web/vite.config.ts 与 scripts/client-build-environment.ts 的现有投影。 | apps/web/index.html 的产品构建适配与首帧资源；只有标题/条件无法复用时才扩到 vite.config.ts 或构建环境投影 | UI_PATCH_REQUIRED。Host 注入赶不上 Desktop 静态文档，Client 更晚。配置/组合：Vite 读取标题，本地构建环境重建变量；需显式传递产品值。Shell / 官方 UI：原生底色另管 / 是（产品 Web 入口） | 只改入口外观与必要静态资源；保留 boot 注入、导航和代理。 | 中，升级后重放入口差分并测主题接管。 | 测 BrowserWindow、BootPage、AppFrame 首帧、已有主题偏好；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 20 · `SHELL_ADAPTATION` | Windows 窗口标题、底色和标题栏 R13、R17、R19。S1 最小原生身份，S2 外观；触点为 apps/desktop/src/main.ts 的窗口创建与 enterWorkspace。 | main.ts；正式 title 与加载后文档 title 联测 | SHELL_REQUIRED。现有 IPC 仅有有限外观请求。配置/组合：无任意窗口控制配置。Shell / 官方 UI：是 / 否 | 保留窗口、导航与 sender 绑定。 | 中，复核 Main 显示时序与标题联动。 | Alt+Tab、任务栏、主窗/恢复、两个主题；S1 最小身份/S2 视觉 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 21 · `PLUGIN_ONLY` | Dashboard 与新增主导航 R07、R10。S2 增加一组 Dashboard/导航贡献，默认仍由 AppFrame 和 Workspace 决定。 | Bundle src/client.tsx、src/Dashboard.tsx | PLUGIN_SUPPORTED。keyed main + list sidebar.panellist，可随 Workspace 载入。配置/组合：Bundle 行。Shell / 官方 UI：否 / 否 | 保持原生路由及会话恢复，按原授权读取数据。 | 低，复核 Slot、key 与卸载行为。 | 同 id、选中、键盘、关闭/卸载和恢复 Conversation；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 22 · `PLUGIN_ONLY` | Settings 标题、Shaco 设置项和显式入口 R11。S2 复用官方 Settings 扩展点，呈现 Shaco 设置。 | Bundle src/client.tsx | PLUGIN_SUPPORTED。settings.header、settings.section、general.item、launcher。配置/组合：Bundle 行。Shell / 官方 UI：否 / 否 | 配置走既有授权，Models 与状态提示保持可达。 | 低，复核 Settings 插槽和访问路径。 | 核对 Models、General、Esc、连接/更新提示仍可达；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 23 · `PROFILE_CONFIG` | 可组合菜单、页面和工具栏模块 R10、R18。逐行证明裁剪必要性；路径 R10、R18，Bundle 的 Patch 声明选择。 | Bundle cordis.patch.yml | CONFIG_SUPPORTED。Row 停用与对应 Slot。配置/组合：是，具体 entry id。Shell / 官方 UI：否 / 否 | 验证快捷键、深层入口，区分可见性与真实 Host 能力/权限。 | 低至中，复核行标识、依赖及默认回退。 | 一项一项裁剪，区分页面/Host 生命周期，测试会话与工具；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 24 · `UPSTREAM_UI_PATCH_IF_NEEDED` | 固定 Sidebar 控件/菜单判定及默认会话 R08、R10。默认保留；验收有缺口才评审 packages/client/ui-sidebar/src/client/SidebarRoot.tsx 或 packages/client/ui-layout/src/client/AppFrame.tsx 的对应分支。 | 首版保持默认 Workspace；特定不可组合入口经审批才改 SidebarRoot.tsx/对应 owner；默认分支才评估 AppFrame.tsx | UI_PATCH_REQUIRED。Slot 仅能覆盖有声明的位置。配置/组合：未发现通用菜单 denylist 或首页 URL。Shell / 官方 UI：否 / 有条件 | 保持深层入口授权、会话恢复和焦点。 | 中，需逐升级复核 UI 所有者。 | 保留键盘、重开和会话恢复，默认不改；S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 25 · `SHELL_ADAPTATION` | 安全握手、Remote/IPC，错误与恢复 R05、R13、R16。S1 安全回归，S2 需要时仅适配绑定或文案；源码为 apps/desktop/src/main.ts、locale.ts、fatal-recovery.ts（见 R13、R16、R19）。 | main.ts、locale.ts，复用 fatal-recovery.ts | SHELL_REQUIRED。无通用插件接口。配置/组合：安全配置由原程序持有。Shell / 官方 UI：仅 Shell 文案/绑定 / 否 | Host Cookie、Remote、IPC、停止顺序、恢复路径均复用。 | 低至中，无授权实现差分；复核原生校验和恢复。 | Host 停止与 profile 恢复，完整授权回归；S1/S2 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 26 · `SHELL_ADAPTATION` | Builder App ID R19。属于 Shell 的发行配置；走 RC3 apps/desktop/.env.windows.example 对应的文件配置或 Windows preset，无需改 builder 的 App ID 解析。 | Windows packaging env 文件 | CONFIG_SUPPORTED。无 Renderer 接口，打包生效。配置/组合：DSH_DESKTOP_APP_ID。Shell / 官方 UI：使用打包配置 / 否 | 应用标识与官方版分离；实际数据/协议隔离仍独立验收。 | 低，复核发行配置约定和实际包身份。 | 解析值和包 manifest 相符；S1/S4 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 27 · `SHELL_ADAPTATION` | Builder 产品名、可执行文件/安装包名 R19–R20。在 apps/desktop/scripts/electron-builder-config.mjs 适配固化的产品名及包名。 | electron-builder-config.mjs，复用产品身份输入 | SHELL_REQUIRED。无 Renderer 接口，打包生效。配置/组合：当前产品名和 artifactName 固定。Shell / 官方 UI：是（包装） / 否 | 保留资源完整性、更新和签名校验。 | 中，复核 builder、安装器与发行标识。 | 区别目录候选与最终卸载、签名和更新身份；S1/S4 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 28 · `SHELL_ADAPTATION` | 任务栏、托盘、菜单及 About R17、R19。触点限 以 apps/desktop 为根，选择 src/main.ts、src/locale.ts、src/tray.ts、resources/ 与 scripts/electron-builder-config.mjs。 | apps/desktop/src/main.ts、src/locale.ts、resources/icon-windows.png、resources/tray-windows.ico 与 builder 资源映射（路径见本行左列） | SHELL_REQUIRED。Renderer 菜单桥只发请求。配置/组合：图标由应用资源持有。Shell / 官方 UI：是 / 否 | 复用受检菜单动作和窗口桥。 | 中，复核资源映射、菜单和打包行为。 | 原生身份、菜单/托盘焦点和快捷键回归；S2/S4 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 29 · `SHELL_ADAPTATION` | 数据目录与应用实例 R19。在 apps/desktop/src/main.ts 设置各根，复用 paths.ts、single-instance.ts 与 R19 的 home-paths。 | main.ts 的启动路径段，复用 paths.ts 和单实例锁 | SHELL_REQUIRED。早于插件装载。配置/组合：DSH_HOME 等与 Electron path 各自配置。Shell / 官方 UI：是 / 否 | 应用锁、数据、凭据及日志路径分离，支持安全重启与官方共存。 | 中，复核路径初始化顺序与进程生命周期。 | 崭新用户根、无旧状态、并存与重启；S1/S4 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 30 · `SHELL_ADAPTATION` | 外部 OS 协议启用/停用 R13、R19。S1 隔离候选在 apps/desktop/src/main.ts 与 apps/desktop/scripts/electron-builder-config.mjs 成对禁用外部注册；S4 再裁决专属协议。 | main.ts 与 electron-builder-config.mjs | SHELL_REQUIRED。Main + builder，无插件接口。配置/组合：安装元数据。Shell / 官方 UI：是 / 否 | 保留内部 dsh-app:，外链处理和来源验证沿原生边界。 | 中，复核 Main/安装器元数据成对回归。 | S1 关闭 dsh 注册；S4 测授权的实际注册、分派、回退和共存 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |
| 31 · `DEFERRED` | Windows 外部 URI 分派、快捷方式实际 AppUserModelID R19。S4 实包回读后再定，定位 apps/desktop 下的 src/main.ts、src/single-instance.ts 与 scripts/electron-builder-config.mjs。 | 如验证有缺口，只改 Main 分派或发行包装位置 | UNKNOWN。无一般插件接口。配置/组合：实包和系统观测。Shell / 官方 UI：可能 / 否 | 外部 URI 权限、系统关联、快捷方式和卸载归属分别验证。 | 当前无源差；实测需适配则中。 | 冷/暖启动和安装/卸载前后回读；S4 | SOURCE_VERIFIED（注册与构建位置） / UNKNOWN（实包行为） / RUNTIME_VALIDATION_PENDING |
| 32 · `SHELL_ADAPTATION` | Windows 安装器、资源、快捷方式、更新 R19–R20。S4 使用 apps/desktop/scripts/electron-builder-config.mjs、installer.nsh 及 Windows packaging config/资源，按发行差异最小修改。 | electron-builder-config.mjs、installer.nsh、实际需改的 installer/assets、发行配置 | SHELL_REQUIRED。无插件接口。配置/组合：builder/NSIS、发行策略与签名配置。Shell / 官方 UI：是 / 否 | 隔离来源、签名、更新身份及保留用户数据，检查回滚。 | 中，随 Windows、builder/NSIS 和发布策略回归。 | Windows 干净 VM 验签、安装重启、更新回滚、卸载数据；S4 | SOURCE_VERIFIED / RUNTIME_VALIDATION_PENDING |

## 8. 历史选型记录

下表保留原研究的比较及规模估算。方案 C 已由 Owner 接受。规模为实现候选的数量级，包体、开销与性能仍待验证。

| 选项 | 需求覆盖和账号控制 | API 稳定性及上游触点 | 首帧和安全 | Windows、启动与维护 |
| --- | --- | --- | --- | --- |
| A Bundle / Profile | 工作区品牌、主题、Dashboard、组合裁剪；只能执行原生手动 Skip，缺原生身份和发行能力 | 公开 API 为主，约百行级增量，0 上游文件 | Workspace 挂载可用，初始文档及欢迎窗由 RC3 决定；保留原安全 | 装配容易，产品发行缺项；增加少量 Client Module 装载与主题计算，升级成本较低 |
| B Bundle + Shell | 再覆盖 Host ready 后直入、原生窗口身份、菜单、数据根、安装，保留 Workspace 渲染 | 数个 Shell/打包触点，数百行级，需复核 RC3 Desktop 入口签名 | 原生底色可控，静态 Web 首文档/BootPage 仍受上游表现约束；原生安全接口可保留 | 窄改打包与 Windows 验证，启动代价主要为一份 Bundle；维护成本中等 |
| **C 通用 Bundle + 项目配置 + Shell + 最小 UI Patch** | 完成所需产品外观、直入、页面与 Workspace 组合 | B 加一个受控 Web 入口适配；只在实际缺口扩大到 Vite 投影或组件所有者；整体数百行级 | 同时控制窗口和首个产品 Web 文档，主题握手需实测；保留原生安全协议和检查 | 与 B 共用包装，额外验证首帧、主题偏好和重放 Patch；性能待测，少一层通用覆盖 |
| D 大规模 Fork / 重写 | 可重写全部交互；还需复刻聊天、Provider、会话、恢复和通用插件 | 千行级以上，多处上游冲突，稳定性依赖自维护 | 所有安全和故障边界均需重证，视觉自由度高 | 独立 Windows 包与更新链负担更高，冷启影响未知，长期成本最高 |

## 9. 验收与失败回退

以下是获授权后的验收计划，均为 RUNTIME_VALIDATION_PENDING。以固定候选和可回读的脱敏回执关联正向、负向和故障场景。SOURCE_VERIFIED 只用于静态事实。UNKNOWN 项保留原始证据，待对应阶段形成运行结论。

| 验收项 | 最小实际检查与通过条件 | 阶段与依据 |
| --- | --- | --- |
| SOURCE BUILD | 在包 cwd 使用固定工具与包级锁从干净输入运行。验证仅生成两份入口产物，Host 为 Node ESM 且导出 `apply`，浏览器脚本只注册一个同名 lazy-CJS factory，实例化后提供 `apply` 和 `inject`。核对无源码 export、未声明 import、额外 chunk 或缺失资源 | 获授权的 S1 首片，NOT_TESTED。P1-R01–P1-R05 |
| PACKAGE OUTPUT | 核对 tarball name/version/hash、Manifest 入口以及 Patch/Host/Client 成品成员，核实清单、裸包名和 factory ID 一致 | 获授权的 S1 首片，NOT_TESTED。P1-R05–P1-R06 |
| PROFILE RESOLUTION | 从同一 tarball 离线物化受控 profile，读回实际路径、选中顺序、Patch、原生 Loader 所用包身份及无意外 skippedBundles | S1-02B，NOT_TESTED。R01–R04、P1-R07 |
| RUNTIME LOAD · 外置插件实际身份与启停 | 核对同包的 Host 行和配置快照、Client graph、factory 注册与物化、真实 Skip 后的名称 Slot。用 §9 门禁分别验证两项目、正常装载、失败、禁用、重启、兼容升级与 disposer 回退 | S1-03 装载与恢复，S2 完整外观，NOT_TESTED。R01–R05、R16、P1-R05–P1-R07 |
| 官方 Workspace | 正常进入官方布局，验证普通聊天入口、已有会话和历史读回、Models 与设置、工具/插件。会话与演示数据可使用本地 Fixture，真实完整模型回复留 S3 | S1 最小路径，S2 组合，S3 实际回复，S5 回归。R07–R12、R18 |
| 可选欢迎与账号/用途体验 | S1 用原生 Key Later/Skip。S2 核对自动直入条件、冷/暖启动、退出/激活、无凭据、已有 Provider、有账号、账号过期或退出。裁剪前后检查行和深层入口、设置写入、额度/Platform 提示、显式 Key 入口及 Models 可达性 | S1 / S2。R06、R09、R11、R18 |
| Theme 和 Slot 实效 | 截取原生窗口首帧、静态文档/BootPage、AppFrame 主题接管。检查浅/深、系统与保存偏好冲突、按钮/文本和焦点、Portal、导航折叠、Settings 与 Dashboard。确认禁用 Bundle 后主题与 Slot 能回到原组合 | S1 一条品牌 Slot，S2 视觉和无障碍。R05、R07、R08、R10、R11、R14、R15、R17 |
| Shell 原生身份 | 比较包内 App ID 与程序/窗口身份，再从已安装候选核查任务栏分组、实际 AppUserModelID、快捷方式、资源、托盘、菜单、外部 URI 冷/暖分派和官方包共存 | S1 目录候选，S4 实包。R13、R17、R19、R20 |
| Host / Remote / IPC | 验证原生握手与允许的工作区操作有效，对未认证 Host、错误 Origin、未入场 Peer/未获资源授权、非拥有 window/frame IPC 和外部导航验证原生拒绝。验证重启后边界仍有效 | S1 安全基线，S2/S4 触点回归，S5 正式回归。R01、R05、R13、R16 |
| 独立路径、冷启动与恢复 | 从全新独立数据根和批准目录候选启动，隔离旧 POC/V1.2 路径并记录 Host/应用进程树与数据实际位置。验证无旧状态写入、重复启动和退出、无遗留 Host、故障诊断、停止后修复及会话和配置保留 | S1 基线，S4 安装共存。R01–R03、R16、R19、R20 |
| 差异重放与发行回退 | 从固定 Git/归档按清单重放每条差异，核对目标、哈希及失败停线。对比回退组合的官方 Workspace 可用性。发行候选验证签名、更新失败或不兼容时安全回退及用户数据保留 | S1/S2 逐切片，S4 Windows 发行，S5 独立 Review。R03、R16、R19、R20 |

可选 Bundle 行失败时，应保留原生 Workspace 并取证说明。成功回退只能计作恢复通过。S1 的 Shaco 加载和 Slot 验收仍需要该候选的正向证据。关键 Host/Renderer 失败沿原生 recovery，先停止 Host，再在适用原因下备份 profile patch、恢复批准的默认组合，回归重启和数据保留。默认恢复到官方 Web 模板还是产品基线，待 Owner 审查和运行验证。补丁冲突时保留原始设计、失败位置和差分，提交 Owner 处理。

### 外置安装与热插拔门禁

以下是固定 RC3 调用链的审计结果。profile 级安装和 Bundle 引用、Host 实时重组、Client 图更新、贡献释放须分开判定。运行中变更要求 Host 的 `dsh-hmr`、Client 的 `dsh-client-hmr` 与同一 Host release 均可用。配置与应用状态不随裁剪或卸载回滚。

| 场景 | RC3 静态支持与运行门禁 |
| --- | --- |
| 安装及引用外置包 | 原生 manager 接受本地 tarball，保存依赖和 Bundle 选择；配置合成在包解析后进行。预制包可离线物化，实际依赖、目标包路径和首次载入待测 |
| 启用、停用和移除 | `HOT_SWAP_SOURCE_SUPPORTED`。HMR profile 可重组 Bundle 选择或单行 `disabled`，同发行 Client graph 可增删动态行。关闭 Bundle 保留依赖，移除包另走原生操作。无 HMR 时 `RESTART_REQUIRED`；启动后仍在运行的包可能拒绝移除，按原流程退出后操作 |
| 卸载后的 Slot 与 Theme | `HOT_SWAP_SOURCE_SUPPORTED`。Client graph 移除会撤销 Loader 行并等待 fiber 清理。Slot 等待和注册随卸载撤回，主题 disposer 只移除本包层。核对 Host/Client 两端已停止、默认赢家恢复、无重复贡献。异常条目尚未移除时可能出现故障占位 |
| 改配置或首次打开贡献 | Profile HMR 可重组 Host 行，但 Client HMR graph 不发送新 boot 配置。HTTP Web 等 Host 生效后必须新建文档或整页刷新。Desktop Main 返回 Host ready 快照，单独刷新 Renderer 可能继续收到旧值，`RESTART_REQUIRED` 指完整重启 Host/Desktop 并重建页面。关闭再开启只在当前页面已有同一有效快照时是热启候选 |
| 替换成品或升级 | RC3 源码有同 release 的动态行换版机制，跨 Host release 要重建页面。无 HMR、包路径迁移、Host 基础依赖变化或缓存不支持可要求重启。对本地 tarball 采用停用并退出 Host、以新版本和哈希离线替换、恢复项目配置及选择并重启，不在运行中覆盖同版本。RC3 的可自动更新来源范围不含本地 tarball |
| Host/Client 失败 | 不兼容或不可解析 Bundle 可被跳过。缺失 `./client` 可能阻断初始 Host graph；可选 Client 导入失败可保留其它 Workspace，关键失败交原生 recovery。按原生 stop-before-sanitize 卸载或还原至经批准的组合，必要时还原上一份固定包和配置。保留错误和退出回执，原生 Workspace 可用只能记恢复通过 |

`HOT_SWAP_RUNTIME_VERIFIED = NO`。具体候选的双端完成顺序、原位换版、恢复后重启和配置生效时机仍为 `UNKNOWN`。后续获授权测试以两个已隔离 RC3 项目、同一包哈希取证。先核对未配置/不兼容负例，验证名称及底层回退，再分别停用、重新激活、改 A 的配置、换 A 的固定版本并读回 B。S2 再纳入 Logo、浅暗 Token 与主题释放。每步验证包、配置、Host、Client 与可见结果，区分正在运行的旧页面和重启后的新页面。

### 开放风险

- 组合降级、首次可见主题与账号裁剪的依赖和副作用待运行验证。需证明有效 Loader 行以及可见和不可见路径一致，包括配置写入、工具可达性和恢复。
- Windows 外部 URI 及 AppUserModelID 为 UNKNOWN。外部注册、Windows 参数分派、任务栏和快捷方式归属、应用/卸载共存需从已装候选回读。
- S1-02A 仍 BLOCKED，冷安装和 Windows x64 闭包尚未建立。包集接线、工具链、写入及进程停止控制、有效代理和依赖锁、Windows 发行端点仍待各自门禁。S1-02B / S1-03 PENDING。
- RC3 Git 与归档身份已核对。既有 `apps/desktop/cli/dsh.cmd`、`apps/desktop/scripts/node-bin/node.cmd`、`apps/desktop/scripts/windows-sign.cmd` 的原始字节差异按原记录保留，归因沿用已报道的行尾转换结论（REPORTED）。可重放以固定对象及归档身份分别记录。[Git 与归档差异诊断](../../../../Shaco-Forge-Test/runs/V20-S1-02A-TOOLCHAIN-DEPENDENCY-PROBE/evidence/provenance-difference-diagnosis.md)

## 10. 固定 RC3 源码索引

路径相对固定 RC3 Git 树。可用本地固定提交的 Git Blob 复核对应行。保留原研究 R01–R20 的源码定位与既有可回读回执。[静态研究回执](../../../../Shaco-Forge-Test/runs/V20-DESKTOP-PLUGIN-CUSTOMIZATION-RESEARCH-01/report.md) · [源码行号与 Blob 回执](../../../../Shaco-Forge-Test/runs/V20-DESKTOP-PLUGIN-CUSTOMIZATION-RESEARCH-01/source-receipts.txt)

| ID | RC3 路径与行号 |
| --- | --- |
| R01 | apps/desktop/src/main.ts:546–560,680–691,1593–1613；apps/desktop/src/host-process.ts:193–226,344–369；apps/desktop-host/src/index.ts:19–46,127–136 |
| R02 | apps/desktop/src/project-manager.ts:28–32,59–89,132–175；packages/boot/app-boot/src/profile.ts:198–217,640–712；packages/util/official-bundles/src/bundles.ts:10–23；packages/experimental/terminal-bundle/package.json:1–28；packages/experimental/terminal-bundle/cordis.patch.yml:1–12 |
| R03 | packages/boot/app-boot/src/profile.ts:41–70,678–712；packages/boot/app-boot/src/profile-context.ts:57–85；packages/boot/app-boot/README.md:43–67,94–119；vendor/include/src/patch.ts:8–23,199–225 |
| R04 | docs/subsystems/client-modules.md:92–106,120–130；packages/client/modules/src/index.ts:646–715；docs/cordis-tutorial/03-services.md:7–74 |
| R05 | apps/desktop/src/main.ts:797–834,1354–1378；apps/desktop/src/web-document.ts:9–35；apps/desktop/src/preload-app.ts:106–129；apps/web/src/main.ts:17–37；packages/client/web/src/boot.ts:37–115；packages/client/web/src/boot-client.ts:57–78,96–133；packages/client/web/src/apply-injections.ts:18–49 |
| R06 | apps/desktop/src/main.ts:546–595,1370–1470,1472–1485,1537–1545；apps/desktop/src/welcome-api.ts:63–75；apps/desktop/src/welcome-backend.ts:98–138；apps/desktop/src/welcome-window.ts:16–47,75–125；apps/desktop/src/preload-welcome.ts:19–29；apps/desktop/src/client/WelcomePage.tsx:110–125,209–218 |
| R07 | docs/subsystems/slots.md:55–77,223–230；packages/client/ui-renderer/src/client/registry.ts:35–44,398–427；packages/client/ui-renderer/src/client/scoped-slots.tsx:1478–1499 |
| R08 | packages/client/ui-sidebar/src/client/index.ts:53–106；packages/client/ui-sidebar/src/client/SidebarRoot.tsx:292–302,331–381,418–475；packages/client/ui-brand-official/src/client/index.ts:14–27；packages/bundle/web-app/cordis.patch.yml:358–365 |
| R09 | packages/client/ui-settings-account/src/index.ts:26–53；packages/client/ui-settings-account/src/client/index.ts:259–334；packages/client/ui-settings-account/src/client/DesktopOnboardingEntry.tsx:25–63；packages/client/ui-settings-account/src/client/DesktopOnboarding.tsx:86–124；packages/client/ui-settings-account/src/client/onboarding-state.ts:100–128,158–179,198–244；packages/client/ui-settings-account/src/client/AccountMenu.tsx:80–91 |
| R10 | packages/client/ui-layout/src/client/index.ts:70–75,177–221；packages/client/ui-layout/src/client/AppFrame.tsx:46–52,273–285；packages/client/ui-layout/src/client/service.ts:71–78；packages/client/ui-plugin-manager/src/client/index.ts:129–173；packages/client/ui-workspace/src/client/navigation.ts:445–499,520–552 |
| R11 | packages/client/ui-settings-general/src/client/index.ts:232–273；packages/client/ui-settings-general/src/client/SettingsRoot.tsx:77–112,148–156,226–245,267–275；packages/client/ui-settings-models/src/client/index.ts:78–103,136–159；packages/client/ui-settings-models/src/onboarding-config.ts:5–17；packages/client/ui-settings-models/src/client/DeepSeekOnboardingDialog.tsx:58–105 |
| R12 | packages/client/ui-settings-models/src/client/ProviderEditor.tsx:1–12,315–338；packages/client/ui-settings-models/README.md:44–52,98–106；packages/llm/llm-pi-ai/src/login.ts:28–47,123–172；packages/llm/llm-pi-ai/src/provider.ts:118–130 |
| R13 | apps/desktop/src/main.ts:264–376,508–514,797–826,845–865,946–955,1268–1275,1301–1309；apps/desktop/src/web-document.ts:43–49,78–111；packages/client/connection/src/rpc-host.ts:122–155；packages/api/gateway/src/index.ts:805–828 |
| R14 | packages/client/ui-theme/src/client/index.ts:54–96,148–168,254–280,344–432,488–512,515–559,604–653；packages/client/ui-theme/src/index.ts:37–65；packages/client/ui-theme/src/boot-theme.ts:15–62；packages/client/ui-layout/src/client/index.ts:233–242；packages/client/ui-layout/src/client/theme-presenter.ts:69–92；packages/host/webserver/src/index.ts:719–729 |
| R15 | packages/client/ui-theme/src/styles/base.css:6–34；packages/client/ui-theme/src/styles/design-platform.css:177–184,240–270,320–335,412–417,471–474；packages/client/ui-chat/src/client/chat/MessageItem.module.css:40–78,235–244；packages/client/ui-chat/src/client/chat/ChatView.module.css:250–256,315–324,393–403；packages/client/ui-primitives/src/Button.module.css:1–65；packages/client/ui-primitives/src/Input.module.css:1–25；packages/client/ui-primitives/src/Modal.module.css:39–47；packages/client/ui-primitives/src/Menu.module.css:12–19；packages/client/ui-primitives/src/Modal.tsx:55–73；packages/client/ui-primitives/src/Menu.tsx:540–549 |
| R16 | apps/desktop/src/main.ts:105–116,669–691,828–834；apps/desktop/src/fatal-recovery.ts:69–122；apps/desktop/src/project-manager.ts:70–77；packages/boot/app-boot/src/profile-sanitize.ts:18–34 |
| R17 | apps/web/index.html:3–16；apps/web/vite.config.ts:15–30；scripts/client-build-environment.ts:190–231；packages/client/ui-layout/src/client/AppFrame.tsx:261–268；apps/desktop/src/main.ts:246–275,1301–1309,1370–1383 |
| R18 | packages/bundle/web-app/cordis.patch.yml:136–146,258–276,315–343,358–365,393–398,433–436,460–463；packages/bundle/base/cordis.patch.yml:120–127,544–550；packages/client/ui-entry-customization/src/client/index.ts:40–65；apps/web/tests/no-sidebar-browser.overlay.yml:1–3 |
| R19 | apps/desktop/src/main.ts:80–98,472–478,1158–1170,1234–1265,1294–1309,1488–1492,1604–1606；apps/desktop/src/paths.ts:12–22；packages/util/home-paths/src/index.ts:125–153；apps/desktop/src/tray.ts:17–48；apps/desktop/src/locale.ts:31–40,76–83；apps/desktop/scripts/desktop-release-environment.mjs:63–69；apps/desktop/scripts/electron-builder-config.mjs:110–126,142–165,248–270；apps/desktop/src/single-instance.ts:12–25 |
| R20 | apps/desktop/scripts/prepare-dsh.ts:119–180；apps/desktop/scripts/prepare-package-set.ts:162–181；apps/desktop/src/main.ts:1548–1594；apps/desktop/scripts/package-target.ts:364–373,481–525；apps/desktop/scripts/installer.nsh:1–36 |

### P1-01 外置 Bundle 构建补充索引

R01–R20 继续保留。P1-R01–P1-R08 记录既有双产物构建和装配边界。[固定 RC3 源码证据索引](../../../../Shaco-Forge-Test/runs/V20-DESKTOP-CUSTOMIZATION-P1-01-CORRECTIVE/source-index.md)

### RC3 公共提示与上下文（STP 01B）

工具所有者以本步已解析的作用域能力生成说明；同一能力判断适用于 native 与 PTC。文件与图片引用遵守原有 Markdown 渲染约定，present 的发布说明单独按能力显示。技能目录沿用现有来源、摘要、显式调用和发现状态。in-history 的系统提示及历史环境快照继续由 Session 原生投影处理。[实现与验收](../../../../Shaco-Forge-Test/runs/SF-RC3-PROMPT-CONTEXT-IMPLEMENTATION-01/REPORT.md)
