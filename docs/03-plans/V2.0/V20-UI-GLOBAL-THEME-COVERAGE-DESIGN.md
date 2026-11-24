# Shaco Forge V2.0 全局 UI 主题覆盖设计

2026-11-23 · V20-UI-GLOBAL-THEME-DESIGN · TYPE 2 · 静态设计，提交 Architecture Owner 审阅

后续工作树已实施共享配色，见[共享控件实施与验证](#8-共享控件实施与验证)。第 1–7 节保留实施前的调查基线。

**决策建议**　沿用轻像素 Bundle，在现有 `body[data-shaco-light-pixel]` 内集中维护 RC3 已消费的变量，从菜单材质、表单和 Modal 入手。遇到固定几何样式，按共享组件适配一次。保留现有 Logo、品牌 Slot、浅色启用条件，以及操作系统绘制的界面。本方案可以直接改善尚未打开的页面；覆盖的单位是「读取同一变量或复用同一组件的元素」。

## 1. 研究基线与证据

| 核对项 | 结果 |
| --- | --- |
| 工程与产品 | `C:\Project\Shaco-Forge-V2.0` 含产品、QA、冻结归档三个目录。Git 仓库在 `Shaco-Forge`，分支 `main`，HEAD `1da0550d1399944cda2f8f2d8f77224805dd10ed`。调查开始时已有桌面补丁、轻像素、自动化 Bundle 和治理文档的已跟踪与未跟踪改动。分析针对当时工作树。 |
| 上游与可读源码 | 指定的 `C:\Project\Shaco-Forge-Upstream` 存在，含其他源码目录。RC3 身份以工程内[冻结清单](../../../../Shaco-Forge-Upstream/upstream-manifest.json)为准。标签 `dsh-v0.2.2-rc.3`，提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。实算归档 `dsh-38a6a5c.tar.gz` 的 SHA-256 为 `b1cbb137575ad9151f0339d43879801572a619c5b2513c6b0b04f2c1893971a2`。 |
| 对照方法 | 源码链接指向 [QA 装配源码](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s)。从冻结归档只读对照十个关键文件，统一换行后九个相同，包括主主题表、base.css、Presenter、sprite、图标注册表、MenuSurface、Modal 及截图两页。第十个 `ui-theme/src/client/index.ts` 只有 Windows 外观设置行排序差异；本文引用的主题 API 一致。QA 树其余文件按装配源码引用。 |
| 现有产品和文档 | 轻像素包版本 [0.1.15](../../../bundles/shaco-v2-light-pixel-ui/package.json)。[设计规范](../../01-product/SHACO-FORGE-UI-DESIGN-SPEC.md)维护视觉方向，[变量及图标 Inventory](../../01-product/SHACO-FORGE-RC3-UI-TOKEN-ICON-INVENTORY.md)维护完整颜色与 ID 表。[Desktop 方案 C](V20-DESKTOP-PLUGIN-CUSTOMIZATION-DESIGN-DRAFT.md)已有插件与 Shell 分工，本设计细化 Web 主题覆盖。 |
| 证据边界 | 「已覆盖」表示当前源代码已有该项定制；「部分覆盖」表示只覆盖部分属性、状态或路径；「尚未覆盖」表示所列专用属性或图形仍走原入口。所有结论为静态追踪。本次没有启动、重建或逐页实测桌面，也未据历史测试外推运行通过。 |

交付复核时，产品 HEAD 已从上述起点前进到 `7827a5b09ba4e68d01762ed795bcf672b2fe7fad`。本任务未执行提交。对 `apps/`、`bundles/` 中 Git 已跟踪及未忽略的未跟踪文件，按路径和内容计算的 SHA-256 汇总指纹前后均为 `d82bad582aa1e3e4a8a52886f805a6effcd3a06285ecbd0295101bc48ea25a70`。调查引用的产品内容一致。

## 2. 主题如何到达组件

~~~mermaid
flowchart TD
  preference["Host 偏好、系统明暗"] --> runtime["ThemeRuntime"]
  runtime --> presenter["ThemePresenter"]
  presenter --> body["同一文档的 body 与继承变量"]
  runtime --> sprite["活动主题 SVG sprite"]
  runtime --> pixel["轻像素 Bundle 监听主题变化"]
  pixel --> body
  pixel --> slots["品牌、首页和设置 Slot"]
  body --> shared["共享组件、同文档 Portal、插件组件"]
  sprite --> glyph["使用已注册 ID 的产品图标"]
~~~

- **主题服务。** `ctx.theme.getTheme()` 返回快照，`setTheme()` 切换主题，`theme/change` 发布变更。`system` 根据系统明暗解析为内置 `light` 或 `dark`。`register(definition)` 注册独立主题，内置 ID 已占用。`overrideTokens(source, tokens)` 提供带释放函数的叠加层，每项需要 `{ light, dark }`，同名项取后注册层，同一来源再次注册会替换整层。动态包守卫将来源固定为插件与包的身份并登记卸载清理。`exportInspectTokens()` 的目录来自内置描述、主题和叠加层；它不会读取 CSS。 [主题服务](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/index.ts) · [动态插件守卫](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/extensions/cordis-client-runner/src/client/guard.ts)
- **CSS 与用户设置。** 基础样式给 `body`、深色属性和平台选择器定义值。Presenter 把 `color-scheme` 写入根元素，深色标记、字体和活动变量写入 `body`，并移除上一快照的 inline token。`boot-theme.ts` 另外负责启动时的早期样式。因此插件挂载后的统一和启动首帧是两个时点。 [样式装载](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/styles.ts) · [Presenter](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-layout/src/client/theme-presenter.ts) · [启动主题](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/boot-theme.ts)
- **当前轻像素。** Host 注入 `brandName/defaultEnabled`，Client 用本地偏好与 `active.id === 'light'` 决定浅色标记，监听主题与偏好变化，并在 effect 清理时删除样式和标记。设置结构的 `data-shaco-settings` 只跟随启用偏好；内置品牌 Slot 的保留还取决于 `defaultEnabled`。因此深色或跟随系统变暗时保留各自原有行为，返回浅色时重新生效。现有 CSS 仅对确有 inline 竞争的一组值使用 `!important`。Braun 旧包采用 `overrideTokens`；Windows 装配补丁将默认内置包替换为轻像素，不能由旧包源码推断两者在所有安装中同时活动。 [轻像素 Host](../../../bundles/shaco-v2-light-pixel-ui/src/index.ts) · [Client](../../../bundles/shaco-v2-light-pixel-ui/src/client/index.ts) · [样式](../../../bundles/shaco-v2-light-pixel-ui/src/client/workspace.css) · [装配差异](../../../apps/desktop/patches/windows-shaco-builtin-pixel-ui-rc3.patch)
- **组件与动态挂载。** `@deepseek-ai/dsh-client-ui-primitives` 导出纯 React 组件和 CSS Modules。`Menu`、`Modal`、`Toast`、`Tooltip`、`HoverCard` 分别决定 DOM 挂载点。使用 `document.body` 的 Portal 会继承该 body 上的变量，晚挂载也一样；仅写在页面容器里的覆盖到不了容器外的面板。局部重绑、内联属性、独立文档和原生窗口需分别处理。Slot 提供指定位置的内容扩展，未发现任意替换全部 primitive 的注册服务。 [基础组件入口](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/index.ts) · [Modal](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Modal.tsx) · [Tooltip](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Tooltip.tsx) · [Toast](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Toast.tsx)

## 3. 一处修改能覆盖哪些属性

按声明名去重，`design-platform.css` 的 237 名均可在现有 Inventory 表格中查到。通用表有 146 个用途色、82 个基础色，另有 9 个仅平台使用的变量名。这个计数只覆盖该文件；本文不把每个组件内部的临时变量提升为产品配置。 [主主题表](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/design-platform.css) · [完整变量及默认值](../../01-product/SHACO-FORGE-RC3-UI-TOKEN-ICON-INVENTORY.md)

| 属性 | 真实变量与消费范围 | 当前轻像素与设计选择 |
| --- | --- | --- |
| 画布、面板、侧栏、文字 | `--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1/2/3`、`--dsw-specific-sidebar-fill`、`--dsw-alias-label-primary/secondary/tertiary/caption`。斜杠表示同前缀的独立变量。 | 当前浅色画布 `#F7F7F3`、侧栏 `#ECEAE4`、正文 `#292B29`。扩展现有变量组，沿用近白、暖灰与低饱和层级。 |
| 边框、焦点、错误 | `--dsw-alias-border-l1/l2/l3/l4`、`--dsw-focus-ring-color`（回退到 `--dsw-alias-state-business-primary`）、`--dsw-focus-ring-width`。Input 描边取 l4，Menu 阴影描边取 l1，Modal 没有实体 border，输入错误另读 `--dsw-alias-state-error-primary`。 | 改 l2 已能联动多个分隔线，但不会使这三类控件都出现同色边框。保留不同强度和焦点、错误的独立语义。 [Input](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Input.module.css) · [Menu](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Menu.module.css) · [Modal](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Modal.module.css) · [焦点](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/focus.css) |
| 半透明、阴影、圆角 | `--dsw-menu-backdrop-filter`、`--dsw-elevation-stroke-color`、`--dsw-elevation-panel/prominent`、`--dsw-shadow-lv2/lv3`；`--dsw-radius-xs/sm/md/lg/xl/panel`。`--dsw-corner-shape` 在支持的引擎上作用于共享选择器，圆形、胶囊和固定半径有例外。 | 阴影派生变量包含逐元素声明，局部也会重绑描边色；在 body 改一个派生阴影不会压过子元素声明。优先调整真正被消费的输入或具体共享表面。 [阴影](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/gradient-shadow-text.css) · [圆角](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/base.css) · [折角及圆形例外](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/corner-shape.css) |
| 字体、尺寸、间距、线宽 | `--dsw-font-family`、`--ds-font-family-code`、`--dsh-content-font-size`、`--dsh-code-font-size`、`--dsh-terminal-font-size`。组件同时存在固定字号、高度、gap、padding、0.5px 描边。 | 尊重正文、代码、终端各自的用户字体设置；像素字体沿用当前选定标签。未找到控制全应用 spacing 或一般 border-width 的统一刻度。`--dsw-focus-ring-width` 只管焦点环。 [字体设置](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/theme-settings.ts) · [表单尺寸](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/ConfigField.module.css) |
| 强调、选中、禁用与状态 | `--dsw-alias-interactive-bg-hover`、`--dsw-alias-brand-primary`、`--dsw-alias-state-warn-primary`、`--dsw-alias-state-success-primary` 等；部分禁用态只用 opacity，选中态还取决于组件。 | 现有暗橙红用于有限强调。保留成功、警告、失败、失效引用的含义，以及禁用/选中/键盘焦点的区别。 [Switch](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Switch.module.css) · [状态标记](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/StateDot.module.css) |
| 滚动条、代码和插画 | 滚动条 `--dsh-scrollbar-thumb` 及 `--dsw-alias-scrollbar-bg-l1/l2`，语法色 `--shiki-*`，任务空态 `--dsw-alias-illustration-background/backing/surface/detail/inset/shadow`。 | 这些专用组能跨消费者换色；字体颜色无法替代代码分类色，插画轮廓也不随颜色改变。 [滚动条](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/scrollbar.css) · [Shiki](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/shiki.css) · [任务空态 SVG](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/ScheduleEmptyIllustration.tsx) |

## 4. 组件与例外覆盖矩阵

下表记录 **0.1.15 工作树已有的具体覆盖**。「可」表示插件可覆盖所指属性，不代表每个视觉属性都能覆盖。建议默认落点 **P** 为 [轻像素 workspace.css](../../../bundles/shaco-v2-light-pixel-ui/src/client/workspace.css)，**I** 为 [轻像素 Client 入口](../../../bundles/shaco-v2-light-pixel-ui/src/client/index.ts)。行内链接给出实际消费者或例外所有者。`MINIMAL_PATCH` 仅标明越过 Bundle 后的所有者，须由 Owner 决策。

| 类别 | 当前样式源与变量 | 当前程度 | 插件可达性与建议标记 | 最小落点与限制 |
| --- | --- | --- | --- | --- |
| Workspace、Sidebar、Navigation、Tabs | [AppFrame](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-layout/src/client/AppFrame.module.css)、[SegmentedTabs](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/SegmentedTabs.module.css)；base、sidebar-fill、label、bg-module-platform | 已覆盖画布/侧栏，部分覆盖导航与标签 | 可 · GLOBAL_TOKEN | P。会话 Tab 有独立选中条；共享 Tabs 和导航行各有间距与形状。 |
| 按钮、Input、Checkbox、Radio、Switch | [Button](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Button.module.css)、[Checkbox](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Checkbox.module.css)、[Switch](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Switch.module.css)；button-primary-fill、border-l4、brand-primary、switch-thumb。[插件安装](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx)用原生 radio。 | 部分覆盖文字、底色、部分设置按钮 | 可 · GLOBAL_TOKEN | P。原生 checkbox/radio 可调 accent；自绘按钮式 radio、尺寸和禁用态以所属组件为准。 |
| Dropdown、右键菜单、模型/Agent/设置/工具及命令菜单 | [MenuSurface](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/MenuSurface.module.css)、[Web 右键](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-context-menu/src/client/View.tsx)、[模型](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-model-selection/src/client/ModelSelect.tsx)、[Agent 预设](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-agent-preset/src/client/AgentPresetSeat.tsx)、[设置菜单](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-settings-general/src/client/DesktopChannelRow.tsx)、[输入工具栏命令](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-input-trigger/src/client/MenuView.tsx)、[命令选择](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-commands/src/client/PopupSelectView.tsx)；menu-surface-fill、menu-backdrop-filter、menu-icon、interactive-bg-hover | 部分覆盖触发器/文字，共享菜单材质尚未专门覆盖 | 可 · GLOBAL_TOKEN | P。工具调用项接入 [useContextMenu](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-tool/src/client/tool/ToolCallTree.tsx)。`[data-menu-material]` 可限定共享几何规则，列表行和触发器仍有自己的 CSS。 |
| 任务规则、时区、日期/时间 Popover | [RuleSelectRow](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/RuleSelectRow.tsx) 使用调度包内的 [TaskMenu](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/TaskMenu.module.css)；[PickerPopover](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/PickerPopover.module.css) 固定 16px；均读 specific-menu | 部分继承，专用几何尚未覆盖 | 可 · SHARED_COMPONENT | P。普通基线 specific-menu 是 menu-surface-fill 的别名，Darwin 另赋值。TaskMenu 有独立实现；只命中 MenuSurface 的规则到不了这里。 |
| 表单 Select | [ConfigField](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/ConfigField.tsx) 与[模型设置](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-settings-models/src/client/ProviderEditor.tsx)确有 HTML select。ConfigField 读 bg-layer-3、border-l4、radius-md | 部分继承；展开列表有原生组件限制 | 部分可 · SHARED_COMPONENT | P 统一可控的 select 外框、文字、焦点。Chromium/系统弹出选项的绘制能力以目标平台为准；保持原有键盘和读屏操作。 |
| Modal、设置对话框、目录浏览 | [Modal](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Modal.tsx) 使用 body Portal；[设置外壳](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-settings-general/src/client/SettingsRoot.tsx)自建 Portal/useModalLayer；[Web 目录浏览](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-directory-picker-browse/src/client/DirectoryBrowser.tsx) 用 Modal。bg-layer-2、bg-mask-1、radius-panel | 部分覆盖；设置结构已有专用规则 | 可 · GLOBAL_TOKEN | P。分别检查遮罩与面板；不要把所有 `[role=dialog]` 的尺寸都改成 Modal 尺寸。 |
| Tooltip、HoverCard、Toast 与异常提示 | [Tooltip](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Tooltip.tsx)可内联或 Portal，[HoverCard](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/HoverCard.module.css)有多种表面，[Toast](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/Toast.module.css)读 toast-bg/label/action，提示读 tooltip-bg/label | 专用配色尚未覆盖，部分共享文本/半径可继承 | 可 · GLOBAL_TOKEN | P。Toast 的成功与警告另取状态色。悬浮卡带内容时可能读 bg-layer-1 或 specific-menu。 |
| 权限选择、审批、Agent 状态、工具调用卡 | [PermissionSelect](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-permission-presets/src/client/PermissionSelect.tsx) 用 Menu；[ApprovalPanel](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-approval/src/client/ApprovalPanel.tsx) 调用 `conversation.approval.card`，[警告详情](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-approval/src/client/ApprovalWarning.tsx)用 MenuSurface；[工具树](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-tool/src/client/tool/ToolCallTree.tsx)通过 `tool.call.toolview` 分派。StateDot 与卡片读 state-*、specific-input-major | 部分继承，卡片结构由功能模块拥有 | 可 · SHARED_COMPONENT | P。优先语义色与 `[data-approval-key]`；若扩展内容，使用已有具名 Slot。保留批准、拒绝、失败重试、忙碌态的业务回调。 |
| 任务详情、进度条、上传失败 | [TaskDetail](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/TaskDetail.tsx)、[FileCard](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-attachment/src/FileCard.module.css)、[Shaco 计划样式](../../../bundles/shaco-automation/src/client/plan.css)；file-upload-track、brand-primary、错误色、插件 --plan-* | Shaco 计划表已有像素进度；RC3 详情/上传部分继承 | 可 · SHARED_COMPONENT | P 用公共变量；插件自绘 meter、固定颜色和私有进度规则归原组件。改颜色时保留真实进度值与失败动作。 |
| 滚动条、文件差异、代码展示 | [滚动条](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/styles/scrollbar.css)、[FileDiff](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-deliverables/src/client/FileDiff.tsx)、[CodeBlock](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/markdown/CodeBlock.tsx)。scrollbar、file-diff、--shiki-* 各有语义组 | 部分覆盖文字/回复链接，代码专用色尚未覆盖 | 可 · GLOBAL_TOKEN | P。滚动面局部重绑层级，代码与 Diff 保留语法及增删区分。 |
| 共享产品图标、Logo、内置彩色图标 | [productIcon](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/icons/index.tsx)、[sprite](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/icon-sprite.ts)、[plugin-artwork](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/plugin-artwork.tsx)、[包图标](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx) | Logo 已覆盖；共享图形部分覆盖；彩色卡片尚未覆盖 | 图形按 ID 可 · SHARED_COMPONENT；Logo 可 · PLUGIN_SLOT | P 按稳定 ID；I 维护现有品牌 Slot。固定 SVG、外部图片与内置 light 的映射限制见下一节。 |
| 插件提供的独立组件 | [Shaco 目录及 Portal](../../../bundles/shaco-automation/src/client/index.jsx)、[计划/通知 CSS](../../../bundles/shaco-automation/src/client/plan.css)；--plan-* 派生自 RC3，亦有局部色与原生 Web popover | 部分覆盖；未取得的第三方插件为 UNKNOWN | 同文档依消费而定 · GLOBAL_TOKEN / UNKNOWN | 对自有插件先沿用 P 与既有组件。对具体外部包需要其渲染文档、样式/资源和真实挂载证据；Slot 只决定内容插在哪里。 |
| 第三方渲染、独立文档 | [xterm 主题适配](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-sidebar-terminal/src/client/terminal-theme.ts)合并默认与应用 OSC 色；[HTML 预览](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-sidebar-documentpreview/src/client/html/HtmlBody.tsx)为 sandbox iframe，[PDF](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-sidebar-documentpreview/src/client/pdf/pdf.tsx)绘在 canvas | 外壳部分继承，内容有限或隔离 | 部分可 · SHARED_COMPONENT | P 控制外壳；xterm 走已有适配器。保留文档本身的像素、语法含义与隔离。 |
| Windows 文件选择器、系统菜单/消息框、托盘、启动及欢迎窗 | [Desktop 目录选择](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/apps/desktop/src/directory-picker.ts) 调 dialog.showOpenDialog；[主进程](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/apps/desktop/src/main.ts) 调 Menu/showMessageBox；[托盘](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/apps/desktop/src/tray.ts)、[欢迎窗](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/apps/desktop/src/welcome-window.ts)独立。聊天[附件入口](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-conversation/src/client/skeleton/InputBar.tsx)调用浏览器文件控件 | 原生组件限制；Shell 品牌已有独立补丁 | Workspace 插件不可；若另有品牌需求 · MINIMAL_PATCH | 系统弹框保留平台外观。独立窗口/应用图标只可在 Shell 自有资源或模板处适配，已有 [Shell 补丁](../../../apps/desktop/patches/README.md)。核心补丁也不能通过 CSS 给系统选择器换肤。 |

截图所示的条目与状态也有独立来源。[插件管理页](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx)从配置注册项和包管理快照组装卡片、图标元数据与启用状态；[自动化任务页](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/TaskManagerPage.tsx)按 Host catalog 中的任务记录、筛选条件与加载状态决定列表和空态。[子智能体列表](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-subagent/src/client/SubagentHeaderLineage.tsx)把实际活动映射到 StateDot 的 ongoing/done/idle。轻像素只需要消费已有视觉状态，无须改动任务、权限和代理数据流。

## 5. 图标替换与新增插件的边界

共享产品图标是 RC3 自有的 React SVG 封装。`ICON_ARTWORK` 的 102 个图形生成 regular/medium 两种权重，共 204 个 `ICON_SYMBOLS` ID。调用处输出 `<svg data-icon="…"><use href="#…"/></svg>`，多数单色图形依赖 `currentColor`。`ThemeDefinition.icons` 按 ID 接受完整 SVG；主题切换重建有差异的 symbol，未提供的 ID 回退上游图形。注册时校验 ID、SVG 命名空间、viewBox、子 ID 前缀，并拒绝 style/script。渐变定义位于 body 内的 sprite，使用处的局部色不会自动改写渐变 stop。 [注册表](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/icons/artwork.ts) · [校验与注册](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/index.ts) · [sprite 生命周期](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/icon-sprite.ts)

**当前推荐使用现有轻像素标记和稳定 ID。** 在 P 集中按 `svg[data-icon]` 对已批准的单色图形维护蒙版映射，复用现有工具栏图集。让同一个 ID 在导航、菜单和新增插件里获得相同图形，保留尺寸、可访问名称、命中区及 hover/disabled 继承色。只扩展已明确要统一的 ID，现有范围外的图形保留原样。避免按 DOM 层次、子 path 序号、构建生成的类后缀匹配，避免扫描/重写 DOM。此路线不增加主题 ID，也无需修改 Host。

**正式 sprite 映射是有条件的第二条路。** `overrideTokens` 只合并 tokens。`register` 不能覆盖内置 light；自定义 ID 可激活，其 ID 不在 Host 可持久化的 light/dark/system 枚举中，后续 Host 设置同步和重启可能回到已有偏好。当前插件又以 `active.id === 'light'` 激活。若 Owner 日后要求完整图标包以活动主题分发，需先决定自定义主题与 `system`、重启恢复和现有设置卡的关系，再考虑 I 的注册/释放与必要的最小集成。当前不引入第二套主题、不劫持 system，也不直接替换全局 sprite 节点。 [服务实现](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/client/index.ts) · [Host 偏好类型](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-theme/src/theme-settings.ts)

**不使用共享 ID 的图形有独立入口。** 插件页内置项按 `ITEM_ARTWORK` 固定映射，例如终端 SVG 自带蓝色描边；实验性和安装包卡片读取 `pkg.meta?.icon`，加载失败走默认图形。任务空态轮廓是内联 path，六个插画变量可调色。文件类型图标由 [FileTypeIcon](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/FileTypeIcon.tsx) 分派，网站品牌用 [SiteGlyph / simple-icons](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-primitives/src/SiteGlyph.tsx)。第三方组件若使用同一 document 的产品图标可直接受同一 ID 规则影响，自带 SVG 只继承它明确引用的颜色，外部 img 不继承页面内部填色。需要不同包有自己的 Logo 时由包元数据提供；对明确要求替换但没有插槽的内置 artwork，优先沿用现有素材，只有必要时向 Owner 提出在该共享 artwork 入口增加一个窄的替换点。保留现有产品 Logo。

## 6. 最小方案与实施顺序

| 方式 | 联动范围与维护代价 | 升级影响与官方核心 |
| --- | --- | --- |
| A · GLOBAL_TOKEN | 一次覆盖所有实际消费该值的后代，包括新渲染内容。最少改动，但调整共享 hover、radius 或某一级面板会外溢至其他组件。 | 主要复核变量名、重绑位置及主题切换。无需改核心。 |
| B · SHARED_COMPONENT / PLUGIN_SLOT | 一份组件级规则覆盖同类实例，或在已声明 Slot 提供内容。可处理菜单形状、复合图标等；成本随共享入口数量增长。 | 复核显式 data/ARIA 标记、挂载位置、slot 契约。插件 CSS/现有 Slot 足以满足第一批需求。 |
| C · MINIMAL_PATCH | 隔离窗口或完全没有绘制入口时，仅在所有者处改一个资源或增加一个语义标记。成本最高。 | 要按版本复放和验证；如涉及 RC3 核心或既定方案由 Owner 决定。当前推荐实施不依赖新增补丁。 |

1. **先做共享表面，只动 P。** 保留现有暖灰、近白、低饱和、暗橙红和细边框。把菜单材质、二级弹窗表面/遮罩、表单边框、提示层作为第一组，再核对 hover/focus/disabled/error。仅当两个独立消费者需要同一新值时才增加一个插件私有变量。例：普通 Windows 基线改 `--dsw-menu-surface-fill` 即可同时改变「添加插件」与「新建」展开面，也能经 `--dsw-specific-menu` 影响未重绑的调度弹层。若仅要求菜单变色，勿改三级面板底色；若同时要求 select 外框同色，在 P 对实际 select 单独引用同一值。无需新增通用 Token 系统或拆分 Bundle。
2. **再补公共形状和图标。** 保持触发按钮与浮层分开。两个截图的按钮均用 Button.primary，但[插件页](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css)读 radius-md，[任务页](../../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s/packages/client/ui-schedule/src/client/TaskManagerPage.module.css)主按钮写了 16px，箭头另取 radius-lg。需要像素折角时优先命中共享菜单表面 `[data-menu-material]` 及其 backing；保持动画、紧凑尺寸和遮罩一致。对已确认图标按上一节在 P 集中映射；I 现有品牌/设置/首页 Slot 继续使用，第一步无须改 I。
3. **按证据处理余项。** 新增自有 Web 组件优先复用 Menu/Modal/Input/StateDot 或消费 RC3 变量，独立 Portal 从 body 取值。升级时从源码调用与 CSS 消费者反查，而非逐页巡检。仅当用户明确要求覆盖某个关键例外，且组件既无可用变量、语义标记、可配素材，也无合适 Slot 时，再记录最小所属文件和原因提交 Owner；不以重做页面或重建 OS 对话框换取一致性。

## 7. 验证与提交审阅

以下为后续实施的抽样验收方法。按「同一入口＋有意选取的例外」组织；本次设计交付只核验文档和源代码。

| 验证对象 | 方法与通过条件 |
| --- | --- |
| 联动与隔离 | 同一环境改变一项菜单表面值，在两张截图的菜单与模型菜单上读真实材质节点的 computed background，并检查可见画面。收起按钮、三级面板及原生 select 应按各自映射呈现。用任务时区/日期面板作独立实现的对照。 |
| 动态浮层与行为 | 打开设置、Web Modal、右键菜单、模型选择、Tooltip、Toast；检查 DOM 挂载、遮罩、嵌套、外侧点击、键盘导航、Esc、焦点归还。抽样审批警告及上传失败/重试、禁用和忙碌态，保持原操作与状态辨识。 |
| 生命周期与图标 | 浅色开/关、深色、system 跨明暗、重载与卸载后按原偏好恢复；检查两个使用同一 ID 的位置、两种权重、未映射 fallback、Logo 和固定彩色资源。重新打开菜单应自动继承，无残留样式、重复监听或图标。 |
| 原生及证据 | Windows 系统文件选择与 Web 目录浏览分别取样，xterm/预览内容独立记录；不将平台原生区域计为 Web 主题失败。记录实际装配版本、模式、选择器/变量、截图和操作结果；未运行的分支明确列为待验。 |

本次设计建议优先改动一个产品文件，即轻像素 `src/client/workspace.css`。源码证据支持这一选择；实际视觉认可、运行验证、核心例外与实施授权均留待后续决策。

## 8. 共享控件实施与验证

2026-11-23，在现有 [workspace.css](../../../bundles/shaco-v2-light-pixel-ui/src/client/workspace.css) 的浅色 body 标记内扩展 RC3 语义变量，沿用原有主题监听与清理逻辑。画布 `#F7F7F3`、侧栏 `#ECEAE4`、面板 `#FFFFFF`、正文 `#292B29`、辅助文字 `#60625C`、边框 `#D7D9D4`、选中填充 `#E2DFD7`、品牌强调 `#9D3827`。菜单使用不透明面板；主按钮与 Tooltip 使用深底浅字，Toast 使用白底、深色文字与强调色操作。既有页面自行定义的图形、间距、圆角与局部颜色继续按原规则绘制。

使用已有 Node 24.15.0、tsdown 0.22.2 和 Bundle 自身配置构建 Host/Client 入口。无头 Edge 加载新构建的 Client、RC3 真实组件及主题 CSS，以轻量宿主替身提供主题事件、偏好和 Slot。测试在同一组组件上对照加载前后的计算样式，并操作了菜单打开 Modal、Esc 关闭、select 改值及 Toast 动作。[抽样组件](../../../../Shaco-Forge-Test/runs/V20-LIGHT-PIXEL-SHARED-CONTROLS-01/fixture.jsx) · [可复跑的验证脚本](../../../../Shaco-Forge-Test/runs/V20-LIGHT-PIXEL-SHARED-CONTROLS-01/verify.cjs)

| 样本 | 通过项 |
| --- | --- |
| Menu、Button、Input、ConfigField | body Portal 的菜单材质与填充式选中、主按钮普通/悬停/禁用、输入焦点与占位字、select 外框及改值、无效字段和危险菜单项的语义色。 |
| Modal、Tooltip、Toast | 对话框面板与遮罩、警告图标、悬浮提示的背景和文字、Toast 的背景、文字、操作和成功图标。 |
| 偏好与主题生命周期 | 关闭轻像素偏好后样本回到加载前的浅色值；深色与原生深色基线一致；其他浅色主题 ID 未激活本次配色；切回 light 后恢复；卸载后样本回到基线，样式节点和两个 body 标记均被清理。 |

本次结论限于工作树 Bundle 与上述 Web 组件。保留 RC3 的成功、警告、错误、禁用态逻辑。系统选择器展开部分、第三方固定配色、原生窗口及已定稿页面的局部规则按各自所有者处理。共享 Token 的其他消费者也会联动，特别是业务强调、菜单悬停与层级边框；完整 Desktop、其他平台和现有安装包没有在本轮重新装配或逐页验证。
