# 轻像素 UI 插件开发注意事项

轻像素是产品维护的自有 UI 主题。当前源码为 0.1.27，适配 Harness RC3。安装版、用户 Profile 和源码的版本可能不同，验证前应核对实际加载的包。[Windows 启动与打包指南](../../docs/06-testing-acceptance/V20-WINDOWS-DESKTOP-START-AND-PACKAGE.md)

## 改哪里

| 需求 | 维护位置与边界 |
| --- | --- |
| 配色、字体、描边、间距、选中和悬停 | 先查 RC3 组件实际读取的 CSS 变量与 DOM 标记，再在 [workspace.css](src/client/workspace.css) 中覆盖。优先使用已有的 `data-*`、ARIA 状态及语义变量。下拉面板可能通过 portal 挂在 `body`，要分别定位触发按钮与面板。 |
| Logo、首页动效等视觉内容 | 在 [Client 入口](src/client/index.ts) 使用对应的 Cordis Slot。首页装饰使用 `conversation.hero.frame` 并保留传入的页面内容。减少动态效果时显示静帧；离开首页时释放订阅。[首页组件](src/client/FactoryFrame.ts) |
| 入口是否注册、实际任务状态与权限 | 设置行的可见列表由 Workspace 管理；自动化数据与操作由自动化插件管理。样式读取已有状态，如 `aria-selected`、`aria-pressed` 和禁用状态。需要改变功能时修改其所属组件，RC3 源码差异按[受控补丁顺序](../../apps/desktop/patches/README.md)保存。 |

## 样式范围与配色

自动化 0.5.9 可单独运行。业务插件提供默认 RC3 Token、布局、交互、语义图标和可访问状态。轻像素在激活标记下装饰任务卡、进度表面、通知浮层和计划详情。浮层位于 body，主题应匹配浮层自己的根节点。

进度条提供 `.shaco-progress-meter`、`.shaco-progress-fill`、可选的 `.shaco-progress-activity`、百分比 `--shaco-meter-done` 和 `data-status`。卡片提供 `data-layers`、`data-slide`；主题需要退场动画时可在 `.shaco-plan-band` 设置数值毫秒 `--shaco-card-turn-ms`，并遵循减少动态效果偏好。通知通过 `data-kind`、`data-unread` 和按钮 ARIA 状态区分。新业务插件沿用这些原则，在自己的组件范围内提供中性默认外观和稳定部位，皮肤按需覆盖。

群聊从 0.1.1 起用 RC3 语义变量绘制默认明暗外观。0.1.22 轻像素皮肤在 `body[data-shaco-light-pixel]` 下适配群聊卡片、气泡、候选层与头像采样；八个角色头像仍随群聊包交付。设置窗外壳与侧栏继续使用原有公共样式。[群聊主题对照](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-THEME-DECOUPLING-01/report.md)

0.1.25 采用 [Light Pixel 十六色规范 V1.1](../../docs/01-product/SHACO-FORGE-LIGHT-PIXEL-PALETTE.md)。输入、API Key、搜索、下拉与浮层使用画布色，提供商和进度卡使用功能卡色。普通悬停与选中分别取侧栏色和选中底色；主聊天输入卡保留现有白底。

常规浅色样式放在 `body[data-shaco-light-pixel]` 下。该标记同时取决于插件启用偏好和当前主题为浅色。`data-shaco-settings` 只跟随启用偏好，用于设置页在明暗模式下都适用的结构样式。内置品牌的注册与浅色样式的激活分别判断。Host 注入 `brandName` 和 `defaultEnabled`，Client 读取已有偏好；在 `ctx.effect` 的清理函数中注销 Slot、事件监听和样式。[Host 配置](src/index.ts) · [Client 生命周期](src/client/index.ts)

| 使用位置 | 当前约定 |
| --- | --- |
| 输入框命令、计划模式和提问推荐标签 | 共享业务强调文字为 `#9D3827`，浅底为 `#F2E8E3`。失效引用沿用错误色。 |
| 普通链接和可点击文件引用 | 浅色根上的 `--dsw-alias-link` 为 `#805548`，适用于使用该变量的工作区和会话组件。 |
| 执行轨迹与定时任务空态 | 轨迹选中竖线、请求边界和时间线使用暗橙红强调。空态插画用暖灰纸张、暖白表面和深灰细节，保留原 SVG 轮廓。 |
| 对话、轨迹标签 | 选中用 `#292B29` 文字和 `#9D3827` 下划线，未选中用 `#60625C`，悬停背景为 `#ECEAE4`。 |
| 任务进度与状态 | 区分品牌强调和成功、警告、失败的语义色。原生控件与自动化插件的外观可以在同一主题层对齐，状态及数量仍取实际数据。 |

同一种上游蓝色可来自不同变量。命令标签读取业务强调色，Markdown 链接读取链接色，焦点框和光标还可能复用业务强调色。把覆盖放在目标元素或最近的合适祖先上，可避免一次改色影响无关控件。[RC3 Token 与使用位置](../../docs/01-product/SHACO-FORGE-RC3-UI-TOKEN-ICON-INVENTORY.md)

## 怎样验证并交付

1. 用真实组件检查改动涉及的状态。例如改标签颜色时，检查普通、悬停、失效，以及主题关闭后的原生样式。涉及操作时，实际点击一次或用键盘操作；示例数据只能证明本次覆盖的交互。[0.1.15 离线验证示例](../../../Shaco-Forge-Test/runs/V20-PIXEL-INLINE-COLORS-01/final/verify-colors.cjs)
2. 每次完成插件改动都交付一个新的版本化 `.tgz`。常规修订递增补丁版本，运行 `pnpm run build` 和对应验证，再用 `pnpm pack` 将新版归档保存到本次 QA 目录，保留旧包。核对包内版本、Host 和 Client 入口与本次构建一致，并检查随包许可文本。交付时附归档路径和 SHA-256。修改图像或字体时，确认 [tsdown 配置](tsdown.config.ts) 实际嵌入了新资源。
3. 要让 Desktop 用户看到新版，更新插件版本、内置归档和 SHA-256，并同步 RC3 装配及版本检查。重新打包后，从 `app.asar` 核对插件版本及 `lib/client.js`，再从新输出路径验证。完整命令和目录只维护在[启动与打包指南](../../docs/06-testing-acceptance/V20-WINDOWS-DESKTOP-START-AND-PACKAGE.md)。
