# Shaco Forge V2.0 UI 设计规范

STATUS = OWNER_APPROVED_WORKFLOW / UI_V1_VISUAL_CLOSED

```ini
UI_WORKFLOW = OWNER_APPROVED_PLAN
UI_TEMPLATE = NOT_PROVIDED
UI_BASELINE_CAPTURE = NOT_STARTED
APPROVED_UI_PLUGIN = 0.3.4
OWNER_VISUAL_ACCEPTANCE = PASS
VISUAL_STATUS = CLOSED
UI_PLUGIN_CLOSURE = NO
```

本规范是 UI 工作流程、原版基线采集、模板确认、素材和验收的维护入口。流程批准不等于视觉设计冻结或实施授权。[方案 C 静态设计](../03-plans/V2.0/V20-DESKTOP-PLUGIN-CUSTOMIZATION-DESIGN-DRAFT.md)及 S1–S5 边界继续有效；见[当前状态](../00-governance/SHACO-FORGE-CURRENT-STATE.md)。Architecture Owner 已接受 UI V1 0.3.4 的视觉效果，验收范围限于该版本视觉。0.3.4 的运行身份已核验，完整插件启停与功能验收仍单独追踪。 [运行身份核验](../../../Shaco-Forge-Test/runs/V20-UI-V1-RUNTIME-IDENTITY-01/report.md)

视觉方向为 Braun / Dieter Rams 的现代工业极简：中性暖灰、低饱和、清晰信息层级与少量橙红强调。基础色值和字体层级以本文件的 V1 规范为准，沿用原有布局与功能。以 Owner 已接受的 0.3.4 视觉效果为准。

`V20-UI-BRAND-VISUAL-01` 的 `0.2.0` 是早期外观候选，其配色不再作为后续设计依据。候选 `0.3.0` 使用 V1 `shaco-symbol.svg` 和独立品牌字标，通过 Theme API 与限定在 Workspace 控件的样式应用下述规则，保留用户字体偏好及已有明暗模式。该候选及其测试记录作为历史参考。 [样式候选验证](../../../Shaco-Forge-Test/runs/V20-UI-BRAND-STYLE-V1-01/report.md) · [V1 UI 参考图](assets/brand-v1/workspace-ui-reference.png)

Windows Desktop Shell 品牌候选复用正式 V1 Logo，接入原生窗口、托盘和 About。固定 RC3 补丁复放和定向验证通过，Windows 实际 Shell 显示为 `NOT_TESTED`。 [Shell 补丁](../../apps/desktop/patches/README.md) · [任务证据](../../../Shaco-Forge-Test/runs/V20-S1-DESKTOP-SHELL-BRAND-01/report.md)

## V1 配色与字体

| 用途 | 色值 |
| --- | --- |
| Workspace 和聊天主背景 | `#F7F7F5` |
| 侧栏 | `#ECEDEB` |
| 顶部栏 | `#F1F2EF` |
| 输入区和面板 | `#FFFFFF` |
| 当前选中项背景 | `#E0E2DE` |
| 主文字和品牌字标 | `#292B29` |
| 次文字、辅助信息和输入提示 | `#6C6E66` |
| 深色工具控件、发送按钮和选中 Tab 下划线 | `#343632`，发送图标用浅色 |
| 边框、细分隔线 | `#D7D9D4` |
| 选中项竖条、少量品牌或必要状态强调 | `#9D3827` |

浅色界面面积约为暖白 70%、浅暖灰 20%、深灰 8%、暗橙红 2%。表面采用平整纯色，用明度差、细边框、留白和字重区分层级。控制暗橙红的面积，正文和发送按钮使用上表的中性色。避免奶黄、科技蓝、蓝色高亮、紫色强调、大片纯黑、渐变、玻璃拟态、霓虹、厚重阴影和纹理。

| 文字层级 | 字重与用色 |
| --- | --- |
| 品牌名称和页面主标题 | Semibold 600，`#292B29` |
| 次级标题、导航和选中 Tab | Medium 500，`#292B29` |
| 正文和普通内容 | Regular 400，`#292B29` |
| 未选中 Tab、时间、备注、状态说明和输入提示 | Regular 400，`#6C6E66` |
| 必要错误和重点提示 | 说明仍用深灰或中灰，仅关键部分用 `#9D3827` |

中英文使用清晰、中性的现代无衬线字体。中文参考 PingFang SC、Microsoft YaHei、思源黑体或 HarmonyOS Sans SC，英文参考 Inter、Segoe UI、SF Pro 或 Helvetica Neue。这些是风格和回退参考，字体选择应保持中英文混排行高与层级稳定。

## 执行流程与门禁

顺序：真实插件功能验证 → 启动原版 DeepSeek Harness → 采集官方 UI → 用户制作目标模板 → 用户确认模板并映射扩展接口 → 分片实施 → 视觉微调与功能回归 → 独立 Review → Architecture Owner 最终验收。各步骤需另获适用执行授权；本任务不执行这些步骤。

### UI-01 插件真实功能验证

- **目标**：在真实固定 RC3 中验证通用插件及回退，不做完整换肤。
- **输入**：已构建封包的插件、获授权的隔离 RC3 环境和两个独立项目配置。
- **具体工作**：安装并验证 Bundle 实际解析、Host Plugin 和 Client factory 真实加载、Profile 生效、左侧栏品牌名称显示及展开/折叠；验证禁用恢复原生品牌、无异常错误占位、必要启停和重启、官方聊天和设置未受破坏及两项目配置隔离。按 RC3 实际能力分别验证动态启停、Web 页面刷新、Desktop 重启及本地包升级，不假定热插拔可用。
- **交付物**：实际功能、隔离、启停及回退测试 Evidence。
- **验收条件**：上述正向与回退结果均有证据；限制或失败如实记录，恢复成功不等于插件加载成功。
- **下一步准入条件**：真实插件验证通过并取得后续授权。
- **执行所有者**：获授权的实施/验证执行者；独立 Reviewer 和 Owner 按适用门禁负责。

### UI-02 启动官方原版 Desktop

- **目标**：建立可信的原版运行基线。
- **输入**：冻结基线的 DeepSeek Harness RC3（提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`）及未经 Shaco UI 修改的原版运行候选。
- **具体工作**：启动原版 Desktop，记录 RC3 版本身份、运行候选、启动与正常退出、官方 Workspace 可见状态和主要页面可操作情况。
- **交付物**：版本及候选身份、启动、操作和退出 Evidence。
- **验收条件**：固定 RC3 原版真实启动、主要页面可操作且正常退出有记录。
- **下一步准入条件**：原版启动成功且获采集授权；失败时保留阻断并停止截图基准确认，不以未验证版本冒充 RC3。
- **执行所有者**：获授权的运行验证执行者。

### UI-03 官方 UI 采集

- **目标**：为用户模板提供可信原版参照。
- **输入**：UI-02 通过的原版运行候选。
- **具体工作**：采集主聊天、侧栏展开/折叠、空白聊天、历史会话和项目入口、输入框及模型选择、Settings / General、Models、Plugins、下拉菜单、Modal / 确认框、通知及错误/禁用/加载状态、原生 Welcome，以及最大化和较小窗口。记录布局保留、外观修改、入口裁剪、必须保留的交互，以及 Shell 和 UI 插件各自管理区域。
- **交付物**：带候选身份的参考截图与区域/交互清单。
- **验收条件**：上述范围及责任归属有可核验记录；不可用状态明确记录缺口。
- **下一步准入条件**：可信基线与缺口交用户参考，并获后续授权。
- **执行所有者**：获授权的 UI 基线采集执行者。

### UI-04 用户制作目标模板

- **目标**：形成用户认可的视觉依据。
- **输入**：官方 UI 基线及区域/交互清单。
- **具体工作**：用户可提交 PNG 等静态设计图，或 HTML/CSS/JS 模板网站；先完成主工作区，确认方向后扩展其他页面。模板无需真实模型调用，须表达总体布局、侧栏、聊天、设置、图标、主题颜色、主要按钮状态和新增或移除的视觉入口。允许多次修订。
- **交付物**：带版本身份的用户目标模板及明确接受记录。
- **验收条件**：所需表达内容可辨认，用户明确接受具体模板版本。
- **下一步准入条件**：用户明确批准该版本；未批准页面和效果不得提前实施。
- **执行所有者**：用户制作并确认；Codex 可按授权协助记录。

### UI-05 模板确认与实现映射

- **目标**：逐项将已批准模板映射到实际扩展能力。
- **输入**：用户批准的具体模板版本、原版基线和固定 RC3 扩展能力。
- **具体工作**：Codex 将每项分类为 `PLUGIN_THEME`、`PLUGIN_SLOT`、`PROFILE_CONFIG`、`SHELL`、`WEB_ENTRY_PATCH_IF_NEEDED`、`UPSTREAM_UI_PATCH_IF_NEEDED` 或 `DEFERRED`，优先公开接口；记录能力证据、责任和未覆盖差异。不因局部外观整体重写 Workspace，也不默认修改 Harness Core。
- **交付物**：逐项映射、差异和待定清单。
- **验收条件**：映射仅覆盖用户确认的页面和效果，接口能力与责任有依据，待验证项保持待定。
- **下一步准入条件**：映射经过适用审查及逐片实施授权。
- **执行所有者**：Codex 实施映射；用户确认模板，Architecture Owner 裁决适用架构和授权。

### UI-06 UI 插件分片实施

- **目标**：以最小充分变更实现获批模板。
- **输入**：获批模板版本、UI-05 映射和切片授权。
- **具体工作**：建议依次实施 A 品牌、Logo、主题 Tokens；B Sidebar、导航及选中态；C 聊天、Composer、按钮及工具栏；D Settings、Models 和插件界面；E 模板明确批准的 Dashboard 等扩展页面；F 仅有真实证据需要时追加局部 UI Patch 或 Web 入口 Patch。Shell 功能独立实施，不藏在通用插件任务中。
- **交付物**：各切片实际运行截图、模板差异记录、必要回归 Evidence 和独立 Review。
- **验收条件**：每片保留原生导航和 Session，不改变无关业务逻辑；必要功能回归及独立 Review 通过，差异有记录。
- **下一步准入条件**：获批范围切片和相关回归完成，并获视觉确认授权。
- **执行所有者**：获授权的实施者；独立 Reviewer 审查，Shell 由对应 Shell 执行者负责。

### UI-07 视觉微调及用户确认

- **目标**：验证真实界面符合获批模板，完成用户视觉纠偏。
- **输入**：已实施切片的真实运行截图、获批模板和功能回归结果。
- **具体工作**：比较布局比例、颜色、字体、Logo/图标、边框圆角、选中/悬停/禁用/错误状态、窗口宽度与缩放、浅色/深色、页面切换及侧栏展开/折叠。推荐主参考 1920×1080，兼容检查 1366×768，测试系统缩放 100%、125%、150%；实际支持范围以目标 Windows 和用户批准模板为准。用户可提出纠偏，只修改明确差异，不扩大产品功能。
- **交付物**：多状态比较记录、差异修正与功能回归 Evidence、用户视觉确认记录。
- **验收条件**：覆盖适用窗口、主题和交互状态，明确差异已处理并获用户确认；单张静态截图不足以判定完成。
- **下一步准入条件**：用户明确接受最终视觉，必要回归与独立 Review 通过。
- **执行所有者**：获授权的实施/验证执行者和独立 Reviewer；用户确认视觉。

### UI-08 最终验收

- **目标**：对 UI 插件范围作正式验收。
- **输入**：实际运行、模板对照、回退、回归与独立 Review Evidence，以及用户最终视觉接受记录。
- **具体工作**：核对真实 Harness 中插件有效、实际 UI 符合批准模板、关键交互及普通聊天、Session、Models、Settings 等官方功能正常；验证卸载及异常回退、通用插件与项目配置分离，确认未引入未经批准的权限。
- **交付物**：完整验收证据、用户视觉接受记录和 Architecture Owner 范围关闭裁决。
- **验收条件**：上述条件同时满足，必要测试及独立 Review PASS，用户明确接受最终视觉，Architecture Owner 正式关闭范围。任何单一构建或源码 PASS 均不能替代视觉验收。
- **下一步准入条件**：仅在 Owner 正式关闭本范围后进入另行授权的工作；UI 插件 Closure 与整个 V2.0 Release Closure 分开判定。
- **执行所有者**：获授权的验证者、独立 Reviewer、用户及 Architecture Owner，各自负责验证、独审、视觉接受与正式关闭。

## 品牌素材与图标交付规格

`REQUIRED` 为对应用途的必要素材；`CONDITIONAL` 仅在相应功能或获批模板需要时提交；`OPTIONAL` 可选；`EXISTING_HARNESS_REUSE` 优先复用原生素材。未提交素材标记 `MISSING / PENDING_USER`。第一批最优先是 Shaco Logo 源文件，其余可在模板确认后逐步准备。

| 类别和状态 | 所有者及用途 | 源文件与交付 |
| --- | --- | --- |
| 品牌 Logo · REQUIRED | Workspace Sidebar 左上品牌区 | 使用 V1 透明 [shaco-symbol.svg](assets/brand-v1/Shaco-Forge-Logo-V1/svg/shaco-symbol.svg)，按原生 Slot 尺寸渲染。运行包内嵌固定素材。 |
| V1 其他 Logo 变体 | 插件、完整字标、Windows、设置与关于 | 插件小图标用 `symbol-24.png`／`symbol-32.png`，宽版字标用 `shaco-logo-horizontal.svg`，独立程序用 `shaco-app.ico`，设置与关于用 `symbol-64.png`／`symbol-128.png`。其他尺寸从 `shaco-symbol.svg` 导出。这些对应关系供后续任务使用。 [Logo 套件](assets/brand-v1/Shaco-Forge-Logo-V1/README.md) |
| Windows App Icon · CONDITIONAL | Shaco Desktop Shell：桌面快捷方式、任务栏、主窗口、安装包 | SVG 或透明 PNG 1024×1024 源文件；PNG 512×512；建议 ICO 含 16、24、32、48、64、128、256。须核对 Electron 实际资源要求。 |
| Windows Tray Icon · CONDITIONAL | Shaco Desktop Shell：系统托盘 | SVG 或透明 PNG 64×64 源文件；导出含 16、24、32 等适用尺寸的 ICO。优先简洁、单色、高对比，按需准备深浅版本；不用小尺寸不可辨认的文字。 |
| Web Favicon · CONDITIONAL | Web 入口及 Shell 发布资源管理 | 按需 ICO 16/32/48 或 PNG 32×32。 |
| 导航图标 · EXISTING_HARNESS_REUSE / CONDITIONAL | 优先复用 Harness；仅批准模板明确要求替换时提交 | SVG，建议 24×24 viewBox，统一线条与笔画；先确认目标位置有受支持的替换接口，不为普通图标整套 Fork Workspace。 |
| 空白会话插画与背景 · OPTIONAL | 用途与尺寸由正式模板决定 | SVG、透明 PNG 或 WebP；不预先生成不必要的插画。 |
| 品牌文字组合标识 · OPTIONAL | 较宽品牌区域；非首片插件必备 | SVG 源文件，按模板导出透明 PNG。 |

素材准入：来源合法；原始源文件与导出文件分离，记录版本和用途；不使用未经批准的外部图片 URL，不允许不受信 SVG 脚本内容，不自动全量覆盖 Harness 图标。
