# Shaco Forge RC3 共享颜色与图标设计清单

用于填写下一版 Shaco Forge 的颜色和图标设计。基线为 Harness `dsh-v0.2.2-rc.3`（`38a6a5c`）与已接受视觉效果的 Shaco UI 插件 `0.3.4`。清单包含 RC3 主主题表的 **146 个用途颜色、82 个基础色**，以及图标注册表的 **102 个图形、204 个可替换 ID**。平台专用色和设置卡片、引导、滚动条、代码高亮等补充变量单独列出。 [RC3 主主题表][R036] · [RC3 图标注册表][R037] · [Shaco UI V1 设计规范](SHACO-FORGE-UI-DESIGN-SPEC.md)

## 轻像素 Bundle 的使用入口（2026-11-24）

下文各表的「Shaco 0.3.4」保留为 Braun 历史基线。当前轻像素实际值以 [workspace.css](../../bundles/shaco-v2-light-pixel-ui/src/client/workspace.css) 为准。按名称去重核对了固定 RC3 的 `design-platform.css`，其中 237 个 CSS 属性声明名都已在本 Inventory 表格中列出（146 个用途色、82 个基础色、9 个额外的平台专用名）。字体、圆角、焦点、阴影等来自其他样式表。主题服务的 `exportInspectTokens()` 只列内建描述、已注册主题和覆盖层声明的项，完整性核对应读样式表。

| 想改变什么 | 先查这些实际入口 | 当前工作树的范围 |
| --- | --- | --- |
| 全局画布、侧栏和文字 | `--dsw-alias-bg-base`、`--dsw-specific-sidebar-fill`、`--dsw-alias-label-primary`、`-secondary`、`-tertiary`、`-caption`（同前缀） | 浅色标记下已覆盖；消息、设置和状态标签还有局部规则。 |
| 细边框及层次 | `--dsw-alias-border-l1` 至 `-l4`、`--dsw-elevation-stroke-color`、`--dsw-focus-ring-width` | 共享菜单与表单的 l1–l4 归一到 `#D7D9D4`，输入聚焦使用品牌强调，错误保留语义色。 |
| 菜单、选择框和对话框 | `--dsw-menu-surface-fill`、`--dsw-specific-menu`、`--dsw-alias-bg-layer-3`、`--dsw-alias-bg-layer-2`、`--dsw-alias-bg-mask-1` | 0.1.25 按[背景分工](SHACO-FORGE-LIGHT-PIXEL-PALETTE.md)将菜单与通知表面统一为暖白 `#F7F7F3`，悬停用 `#ECEAE4`，选中用 `#E2DFD7`。普通表单与通用 Modal 面板采用画布色，主聊天输入卡保留白底，遮罩取主文字色的 24%。系统选项按平台绘制。 |
| 按钮、选择状态、Tooltip 与 Toast | `--dsw-alias-button-primary-fill`、`--dsw-alias-interactive-bg-hover`、`--dsw-alias-tooltip-bg`、`--dsw-alias-toast-action` | 主按钮用深色底，Tooltip 使用画布底和深色文字，辅助文字为 `#60625C`，菜单填充式选中为 `#E2DFD7`，暖白底 Toast 操作为 `#9D3827`。 |
| 字体与形状 | `--dsw-font-family`、`--ds-font-family-code`、`--dsh-content-font-size`、`--dsw-radius-xs/sm/md/lg/xl/panel`（六个变量）、`--dsw-corner-shape` | 像素字体和折角只在指定元素使用。常规间距、固定高度及局部描边宽度仍由组件拥有。 |
| 图标与插画 | `ThemeDefinition.icons` / `ICON_SYMBOLS`、`svg[data-icon]`、`--dsw-alias-illustration-*` | 工具栏少数图标已用像素蒙版；插件页的 artwork 和包的 `meta.icon` 在显示时统一使用品牌暗橙红，任务空态 SVG 单独取插画色。 |

各组件的消费路径、原生限制及本次构建的抽样范围见[全局 UI 主题覆盖设计及实施记录](../03-plans/V2.0/V20-UI-GLOBAL-THEME-COVERAGE-DESIGN.md)。以上为工作树 Bundle 的实现；已装配的 Windows 目录包仍按其内置归档取值。

## 按界面位置查颜色

| 界面 | 优先查的变量或入口 | 设计时要给出的值 | 当前关系 |
| --- | --- | --- | --- |
| 主工作区画布、聊天页 | `--dsw-alias-bg-base`、`--dsw-alias-label-primary` | 页面底色、正文与对比度 | 主框架和各页面共享同名变量 |
| 工作区、会话列表、左侧导航 | `--dsw-specific-sidebar-fill`、`--dsw-specific-sidebar-nav-item-active`、`--dsw-alias-interactive-bg-hover` | 侧栏底色、普通行、悬停、选中底色和选中条 | 0.3.4 的浅色选中背景与左侧 3px 选中条另有局部样式 |
| 聊天气泡、输入区和发送按钮 | `--dsw-specific-bubble`、`--dsw-specific-input-major`、`--dsw-alias-button-info-fill`、`--dsw-alias-label-on-color` | 气泡、输入框、按钮正常与悬停，以及实色按钮上的前景色 | 0.3.4 对浅色气泡和输入区有局部覆盖 |
| 模型设置、常规设置、插件管理 | `--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2`、`--dsw-alias-settings-card-fill`、`--dsw-alias-settings-card-stroke` | 面板、卡片、边框和分隔线 | 设置卡片底色与边框分别引用二级背景、四级边框 |
| 确认框、下拉菜单、右键菜单 | `--dsw-alias-bg-layer-2`、`--dsw-alias-bg-mask-1`、`--dsw-menu-surface-fill`、`--dsw-alias-menu-group-header-fill` | 对话框、遮罩、菜单透明度、分组标题 | 菜单及弹窗使用独立表面变量 |
| 文档预览、Markdown、文件差异 | `--dsw-alias-bg-document-preview`、`--dsw-alias-markdown-code-block`、`--dsw-alias-file-diff-*` | 预览底色、选区、代码底色、新增与删除标记 | 代码语法高亮还有独立的 Shiki 配色 |
| 通知、错误、成功、键盘操作 | `--dsw-alias-toast-*`、`--dsw-alias-state-error-primary`、`--dsw-alias-state-success-*`、`--dsw-alias-state-business-primary` | 消息条、错误、成功、警告、焦点环 | 焦点环默认回退到功能强调色 |
| 桌面启动、欢迎窗、系统图标 | Web 静态入口和 Desktop Shell | 启动底色、欢迎窗、窗口和托盘图标 | 这些位置拥有各自的渲染或资源入口 |

可以按下面的格式填写设计稿。一个变量被多个位置引用时，给它一组浅色、深色值即可。涉及悬停、选中、禁用或焦点时，分别写明状态。透明表面把透明度一起标出来。通配写法只用于快速找同组变量，实施时使用后文的完整变量名。

| 界面或组件 | 变量 / 图标 ID | 浅色 | 深色 | 状态或备注 |
| --- | --- | --- | --- | --- |
| 待填写 | 待填写 | 待填写 | 待填写 | 待填写 |

## 共享颜色变量

用途列说明变量的命名含义。使用位置列来自静态引用扫描，最多展示三个模块的代表性源码。显示文件数时，它表示发现引用的源码文件数。部分变量通过另一个变量间接生效。表中默认值展开了单独的 `var(...)` 引用，透明色和渐变保留 CSS 表达式。Shaco 列的数值是插件注册值，“RC3 默认”表示该变量没有单独的全局或所列局部覆盖，最终外观还会受别名、局部样式和平台条件影响。 [RC3 主题接口][R035] · [Shaco 插件主题入口](../../bundles/harness-ui-customization/src/client/index.ts) · [Shaco 局部 CSS](../../bundles/harness-ui-customization/src/client/workspace.css)

### 页面背景与遮罩

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-bg-base` | 应用画布 | `#FFFFFF` | `#151517` | `#F7F7F5` / `#1E2024` | [通用组件 · ImagePreview][R001]、[主框架 · AppFrame][R002]、[会话 · QueueDock][R003]（共 32 个文件）。也由全局样式用于应用画布 |
| `--dsw-alias-bg-layer-1` | 一级面板 | `#FFFFFF` | `#232324` | `#FFFFFF` / `#232324` | [通用组件 · HoverCard][R004]、[聊天 · TurnNavigator][R005]、[模型设置 · ModelsSection][R006]（共 38 个文件） |
| `--dsw-alias-bg-layer-2` | 二级抬升面板与通用弹窗 | `#FFFFFF` | `#2C2C2E` | RC3 默认 | [通用组件 · Modal][R007]、[通用设置 · SettingsRoot][R008]、[插件管理 · PluginManagerPage][R009]（共 20 个文件）。设置卡片经 `--dsw-alias-settings-card-fill` 继承 |
| `--dsw-alias-bg-layer-3` | 三级浮层 | `#FFFFFF` | `#353638` | RC3 默认 | [通用组件 · ConfigField][R010]、[插件管理 · PluginManagerPage][R011]、[Agent 预设 · AgentPresetSection][R012]（共 12 个文件） |
| `--dsw-alias-bg-module-platform` | 模块承载面 | `#F5F6F7` | `#353638` | RC3 默认 | [通用组件 · SegmentedTabs][R013]、[会话 · EnterBehaviorRow][R014]、[聊天 · PreferenceRow][R015]（共 26 个文件） |
| `--dsw-alias-bg-overlay` | 覆盖层 | `#E9ECF2` | `#61666B` | RC3 默认 | [用户问答 · QuestionComposer][R016] |
| `--dsw-alias-bg-multi-select` | 多选背景 | `#F5F6F7` | `#212123` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-bg-skeleton` | 骨架屏占位 | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.08)` | RC3 默认 | [通用组件 · DetailDocument][R017]、[插件管理 · PluginManagerPage][R018]、[插件市场 · DiscoverSection][R019]（共 11 个文件） |
| `--dsw-alias-bg-mask-1` | 一级半透明遮罩 | `rgba(0, 0, 0, 0.24)` | `rgba(0, 0, 0, 0.5)` | RC3 默认 | [通用组件 · ImageLightbox][R020]、[主框架 · AppFrame][R021]、[通用设置 · SettingsRoot][R022]（共 5 个文件） |
| `--dsw-alias-bg-mask-2` | 轻遮罩 | `rgba(0, 0, 0, 0.12)` | `rgba(0, 0, 0, 0.2)` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-bg-mask-3` | 重遮罩 | `rgba(0, 0, 0, 0.48)` | `rgba(0, 0, 0, 0.48)` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-bg-mask-photo` | 图片遮罩 | `rgba(0, 0, 0, 0.88)` | `rgba(0, 0, 0, 0.88)` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-bg-mask-drop` | 拖放遮罩 | `rgba(255, 255, 255, 0.7)` | `rgba(39, 39, 48, 0.7)` | RC3 默认 | [附件 · DropOverlay][R023] |
| `--dsw-alias-bg-document-preview` | 文档预览背景 | `#EBEEF2` | `#151517` | RC3 默认 | [文档预览 · PdfBody][R024]（共 2 个文件） |
| `--dsw-alias-bg-document-selection` | 文档预览选区 | `color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)` | `color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)` | RC3 默认 | [文档预览 · PdfBody][R025] |
| `--dsw-alias-label-document-preview` | 文档预览文字 | `#61666B` | `#CFD3D6` | RC3 默认 | [文档预览 · PdfBody][R026] |
| `--dsw-alias-card-fill` | 卡片底色 | `#FAFAFA` | `#212123` | RC3 默认 | [交付件 · ChangedFiles][R027]、[计划 · PlanPreview][R028]、[定时任务 · ScheduleCreateCard][R029]（共 7 个文件） |
| `--dsw-alias-card-fill-hover` | 卡片悬停 | `#F5F5F5` | `#292929` | RC3 默认 | [交付件 · ChangedFiles][R027]、[计划 · PlanPreview][R030]、[定时任务 · ScheduleCreateCard][R031]（共 4 个文件） |
| `--dsw-alias-card-tile-fill` | 卡片内的块状底色 | `color-mix(in srgb, var(--dsw-static-neutral-00) 50%, transparent)` | `color-mix(in srgb, var(--dsw-static-neutral-00) 5%, transparent)` | RC3 默认 | [交付件 · ChangedFiles][R032]、[计划 · PlanPreview][R033]、[定时任务 · ScheduleCreateCard][R034]（共 4 个文件） |

### 正文、链接与品牌颜色

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-label-primary` | 主要文字与跟随文字色的图标 | `#0F1115` | `#F9FAFB` | `#292B29` / `#F4F0E8` | [通用组件 · ansi][R038]、[主侧栏 · SidebarRoot][R039]、[会话 · QueueDock][R040]（共 160 个文件） |
| `--dsw-alias-label-secondary` | 次要文字 | `#61666B` | `#CFD3D6` | `#6C6E66` / `#CFD3D6` | [通用组件 · CodeCard][R041]、[主侧栏 · HeaderLeadingControls][R042]、[会话 · ContextMeter][R043]（共 137 个文件） |
| `--dsw-alias-label-tertiary` | 辅助文字 | `#81858C` | `#ADB2B8` | `#6C6E66` / `#ADB2B8` | [通用组件 · ansi][R044]、[会话 · QueueDock][R045]、[聊天 · AssistantMarkdown][R046]（共 133 个文件） |
| `--dsw-alias-label-caption` | 说明文字 | `#ADB2B8` | `#81858C` | `#6C6E66` / `#81858C` | [通用组件 · MarkdownText][R047]、[主侧栏 · SidebarRoot][R048]、[会话 · ConversationRoot][R049]（共 38 个文件） |
| `--dsw-alias-label-dimmed` | 弱化或禁用文字 | `#E1E5EE` | `#43454A` | RC3 默认 | [通用组件 · Input][R050]、[会话 · HeroShell][R051]、[模型设置 · ModelsSection][R052]（共 13 个文件） |
| `--dsw-alias-label-on-color` | 实色背景上的文字或图标 | `#FFFFFF` | `#FFFFFF` | 浅色输入区内有局部覆盖 | [会话 · InputBar][R053]、[附件 · FileCard][R054] |
| `--dsw-alias-label-primary-foreground` | 高对比前景 | `#FFFFFF` | `#0F1115` | RC3 默认 | [通用组件 · Button][R055]、[模型设置 · ModelsSection][R056]、[插件管理 · PluginManagerPage][R057]（共 12 个文件） |
| `--dsw-alias-label-primary-inverted` | 反色前景 | `#FFFFFF` | `#353638` | RC3 默认 | [通用组件 · BrandWordmark][R058]、[主侧栏 · SidebarRoot][R059]、[附件 · AttachmentRail][R060]（共 6 个文件） |
| `--dsw-alias-label-primary-dimmed` | 弱化主文字 | `#151517` | `#EBEEF2` | RC3 默认 | [会话 · QueueDock][R061]、[目标 · GoalBar][R062] |
| `--dsw-alias-label-primary-bluish` | 偏蓝的主文字 | `#0E3074` | `#F9FAFB` | RC3 默认 | [会话 · HeroShell][R063] |
| `--dsw-alias-label-shimmer` | 文字流光 | `color-mix(in srgb, var(--dsw-static-neutral-1000) 30%, transparent)` | `color-mix(in srgb, var(--dsw-static-neutral-00) 45%, transparent)` | RC3 默认 | [通用组件 · TextShimmer][R064] |
| `--dsw-alias-label-deep-diving` | 深度思考文字 | `color-mix(in srgb, var(--dsw-static-deepseek-500) 70%, var(--dsw-static-blue-950))` | `color-mix(in srgb, var(--dsw-static-deepseek-450) 55%, var(--dsw-static-neutral-bluish-400))` | RC3 默认 | [聊天 · ChatView][R065] |
| `--dsw-alias-label-deep-diving-shimmer` | 深度思考文字流光 | `color-mix(in srgb, var(--dsw-static-deepseek-500) 30%, var(--dsw-static-blue-950))` | `color-mix(in srgb, var(--dsw-static-blue-300) 65%, var(--dsw-static-deepseek-400))` | RC3 默认 | [聊天 · ChatView][R066] |
| `--dsw-alias-link` | 链接 | `#4176E6` | `#7AAAFF` | RC3 默认 | [通用组件 · MarkdownText][R067]、[插件市场 · DiscoverSection][R068]、[工作区 · WorkspaceBrowser][R069]（共 10 个文件） |
| `--dsw-alias-brand-primary` | 主品牌色 | `#0F1115` | `#F9FAFB` | RC3 默认 | [通用组件 · Checkbox][R070]、[插件管理 · PluginManagerPage][R071]、[附件 · ComposerAttachments][R072]（共 11 个文件） |
| `--dsw-alias-brand-primary-invert` | 反色品牌色 | `#0F1115` | `#F9FAFB` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-brand-primary-new-colorprimary-new-color` | 独立的蓝色品牌强调 | `#4176E6` | `#5686FE` | RC3 默认 | [通用设置 · DesktopUpdateIndicator][R073]、[ui-account-notifications · AccountNotifications][R074]、[停靠面板 · dockkit][R075]（共 7 个文件） |
| `--dsw-alias-brand-text` | 品牌文字 | `#0F1115` | `#F9FAFB` | RC3 默认 | 扫描范围内未发现消费 |

### 边框与通用交互

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-border-l1` | 最轻分隔线 | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.06)` | RC3 默认 | [通用组件 · DetailDocument][R076]、[会话 · QueueDock][R077]、[聊天 · ChatView][R078]（共 43 个文件） |
| `--dsw-alias-border-l2` | 二级边框 | `rgba(0, 0, 0, 0.1)` | `rgba(255, 255, 255, 0.12)` | `#D7D9D4` / `rgba(255, 255, 255, 0.12)` | [通用组件 · ConfigField][R079]、[会话 · EnterBehaviorRow][R080]、[聊天 · ChatView][R078]（共 72 个文件） |
| `--dsw-alias-border-l2-darkmode-thin` | 深色细边变体 | `rgba(0, 0, 0, 0.1)` | `rgba(255, 255, 255, 0.06)` | RC3 默认 | [通用组件 · ImageLightbox][R081]、[附件 · AttachmentRail][R082]、[轨迹 · TrajectoryTable][R083]（共 6 个文件） |
| `--dsw-alias-border-l3` | 三级边框 | `rgba(0, 0, 0, 0.12)` | `rgba(255, 255, 255, 0.16)` | `#D7D9D4` / `rgba(255, 255, 255, 0.16)` | [通用组件 · Button][R084]、[主框架 · AppFrame][R085]、[主侧栏 · SidebarRoot][R086]（共 45 个文件） |
| `--dsw-alias-border-l4` | 四级边框 | `rgba(0, 0, 0, 0.16)` | `rgba(255, 255, 255, 0.2)` | RC3 默认 | [通用组件 · ConfigField][R087]、[会话 · HeroShell][R088]、[聊天 · TurnNavigator][R089]（共 36 个文件）。设置卡片边框经 `--dsw-alias-settings-card-stroke` 继承 |
| `--dsw-alias-border-selected` | 选中边框 | `#ADB2B8` | `#ADB2B8` | RC3 默认 | [Agent 预设 · AgentPresetSection][R090]、[外观设置 · AppearanceRow][R091] |
| `--dsw-alias-border-inverted` | 反色边框 | `rgba(0, 0, 0, 0)` | `rgba(255, 255, 255, 0.06)` | RC3 默认 | [ui-commands · PopupSelectView][R092]、[账号 · SignInDialog][R093] |
| `--dsw-alias-border-inverted2` | 反色边框第二档 | `rgba(0, 0, 0, 0)` | `rgba(255, 255, 255, 0.08)` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-interactive-bg-active` | 按下或激活背景 | `rgba(38, 49, 72, 0.1)` | `rgba(255, 255, 255, 0.14)` | RC3 默认 | [通用组件 · Button][R094]、[插件管理 · PluginManagerPage][R095]、[文件侧栏 · FileTree][R096]（共 10 个文件） |
| `--dsw-alias-interactive-bg-hover` | 常规悬停背景 | `rgba(38, 49, 72, 0.06)` | `rgba(255, 255, 255, 0.08)` | RC3 默认 | [通用组件 · Button][R097]、[主侧栏 · HeaderLeadingControls][R098]、[会话 · QueueDock][R099]（共 99 个文件） |
| `--dsw-alias-interactive-bg-hover-solid` | 实色悬停背景 | `#F1F3F5` | `#353638` | RC3 默认 | [会话 · InputBar][R100]、[聊天 · ChatView][R101]、[模型设置 · ModelsSection][R102]（共 9 个文件） |
| `--dsw-alias-interactive-bg-hover-accent` | 加重的悬停背景 | `rgba(38, 49, 72, 0.14)` | `rgba(255, 255, 255, 0.24)` | RC3 默认 | [文档预览 · TextPreview][R103] |
| `--dsw-alias-interactive-bg-hover-danger` | 危险动作悬停背景 | `rgba(236, 19, 19, 0.05)` | `rgba(242, 90, 90, 0.15)` | RC3 默认 | [通用组件 · Menu][R104]、[模型设置 · ModelsSection][R105]、[插件管理 · PluginManagerPage][R106]（共 7 个文件） |
| `--dsw-alias-switch-thumb` | 开关滑块 | `#FFFFFF` | `#ADB2B8` | RC3 默认 | [通用组件 · Switch][R107] |
| `--dsw-alias-scrollbar-bg-l1` | 基础表面滚动条 | `#E5E5E5` | `#3C3C3D` | RC3 默认 | [会话 · ConversationRoot][R108]。基础滚动容器，见共享滚动条样式 |
| `--dsw-alias-scrollbar-bg-l2` | 抬升表面滚动条 | `#E5E5E5` | `#545557` | RC3 默认 | [通用组件 · HoverCard][R109]、[主侧栏 · SidebarRoot][R110]、[会话 · QueueDock][R111]（共 40 个文件）。抬升滚动容器，见共享滚动条样式 |
| `--dsw-alias-scrollbar-hover-l1` | 基础表面滚动条悬停 | `#D4D4D4` | `#545557` | RC3 默认 | 基础滚动容器，见共享滚动条样式 |
| `--dsw-alias-scrollbar-hover-l2` | 抬升表面滚动条悬停 | `#D4D4D4` | `#65676B` | RC3 默认 | [通用组件 · HoverCard][R112]、[主侧栏 · SidebarRoot][R113]、[会话 · QueueDock][R114]（共 40 个文件）。抬升滚动容器，见共享滚动条样式 |

### 按钮、菜单和提示

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-button-primary-fill` | 主按钮背景 | `#0F1115` | `#F9FAFB` | RC3 默认 | [通用组件 · Button][R115]、[模型设置 · ModelsSection][R116]、[消息反馈 · FeedbackDialog][R117]（共 5 个文件） |
| `--dsw-alias-button-primary-hover` | 主按钮悬停 | `#43454A` | `#EBEEF2` | RC3 默认 | [通用组件 · Button][R118]、[模型设置 · ModelsSection][R119]、[账号 · AccountSection][R120] |
| `--dsw-alias-button-primary-dimmed` | 弱化主按钮 | `#EBEEF2` | `#43454A` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-button-info-fill` | 信息动作背景 | `#4176E6` | `#7AAAFF` | 浅色输入区内有局部覆盖 | [会话 · InputBar][R121]、[目录选择 · DirectoryBrowser][R122]、[用户问答 · QuestionComposer][R123]（共 5 个文件） |
| `--dsw-alias-button-info-hover` | 信息动作悬停 | `#7AAAFF` | `#4176E6` | 浅色输入区内有局部覆盖 | [会话 · InputBar][R124] |
| `--dsw-alias-button-contrast-fill` | 高对比按钮背景 | `#61666B` | `#F9FAFB` | RC3 默认 | [附件 · AttachmentRail][R125]（共 3 个文件） |
| `--dsw-alias-button-elevated-fill` | 抬升按钮背景 | `#FFFFFF` | `#43454A` | RC3 默认 | [主侧栏 · SidebarRoot][R126]、[工作区 · Rows][R127]、[实验功能·聊天导入 · ImportSessions][R128] |
| `--dsw-alias-button-floating-fill` | 悬浮按钮背景 | `#FFFFFF` | `#2C2C2E` | RC3 默认 | [聊天 · ChatView][R129]、[计划 · PlanPreview][R130]、[工具 · QuestionToolRow][R131] |
| `--dsw-alias-button-floating-hover` | 悬浮按钮悬停 | `#F1F3F5` | `#353638` | RC3 默认 | [主侧栏 · SidebarRoot][R132]、[聊天 · ChatView][R133]、[工具 · QuestionToolRow][R134]（共 4 个文件） |
| `--dsw-alias-button-ghost-active-fill` | 幽灵按钮选中背景 | `#EBEEF2` | `#43454A` | RC3 默认 | [通用组件 · Pill][R135]、[定时任务 · ClockPicker][R136]、[轨迹 · TrajectoryTurnHeader][R137]（共 4 个文件） |
| `--dsw-alias-button-ghost-active-border` | 幽灵按钮选中边框 | `#979DA6` | `#81858C` | RC3 默认 | [通用组件 · Pill][R138]、[定时任务 · ClockPicker][R139]（共 3 个文件） |
| `--dsw-alias-button-ghost-active-hover` | 幽灵按钮选中时悬停 | `#E9ECF2` | `#61666B` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-button-tool-bar-fill` | 工具栏按钮背景 | `rgba(84, 85, 87, 0.5)` | `rgba(84, 85, 87, 0.5)` | RC3 默认 | [通用组件 · Button][R140] |
| `--dsw-alias-button-tool-bar-fill-invisible` | 弱工具栏按钮背景 | `rgba(31, 31, 31, 0.36)` | `rgba(31, 31, 31, 0.36)` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-button-tool-bar-hover` | 工具栏按钮悬停 | `rgba(84, 85, 87, 0.6)` | `rgba(84, 85, 87, 0.6)` | RC3 默认 | [通用组件 · Button][R141] |
| `--dsw-menu-surface-fill` | 下拉和右键菜单的半透明表面 | `rgba(252, 253, 254, 0.7)` | `rgba(48, 49, 54, 0.64)` | RC3 默认 | [通用组件 · MenuSurface][R142] |
| `--dsw-alias-menu-group-header-fill` | 菜单分组标题背景 | `rgba(248, 249, 250, 0.94)` | `rgba(48, 49, 54, 0.94)` | RC3 默认 | [通用组件 · MenuGroup][R143] |
| `--dsw-specific-menu` | 使用独立表面的浮层 | `rgba(252, 253, 254, 0.7)` | `rgba(48, 49, 54, 0.64)` | RC3 默认 | [通用组件 · HoverCard][R144]、[会话 · QueueDock][R145]、[聊天 · stat-dialog][R146]（共 12 个文件）。macOS 有独立默认值，见平台表 |
| `--dsw-alias-menu-icon` | 菜单图标 | `#353638` | `#EBEEF2` | RC3 默认 | [通用组件 · Menu][R147]、[模型选择 · ModelSelect][R148]、[输入框 · MenuView][R149]（共 4 个文件） |
| `--dsw-alias-tooltip-bg` | 工具提示背景 | `#2C2C2E` | `#43454A` | RC3 默认 | [通用组件 · Tooltip][R150] |
| `--dsw-alias-tooltip-label` | 工具提示文字 | `#FFFFFF` | `#FFFFFF` | RC3 默认 | [通用组件 · Tooltip][R151] |
| `--dsw-alias-tooltip-key-bg` | 工具提示的快捷键标签 | `color-mix(in srgb, var(--dsw-alias-tooltip-bg), white 18%)` | `color-mix(in srgb, var(--dsw-alias-tooltip-bg), white 18%)` | RC3 默认 | [通用组件 · ShortcutKeys][R152] |
| `--dsw-alias-toast-bg` | 通知条背景 | `#353638` | `#43454A` | RC3 默认 | [通用组件 · Toast][R153] |
| `--dsw-alias-toast-label` | 通知条文字 | `#FFFFFF` | `#FFFFFF` | RC3 默认 | [通用组件 · Toast][R154] |
| `--dsw-alias-toast-action` | 通知条操作 | `#7AAAFF` | `#7AAAFF` | RC3 默认 | [通用组件 · Toast][R155] |
| `--dsw-alias-hovercard-bg` | 悬浮信息卡背景 | `#2C2C2E` | `#2C2C2E` | RC3 默认 | [通用组件 · HoverCard][R156] |
| `--dsw-alias-hovercard-label-primary` | 悬浮信息卡主文字 | `#FFFFFF` | `#FFFFFF` | RC3 默认 | [通用组件 · HoverCard][R157]、[工作区 · Rows][R158]、[定时任务 · SessionScheduleMark][R159]（共 4 个文件） |
| `--dsw-alias-hovercard-label-secondary` | 悬浮信息卡次要文字 | `#CFD3D6` | `#CFD3D6` | RC3 默认 | [工作区 · Rows][R160]、[定时任务 · SessionScheduleMark][R161] |
| `--dsw-alias-hovercard-label-tertiary` | 悬浮信息卡辅助文字 | `#ADB2B8` | `#ADB2B8` | RC3 默认 | [工作区 · Rows][R162]、[定时任务 · SessionScheduleMark][R163]、[client-ui-forge · SessionList][R164] |
| `--dsw-alias-hovercard-state-done` | 悬浮信息卡完成状态 | `#A78BFA` | `#A78BFA` | RC3 默认 | [client-ui-forge · SessionList][R165] |
| `--dsw-alias-hovercard-state-error` | 悬浮信息卡错误状态 | `#F25A5A` | `#F25A5A` | RC3 默认 | [client-ui-forge · SessionList][R166] |
| `--dsw-specific-selector` | 选择器背景 | `#F5F6F7` | `#353638` | RC3 默认 | [会话 · InputBar][R167]、[实验功能·语音 · VoiceInput][R168] |
| `--dsw-specific-tip` | 提示表面 | `#F5F6F7` | `#353638` | RC3 默认 | 扫描范围内未发现消费 |

### 功能状态

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-state-business-primary` | 功能强调和默认键盘焦点 | `#4176E6` | `#7AAAFF` | RC3 默认 | [通用组件 · ansi][R169]、[主侧栏 · SidebarRoot][R170]、[会话 · composer-editor][R171]（共 87 个文件）。焦点样式也以它作为颜色回退 |
| `--dsw-alias-state-business-tertiary` | 浅层功能强调背景 | `#E4EDFD` | `#34415B` | RC3 默认 | [会话 · composer-editor][R172]、[计划 · PlanModeControl][R173]、[轨迹 · TrajectoryTable][R174]（共 4 个文件） |
| `--dsw-alias-state-done-primary` | 已完成 | `#7C3AED` | `#A78BFA` | RC3 默认 | [client-ui-forge · ChangeRequestOverview][R175]（共 2 个文件） |
| `--dsw-alias-state-idle-primary` | 空闲 | `#D4D4D4` | `#545557` | RC3 默认 | [通用组件 · StateDot][R176] |
| `--dsw-alias-state-error-primary` | 错误或危险动作主色 | `#EC1313` | `#F25A5A` | `#9D3827` / `#F25A5A` | [通用组件 · ansi][R177]、[会话 · ReferenceChip][R178]、[聊天 · ChatView][R179]（共 68 个文件） |
| `--dsw-alias-state-error-secondary` | 错误辅助色 | `#F25A5A` | `#F25A5A` | RC3 默认 | [通用组件 · ansi][R180]、[轨迹 · TrajectoryCell][R181]、[client-ui-stats · stats][R182]（共 5 个文件） |
| `--dsw-alias-state-success-primary` | 成功主色 | `#22C55E` | `#22C55E` | RC3 默认 | [通用组件 · ansi][R183]、[通用设置 · HostReleasePrompt][R184]、[模型设置 · ModelsSection][R185]（共 26 个文件） |
| `--dsw-alias-state-success-secondary` | 成功辅助色 | `#4ED17E` | `#4ED17E` | RC3 默认 | [通用组件 · ansi][R186]、[插件管理 · PluginManagerPage][R187]、[ui-shortcuts · Reference][R188]（共 4 个文件） |
| `--dsw-alias-state-success-tertiary` | 成功背景 | `#E6FAED` | `#233C2C` | RC3 默认 | [通用组件 · ConnectionIndicator][R189]、[轨迹 · TrajectoryCell][R190]（共 3 个文件） |
| `--dsw-alias-state-warn-primary` | 警告主色 | `#F59E0B` | `#F59E0B` | RC3 默认 | [通用组件 · ansi][R191]、[聊天 · MessageItem][R192]、[插件管理 · PluginManagerPage][R193]（共 17 个文件） |
| `--dsw-alias-state-warn-secondary` | 警告辅助色 | `#F7AD31` | `#F7AD31` | RC3 默认 | [通用组件 · ansi][R194]、[ui-approval · ApprovalPanel][R195]、[ui-shortcuts · Reference][R196] |
| `--dsw-alias-state-warn-tertiary` | 警告背景 | `#FEF5E7` | `#27241F` | RC3 默认 | [通用组件 · ConnectionIndicator][R197]、[插件管理 · PluginManagerPage][R198]、[插件市场 · DiscoverSection][R199]（共 11 个文件） |
| `--dsw-alias-state-warn-label` | 警告文字 | `#DD8629` | `#DD8629` | RC3 默认 | [通用组件 · ConnectionIndicator][R200]、[模型设置 · ModelsSection][R201]、[插件管理 · PluginManagerPage][R202]（共 16 个文件） |
| `--dsw-alias-trajectory-accent` | 轨迹高亮 | `#3B82F6` | `#3B82F6` | RC3 默认 | [轨迹 · TrajectoryTable][R203] |
| `--dsw-alias-chart-messages` | 用量图表的消息系列 | `#4D93F8` | `#4D93F8` | RC3 默认 | [会话 · ContextMeter][R204] |
| `--dsw-alias-chart-system` | 用量图表的系统系列 | `#ADB2B8` | `#ADB2B8` | RC3 默认 | [会话 · ContextMeter][R205] |
| `--dsw-alias-chart-tools` | 用量图表的工具系列 | `#A78BFA` | `#A78BFA` | RC3 默认 | [会话 · ContextMeter][R206] |

### 会话、输入区和侧栏

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-specific-bubble` | 用户消息气泡 | `#EDF3FE` | `#2C2C2E` | 浅色气泡背景有局部覆盖 | [通用组件 · UserMessageBubble][R207]、[目标 · GoalCommandInputView][R208] |
| `--dsw-specific-bubble-highlight` | 用户消息气泡高亮 | `#D3E2FF` | `#43454A` | RC3 默认 | [session-inspector · inspector][R209] |
| `--dsw-specific-input-major` | 主要输入区背景 | `#FFFFFF` | `#2C2C2E` | 浅色输入区内有局部覆盖 | [通用组件 · ImageLightbox][R210]、[会话 · InputBar][R211]、[聊天 · MessageItem][R212]（共 9 个文件） |
| `--dsw-specific-login-input` | 登录输入区背景 | `#F9FAFB` | `#1B1B1C` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-specific-file-upload-track` | 文件上传进度轨道 | `rgba(0, 0, 0, 0.08)` | `rgba(0, 0, 0, 0.08)` | RC3 默认 | [附件 · ComposerAttachments][R213]（共 2 个文件） |
| `--dsw-specific-sidebar-fill` | 左侧栏背景 | `#F9FAFB` | `#1B1B1C` | `#ECEDEB` / `#292B2F` | [主框架 · AppFrame][R214]、[主侧栏 · SidebarRoot][R215]、[工作区 · Rows][R216]（共 6 个文件） |
| `--dsw-specific-sidebar-nav-item-active` | 侧栏导航选中背景 | `#EBEEF2` | `#43454A` | 浅色选中行有局部覆盖 | [通用设置 · SettingsRoot][R217] |
| `--dsw-specific-sidebar-nav-item-active-accent` | 侧栏导航强调型选中背景 | `#E4EDFD` | `#353638` | RC3 默认 | [用户问答 · QuestionComposer][R218] |
| `--dsw-specific-sidebar-right-flash` | 右侧栏定位闪烁 | `#4176E6` | `#FFFFFF` | RC3 默认 | [右侧栏 · SidebarRight][R219] |
| `--dsw-specific-guide-hero` | 指南主图底色 | `#E5E5E5` | `#3C3C3D` | RC3 默认 | [右侧栏 · GuideBody][R220] |
| `--dsw-alias-turn-trigger-bg` | 会话触发信息背景 | `#F9FAFB` | `rgba(255, 255, 255, 0.08)` | RC3 默认 | [聊天 · TurnTriggerNodeView][R221] |
| `--dsw-alias-turn-trigger-bg-hover` | 会话触发信息悬停 | `rgba(38, 49, 72, 0.06)` | `rgba(255, 255, 255, 0.14)` | RC3 默认 | [聊天 · TurnTriggerNodeView][R222] |

### Markdown、JSON 和代码差异

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-markdown-citation` | 引用标签背景 | `#EBEEF2` | `#353638` | RC3 默认 | [轨迹 · TrajectoryTable][R223] |
| `--dsw-alias-markdown-code-block` | 代码块背景 | `#F9FAFB` | `#1B1B1C` | RC3 默认 | [通用组件 · CodeCard][R224]、[聊天 · ContextInjectionRow][R225]、[团队 · TeamCommandRow][R226]（共 17 个文件） |
| `--dsw-alias-markdown-code-block-banner` | 代码块横栏背景 | `#F9FAFB` | `#2C2C2E` | RC3 默认 | [通用组件 · CodeBlock][R227]、[ui-skill · SkillRow][R228]（共 3 个文件） |
| `--dsw-alias-markdown-code-segment-selected` | 代码模式切换的选中背景 | `#FFFFFF` | `#353638` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-markdown-code-segment-unselected` | 代码模式切换的未选背景 | `#F1F3F5` | `#1B1B1C` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-markdown-inline-code` | 行内代码背景 | `#FAFAFA` | `#292929` | RC3 默认 | [通用组件 · MarkdownText][R229] |
| `--dsw-alias-markdown-placeholder` | Markdown 占位 | `#F5F6F7` | `#2C2C2E` | RC3 默认 | 扫描范围内未发现消费 |
| `--dsw-alias-markdown-tag` | Markdown 标签背景 | `#F1F3F5` | `#2C2C2E` | RC3 默认 | [停靠面板 · dockkit][R230] |
| `--dsw-alias-json-tree-hover` | JSON 树悬停背景 | `rgb(60 64 67 / 4%)` | `rgb(232 234 237 / 5%)` | RC3 默认 | [通用组件 · JsonTree][R231] |
| `--dsw-alias-json-tree-icon` | JSON 树图标 | `#5F6368` | `#9AA0A6` | RC3 默认 | [通用组件 · JsonTree][R232] |
| `--dsw-alias-json-tree-keyword` | JSON 字面量 | `#1C00CF` | `#99C8FF` | RC3 默认 | [通用组件 · JsonTree][R233] |
| `--dsw-alias-json-tree-number` | JSON 数字 | `#1C00CF` | `#99C8FF` | RC3 默认 | [通用组件 · JsonTree][R234] |
| `--dsw-alias-json-tree-property` | JSON 属性名 | `#881391` | `#5DB0D7` | RC3 默认 | [通用组件 · JsonTree][R235] |
| `--dsw-alias-json-tree-punctuation` | JSON 标点 | `#202124` | `#E8EAED` | RC3 默认 | [通用组件 · JsonTree][R236] |
| `--dsw-alias-json-tree-string` | JSON 字符串 | `#C41A16` | `#F28B82` | RC3 默认 | [通用组件 · JsonTree][R237] |
| `--dsw-alias-code-diff-added` | 代码新增行底色 | `rgb(34 197 94 / 8%)` | `rgb(34 197 94 / 12%)` | RC3 默认 | [通用组件 · DiffBlock][R238] |
| `--dsw-alias-code-diff-deleted` | 代码删除行底色 | `rgb(236 19 19 / 8%)` | `rgb(242 90 90 / 12%)` | RC3 默认 | [通用组件 · DiffBlock][R239] |
| `--dsw-alias-file-diff-added-bg` | 文件差异新增底色 | `#E6F4E7` | `#1F3124` | RC3 默认 | [通用组件 · CodeBlock][R240]、[交付件 · FileDiff][R241]、[client-ui-forge · ChangesTab][R242]（共 4 个文件） |
| `--dsw-alias-file-diff-added-gutter` | 文件差异新增行号栏 | `#EDF7ED` | `#132016` | RC3 默认 | [交付件 · FileDiff][R241]、[client-ui-forge · ChangesTab][R243] |
| `--dsw-alias-file-diff-added-marker` | 文件差异新增标记 | `#01A241` | `#41C977` | RC3 默认 | [通用组件 · CodeBlock][R244]、[交付件 · FileDiff][R241]、[client-ui-forge · ChangesTab][R245] |
| `--dsw-alias-file-diff-deleted-bg` | 文件差异删除底色 | `#FCE6E2` | `#3C1F1B` | RC3 默认 | [通用组件 · CodeBlock][R246]、[交付件 · FileDiff][R247]、[client-ui-forge · ChangesTab][R248]（共 4 个文件） |
| `--dsw-alias-file-diff-deleted-gutter` | 文件差异删除行号栏 | `#FDECE9` | `#28130E` | RC3 默认 | [交付件 · FileDiff][R247]、[client-ui-forge · ChangesTab][R249] |
| `--dsw-alias-file-diff-deleted-marker` | 文件差异删除标记 | `#BA2723` | `#FA423E` | RC3 默认 | [通用组件 · CodeBlock][R250]、[交付件 · FileDiff][R247]、[client-ui-forge · ChangesTab][R251] |

### 插画配色

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | Shaco 0.3.4 浅 / 深 | 使用位置 |
| --- | --- | --- | --- | --- | --- |
| `--dsw-alias-illustration-background` | 插画背景 | `#F5F7FA` | `#2C2C2E` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R252] |
| `--dsw-alias-illustration-backing` | 插画衬底 | `#CAD2DB` | `#43454A` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R253] |
| `--dsw-alias-illustration-detail` | 插画细节 | `#CAD2DB` | `#81858C` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R254] |
| `--dsw-alias-illustration-inset` | 插画内层 | `#EDF0F4` | `#43454A` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R255] |
| `--dsw-alias-illustration-shadow` | 插画阴影 | `#EDF0F4` | `#43454A` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R256] |
| `--dsw-alias-illustration-surface` | 插画表面 | `#EDF0F4` | `#61666B` | RC3 默认 | [定时任务 · ScheduleEmptyIllustration][R257] |

### 0.3.4 的局部颜色例外

| 位置 | 0.3.4 局部样式 | 设计时一并确认 |
| --- | --- | --- |
| 工作区文件夹图标 | 当前活跃工作区使用 `--dsw-alias-label-primary` | 图标形状和普通状态的颜色 |
| 会话 Tab 选中线 | 浅色 `#343632`，深色取 `--dsw-alias-label-primary` | 选中、未选中和悬停时的区分 |
| 浅色聊天气泡 | 背景 `#ECEDEB`，文字 `#292B29` | 气泡普通、选中或高亮状态 |
| 浅色会话头和 Windows Web 框架顶条 | 背景 `#F1F2EF` | 顶条与侧栏、会话主体的衔接 |
| 浅色左侧导航或会话选中行 | 背景 `#E0E2DE`，左侧提示线 `#9D3827` | 选中行、悬停与主题切换 |
| 输入框与浅色发送区域 | 输入框只用细边投影。浅色输入底与实色按钮前景为 `#FFFFFF`，信息动作填充与悬停为 `#343632` / `#292B29` | 输入背景、发送按钮和按钮文字应一起确认 |

[Shaco 局部 CSS](../../bundles/harness-ui-customization/src/client/workspace.css)

### 其他共享外观和功能配色

这些变量定义在 RC3 的其他 UI 主题样式表。设置卡片、引导、滚动条和 Shiki 有各自的选择器。改色时应对应其消费位置。

#### base.css

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | 使用位置 |
| --- | --- | --- | --- | --- |
| `--dsw-alias-settings-card-fill` | 设置卡片背景 | `#FFFFFF` | `#2C2C2E` | [模型设置 · ModelsSection][R258]、[插件管理 · PluginManagerPage][R259]、[Agent 预设 · AgentPresetSection][R260]（共 5 个文件） |
| `--dsw-alias-settings-card-stroke` | 设置卡片边框 | `rgba(0, 0, 0, 0.16)` | `rgba(255, 255, 255, 0.2)` | [模型设置 · ModelsSection][R261]、[插件管理 · PluginManagerPage][R262]、[Agent 预设 · AgentPresetSection][R263]（共 5 个文件） |

[base.css][R264]

#### onboarding.css

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | 使用位置 |
| --- | --- | --- | --- | --- |
| `--dsw-alias-onboarding-accent` | Workspace 引导强调色 | `#3964FE` | `#3964FE` | [账号 · DesktopOnboarding][R265] |
| `--dsw-alias-onboarding-card-fill` | 引导卡片背景 | `color-mix(in srgb, var(--dsw-static-neutral-bluish-00) 80%, transparent)` | `color-mix(in srgb, var(--dsw-static-neutral-bluish-850) 80%, transparent)` | [账号 · DesktopOnboarding][R266] |
| `--dsw-alias-onboarding-secondary-fill` | 引导次级按钮背景 | `#FFFFFF` | `#48494C` | [账号 · DesktopOnboarding][R267] |
| `--dsw-alias-onboarding-checkbox-border` | 引导复选框边框 | `color-mix(in srgb, var(--dsw-static-neutral-bluish-1000) 20%, transparent)` | `rgba(255, 255, 255, 0.12)` | [账号 · DesktopOnboarding][R268] |
| `--dsw-gradient-onboarding-violet-stops` | 引导紫色渐变节点 | `#2a2fb6 33.102%, #8b76f6 50.954%, #c5c0ff 85.326%, #2a2fb6` | `#2a2fb6 33.102%, #8b76f6 50.954%, #c5c0ff 85.326%, #2a2fb6` | [账号 · DesktopOnboarding][R269] |
| `--dsw-gradient-onboarding-blue-stops` | 引导蓝色渐变节点 | `#3964fe 18.75%, #398efe 51.78%, #6dccff 86.252%, #3964fe` | `#3964fe 18.75%, #398efe 51.78%, #6dccff 86.252%, #3964fe` | [账号 · DesktopOnboarding][R270] |
| `--dsw-gradient-onboarding-cyan-stops` | 引导青色渐变节点 | `#0293b4 21.154%, #2dc8eb 50.954%, #aff0ff 85.326%, #0293b4` | `#0293b4 21.154%, #2dc8eb 50.954%, #aff0ff 85.326%, #0293b4` | [账号 · DesktopOnboarding][R271] |

[onboarding.css][R272]

#### gradient-shadow-text.css

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | 使用位置 |
| --- | --- | --- | --- | --- |
| `--dsw-linear-gradient-think` | 思考区边缘渐隐 | `linear-gradient(180deg, #fff 20.19%, rgba(255, 255, 255, 0) 100%)` | `linear-gradient(180deg, #151517 20.19%, rgba(21, 21, 23, 0) 100%)` | 扫描范围内未发现消费 |
| `--dsw-linear-think-select` | 思考区选中背景渐隐 | `linear-gradient(180deg, #f5f6f7 20.19%, rgba(245, 246, 247, 0) 100%)` | `linear-gradient(180deg, #232325 20.19%, rgba(35, 35, 37, 0) 100%)` | 扫描范围内未发现消费 |
| `--dsw-elevation-stroke-color` | 抬升表面描边色 | `rgba(0, 0, 0, 0.16)` | `rgba(255, 255, 255, 0.2)` / `rgba(255, 255, 255, 0.16)` | 深色下第二个值用于具备 `data-menu-material` 的表面 |
| `--dsw-elevation-stroke` | 细描边投影 | `0 0 0 0.5px var(--dsw-elevation-stroke-color)` | `0 0 0 0.5px var(--dsw-elevation-stroke-color)` | 经 `--dsw-elevation-panel`、`--dsw-elevation-prominent`、`--dsw-elevation-soft` |
| `--dsw-elevation-panel` | 面板抬升 | `var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.03), 0 0 16px 0 rgba(0, 0, 0, 0.02)` | `var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.03), 0 0 16px 0 rgba(0, 0, 0, 0.02)` | [通用组件 · HoverCard][R273]、[会话 · TodoPanel][R274]、[聊天 · ChatView][R275]（共 13 个文件） |
| `--dsw-elevation-prominent` | 显著控件抬升 | `var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.04), 0 0 20px 0 rgba(0, 0, 0, 0.05)` | `var(--dsw-elevation-stroke), 0 3px 8px 0 rgba(0, 0, 0, 0.04), 0 0 20px 0 rgba(0, 0, 0, 0.05)` | [通用组件 · ImageLightbox][R276]、[会话 · ContextMeter][R277]、[聊天 · stat-dialog][R278]（共 20 个文件） |
| `--dsw-elevation-soft` | 轻微抬升 | `var(--dsw-elevation-stroke), 0 4px 16px 0 rgba(0, 0, 0, 0.03), 0 0 24px 0 rgba(0, 0, 0, 0.03)` | `var(--dsw-elevation-stroke), 0 4px 16px 0 rgba(0, 0, 0, 0.03), 0 0 24px 0 rgba(0, 0, 0, 0.03)` | [通用组件 · SegmentedControl][R279]、[会话 · InputBar][R280]、[client-ui-forge · ReviewControls][R281] |
| `--dsw-shadow-lv1` | 一级阴影 | `0 2px 4px 0 rgba(0, 0, 0, 0.05)` | `0 2px 4px 0 rgba(0, 0, 0, 0.05)` | 扫描范围内未发现消费 |
| `--dsw-shadow-lv1-blur` | 一级扩散阴影 | `0 4px 12px 0 rgba(0, 0, 0, 0.02)` | `0 4px 12px 0 rgba(0, 0, 0, 0.02)` | 扫描范围内未发现消费 |
| `--dsw-shadow-lv2` | 二级阴影 | `0 4px 12px 0 rgba(0, 0, 0, 0.02), 0 2px 8px 0 rgba(0, 0, 0, 0.04)` | `0 4px 12px 0 rgba(0, 0, 0, 0.02), 0 2px 8px 0 rgba(0, 0, 0, 0.04)` | [ui-approval · ApprovalPanel][R282] |
| `--dsw-shadow-lv3` | 三级阴影 | `0 0 1px 0 rgba(0, 0, 0, 0.2), 0 0 4px 0 rgba(0, 0, 0, 0.02), 0 12px 32px 0 rgba(0, 0, 0, 0.08)` | `0 0 1px 0 rgba(0, 0, 0, 0.2), 0 0 4px 0 rgba(0, 0, 0, 0.02), 0 12px 32px 0 rgba(0, 0, 0, 0.08)` | [通用组件 · HoverCard][R283]（共 2 个文件） |

[gradient-shadow-text.css][R284]

#### scrollbar.css

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | 使用位置 |
| --- | --- | --- | --- | --- |
| `--dsh-scrollbar-thumb` | 当前容器的滚动条滑块 | `#E5E5E5` | `#3C3C3D` | 共享滚动条样式 |
| `--dsh-scrollbar-thumb-hover` | 当前容器的滚动条滑块悬停 | `#D4D4D4` | `#545557` | 共享滚动条样式 |

[scrollbar.css][R285]

#### shiki.css

| 共享变量 | 用途 | RC3 浅色 | RC3 深色 | 使用位置 |
| --- | --- | --- | --- | --- |
| `--shiki-foreground` | 代码前景 | `var(--dsw-alias-label-primary)` | `var(--dsw-alias-label-primary)` | [通用组件 · CodeBlock][R286]。Shiki 代码块样式 |
| `--shiki-background` | 代码背景 | `var(--dsw-alias-markdown-code-block)` | `var(--dsw-alias-markdown-code-block)` | [通用组件 · CodeBlock][R286]。Shiki 代码块样式 |
| `--shiki-token-constant` | 常量 | `#1C7ED6` | `#4DABF7` | Shiki 代码块样式 |
| `--shiki-token-string` | 字符串 | `#2F9E44` | `#69DB7C` | Shiki 代码块样式 |
| `--shiki-token-comment` | 注释 | `#868E96` | `#ADB5BD` | Shiki 代码块样式 |
| `--shiki-token-keyword` | 关键字 | `#D6336C` | `#FAA2C1` | Shiki 代码块样式 |
| `--shiki-token-parameter` | 参数 | `#E8590C` | `#FFA94D` | Shiki 代码块样式 |
| `--shiki-token-function` | 函数 | `#6741D9` | `#B197FC` | Shiki 代码块样式 |
| `--shiki-token-string-expression` | 字符串表达式 | `#2B8A3E` | `#8CE99A` | Shiki 代码块样式 |
| `--shiki-token-punctuation` | 标点 | `#495057` | `#CED4DA` | Shiki 代码块样式 |
| `--shiki-token-link` | 代码中的链接 | `#1971C2` | `#74C0FC` | Shiki 代码块样式 |

[shiki.css][R287]

键盘焦点环由 `--dsw-focus-ring-color` 或回退的 `--dsw-alias-state-business-primary` 控制。指针模式的部分控件局部设为透明。排版也有共享入口，正文用 `--dsw-font-family`，代码用 `--ds-font-family-code`，字号偏好分为 `--dsh-content-font-size`、`--dsh-code-font-size` 和 `--dsh-terminal-font-size`。通用圆角由 `--dsw-radius-xs` 至 `--dsw-radius-panel` 定义，依次是 4、8、12、16、20、28 px。 [焦点样式][R288] · [字体与圆角][R289] · [主题应用到文档][R290]

### macOS 专用表面

Windows 设计可跳过这组值。macOS 的半透明侧栏与菜单有单独的默认配色，其中 `--dsw-specific-menu` 与主表同名。深色透明端点沿用浅色规则中声明的同一透明值。 [macOS 菜单和侧栏样式][R293]

| 变量 | RC3 macOS 浅色 | RC3 macOS 深色 | 使用位置 |
| --- | --- | --- | --- |
| `--dsw-specific-menu` | `rgba(248, 249, 250, 0.94)` | `rgba(48, 49, 54, 0.94)` | [通用组件 · HoverCard][R144]、[会话 · QueueDock][R145]、[聊天 · stat-dialog][R146]（共 12 个文件）。macOS 的独立浮层填充 |
| `--dsw-specific-sidebar-glass-collapsed-fill` | `transparent` | `rgb(255 255 255 / 0.15)` | [主侧栏 · SidebarRoot][R294]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-glass-collapsed-hover` | `rgba(38, 49, 72, 0.06)` | `rgb(255 255 255 / 0.2)` | [主侧栏 · SidebarRoot][R295]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-glass-fill` | `rgb(255 255 255 / 0.55)` | `rgb(255 255 255 / 0.15)` | [主侧栏 · SidebarRoot][R296]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-glass-hover` | `rgb(255 255 255 / 0.3)` | `rgb(255 255 255 / 0.2)` | [主侧栏 · SidebarRoot][R297]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-tint` | `color-mix(in srgb, color-mix(in srgb, var(--dsw-specific-sidebar-fill) 97%, rgb(122 155 240)) 40%, transparent)` | `color-mix(in srgb, var(--dsw-specific-sidebar-fill) 50%, transparent)` | [主框架 · AppFrame][R298]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-wash-bottom` | `rgb(143 137 184 / 0.09)` | `rgb(143 137 184 / 0.07)` | [主框架 · AppFrame][R299]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-wash-bottom-clear` | `rgb(143 137 184 / 0)` | `rgb(143 137 184 / 0)` | [主框架 · AppFrame][R300]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-wash-top` | `rgb(122 155 240 / 0.1)` | `rgb(122 155 240 / 0.08)` | [主框架 · AppFrame][R301]。macOS 左侧栏的玻璃、染色或渐变表面 |
| `--dsw-specific-sidebar-wash-top-clear` | `rgb(122 155 240 / 0)` | `rgb(122 155 240 / 0)` | [主框架 · AppFrame][R302]。macOS 左侧栏的玻璃、染色或渐变表面 |

## 基础色表

这 82 个基础色是各用途变量与部分组件共用的原料。给某个界面指定颜色时，可以先在用途表选对变量。修改基础色会沿引用影响一组用途，已有直接消费也会一起变。表中举例列出共享别名或直接使用位置。 [基础色定义][R303]

### 琥珀色

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-amber-100` | `#FEF5E7` | `#FEF5E7` | 经 `--dsw-alias-state-warn-tertiary` |
| `--dsw-static-amber-400` | `#F7AD31` | `#F7AD31` | 经 `--dsw-alias-state-warn-secondary`。直接引用见 [通用组件 · FileTypeIcon][R304] |
| `--dsw-static-amber-500` | `#F59E0B` | `#F59E0B` | 经 `--dsw-alias-state-warn-primary`。直接引用见 [通用组件 · FileTypeIcon][R305] |
| `--dsw-static-amber-600` | `#DD8629` | `#DD8629` | 经 `--dsw-alias-state-warn-label` |
| `--dsw-static-amber-900` | `#27241F` | `#27241F` | 经 `--dsw-alias-state-warn-tertiary` |

### 通用蓝

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-blue-100` | `#DBEAFE` | `#DBEAFE` | 扫描范围内未发现消费 |
| `--dsw-static-blue-300` | `#93C5FD` | `#93C5FD` | 经 `--dsw-alias-label-deep-diving-shimmer` |
| `--dsw-static-blue-400` | `#60A5FA` | `#60A5FA` | 直接引用见 [通用组件 · ansi][R306] |
| `--dsw-static-blue-450` | `#4D93F8` | `#4D93F8` | 经 `--dsw-alias-chart-messages` |
| `--dsw-static-blue-500` | `#3B82F6` | `#3B82F6` | 经 `--dsw-alias-bg-document-selection`、`--dsw-alias-trajectory-accent`。直接引用见 [通用组件 · ansi][R307] |
| `--dsw-static-blue-50` | `#EFF6FF` | `#EFF6FF` | 扫描范围内未发现消费 |
| `--dsw-static-blue-50p` | `#EAF3FF` | `#EAF3FF` | 扫描范围内未发现消费 |
| `--dsw-static-blue-600` | `#2563EB` | `#2563EB` | 直接引用见 [通用组件 · ansi][R308] |
| `--dsw-static-blue-75` | `#E5F0FF` | `#E5F0FF` | 扫描范围内未发现消费 |
| `--dsw-static-blue-800` | `#1E40AF` | `#1E40AF` | 扫描范围内未发现消费 |
| `--dsw-static-blue-900` | `#0E3074` | `#0E3074` | 经 `--dsw-alias-label-primary-bluish` |
| `--dsw-static-blue-950` | `#172554` | `#172554` | 经 `--dsw-alias-label-deep-diving`、`--dsw-alias-label-deep-diving-shimmer` |

### 上游品牌蓝

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-deepseek-100` | `#E4EDFD` | `#E4EDFD` | 经 `--dsw-alias-state-business-tertiary`、`--dsw-specific-sidebar-nav-item-active-accent` |
| `--dsw-static-deepseek-200` | `#D3E2FF` | `#D3E2FF` | 经 `--dsw-specific-bubble-highlight` |
| `--dsw-static-deepseek-300` | `#B7C8FE` | `#B7C8FE` | 扫描范围内未发现消费 |
| `--dsw-static-deepseek-400` | `#7AAAFF` | `#7AAAFF` | 经 `--dsw-alias-button-info-hover`、`--dsw-alias-toast-action`、`--dsw-alias-button-info-fill` 等 6 个变量 |
| `--dsw-static-deepseek-450` | `#5686FE` | `#5686FE` | 经 `--dsw-alias-brand-primary-new-colorprimary-new-color`、`--dsw-alias-label-deep-diving`。直接引用见 [通用组件 · FileTypeIcon][R309] |
| `--dsw-static-deepseek-500` | `#4176E6` | `#4176E6` | 经 `--dsw-alias-button-info-fill`、`--dsw-alias-label-deep-diving`、`--dsw-alias-label-deep-diving-shimmer` 等 6 个变量。直接引用见 [通用组件 · FileTypeIcon][R310] |
| `--dsw-static-deepseek-50` | `#EDF3FE` | `#EDF3FE` | 经 `--dsw-specific-bubble` |
| `--dsw-static-deepseek-600` | `#4868B2` | `#4868B2` | 扫描范围内未发现消费 |
| `--dsw-static-deepseek-700-delete` | `#2F4C8F` | `#2F4C8F` | 扫描范围内未发现消费 |
| `--dsw-static-deepseek-800` | `#34415B` | `#34415B` | 经 `--dsw-alias-state-business-tertiary` |
| `--dsw-static-deepseek-900` | `#283142` | `#283142` | 扫描范围内未发现消费 |

### 绿色

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-green-100` | `#E6FAED` | `#E6FAED` | 经 `--dsw-alias-state-success-tertiary` |
| `--dsw-static-green-400` | `#4ED17E` | `#4ED17E` | 经 `--dsw-alias-state-success-secondary` |
| `--dsw-static-green-500` | `#22C55E` | `#22C55E` | 经 `--dsw-alias-state-success-primary`。直接引用见 [通用组件 · FileTypeIcon][R311] |
| `--dsw-static-green-500-a08` | `rgb(34 197 94 / 8%)` | `rgb(34 197 94 / 8%)` | 经 `--dsw-alias-code-diff-added` |
| `--dsw-static-green-500-a12` | `rgb(34 197 94 / 12%)` | `rgb(34 197 94 / 12%)` | 经 `--dsw-alias-code-diff-added` |
| `--dsw-static-green-900` | `#233C2C` | `#233C2C` | 经 `--dsw-alias-state-success-tertiary` |

### 中性灰

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-neutral-00` | `#FFFFFF` | `#FFFFFF` | 经 `--dsw-alias-card-tile-fill`、`--dsw-alias-label-shimmer`、`--dsw-specific-sidebar-right-flash`。直接引用见 [通用组件 · FileTypeIcon][R312] |
| `--dsw-static-neutral-1000` | `#000000` | `#000000` | 经 `--dsw-alias-label-shimmer` |
| `--dsw-static-neutral-100` | `#F5F5F5` | `#F5F5F5` | 经 `--dsw-alias-card-fill-hover` |
| `--dsw-static-neutral-150` | `#EDEDED` | `#EDEDED` | 扫描范围内未发现消费 |
| `--dsw-static-neutral-200` | `#E5E5E5` | `#E5E5E5` | 经 `--dsw-alias-scrollbar-bg-l1`、`--dsw-alias-scrollbar-bg-l2`、`--dsw-specific-guide-hero` |
| `--dsw-static-neutral-250` | `#DCDCDC` | `#DCDCDC` | 扫描范围内未发现消费 |
| `--dsw-static-neutral-300` | `#D4D4D4` | `#D4D4D4` | 经 `--dsw-alias-scrollbar-hover-l1`、`--dsw-alias-scrollbar-hover-l2`、`--dsw-alias-state-idle-primary` |
| `--dsw-static-neutral-400` | `#A2A4A6` | `#A2A4A6` | 直接引用见 [通用组件 · FileTypeIcon][R313] |
| `--dsw-static-neutral-500` | `#7F8287` | `#7F8287` | 扫描范围内未发现消费 |
| `--dsw-static-neutral-50` | `#FAFAFA` | `#FAFAFA` | 经 `--dsw-alias-card-fill`、`--dsw-alias-markdown-inline-code` |
| `--dsw-static-neutral-550` | `#65676B` | `#65676B` | 经 `--dsw-alias-scrollbar-hover-l2` |
| `--dsw-static-neutral-600` | `#545557` | `#545557` | 经 `--dsw-alias-scrollbar-bg-l2`、`--dsw-alias-scrollbar-hover-l1`、`--dsw-alias-state-idle-primary` |
| `--dsw-static-neutral-700` | `#3C3C3D` | `#3C3C3D` | 经 `--dsw-alias-scrollbar-bg-l1`、`--dsw-specific-guide-hero` |
| `--dsw-static-neutral-800` | `#292929` | `#292929` | 经 `--dsw-alias-card-fill-hover`、`--dsw-alias-markdown-inline-code` |
| `--dsw-static-neutral-850` | `#212123` | `#212123` | 经 `--dsw-alias-bg-multi-select`、`--dsw-alias-card-fill` |
| `--dsw-static-neutral-900` | `#0F0F0F` | `#0F0F0F` | 扫描范围内未发现消费 |

### 冷中性灰

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-neutral-bluish-00` | `#FFFFFF` | `#FFFFFF` | 经 `--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2` 等 17 个变量 |
| `--dsw-static-neutral-bluish-1000` | `#0F1115` | `#0F1115` | 经 `--dsw-alias-brand-primary-invert`、`--dsw-alias-brand-primary`、`--dsw-alias-brand-text` 等 6 个变量 |
| `--dsw-static-neutral-bluish-100` | `#EBEEF2` | `#EBEEF2` | 经 `--dsw-alias-bg-document-preview`、`--dsw-alias-button-ghost-active-fill`、`--dsw-alias-button-primary-dimmed` 等 7 个变量 |
| `--dsw-static-neutral-bluish-150` | `#E9ECF2` | `#E9ECF2` | 经 `--dsw-alias-bg-overlay`、`--dsw-alias-button-ghost-active-hover` |
| `--dsw-static-neutral-bluish-200` | `#E1E5EE` | `#E1E5EE` | 经 `--dsw-alias-label-dimmed` |
| `--dsw-static-neutral-bluish-300` | `#CFD3D6` | `#CFD3D6` | 经 `--dsw-alias-hovercard-label-secondary`、`--dsw-alias-label-document-preview`、`--dsw-alias-label-secondary`。直接引用见 [通用组件 · FileTypeIcon][R314] |
| `--dsw-static-neutral-bluish-310` | `#CAD2DB` | `#CAD2DB` | 经 `--dsw-alias-illustration-backing`、`--dsw-alias-illustration-detail` |
| `--dsw-static-neutral-bluish-400` | `#ADB2B8` | `#ADB2B8` | 经 `--dsw-alias-border-selected`、`--dsw-alias-chart-system`、`--dsw-alias-hovercard-label-tertiary` 等 7 个变量 |
| `--dsw-static-neutral-bluish-500` | `#979DA6` | `#979DA6` | 经 `--dsw-alias-button-ghost-active-border` |
| `--dsw-static-neutral-bluish-50` | `#F9FAFB` | `#F9FAFB` | 经 `--dsw-alias-markdown-code-block-banner`、`--dsw-alias-markdown-code-block`、`--dsw-specific-login-input` 等 10 个变量 |
| `--dsw-static-neutral-bluish-55` | `#F5F7FA` | `#F5F7FA` | 经 `--dsw-alias-illustration-background` |
| `--dsw-static-neutral-bluish-600` | `#81858C` | `#81858C` | 经 `--dsw-alias-label-tertiary`、`--dsw-alias-button-ghost-active-border`、`--dsw-alias-illustration-detail` 等 4 个变量 |
| `--dsw-static-neutral-bluish-60` | `#F5F6F7` | `#F9FAFB` | 经 `--dsw-alias-bg-module-platform`、`--dsw-alias-bg-multi-select`、`--dsw-alias-markdown-placeholder` 等 5 个变量 |
| `--dsw-static-neutral-bluish-700` | `#61666B` | `#61666B` | 经 `--dsw-alias-label-document-preview`、`--dsw-alias-button-contrast-fill`、`--dsw-alias-label-secondary` 等 6 个变量 |
| `--dsw-static-neutral-bluish-750` | `#43454A` | `#43454A` | 经 `--dsw-alias-button-primary-hover`、`--dsw-alias-button-elevated-fill`、`--dsw-alias-button-ghost-active-fill` 等 10 个变量 |
| `--dsw-static-neutral-bluish-75` | `#F1F3F5` | `#F1F3F5` | 经 `--dsw-alias-button-floating-hover`、`--dsw-alias-interactive-bg-hover-solid`、`--dsw-alias-markdown-code-segment-unselected` 等 4 个变量 |
| `--dsw-static-neutral-bluish-800` | `#353638` | `#353638` | 经 `--dsw-alias-menu-icon`、`--dsw-alias-toast-bg`、`--dsw-alias-bg-layer-3` 等 12 个变量 |
| `--dsw-static-neutral-bluish-850` | `#2C2C2E` | `#2C2C2E` | 经 `--dsw-alias-hovercard-bg`、`--dsw-alias-tooltip-bg`、`--dsw-alias-bg-layer-2` 等 11 个变量 |
| `--dsw-static-neutral-bluish-875` | `#232324` | `#232324` | 经 `--dsw-alias-bg-layer-1` |
| `--dsw-static-neutral-bluish-900` | `#1B1B1C` | `#1B1B1C` | 经 `--dsw-alias-markdown-code-block`、`--dsw-alias-markdown-code-segment-unselected`、`--dsw-specific-login-input` 等 4 个变量 |
| `--dsw-static-neutral-bluish-90` | `#EDF0F4` | `#EDF0F4` | 经 `--dsw-alias-illustration-surface` |
| `--dsw-static-neutral-bluish-950` | `#151517` | `#151517` | 经 `--dsw-alias-label-primary-dimmed`、`--dsw-alias-bg-base`、`--dsw-alias-bg-document-preview` |

### 红色

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-red-100` | `#FEE2E2` | `#FEE2E2` | 扫描范围内未发现消费 |
| `--dsw-static-red-400` | `#F25A5A` | `#F25A5A` | 经 `--dsw-alias-hovercard-state-error`、`--dsw-alias-state-error-secondary`、`--dsw-alias-state-error-primary` |
| `--dsw-static-red-400-a12` | `rgb(242 90 90 / 12%)` | `rgb(242 90 90 / 12%)` | 经 `--dsw-alias-code-diff-deleted` |
| `--dsw-static-red-500` | `#EF4444` | `#EF4444` | 扫描范围内未发现消费 |
| `--dsw-static-red-50` | `#FEF2F2` | `#FEF2F2` | 扫描范围内未发现消费 |
| `--dsw-static-red-600` | `#EC1313` | `#EC1313` | 经 `--dsw-alias-state-error-primary`。直接引用见 [通用组件 · FileTypeIcon][R315] |
| `--dsw-static-red-600-a08` | `rgb(236 19 19 / 8%)` | `rgb(236 19 19 / 8%)` | 经 `--dsw-alias-code-diff-deleted` |
| `--dsw-static-red-900` | `#570C0C` | `#570C0C` | 扫描范围内未发现消费 |

### 紫色

| 基础色变量 | RC3 浅色 | RC3 深色 | 用途或直接使用位置 |
| --- | --- | --- | --- |
| `--dsw-static-violet-400` | `#A78BFA` | `#A78BFA` | 经 `--dsw-alias-chart-tools`、`--dsw-alias-hovercard-state-done`、`--dsw-alias-state-done-primary` |
| `--dsw-static-violet-600` | `#7C3AED` | `#7C3AED` | 经 `--dsw-alias-state-done-primary` |

## 可替换的共用图标

每行是一个注册图形。完整 ID 为 `dsw-icon-<图形名>-regular` 和 `dsw-icon-<图形名>-medium`，例如 `dsw-icon-new-chat-outline-regular` 和 `dsw-icon-new-chat-outline-medium`。两种笔画都是合法替换键，即使源码当前只引用其中一个。图标颜色经常由使用位置的文字色或 `currentColor` 决定，图形替换与颜色设计可以分别标注。 [RC3 图标注册表][R037] · [图标渲染组件][R316] · [主题图标映射][R317]

扫描范围内有 96 个图形找到实际调用。实验功能里的位置取决于相应功能是否启用。部分同名图标跨页面共享，更换一个 ID 会一起改变所有使用该 ID 的地方。Shaco 0.3.4 通过品牌插槽替换 Logo，源码未注册这套图标映射。 [Shaco 插件主题入口](../../bundles/harness-ui-customization/src/client/index.ts)

### 导航、视图与布局

| 图形名 | 含义 | 源码调用的笔画 | 使用位置 |
| --- | --- | --- | --- |
| `new-chat-outline` | 新建会话 | `regular`、`medium` | [主侧栏 · HeaderLeadingControls][R318]、[工作区 · Rows][R319]（共 3 个文件） |
| `search-outline` | 搜索 | `regular` | [聊天 · ChatGroupSeat][R320]、[插件市场 · DiscoverSection][R321]、[工作区 · WorkspaceBrowser][R322]（共 13 个文件） |
| `settings-outline` | 设置 | `regular`、`medium` | [通用设置 · chrome][R323]、[账号 · AccountMenu][R324]、[轨迹 · TrajectoryTable][R325]（共 5 个文件） |
| `panel-left-outline` | 侧栏面板 | `regular` | [主侧栏 · HeaderLeadingControls][R326]、[右侧栏 · ExpandButton][R327]、[停靠面板 · FloatLayer][R328]（共 6 个文件） |
| `layers-outline` | 任务分层 | `regular` | [ui-jobs · JobListAction][R329] |
| `ellipsis-outline` | 更多操作 | `regular`、`medium` | [会话 · ConversationSession][R330]、[ui-context-menu · Button][R331]、[定时任务 · TaskDetail][R332]（共 8 个文件） |
| `chevron-down-outline` | 向下展开 | `regular` | [通用组件 · DisclosureRow][R333]、[会话 · QueueDock][R334]、[聊天 · ChatGroupSeat][R335]（共 53 个文件） |
| `chevron-left-outline` | 向左或返回 | `regular`、`medium` | [通用组件 · SubmenuPanel][R336]、[插件管理 · PluginManagerPage][R337]、[附件 · AttachmentRail][R338]（共 8 个文件） |
| `chevron-right-outline` | 向右或进入子菜单 | `regular` | [通用组件 · MenuRow][R339]、[聊天 · CompactionItem][R340]、[模型设置 · ModelRow][R341]（共 20 个文件） |
| `chevron-up-outline` | 向上或收起 | `regular` | [通用组件 · DisclosureRow][R342]、[会话 · QueueDock][R334]、[聊天 · ChatGroupSeat][R335]（共 11 个文件） |
| `chevrons-up-down-outline` | 双向展开 | `regular` | [工作区 · WorkspaceBrowser][R343]、[client-ui-forge · ChangesTab][R344]（共 3 个文件） |
| `triangle-right-fill` | 向右三角 | `regular` | [会话 · InputBar][R345]、[工作区 · Rows][R346]、[client-ui-forge · ChangeRequestCard][R347] |
| `close-outline` | 关闭 | `regular`、`medium` | [通用组件 · ImageLightbox][R348]、[会话 · QueueDock][R349]、[通用设置 · SettingsRoot][R350]（共 28 个文件） |
| `close-fill` | 实心关闭 | `regular` | [模型选择 · ModelSelect][R351]、[工作区 · WorkspaceBrowser][R352]、[附件 · ComposerAttachments][R353]（共 5 个文件） |
| `close-circle-fill` | 圆底关闭 | `regular` | [计划 · PlanModeControl][R354]、[client-ui-forge · glyphs][R355] |
| `fullscreen-outline` | 全屏 | — | 注册表保留，扫描范围内未发现调用 |
| `flat-list-outline` | 列表视图 | `regular` | [工作区 · WorkspaceBrowser][R356] |
| `workspace-tree-outline` | 工作区树视图 | `regular` | [工作区 · WorkspaceBrowser][R357]、[client-ui-forge · ChangesTab][R358] |
| `drag-handle-outline` | 拖拽手柄 | `regular` | [模型设置 · ModelRow][R359] |
| `sliders-two-outline` | 筛选或显示选项 | `regular` | [插件市场 · DiscoverSection][R360]、[工作区 · WorkspaceBrowser][R361] |

### 会话、编辑和消息操作

| 图形名 | 含义 | 源码调用的笔画 | 使用位置 |
| --- | --- | --- | --- |
| `save-outline` | 保存 | `regular` | [ui-file-actions · index][R362] |
| `plus-outline` | 添加 | `regular`、`medium` | [通用组件 · ZoomControls][R363]、[会话 · InputBar][R364]、[模型设置 · DeepSeekModelsEditor][R365]（共 18 个文件） |
| `check-outline` | 确认或勾选 | `regular` | [通用组件 · CodeToolbar][R366]、[会话 · QueueDock][R367]、[聊天 · MessageIconActions][R368]（共 24 个文件） |
| `copy-outline` | 复制 | `regular` | [通用组件 · CodeToolbar][R366]、[聊天 · MessageIconActions][R368]、[工作区 · index][R369]（共 10 个文件） |
| `refresh-outline` | 刷新或重试 | `regular` | [通用组件 · ConnectionIndicator][R370]、[插件管理 · PluginManagerPage][R371]、[插件市场 · DiscoverSection][R372]（共 14 个文件） |
| `branch-outline` | 创建或查看分支 | `regular` | [聊天 · MessageIconActions][R373]、[工作区 · index][R369]、[工具 · details-row][R374]（共 13 个文件） |
| `like-outline` | 赞未选中 | `regular` | [消息反馈 · MessageFeedbackActions][R375] |
| `like-fill` | 赞已选中 | `regular` | [消息反馈 · MessageFeedbackActions][R375] |
| `dislike-outline` | 踩未选中 | `regular` | [消息反馈 · MessageFeedbackActions][R376] |
| `dislike-fill` | 踩已选中 | `regular` | [消息反馈 · MessageFeedbackActions][R376] |
| `share-outline` | 分享 | `regular` | [实验功能·实时分享 · ShareAction][R377] |
| `edit-outline` | 编辑 | `regular` | [会话 · QueueDock][R378]、[聊天 · ChatGroupSeat][R379]、[工作区 · index][R380]（共 10 个文件） |
| `think-outline` | 思考过程 | `regular` | [聊天 · ChatGroupSeat][R381]（共 2 个文件） |
| `link-outline` | 链接 | `regular` | [ui-sidebar-browser · BrowserBody][R382] |
| `right-up-outline` | 在外部打开 | `regular` | [ui-open-in-app · context-menus][R383]、[账号 · AccountSection][R384]、[ui-sidebar-browser · BrowserBody][R385]（共 9 个文件） |
| `enhance-outline` | 增强 | — | 注册表保留，扫描范围内未发现调用 |
| `trash-outline` | 删除 | `regular` | [会话 · QueueDock][R386]、[模型设置 · ModelReasoningEfforts][R387]、[插件管理 · PluginManagerPage][R388]（共 10 个文件） |
| `paperclip-outline` | 附件 | `regular` | [会话 · apply][R389] |
| `paper-plane-outline` | 纸飞机 | `regular`、`medium` | [聊天 · TurnTriggerNodeView][R390]、[ui-commands · presentation][R391]、[账号 · AccountMenu][R392] |
| `send-outline` | 发送 | `regular` | [会话 · QueueDock][R393] |
| `queue-outline` | 排队 | `regular` | [会话 · QueueDock][R394]、[聊天 · TurnTriggerNodeView][R395]、[工作区 · WorkspaceBrowser][R396] |
| `stop-fill` | 停止 | `regular` | [ui-jobs · JobListAction][R397]、[实验功能·语音 · VoiceInput][R398] |

### 工作区、历史和文件

| 图形名 | 含义 | 源码调用的笔画 | 使用位置 |
| --- | --- | --- | --- |
| `project-add-outline` | 添加工作区 | `regular` | [工作区 · WorkspaceBrowser][R399] |
| `folder-open-outline` | 打开文件夹操作 | `regular` | [ui-open-in-app · index][R400]（共 2 个文件） |
| `folder-open` | 打开状态的文件夹 | `regular` | [会话 · EmptyHero][R401]、[工作区 · Rows][R402]、[文件侧栏 · FileTree][R403]（共 5 个文件） |
| `folder-close` | 关闭状态的文件夹 | `regular` | [会话 · EmptyHero][R404]、[工作区 · Rows][R402]、[文件侧栏 · FileTree][R403]（共 10 个文件） |
| `tree-corner` | 目录树连接角 | — | 注册表保留，扫描范围内未发现调用 |
| `archive-outline` | 归档或归档入口 | `regular`、`medium` | [通用设置 · SettingsRoot][R405]、[工作区 · index][R406]（共 5 个文件） |
| `unarchive-outline` | 取消归档 | `regular` | [工作区 · index][R406]（共 3 个文件） |
| `archive-off-outline` | 归档关闭视图 | `regular` | [工作区 · WorkspaceBrowser][R407] |
| `archive-check-outline` | 归档勾选视图 | `regular` | [工作区 · WorkspaceBrowser][R408] |
| `pin-outline` | 置顶操作 | `regular` | [工作区 · index][R409]、[入口管理 · EntryMenuContent][R410]（共 3 个文件） |
| `pin-fill` | 已置顶 | `regular` | [主侧栏 · SidebarRoot][R411]、[工作区 · index][R409]（共 4 个文件） |
| `download-outline` | 下载 | `regular` | [通用设置 · DesktopUpdateIndicator][R412]、[插件管理 · PluginManagerPage][R413]、[ui-commands · presentation][R414]（共 5 个文件） |
| `upload-outline` | 上传 | `regular`、`medium` | [实验功能·聊天导入 · ImportSessions][R415] |
| `deliver-doc` | 交付文档 | `regular` | [交付件 · PresentRow][R416] |
| `wrap-lines-outline` | 展开换行内容 | `regular` | [通用组件 · JsonTree][R417]、[轨迹 · TrajectoryTable][R418] |
| `wrap-fill` | 自动换行开启 | `regular` | [通用组件 · CodeToolbar][R419]、[交付件 · ReviewTab][R420]、[文档预览 · TextPreview][R421]（共 4 个文件） |
| `nowrap-fill` | 自动换行关闭 | `regular` | [通用组件 · CodeToolbar][R419]、[交付件 · ReviewTab][R420]、[文档预览 · TextPreview][R421]（共 4 个文件） |
| `compare-split-outline` | 分栏对比 | `regular` | [交付件 · ReviewTab][R422]、[client-ui-forge · ChangesTab][R423] |
| `eye-outline` | 显示 | `regular` | [文件侧栏 · FileNavigator][R424] |
| `eye-off-outline` | 隐藏 | `regular` | [文件侧栏 · FileNavigator][R424] |

### 工具、插件与自动化

| 图形名 | 含义 | 源码调用的笔画 | 使用位置 |
| --- | --- | --- | --- |
| `globe-outline` | 网页或联网 | `regular` | [聊天 · ChatGroupSeat][R425]、[ui-sidebar-browser · BrowserTitle][R426]、[工具 · web-row][R427]（共 4 个文件） |
| `agent-preset-outline` | Agent 预设 | `regular`、`medium` | [聊天 · ChatGroupSeat][R428]、[通用设置 · SettingsRoot][R429]、[Agent 预设 · AgentPresetLabel][R430]（共 7 个文件） |
| `browse-outline` | 浏览或工具工作区 | `regular` | [聊天 · ChatGroupSeat][R431]、[Agent 预设 · AgentPresetSection][R432]、[工具 · GenericToolCard][R433]（共 8 个文件） |
| `context-injection-outline` | 上下文注入 | `regular` | [聊天 · ChatGroupSeat][R434]（共 3 个文件） |
| `code-outline` | 代码或工具轨迹 | `regular` | [聊天 · ChatGroupSeat][R435]、[工具 · details-row][R436]、[轨迹 · TrajectoryTable][R437]（共 4 个文件） |
| `cordis-plugin-outline` | Cordis 插件 | `regular` | [聊天 · TurnTriggerNodeView][R438]、[工具 · details-row][R439] |
| `api-outline` | API 或命令工具 | `regular` | [聊天 · ChatGroupSeat][R440]、[工具 · bash-sample][R441]（共 5 个文件） |
| `plugin-pinwheel-outline` | 插件入口 | `regular` | [插件管理 · PluginsPanelIcon][R442]、[入口管理 · EntryMenuContent][R443] |
| `apps-add-outline` | 功能入口完整图形 | `regular` | [主侧栏 · SidebarRoot][R444]、[client-ui-action-cards · ProposeRow][R445] |
| `apps-add-compact-outline` | 功能入口紧凑图形 | — | 注册表保留，经入口组件的 `compact` 参数可选用。[紧凑分支][R292] |
| `sparkle` | 工具能力提示 | `regular` | [聊天 · ChatGroupSeat][R446]、[工具 · GenericToolCard][R447]、[轨迹 · TrajectoryTable][R448] |
| `inspect-outline` | 检查或查看详情 | `regular` | [交付件 · ReviewTab][R449]、[ui-skill · SkillRow][R450]、[工具 · QuestionToolRow][R451]（共 5 个文件） |
| `skill-outline` | 技能 | `regular` | [ui-skill · SkillRow][R452] |
| `microphone-outline` | 麦克风 | `regular` | [实验功能·语音 · VoiceInput][R453] |
| `clock-outline` | 时间或定时 | `regular` | [聊天 · TurnTriggerNodeView][R454]、[工作区 · WorkspaceBrowser][R455]、[定时任务 · DeliveryHistory][R456]（共 13 个文件） |
| `alarm-clock-outline` | 闹钟 | — | 注册表保留，扫描范围内未发现调用 |
| `play-outline` | 播放或开始 | `regular` | [聊天 · TurnTriggerNodeView][R457]、[文件侧栏 · FilesBody][R458]、[目标 · GoalBar][R459]（共 6 个文件） |
| `pause-outline` | 暂停 | `regular` | [文件侧栏 · FilesBody][R458]、[目标 · GoalBar][R459]、[定时任务 · TaskDetail][R460]（共 4 个文件） |
| `checklist-outline` | 待办事项 | `regular` | [会话 · TodoPanel][R461]、[团队 · TeamBoard][R462]、[工具 · details-row][R463]（共 4 个文件） |
| `list-pen-outline` | 编辑清单 | `regular` | [Agent 预设 · PresetGuideDialog][R464]、[client-ui-forge · ChangeRequestCard][R465]（共 5 个文件） |
| `goal-outline` | 目标 | `regular` | [聊天 · TurnTriggerNodeView][R466]、[ui-commands · presentation][R467]、[目标 · GoalBar][R468]（共 4 个文件） |
| `plan-outline` | 计划 | `regular` | [聊天 · ChatGroupSeat][R469]、[ui-commands · presentation][R470]、[计划 · PlanModeControl][R471] |
| `compact-outline` | 上下文压缩 | `regular` | [ui-commands · presentation][R472] |

### 个人设置、用量和状态

| 图形名 | 含义 | 源码调用的笔画 | 使用位置 |
| --- | --- | --- | --- |
| `user-outline` | 个人账号 | `regular`、`medium` | [通用设置 · SettingsRoot][R473]、[账号 · AccountAvatar][R474]、[轨迹 · TrajectoryTable][R475]（共 5 个文件） |
| `users-outline` | 团队或子 Agent | `regular` | [聊天 · TurnTriggerNodeView][R476]、[团队 · TeamCommandRow][R477]、[ui-subagent · SubagentHeaderLineage][R478]（共 4 个文件） |
| `personalization-outline` | 个性化设置 | `medium` | [通用设置 · SettingsRoot][R479] |
| `light-outline` | 浅色 | `medium` | [外观设置 · AppearanceRow][R480] |
| `dark-outline` | 深色 | `medium` | [外观设置 · AppearanceRow][R481] |
| `followsystem-outline` | 跟随系统 | `medium` | [外观设置 · AppearanceRow][R482] |
| `data-outline` | 数据或用量入口 | `regular`、`medium` | [通用设置 · SettingsRoot][R483]、[模型选择 · index][R484]（共 3 个文件） |
| `database-outline` | 数据计数 | `regular` | [聊天 · StatsPills][R485]（共 2 个文件） |
| `gauge-outline` | 用量计量 | `regular` | [聊天 · StatsPills][R486] |
| `question-outline` | 提问或帮助 | `regular` | [聊天 · ChatGroupSeat][R487]、[工具 · QuestionToolRow][R488]、[实验功能·实时分享 · ShareDialog][R489]（共 4 个文件） |
| `info-outline` | 说明 | `regular` | [通用组件 · fields][R490]、[插件管理 · PluginManagerPage][R491]、[文件侧栏 · FileNavigator][R492]（共 6 个文件） |
| `warning-outline` | 警告 | `regular` | [通用组件 · Modal][R493]、[会话 · InputBar][R494]、[聊天 · QuotaNoticeHost][R495]（共 20 个文件） |
| `warning-triangle-outline` | 三角警告 | `regular` | [文档预览 · excel][R496]、[client-ui-creation-recommendations · Card][R497]、[client-ui-forge · BaseMenu][R498]（共 5 个文件） |
| `loading-outline` | 加载中 | `regular` | [通用组件 · ImagePreview][R499]、[通用设置 · DesktopChannelRow][R500]、[附件 · MessageImage][R501]（共 6 个文件） |
| `check-circle-fill` | 实心完成标识 | `regular` | [插件管理 · PluginManagerPage][R502]、[client-ui-forge · glyphs][R503] |
| `check-circle-outline` | 描边完成标识 | `regular` | [通用组件 · Toast][R504] |
| `shield-outline` | 盾牌 | — | 注册表保留，扫描范围内未发现调用 |

## 独立素材与窗口

| 位置 | 实际入口 | 设计时怎么标注 |
| --- | --- | --- |
| Shaco 侧栏品牌、空白新会话品牌 | [Shaco 插件主题入口](../../bundles/harness-ui-customization/src/client/index.ts) | 侧栏与新会话各自标注 Logo 尺寸及浅深背景效果，使用同一个 Shaco 品牌 SVG |
| 日历、终端入口、文件类型图标 | [日历图标][R505]、[终端入口图标][R506]、[文件类型图标][R507] | 按组件标注想换的造型，单独检查普通、选中状态和文件类型辨识度 |
| 终端正文、光标、ANSI 颜色 | [终端颜色采样][R291]、[终端自己的颜色机制][R508] | 默认背景和前景随容器样式取色。应用设置的 ANSI 颜色、光标和终端选区按终端机制处理 |
| 欢迎窗、应用与托盘图标、静态启动页 | [桌面欢迎窗口][R509]、[Windows Shell 补丁](../../apps/desktop/patches/README.md) 、[Web 入口][R510] | 单独标注启动首帧、欢迎窗、Windows 图标与 Web favicon |
| 插件自带 Logo 或插画 | 插件资源或界面组件 | 如果指定统一外观，按实际插件入口标明目标素材或效果 |

## 核对范围

使用位置覆盖 `packages/client/*/src`、`packages/experimental/*/src`、`apps/desktop/src` 与 `apps/web/src` 的静态源码引用。颜色示例主要通过 `var(--…)` 匹配，图标示例按共用组件调用匹配。主表、图标注册表和主题入口等核心文件与固定 RC3 归档逐字节一致。各入口的实际显示还随装载组合、主题和状态变化。

[R001]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImagePreview.module.css#L9
[R002]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L8
[R003]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L161
[R004]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L58
[R005]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnNavigator.module.css#L170
[R006]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L818
[R007]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Modal.module.css#L45
[R008]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.module.css#L109
[R009]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L945
[R010]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConfigField.module.css#L8
[R011]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L780
[R012]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetSection.module.css#L100
[R013]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/SegmentedTabs.module.css#L8
[R014]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/settings/EnterBehaviorRow.module.css#L50
[R015]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/settings/PreferenceRow.module.css#L50
[R016]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-user-questions/src/client/QuestionComposer.module.css#L301
[R017]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DetailDocument.module.css#L52
[R018]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L509
[R019]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.module.css#L413
[R020]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImageLightbox.module.css#L22
[R021]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L314
[R022]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.module.css#L80
[R023]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/DropOverlay.module.css#L11
[R024]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/pdf/PdfBody.module.css#L11
[R025]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/pdf/PdfBody.module.css#L114
[R026]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/pdf/PdfBody.module.css#L146
[R027]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/ChangedFiles.module.css#L2
[R028]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanPreview.module.css#L3
[R029]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleCreateCard.module.css#L4
[R030]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanPreview.module.css#L4
[R031]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleCreateCard.module.css#L5
[R032]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/ChangedFiles.module.css#L13
[R033]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanPreview.module.css#L27
[R034]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleCreateCard.module.css#L65
[R035]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/index.ts#L388
[R036]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/design-platform.css#L176
[R037]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/icons/artwork.ts#L154
[R038]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L46
[R039]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L20
[R040]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L74
[R041]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/CodeCard.module.css#L19
[R042]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/HeaderLeadingControls.module.css#L23
[R043]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ContextMeter.module.css#L29
[R044]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L48
[R045]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L92
[R046]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/AssistantMarkdown.module.css#L78
[R047]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/MarkdownText.module.css#L159
[R048]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L678
[R049]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css#L138
[R050]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Input.module.css#L37
[R051]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/HeroShell.module.css#L225
[R052]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L835
[R053]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L410
[R054]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/FileCard.module.css#L138
[R055]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L38
[R056]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L156
[R057]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L634
[R058]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/BrandWordmark.tsx#L41
[R059]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L414
[R060]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/AttachmentRail.module.css#L62
[R061]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L175
[R062]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-goal/src/client/GoalBar.module.css#L70
[R063]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/HeroShell.module.css#L70
[R064]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/TextShimmer.module.css#L38
[R065]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L225
[R066]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L224
[R067]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/MarkdownText.module.css#L63
[R068]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.module.css#L442
[R069]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.module.css#L571
[R070]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Checkbox.module.css#L16
[R071]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L1043
[R072]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/client/ComposerAttachments.module.css#L71
[R073]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/DesktopUpdateIndicator.module.css#L10
[R074]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-account-notifications/src/client/AccountNotifications.module.css#L12
[R075]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-dockkit/src/components/dockkit.module.css#L352
[R076]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DetailDocument.module.css#L14
[R077]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L53
[R078]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L255
[R079]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConfigField.module.css#L2
[R080]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/settings/EnterBehaviorRow.module.css#L8
[R081]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImageLightbox.module.css#L46
[R082]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/AttachmentRail.module.css#L35
[R083]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.module.css#L1800
[R084]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L59
[R085]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L65
[R086]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L447
[R087]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConfigField.module.css#L7
[R088]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/HeroShell.module.css#L210
[R089]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnNavigator.module.css#L104
[R090]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetSection.module.css#L74
[R091]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/AppearanceRow.module.css#L57
[R092]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/PopupSelectView.module.css#L137
[R093]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/SignInDialog.module.css#L1
[R094]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L52
[R095]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L457
[R096]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-files/src/client/FileTree.module.css#L62
[R097]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L47
[R098]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/HeaderLeadingControls.module.css#L29
[R099]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L236
[R100]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L352
[R101]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L340
[R102]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L179
[R103]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/TextPreview.module.css#L141
[R104]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Menu.module.css#L328
[R105]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L202
[R106]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L680
[R107]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Switch.module.css#L44
[R108]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ConversationRoot.module.css#L385
[R109]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L80
[R110]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L24
[R111]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L35
[R112]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L81
[R113]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L25
[R114]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L36
[R115]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L37
[R116]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L155
[R117]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-message-feedback/src/client/FeedbackDialog.module.css#L48
[R118]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L43
[R119]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L161
[R120]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/AccountSection.module.css#L152
[R121]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L407
[R122]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-directory-picker-browse/src/client/DirectoryBrowser.module.css#L290
[R123]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-user-questions/src/client/QuestionComposer.module.css#L373
[R124]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L426
[R125]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/AttachmentRail.module.css#L61
[R126]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L449
[R127]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.module.css#L197
[R128]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/deepseek-chat-import/src/client/ImportSessions.module.css#L23
[R129]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L401
[R130]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanPreview.module.css#L31
[R131]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/components/QuestionToolRow.module.css#L12
[R132]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L460
[R133]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L409
[R134]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/components/QuestionToolRow.module.css#L29
[R135]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Pill.module.css#L28
[R136]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ClockPicker.module.css#L57
[R137]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTurnHeader.module.css#L11
[R138]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Pill.module.css#L29
[R139]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ClockPicker.module.css#L58
[R140]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L69
[R141]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Button.module.css#L74
[R142]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/MenuSurface.module.css#L26
[R143]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/MenuGroup.module.css#L32
[R144]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L86
[R145]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.module.css#L44
[R146]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/stat-dialog.module.css#L16
[R147]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Menu.module.css#L261
[R148]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-model-selection/src/client/ModelSelect.module.css#L389
[R149]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-input-trigger/src/client/MenuView.module.css#L95
[R150]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Tooltip.module.css#L17
[R151]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Tooltip.module.css#L18
[R152]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ShortcutKeys.module.css#L27
[R153]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Toast.module.css#L29
[R154]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Toast.module.css#L30
[R155]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Toast.module.css#L61
[R156]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L16
[R157]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L36
[R158]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.module.css#L420
[R159]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/SessionScheduleMark.module.css#L45
[R160]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.module.css#L427
[R161]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/SessionScheduleMark.module.css#L32
[R162]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.module.css#L443
[R163]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/SessionScheduleMark.module.css#L58
[R164]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/SessionList.module.css#L31
[R165]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/SessionList.module.css#L35
[R166]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/SessionList.module.css#L39
[R167]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L345
[R168]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-voice-input/src/client/VoiceInput.module.css#L4
[R169]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L55
[R170]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L367
[R171]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/input/editor/composer-editor.module.css#L7
[R172]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/input/editor/composer-editor.module.css#L15
[R173]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanModeControl.module.css#L18
[R174]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.module.css#L615
[R175]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangeRequestOverview.module.css#L183
[R176]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/StateDot.module.css#L31
[R177]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L49
[R178]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/input/editor/ReferenceChip.module.css#L29
[R179]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L320
[R180]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L50
[R181]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryCell.module.css#L72
[R182]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-stats/src/client/stats.module.css#L582
[R183]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L51
[R184]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/HostReleasePrompt.module.css#L52
[R185]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L40
[R186]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L52
[R187]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L1188
[R188]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-shortcuts/src/client/Reference.module.css#L221
[R189]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConnectionIndicator.module.css#L66
[R190]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryCell.module.css#L56
[R191]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L53
[R192]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/MessageItem.module.css#L304
[R193]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L874
[R194]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L54
[R195]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-approval/src/client/ApprovalPanel.module.css#L12
[R196]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-shortcuts/src/client/Reference.module.css#L222
[R197]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConnectionIndicator.module.css#L36
[R198]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L858
[R199]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.module.css#L85
[R200]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConnectionIndicator.module.css#L37
[R201]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L33
[R202]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L1192
[R203]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.module.css#L104
[R204]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ContextMeter.module.css#L153
[R205]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ContextMeter.module.css#L145
[R206]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ContextMeter.module.css#L149
[R207]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/UserMessageBubble.module.css#L3
[R208]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-goal/src/client/GoalCommandInputView.module.css#L24
[R209]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/session-inspector/src/client/views/inspector.module.css#L115
[R210]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImageLightbox.module.css#L32
[R211]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L71
[R212]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/MessageItem.module.css#L326
[R213]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/client/ComposerAttachments.module.css#L62
[R214]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L31
[R215]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L19
[R216]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.module.css#L29
[R217]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.module.css#L185
[R218]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-user-questions/src/client/QuestionComposer.module.css#L372
[R219]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-right/src/client/shell/SidebarRight.module.css#L220
[R220]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-right/src/client/tabs/guide/GuideBody.module.css#L35
[R221]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.module.css#L5
[R222]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.module.css#L9
[R223]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.module.css#L1566
[R224]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/CodeCard.module.css#L5
[R225]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ContextInjectionRow.module.css#L60
[R226]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-team/src/client/TeamCommandRow.module.css#L39
[R227]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.module.css#L5
[R228]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-skill/src/client/SkillRow.module.css#L127
[R229]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/MarkdownText.module.css#L177
[R230]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-dockkit/src/components/dockkit.module.css#L493
[R231]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L8
[R232]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L7
[R233]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L5
[R234]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L4
[R235]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L2
[R236]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L6
[R237]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.module.css#L3
[R238]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DiffBlock.module.css#L54
[R239]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DiffBlock.module.css#L44
[R240]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.module.css#L178
[R241]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/FileDiff.module.css#L24
[R242]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L673
[R243]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L671
[R244]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.module.css#L179
[R245]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L672
[R246]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.module.css#L183
[R247]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/FileDiff.module.css#L25
[R248]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L679
[R249]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L677
[R250]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.module.css#L184
[R251]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.module.css#L678
[R252]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L15
[R253]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L17
[R254]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L19
[R255]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L33
[R256]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L25
[R257]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx#L18
[R258]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L56
[R259]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L1877
[R260]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetSection.module.css#L59
[R261]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelsSection.module.css#L55
[R262]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css#L1875
[R263]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetSection.module.css#L55
[R264]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/base.css#L1
[R265]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L159
[R266]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L158
[R267]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L118
[R268]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L340
[R269]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L197
[R270]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L147
[R271]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/DesktopOnboarding.module.css#L198
[R272]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/onboarding.css#L1
[R273]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L60
[R274]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/TodoPanel.module.css#L27
[R275]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatView.module.css#L402
[R276]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImageLightbox.module.css#L34
[R277]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ContextMeter.module.css#L63
[R278]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/stat-dialog.module.css#L19
[R279]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/SegmentedControl.module.css#L31
[R280]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.module.css#L72
[R281]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ReviewControls.module.css#L38
[R282]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-approval/src/client/ApprovalPanel.module.css#L15
[R283]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/HoverCard.module.css#L17
[R284]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/gradient-shadow-text.css#L1
[R285]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/scrollbar.css#L1
[R286]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/markdown/CodeBlock.tsx#L64
[R287]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/shiki.css#L1
[R288]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/focus.css#L1
[R289]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/base.css#L6
[R290]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/theme-presenter.ts#L69
[R291]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-terminal/src/client/terminal.tsx#L142
[R292]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/icons/index.tsx#L623
[R293]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/design-platform.css#L477
[R294]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L503
[R295]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L508
[R296]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L468
[R297]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.module.css#L473
[R298]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L136
[R299]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L134
[R300]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L133
[R301]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L131
[R302]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-layout/src/client/AppFrame.module.css#L132
[R303]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/styles/design-platform.css#L4
[R304]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L17
[R305]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L41
[R306]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L56
[R307]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L58
[R308]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ansi.ts#L57
[R309]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L49
[R310]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L9
[R311]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L13
[R312]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.tsx#L164
[R313]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.tsx#L163
[R314]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L33
[R315]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.module.css#L37
[R316]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/icons/index.tsx#L14
[R317]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/index.ts#L83
[R318]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/HeaderLeadingControls.tsx#L58
[R319]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.tsx#L340
[R320]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L42
[R321]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.tsx#L512
[R322]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L1248
[R323]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/chrome.tsx#L25
[R324]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/AccountMenu.tsx#L74
[R325]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.tsx#L127
[R326]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/HeaderLeadingControls.tsx#L43
[R327]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-right/src/client/shell/ExpandButton.tsx#L52
[R328]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-dockkit/src/components/FloatLayer.tsx#L334
[R329]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-jobs/src/client/JobListAction.tsx#L588
[R330]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/ConversationSession.tsx#L37
[R331]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-context-menu/src/client/Button.tsx#L49
[R332]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/TaskDetail.tsx#L339
[R333]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DisclosureRow.tsx#L78
[R334]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L186
[R335]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L122
[R336]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/SubmenuPanel.tsx#L41
[R337]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L1394
[R338]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/AttachmentRail.tsx#L145
[R339]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/MenuRow.tsx#L52
[R340]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/CompactionItem.tsx#L65
[R341]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelRow.tsx#L140
[R342]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/DisclosureRow.tsx#L83
[R343]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L163
[R344]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.tsx#L1218
[R345]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.tsx#L584
[R346]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.tsx#L318
[R347]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangeRequestCard.tsx#L251
[R348]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImageLightbox.tsx#L66
[R349]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L260
[R350]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L104
[R351]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-model-selection/src/client/ModelSelect.tsx#L543
[R352]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L1277
[R353]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/client/ComposerAttachments.tsx#L151
[R354]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanModeControl.tsx#L63
[R355]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/glyphs.tsx#L140
[R356]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L160
[R357]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L159
[R358]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.tsx#L1238
[R359]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelRow.tsx#L128
[R360]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.tsx#L499
[R361]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L198
[R362]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-file-actions/src/client/index.ts#L34
[R363]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ZoomControls.tsx#L88
[R364]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.tsx#L517
[R365]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/DeepSeekModelsEditor.tsx#L251
[R366]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/CodeToolbar.tsx#L56
[R367]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L249
[R368]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/MessageIconActions.tsx#L62
[R369]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/index.ts#L322
[R370]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ConnectionIndicator.tsx#L85
[R371]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L771
[R372]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-market/src/client/DiscoverSection.tsx#L542
[R373]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/MessageIconActions.tsx#L78
[R374]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/details-row.tsx#L37
[R375]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-message-feedback/src/client/MessageFeedbackActions.tsx#L96
[R376]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-message-feedback/src/client/MessageFeedbackActions.tsx#L111
[R377]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/liveshare/src/client/ShareAction.tsx#L63
[R378]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L280
[R379]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L43
[R380]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/index.ts#L319
[R381]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L39
[R382]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-browser/src/client/view/BrowserBody.tsx#L97
[R383]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-open-in-app/src/client/context-menus.tsx#L222
[R384]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/AccountSection.tsx#L168
[R385]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-browser/src/client/view/BrowserBody.tsx#L101
[R386]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L297
[R387]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-models/src/client/ModelReasoningEfforts.tsx#L250
[R388]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L788
[R389]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/apply.ts#L130
[R390]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L19
[R391]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/presentation.ts#L44
[R392]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/AccountMenu.tsx#L76
[R393]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L315
[R394]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/queue/QueueDock.tsx#L180
[R395]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L25
[R396]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L168
[R397]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-jobs/src/client/JobListAction.tsx#L282
[R398]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-voice-input/src/client/VoiceInput.tsx#L174
[R399]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L1310
[R400]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-open-in-app/src/client/index.ts#L66
[R401]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/EmptyHero.tsx#L57
[R402]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/Rows.tsx#L315
[R403]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-files/src/client/FileTree.tsx#L232
[R404]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/EmptyHero.tsx#L56
[R405]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L40
[R406]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/index.ts#L321
[R407]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L167
[R408]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L169
[R409]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/index.ts#L320
[R410]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-entry-customization/src/client/EntryMenuContent.tsx#L57
[R411]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.tsx#L109
[R412]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/DesktopUpdateIndicator.tsx#L82
[R413]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L87
[R414]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/presentation.ts#L47
[R415]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/deepseek-chat-import/src/client/ImportSessions.tsx#L75
[R416]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/PresentRow.tsx#L37
[R417]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/JsonTree.tsx#L439
[R418]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.tsx#L1958
[R419]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/CodeToolbar.tsx#L51
[R420]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/ReviewTab.tsx#L140
[R421]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/TextPreview.tsx#L336
[R422]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/ReviewTab.tsx#L134
[R423]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangesTab.tsx#L1224
[R424]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-files/src/client/FileNavigator.tsx#L379
[R425]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L47
[R426]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-browser/src/client/view/BrowserTitle.tsx#L16
[R427]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/web-row.tsx#L23
[R428]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L49
[R429]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L38
[R430]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetLabel.tsx#L64
[R431]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L40
[R432]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/AgentPresetSection.tsx#L153
[R433]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/GenericToolCard.tsx#L20
[R434]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L53
[R435]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L46
[R436]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/details-row.tsx#L34
[R437]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.tsx#L1135
[R438]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L26
[R439]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/details-row.tsx#L33
[R440]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L45
[R441]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/bash-sample.tsx#L27
[R442]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginsPanelIcon.tsx#L14
[R443]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-entry-customization/src/client/EntryMenuContent.tsx#L62
[R444]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar/src/client/SidebarRoot.tsx#L136
[R445]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-action-cards/src/client/ProposeRow.tsx#L35
[R446]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L52
[R447]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/GenericToolCard.tsx#L25
[R448]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.tsx#L131
[R449]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-deliverables/src/client/ReviewTab.tsx#L145
[R450]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-skill/src/client/SkillRow.tsx#L165
[R451]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/components/QuestionToolRow.tsx#L58
[R452]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-skill/src/client/SkillRow.tsx#L78
[R453]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-voice-input/src/client/VoiceInput.tsx#L158
[R454]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L24
[R455]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-workspace/src/client/rows/WorkspaceBrowser.tsx#L164
[R456]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/DeliveryHistory.tsx#L156
[R457]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L16
[R458]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-files/src/client/FilesBody.tsx#L82
[R459]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-goal/src/client/GoalBar.tsx#L167
[R460]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/TaskDetail.tsx#L333
[R461]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/TodoPanel.tsx#L78
[R462]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-team/src/client/TeamBoard.tsx#L95
[R463]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/toolviews/details-row.tsx#L36
[R464]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-preset/src/client/PresetGuideDialog.tsx#L72
[R465]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/ChangeRequestCard.tsx#L137
[R466]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L18
[R467]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/presentation.ts#L42
[R468]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-goal/src/client/GoalBar.tsx#L137
[R469]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L50
[R470]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/presentation.ts#L43
[R471]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plan/src/client/PlanModeControl.tsx#L62
[R472]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-commands/src/client/presentation.ts#L45
[R473]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L36
[R474]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-account/src/client/AccountAvatar.tsx#L18
[R475]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-trajectory/src/client/TrajectoryTable.tsx#L128
[R476]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/TurnTriggerNodeView.tsx#L21
[R477]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-agent-team/src/client/TeamCommandRow.tsx#L13
[R478]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-subagent/src/client/SubagentHeaderLineage.tsx#L770
[R479]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L39
[R480]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/AppearanceRow.tsx#L31
[R481]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/AppearanceRow.tsx#L33
[R482]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-theme/src/client/AppearanceRow.tsx#L34
[R483]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/SettingsRoot.tsx#L37
[R484]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-model-selection/src/client/index.ts#L133
[R485]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/StatsPills.tsx#L305
[R486]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/StatsPills.tsx#L255
[R487]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/ChatGroupSeat.tsx#L51
[R488]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-tool/src/client/tool/components/QuestionToolRow.tsx#L31
[R489]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/liveshare/src/client/ShareDialog.tsx#L221
[R490]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/settings-form/fields.tsx#L74
[R491]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L1707
[R492]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-files/src/client/FileNavigator.tsx#L129
[R493]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Modal.tsx#L78
[R494]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-conversation/src/client/skeleton/InputBar.tsx#L443
[R495]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-chat/src/client/chat/QuotaNoticeHost.tsx#L23
[R496]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-documentpreview/src/client/excel/excel.tsx#L54
[R497]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-creation-recommendations/src/client/Card.tsx#L112
[R498]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/BaseMenu.tsx#L161
[R499]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/ImagePreview.tsx#L32
[R500]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-settings-general/src/client/DesktopChannelRow.tsx#L44
[R501]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-attachment/src/MessageImage.tsx#L149
[R502]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx#L1413
[R503]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/experimental/client-ui-forge/src/client/glyphs.tsx#L139
[R504]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/Toast.tsx#L85
[R505]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-schedule/src/client/CalendarIcon.tsx#L20
[R506]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-terminal/src/client/TerminalIcon.tsx#L9
[R507]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-primitives/src/FileTypeIcon.tsx#L160
[R508]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/packages/client/ui-sidebar-terminal/src/client/terminal-theme.ts#L52
[R509]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/apps/desktop/src/welcome-window.ts#L120
[R510]: https://github.com/deepseek-ai/deepseek-harness/blob/38a6a5c965aa99ab525161efb7cc5cf1fe62fced/apps/web/index.html#L10
