# V2.0 RC3 开发版 Desktop 启动指南

本指南记录 Architecture Owner 已接受的 `V20-UI01-ELECTRON-ENV-COMPARISON-01`（`PASS / ALIGNED`）。验证使用已有 Windows x64 开发资产，实际打开「DSH 本地构建」。适用范围是固定 RC3 的开发启动。

## 启动资产

| 资产 | 已验证的来源与用途 |
| --- | --- |
| 唯一活动源码 | `C:\Project\Shaco-Forge-V2.0\Shaco-Forge-Test\runs\V20-S1-RC3-ACTIVE-WORKTREE-01\source`。从冻结上游归档提取，无 Git 元数据。固定 DeepSeek Harness `0.2.2-rc.3`，标签 `dsh-v0.2.2-rc.3`，提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。根锁 SHA-256 为 `c24a38565023f08480f3832a554a676ad7479d36c0868063c85ad66ba6d3e68a`。[上游登记](../../../Shaco-Forge-Upstream/upstream-manifest.json) |
| 依赖和构建产物 | 复用从历史 POC 迁入活动树的 `node_modules`、Desktop 和 Host 的 `lib`、Web 的 `dist` 及其他生成产物。迁移核验了 10,046 个链接，目标均在活动树内。关键产物与历史 SHA-256 一致。本次成功验证复用现有产物。[迁移报告](../../../Shaco-Forge-Test/runs/V20-UI01-RC3-DEV-REUSE-PATH-CORRECTIVE-01/evidence/report.md) |
| 启动工具 | Node **24.15.0** 使用历史 POC 中已核验的只读工具 `C:\Project\Shaco-Forge-Test\SHACO_NEXT_DSH_RC3_PLUGIN_POC_20261117_01\tools\node-v24.15.0-win-x64\node.exe`。pnpm **11.28.5** 使用活动树下 `apps\desktop\node_modules\pnpm\bin\pnpm.cjs`。Electron **44.7.0** 来自活动树内 Desktop 依赖。 |
| Primary Runtime | Windows x64，内含 Node **24.21.0**、pnpm **11.28.5**、Python **3.12.14**。成功启动使用 `V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01\cache\downloads` 的 15 份缓存归档，SHA-256 与固定锁匹配。启动将 Runtime 准备到同一任务的短路径 `rt\primary-runtime`，验证了依赖和 Office 文档往返自检。[Runtime 清单](../../../Shaco-Forge-Test/runs/V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01/rt/primary-runtime/runtime.json) |

## 启动前检查

1. 核对固定资产和两个开发用 TEST_ONLY 差异。检查根锁、Electron 和缓存身份。确认根 `node_modules` 及其工作区依赖可解析，`apps\desktop\lib\main.js`、`apps\desktop-host\lib\index.js` 和 `apps\web\dist\index.html` 存在。缺失时查迁移清单，先恢复经核验且获授权的资产再启动。冷安装仍受 S1-02A 门禁约束。
2. 使用普通非管理员 Windows 交互会话，启动器完整性为 Medium（`S-1-16-8192`），会话 ID 非 0。Codex 通过受支持的命令授权通道申请该次交互启动，并在获准后核验环境。人工执行使用正常桌面会话下的 PowerShell。保持系统安全策略和 Electron 安全隔离。
3. 在普通会话中检查命令行或可执行文件路径与工程匹配的运行进程、此前记录的 PID 和调试端口。成功实例仍在运行时继续使用其窗口。计划启动新实例时，先确认所用 Profile 和可写 Runtime 没有被占用，并核验端口可用。成功使用的 main、renderer、Host 调试端口分别为 `49201`、`49202`、`49203`，调试用途限本机回环。
4. 重新测算现存资产与下一次启动的累计空间。成功脚本在启动前按采样基线预留 1 GiB，检查估算总量低于 5.75 GiB、空闲空间至少 13 GiB。运行时每 3 秒采样，达到 5.75 GiB 或剩余空间低于 12 GiB 时触发保护。6 GiB 为原累计新增资产预算。历史保守基线为 4,461,625,344 字节，保守采样峰值为 4,788,817,920 字节（约 4.46 GiB）。采样存在间隔，不能证明实际最大占用或形成硬配额。[运行回执](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/development-status.json)

## 已验证的调用与隔离

正式入口是活动源码根目录的 `pnpm run start:desktop`。成功的监督脚本以活动源码根作为子进程 `cwd`，通过 Node 24.15.0 调用活动树中的 `apps\desktop\node_modules\pnpm\bin\pnpm.cjs`，参数为 `run start:desktop`。根脚本调用 `pnpm --filter @deepseek-ai/dsh-desktop run start`，随后执行 `tsx scripts/dev.ts --skip-build`。以下为已配置并通过前置检查的监督进程所执行的底层调用。

```powershell
$sourceDir = 'C:\Project\Shaco-Forge-V2.0\Shaco-Forge-Test\runs\V20-S1-RC3-ACTIVE-WORKTREE-01\source'
$nodeExe = 'C:\Project\Shaco-Forge-Test\SHACO_NEXT_DSH_RC3_PLUGIN_POC_20261117_01\tools\node-v24.15.0-win-x64\node.exe'
Set-Location -LiteralPath $sourceDir
& $nodeExe (Join-Path $sourceDir 'apps\desktop\node_modules\pnpm\bin\pnpm.cjs') run start:desktop
```

成功方式先按以下配置构造独立子进程环境，再执行上述调用。表中 `<launch>` 是当次启动任务目录，`<runtime-task>` 是提供已核验短路径和缓存的 Runtime 任务目录。

| 设置 | 成功配置及后续复用要求 |
| --- | --- |
| 基础环境 | 使用显式环境白名单保留 Windows 基础变量。`PATH` 使用活动树的 `node_modules\.bin`、固定 Node 目录、Windows System32 和 Windows 目录。隔离真实账号、Session、凭据和已有用户配置。 |
| DSH 与 Electron Profile | `DSH_HOME`、`HOME`、`USERPROFILE` 指向 `<launch>\dev-home`。`APPDATA` 和 `LOCALAPPDATA` 分别指向其 `AppData\Roaming` 和 `AppData\Local`。`DSH_DESKTOP_USER_DATA_DIR` 指向 `<launch>\dev-electron-user-data`。每次使用独立空白目录，个人 RC3 的数据不进入此环境。 |
| 临时目录与工具缓存 | `TEMP`、`TMP` 指向 `<launch>\dev-temp`。`PNPM_HOME`、`XDG_CACHE_HOME`、`npm_config_cache`、`npm_config_store_dir` 指向 `<launch>\dev-cache` 内相应目录。`XDG_CONFIG_HOME` 和 `XDG_DATA_HOME` 分别指向 `dev-home\config` 和 `dev-home\data`。 |
| Primary Runtime | `DSH_DESKTOP_PACKAGE_CACHE_DIR=<runtime-task>\cache`，归档在其 `downloads` 下。`DSH_DESKTOP_PRIMARY_RUNTIME_DIR=<runtime-task>\rt\primary-runtime`。该参数在现有 TEST_ONLY 开发脚本中决定 Runtime 的准备与加载位置。使用任务拥有、可写且无运行实例占用的短路径，末级目录必须为 `primary-runtime`。即使使用 `--skip-build`，开发入口仍准备 Runtime 并运行自检。 |
| pnpm 隐式安装 | 仅对子进程设置 `pnpm_config_verify_deps_before_run=false`，用同一 pnpm 在活动根目录执行 `config get verify-deps-before-run` 验证为 `false`。这个已验证设置适用于固定的 pnpm 11.28.5，运行前状态检查仍可能发生。检查日志是否出现自动安装或移除尝试，保留无 TTY 中止等原始证据。 |
| 开发参数与协议 | `DSH_DESKTOP_OPEN_DEVTOOLS=0`，`DSH_DESKTOP_MAIN_INSPECT_PORT=49201`、`DSH_DESKTOP_RENDERER_DEBUG_PORT=49202`、`DSH_DESKTOP_HOST_INSPECT_PORT=49203`，`DSH_CLIENT_COMMIT_HASH=38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。保持 `DSH_DESKTOP_DEV_APP` 未设置，记录 `dsh://` 注册命令前后一致。 |

成功使用的 [launch-development.cjs](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/launch-development.cjs) 是一次性 Evidence。脚本引用特定任务和历史基线，通过 `development.started` 独占标记保护单次启动，并把日志和状态写入自身目录。 [compare-electron.ps1](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/compare-electron.ps1) 则是空白 Electron 对照工具，也有单次标记。

**目前没有已验证的统一可重复执行监督脚本。** 下次复用时，以成功脚本为参考在新任务目录准备新的监督调用，校准活动根、固定工具、缓存和短路径 Runtime、空白 Profile、端口、累计预算与回执路径，再执行正式入口。保留历史脚本、标记和证据。直接调用正式入口前仍需落实表中的隔离和监控。

## 窗口、Host 与退出验证

- 观察启动回执和去敏日志。Primary Runtime 应通过依赖及 Office 文档往返自检。核对启动日志输出的 DSH_HOME 与 Electron userData，并检查对应目录实际产生的运行文件。
- 核对窗口来自活动树 Electron。成功案例先显示欢迎页，经「添加 API Key」进入配置页，再用「稍后配置」进入。保持输入为空。实际看到「DSH 本地构建」、Host 支撑的 `dsh-app://app/` 工作区、Sidebar 会话树及聊天输入区后，才记录为启动 PASS。Host 的验收依据是页面成功转换和面板内容，进程存在或调试口监听可作补充证据。 [启动标准输出](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/development-stdout.log)
- 成功启动仍出现 `dsh-desktop:mandatory-status` 的 `No handler registered` 与开发态 `Insecure Content-Security-Policy` 警告。两者在已验收的启动中未阻断 Workspace。记录具体日志，保留 Electron 安全设置。 [启动标准错误](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/development-stderr.log)
- 窗口可按验收要求保留。将窗口关闭、监督进程退出、Electron／Host 后代退出及资源释放分别核实。隐藏窗口、单个 PID 消失、空端口快照或终止命令返回 0 均不足以确认进程树已关闭。若无法确认，标记 UNKNOWN，等待明确证据后再尝试使用同一资源。 [监控与进程检查记录](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-STARTUP-CORRECTIVE-01/evidence/report.md)

## 常见故障与当前处理

| 现象 | 处理和证据边界 |
| --- | --- |
| `0x80000003 / EXCEPTION_BREAKPOINT` | 同一 Electron 44.7.0、同一探针、参数、工作目录及显式环境在受限会话未到达 Main 和 Ready。普通 Medium 交互会话到达两者并以 0 退出。沿用普通会话，保持 Profile 重定向。对照验证了执行环境整体变化足以解除故障，Low 完整性是否为唯一根因以及崩溃模块偏移仍未独立确认。 [输入对照](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/comparison.json) · [普通会话回执](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/host.json) |
| Windows junction `EPERM` | 活动树 `apps/desktop/scripts/development-project.ts` 的 TEST_ONLY 改动在开发装配中使用目录符号链接。直接探测和真实启动已验证该方式，正式方案待独立 Review 和 Owner 裁决。 [链接差异](../../../Shaco-Forge-Test/runs/V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01/evidence/test-only.diff) |
| Primary Runtime 长路径 | 历史 Python 自检无法访问 261 字符路径的已存在 DLL。活动树 `apps/desktop/scripts/dev.ts` 的 TEST_ONLY 改动根据上述变量在短路径准备并自检 Runtime。短路径自检和真实启动通过，正式方案待独立 Review 和 Owner 裁决。 [短路径差异](../../../Shaco-Forge-Test/runs/V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01/evidence/dev-test-only.diff) · [故障记录](../../../Shaco-Forge-Test/runs/V20-UI01-RC3-AUTONOMOUS-DEV-LAUNCH-01/evidence/report.md) |
| pnpm 自动安装 | 上一轮曾触发自动安装并因无 TTY 中止。成功启动使用进程级 `pnpm_config_verify_deps_before_run=false`。禁止通过 `CI=true`、放行目录清除确认或无审查的完整冷安装处理。 |
| 缺失编译产物 | `start:desktop` 跳过构建。对照迁移清单定位具体缺项并核验已有资产来源。当前 PASS 对应既有构建产物复用。 |
| 扫描目录时发生删除竞争 | 对任务目录扫描中的 `lstat`／`readdir` 仅容忍可确认的 `ENOENT`，权限及其他错误照常上报。九项定向测试通过，成功运行使用修正后的监督逻辑且未触发保护。终止请求与进程关闭确认分别记录。 [监控差异](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-STARTUP-CORRECTIVE-01/evidence/monitor.diff) |

## 验收范围

```text
RC3_DEVELOPMENT_LAUNCH = PASS
WORKSPACE_VISIBLE = YES
SIDEBAR_VISIBLE = YES
SHACO_PLUGIN_RUNTIME_LOAD = NOT_TESTED
S1_02A = BLOCKED
S1_02B = IN_PROGRESS
S1_CLOSURE = NO
```

本次通过的是开发模式启动及原版工作区可见性。正式发行、插件运行和完整 UI 验收仍按各自门禁执行。 [成功 Evidence](../../../Shaco-Forge-Test/runs/V20-UI01-ELECTRON-ENV-COMPARISON-01/report.md)
