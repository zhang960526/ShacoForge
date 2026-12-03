# ShacoForge Windows 桌面版启动与打包

适用于 ShacoForge 0.1 的 Windows x64 本地构建。Windows 技术版本为 `0.1.0`，App ID 为 `com.shacoforge.desktop`，内部 Harness 为 `0.2.2-rc.3`。下文的本机路径以 `C:\Project\Shaco-Forge-V2.0` 为根。

0.1 Release 的 NSIS 安装包和源码提交见 [ShacoForge Releases](https://github.com/zhang960526/ShacoForge/releases)。按[补丁清单](../../apps/desktop/patches/README.md)完成复放后，从 RC3 根目录执行 `pnpm run package:desktop:win:x64:unsigned`。0.1 安装包携带 S-Pixel 0.1.27、S-Auto 0.5.14 和 S-Group 0.6.1。下面的 `S5-builtin-01b` 路径和回执对应发布前的策略基线。

## 直接打开产品

双击 `Shaco-Forge-Test\artifacts\S5-builtin-01b\win-unpacked\ShacoForge.exe`。也可以在 PowerShell 执行：

```powershell
& 'C:\Project\Shaco-Forge-V2.0\Shaco-Forge-Test\artifacts\S5-builtin-01b\win-unpacked\ShacoForge.exe'
```

保留整个 `win-unpacked` 目录。EXE 启动时还会读取旁边的 `resources\app.asar`、Runtime 和 Electron 文件。进程启动后，Host 就绪会自动进入 Workspace，普通启动沿用当前用户的 `%APPDATA%\Shaco Forge`。

S-Pixel 0.1.27 在 Runtime 中随产品加载，默认启用，普通插件页不展示。S-Auto 0.5.9 和 S-Group 0.6.1 位于 `resources\default-plugins`，新 Profile 首次启动时离线安装并启用。已有 Profile 的业务插件及启停选择由用户管理。S-Codex 0.2.1 可按需独立安装，已装版本沿用。 [官方构建回执](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/build-result.json) · [隔离 Desktop 验收](../../../Shaco-Forge-Test/runs/SF-BUILTIN-PLUGIN-POLICY-FINAL-01/desktop-acceptance.json)

Windows Workspace 的时钟入口和调度页显示「定时任务」。[新旧包文案核对](../../../Shaco-Forge-Test/runs/V20-WORKSPACE-SCHEDULE-LABEL-01/package-labels.json) · [目录包构建回执](../../../Shaco-Forge-Test/runs/V20-WORKSPACE-SCHEDULE-LABEL-01/build-result.json)

## 从源码启动开发版

| 本机目录 | 用途 |
| --- | --- |
| `Shaco-Forge` | 维护 Shaco 自有源码、插件、品牌资源和可复放补丁。 |
| `Shaco-Forge-Upstream` | 保存固定上游原件。 |
| `Shaco-Forge-Test\runs\V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01\s` | 本次实际打包工作树。根目录有 RC3 的 `package.json`、锁文件、已应用补丁及可复用的 workspace 依赖。 |
| `Shaco-Forge-Test\artifacts` | 各次构建的交付产物。 |

在**已准备好开发环境的 RC3 工作树根目录**执行 `pnpm run dev:desktop` 会调用 `tsx scripts/dev.ts`。已有对应版本的构建产物时，可用 `pnpm run start:desktop`；该入口传入 `--skip-build`，源码刚改过时应先构建。开发版的工具路径、独立 Profile、Runtime 准备和已有实测步骤见 [RC3 开发版 Desktop 启动指南](V20-RC3-DEVELOPMENT-DESKTOP-STARTUP.md)。

## 在现有 Windows 构建环境重新打目录包

以下 PowerShell 代码从任意目录运行。它复制本机已验证的启动脚本和无凭据试包配置到**本次新建的运行目录**，通过官方命令构建。每次生成新的短输出名，日志与旧目录包分别保留。

```powershell
$ErrorActionPreference = 'Stop'
$root = 'C:\Project\Shaco-Forge-V2.0'
$test = Join-Path $root 'Shaco-Forge-Test'
$runs = Join-Path $test 'runs'
$source = Join-Path $runs 'V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01\s'
$template = Join-Path $runs 'V20-HIDE-THEME-PACKAGING-DOC-01'
$node = 'C:\Project\Shaco-Forge-Test\SHACO_NEXT_DSH_RC3_PLUGIN_POC_20261117_01\tools\node-v24.15.0-win-x64\node.exe'
$label = 'b' + (Get-Date -Format 'yyMMddHHmmss')
$run = Join-Path $runs $label
$out = Join-Path (Join-Path $test 'artifacts') $label

if ((Test-Path $run) -or (Test-Path $out)) { throw '输出名已存在，请重新运行以生成新名字。' }
$head = git -C $source rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $head -ne '38a6a5c965aa99ab525161efb7cc5cf1fe62fced') {
    throw '请核对 RC3 构建工作树。'
}
New-Item -ItemType Directory -Path $run | Out-Null
Copy-Item -LiteralPath (Join-Path $template 'build.cjs') -Destination $run
Copy-Item -LiteralPath (Join-Path $template 'config') -Destination $run -Recurse
& $node (Join-Path $run 'build.cjs') build $source $label
if ($LASTEXITCODE -ne 0) { throw "构建失败，查看 $run\official-build.log" }
$exe = Join-Path $out 'win-unpacked\Shaco Forge.exe'
if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { throw "缺少产物 $exe" }
$exe
```

脚本采用固定 **Node 24.15.0、pnpm 11.28.5**，由工作树内 `apps\desktop\node_modules\pnpm\bin\pnpm.cjs` 执行根脚本。Windows 编译使用已安装的 VS 2022 C++ Build Tools、MSVC v143 和 Windows 11 SDK 26100。运行目录下的 `tools\pnpm.cmd` 供子进程找到同一版本的 pnpm。构建专用 HOME、TEMP、Electron 和 builder 缓存位于该 checkout 的同级 `env` 目录，Runtime 下载及 pnpm store 使用同级 `cache`。这些路径属于构建环境，与最终用户 Profile 分开。

## 官方入口、配置与产物

下列命令均从 RC3 工作树根目录执行。本机重打目录包优先使用上节完整命令，它已传入环境和输出目录。

| 用途 | 官方命令 | 结果 |
| --- | --- | --- |
| 前置检查 | `pnpm run package:desktop:win:x64:unsigned --dir --check` | 检查打包设置和工具链，完整编译、装配及 Smoke 在真实构建中执行。 |
| 本地可运行目录 | `pnpm run package:desktop:win:x64:unsigned --dir` | `<输出目录>\win-unpacked\Shaco Forge.exe` |
| 未签名 NSIS 安装器 | `pnpm run package:desktop:win:x64:unsigned` | `<输出目录>\shaco-forge-0.1-win-x64-unsigned.exe`；本次主题隐藏改动验证的是目录包。 |

直接调用官方入口时，给 `DSH_DESKTOP_UNSIGNED_OUTPUT_DIR` 设置新的绝对短路径，Windows 目录包和 NSIS 各用独立路径。本机使用 `DSH_PACKAGING_PRESET=test` 及 `DSH_PACKAGING_CONFIG_DIR=<运行目录>\config`，读取 `presets\test.env`。其中 App ID 为 `com.shacoforge.desktop`，`DSH_DESKTOP_AUTO_UPDATE_ENV=test` 是预设标识。另一种官方配置方式是从 RC3 的 `apps/desktop/.env.windows.example` 创建本机 `apps/desktop/.env.windows`，在未指定 preset 时读取。构建配置无需模型 API Key。

在已配置好固定 Node、pnpm 和 VS 工具链的 PowerShell 中，要单独运行预检或改做安装器，可以使用下面的环境配置。以下例子沿用本机工作树及无凭据配置，并为这次安装器分配新的输出目录。

```powershell
$test = 'C:\Project\Shaco-Forge-V2.0\Shaco-Forge-Test'
$trial = Join-Path $test 'runs\V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01'
$env:DSH_PACKAGING_PRESET = 'test'
$env:DSH_PACKAGING_CONFIG_DIR = Join-Path $test 'runs\V20-HIDE-THEME-PACKAGING-DOC-01\config'
$env:DSH_DESKTOP_PACKAGE_CACHE_DIR = Join-Path $trial 'cache'
$env:ELECTRON_CACHE = Join-Path $trial 'env\electron-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $trial 'env\builder-cache'
$env:DSH_DESKTOP_UNSIGNED_OUTPUT_DIR = Join-Path $test ('artifacts\i' + (Get-Date -Format 'yyMMddHHmmss'))
if (Test-Path $env:DSH_DESKTOP_UNSIGNED_OUTPUT_DIR) { throw '请选择新的输出目录。' }
Set-Location (Join-Path $trial 's')
pnpm run package:desktop:win:x64:unsigned --dir --check
if ($LASTEXITCODE -ne 0) { throw '预检失败，请查看第一处错误。' }
# 需要 NSIS 安装器时，取消下一行的注释再运行。
# pnpm run package:desktop:win:x64:unsigned
```


根脚本进入 `apps/desktop/scripts/package-target.ts win-x64 --unsigned`。它先以 local 配置构建 workspace，再准备 Runtime、本地包集和 Host 生产依赖，交给 electron-builder 处理 Windows x64、ASAR 与资源，随后执行 `smoke-packaged-runtime.ts` 检查包内 Host 和 Office 能力。中间目录位于构建树的 `apps/desktop/.desktop-build/targets/win-x64`，官方脚本会重建其中的内容；同一工作树的打包任务应串行执行。

## 源码或插件改动怎样进入下一包

- **已有工作树**：先用 `git -C $source status --short` 检查当前修改。对本轮新增的补丁，按清单顺序在工作树执行 `git apply --check`、`git apply`。已应用的补丁可用 `git apply --reverse --check` 核实。本次隐藏主题只改 Workspace 的设置项过滤，继续使用已固定的插件封包。
- **从干净 RC3 准备**：检出固定提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`，核对根锁，按清单逐项应用受控补丁，包括内置插件的二进制差异。按清单复制并校验 `shaco-app.ico` 和 `shaco-app.png`，再准备与根锁匹配的依赖。公开源码快照可能省略品牌二进制和插件归档，完整构建需具备这些输入。详见 [Windows 补丁顺序、资源路径与哈希](../../apps/desktop/patches/README.md)。
- **更新默认插件安装包**：构建并封装最新 UI 或自动化插件，更新 Windows 补丁中的 `resources/default-plugins`、首次安装版本和 SHA-256，再重新打目录包。已经完成首次安装的 Profile 由用户管理后续更新。

## 确认拿到的是新版

运行目录中的 `build-result.json` 应记录 `exitCode: 0`，`official-build.log` 可定位首先失败的阶段。核对目标目录的 EXE 和 `resources/app.asar`，检查 `resources/default-plugins` 中两个归档的版本、哈希及入口文件，并确认 Host 从 Profile 加载插件。界面改动还需打开**该输出路径**的 EXE 查看；并行预览时，使用独立的 Electron、Harness Profile 和测试文档目录。

普通插件目录版的[构建回执](../../../Shaco-Forge-Test/runs/V20-PROFILE-DEFAULT-PLUGINS-01/final/build-result.json)与[随包归档核验](../../../Shaco-Forge-Test/runs/V20-PROFILE-DEFAULT-PLUGINS-01/artifact-check.json)可供复核。上一版调整了命令、引用标签及回复链接配色。[本次构建回执](../../../Shaco-Forge-Test/runs/V20-PIXEL-INLINE-COLORS-01/final/build-result.json)。前一版统一了对话目录及标签样式。[构建回执](../../../Shaco-Forge-Test/runs/V20-PIXEL-CHAT-CATALOGS-01/build-result.json) · [子智能体样例](../../../Shaco-Forge-Test/runs/V20-PIXEL-CHAT-CATALOGS-01/agents.png) · [自动化任务样例](../../../Shaco-Forge-Test/runs/V20-PIXEL-CHAT-CATALOGS-01/automation.png)

前一版隐藏主题入口的可追溯记录见 [实际构建脚本](../../../Shaco-Forge-Test/runs/V20-HIDE-THEME-PACKAGING-DOC-01/build.cjs)、[退出码](../../../Shaco-Forge-Test/runs/V20-HIDE-THEME-PACKAGING-DOC-01/build-result.json) 和 [界面验证](../../../Shaco-Forge-Test/runs/V20-HIDE-THEME-PACKAGING-DOC-01/settings-result.json)。历史 0.1 安装器的结果见 [NSIS 构建记录](../../../Shaco-Forge-Test/runs/V20-S5-SHACO-01-INSTALLER-01/report.md)。
