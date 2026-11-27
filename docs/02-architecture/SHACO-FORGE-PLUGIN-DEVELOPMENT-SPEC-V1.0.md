# Shaco Forge 插件开发规范 V1.0

本规范适用于 Shaco Forge 当前及后续所有版本的自有业务插件和主题插件。下面的组件名和变量名以当前 Harness RC3 为例；宿主升级时，以目标版本实际提供的接口为准。

## 职责与依赖

| 归属 | 应维护的内容 |
| --- | --- |
| 业务插件 | 业务数据、状态、操作、可访问语义，以及完成交互所需的布局。默认跟随宿主当前主题，包括原生浅色与深色。优先复用 RC3 的组件、Slot、通用布局和语义变量；例如群聊使用原生 Markdown 和图标。自有组件可保留局部变量，将默认值映射到宿主的文字、表面、边框和交互变量。 |
| 主题插件 | 在自己的激活范围内提供品牌色、字体、像素折角、背卡、纹理、装饰动效等。读取业务组件已有的类、`data-*` 或 ARIA 状态。一个主题缺了某组件的样式，适配写在该主题里。 |

业务插件不得导入或强制装配特定主题，不得在业务样式中检测主题标记、写死主题色或复制主题装饰。主题插件应能在业务插件缺席时单独加载，也不得为呈现样式而接管业务行为。两者分别启停；关闭主题或切换回原生明暗模式后，业务组件继续按宿主主题显示并可操作。

选择变量时，先核对宿主是否实际定义了它。群聊旧样式曾引用未定义的背景变量，导致界面回退到浏览器系统色；现用 `--dsw-alias-bg-base` 和 `--dsw-alias-label-primary` 取得宿主背景与正文色。[群聊解耦回执](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-THEME-DECOUPLING-01/report.md)

## 新增组件时怎么写

以群聊的 `@` 候选列表为例。参考图中的候选项、键盘选择和选中状态属于业务；暖灰底和左侧像素强调线属于轻像素主题。业务组件已经用 `role="option"` 和 `aria-selected` 表达选择，主题可以直接匹配它。[群聊输入组件](../../bundles/shaco-group-chat/src/client/room.jsx)

**正确做法** 业务插件提供默认选中反馈，主题插件复用同一状态绘制专属外观。以下摘自两个插件，省略并列选择器。[业务样式](../../bundles/shaco-group-chat/src/client/group.css) · [主题适配](../../bundles/shaco-v2-light-pixel-ui/src/client/workspace.css)

```css
/* 业务插件 group.css */
.sg-mentions button[aria-selected="true"] {
  background: var(--dsw-alias-interactive-bg-active);
}

/* 轻像素主题 workspace.css */
body[data-shaco-light-pixel] .sg-mentions button[aria-selected="true"] {
  background: var(--shaco-functional-surface);
  box-shadow: inset 2px 0 var(--dsw-alias-brand-primary);
}
```

**错误做法** 在业务插件中加入下面的分支。即使给色值起了业务变量名，业务包仍需知道轻像素主题的身份和配色。这是群聊解耦前出现过的写法。

```css
/* 错误位置：业务插件 group.css */
body[data-shaco-light-pixel] .sg {
  --sg-surface: #f1efe9;
  --sg-accent: #9d3827;
}
```

Automation 的进度条体现了同一边界：业务组件计算已完成步数，输出 `aria-valuenow`、`aria-valuemax` 和填充宽度 `--shaco-meter-done`。默认样式据此画连续进度条；轻像素在自己的样式里把同一个值画成离散像素格。新增组件时，先完成原生主题下可用的交互；已有状态足够就直接复用，只有外观确实无法区分状态时才在业务组件增加语义标记。[业务组件](../../bundles/shaco-automation/src/client/index.jsx) · [默认进度条](../../bundles/shaco-automation/src/client/plan.css)

## 如何核对

针对改动的组件，检查业务插件单独运行时的原生浅色、深色和关键操作，再检查主题启用时的外观，以及关闭后的恢复。涉及新适配时也应确认业务插件缺席不影响主题加载。两个解耦案例可供对照：

- Automation 0.5.9 与轻像素 0.1.21 分别验证了业务独立运行和主题独立加载。[业务独立验证](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/auto-only/result.json) · [主题独立验证](../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/pixel-only/result.json)
- 群聊 0.1.1 与轻像素 0.1.22 对照了群聊单独运行的浅色与深色、组合运行的像素外观，以及关闭主题后的样式恢复。[群聊主题对照记录](../../../Shaco-Forge-Test/runs/V22-GROUP-CHAT-THEME-DECOUPLING-01/comparison.json)
