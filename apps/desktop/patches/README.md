# Windows Desktop Shell 品牌候选

任务 `V20-S1-DESKTOP-SHELL-BRAND-01`，方案 C 首片。固定来源为上游 `dsh-v0.2.2-rc.3`、提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。使用上游清单指定的 `harness-dsh-v0.2.2-rc.3/dsh-38a6a5c.tar.gz`，SHA-256 为 `b1cbb137575ad9151f0339d43879801572a619c5b2513c6b0b04f2c1893971a2`。

| 受控输入 | SHA-256 |
| --- | --- |
| [windows-shell-brand-rc3.patch](windows-shell-brand-rc3.patch) | `a72e9b2b78c0eb1169717e1d71b721cb6f19c541907dbd61d059607274a283e6` |
| [windows/shaco-app.ico](../../../docs/01-product/assets/brand-v1/Shaco-Forge-Logo-V1/windows/shaco-app.ico) | `ac85a5d420e3f46aad62dcaf707604b7e0aac78085606f7322b1697c844dc858` |
| [png/app-512.png](../../../docs/01-product/assets/brand-v1/Shaco-Forge-Logo-V1/png/app-512.png) | `0d899c30e613ace6f9d8f0d883e3502658af2745d7bfc5d636b5a7a89eef69bb` |

## 复放

先核对归档、补丁与资源的 SHA-256，再将归档解包至独立目录。以下命令从 Shaco 产品仓根目录执行，`$Target` 指向已解包的干净 RC3 根目录，使用归档原始 LF。任何检查失败即停止。归档保持只读。

```powershell
$Patch = (Resolve-Path 'apps/desktop/patches/windows-shell-brand-rc3.patch').Path
$Brand = (Resolve-Path 'docs/01-product/assets/brand-v1/Shaco-Forge-Logo-V1').Path
$Resources = Join-Path $Target 'apps/desktop/resources'
$Ico = Join-Path $Resources 'shaco-app.ico'
$Png = Join-Path $Resources 'shaco-app.png'
if ((Test-Path -LiteralPath $Ico) -or (Test-Path -LiteralPath $Png)) { throw 'Expected clean RC3 resources' }

git -C $Target -c core.autocrlf=false apply --check --whitespace=error $Patch
if ($LASTEXITCODE -ne 0) { throw 'RC3 patch check failed' }
git -C $Target -c core.autocrlf=false apply --whitespace=error $Patch
if ($LASTEXITCODE -ne 0) { throw 'RC3 patch apply failed' }

Copy-Item -LiteralPath (Join-Path $Brand 'windows/shaco-app.ico') -Destination $Ico -ErrorAction Stop
Copy-Item -LiteralPath (Join-Path $Brand 'png/app-512.png') -Destination $Png -ErrorAction Stop
git -C $Target -c core.autocrlf=false apply --reverse --check --whitespace=error $Patch
if ($LASTEXITCODE -ne 0) { throw 'RC3 patch reverse check failed' }
```

恢复干净来源时重新从固定归档解包。复放完成后可对照纠偏 Evidence 中的各文件前后哈希。

## 候选行为与待决策项

- Windows 名称和窗口标题使用 Shaco Forge。ICO 用于应用可执行文件、主窗口、欢迎窗口和托盘，512 px PNG 用于 About。托盘和 About 沿用 RC3 本地化入口。
- 已装配候选的数据根为 `%APPDATA%\Shaco Forge`，分别使用 `electron`、`harness`、`agents`。Windows 开发启动器和 Shell 使用源码副本下的 `apps/desktop/.desktop-build/development/shaco-forge`，启动器传入对应 `DSH_HOME`、`DSH_AGENTS_HOME`、`DSH_DESKTOP_USER_DATA_DIR` 与 `--user-data-dir`；Shell 在读取偏好和申请单实例锁前设置 `userData` 和 `sessionData`。Windows 候选有意覆盖这些已有个人路径变量，不迁移或读取原数据。Chromium 早期实际路径和锁仍待 Windows 运行验证。
- 沿用 `DSH_DESKTOP_APP_ID` 配置入口，以同一个值设置 builder App ID、包清单和 Windows AppUserModelID。缺值或使用 `com.deepseek` 命名空间时拒绝。试包 ID 和正式发行 ID 由 Architecture Owner 裁决。
- Windows 候选关闭 `dsh://` 运行时注册和打包声明。内部 `dsh-app:` 仍服务同一 Shell。将来是否启用独立外部协议由 Owner 裁决。
- Windows unsigned 目录候选的预检和 builder 不解析或嵌入强制更新策略（打包设置加载器仍可读取其配置字段），`extraMetadata` 不含 `dshMandatoryUpdatePolicy`，自动更新发布配置为 null；实际打包产物的 manifest 仍须在后续试包门禁检查。正式发行策略和其他平台的既有分支保留。试包 ID 规则由 Owner 限定为 `invalid.<随机十六进制标识>.shacoforge`，具体值待试包任务确定，不构成正式发行身份。
- 原补丁 SHA-256 为 `b4e9cbc1bed0cfd7d23c8d40b67969f3b523ded00b13be3db1a639a51ef1ea3a`，其独立审查 `FAIL` 为历史结论。当前上表 Shell Patch 的 Delta Review 为 `PASS`，已获 Architecture Owner 接受。该 Shell Patch 的 Windows 实际启动、图标显示、任务栏分组、进程共存和目录打包均为 `NOT_TESTED`。

## RC3 Windows unsigned 目录打包适配

Windows 目录候选另叠加 [windows-packaging-rc3.patch](windows-packaging-rc3.patch)，SHA-256 为 `e816a7d91728c515f65103148e08022910418027ecef0f8065b86a06eb8f3878`。它仅让 Smoke 使用 builder 的 Windows 产品名，并补齐其 TypeScript 声明。 [改动文件哈希、复放与测试证据](../../../../Shaco-Forge-Test/runs/V20-S1-RC3-OFFICIAL-PACKAGING-MINIMAL-ADAPT-01/report.md)

在上述 Shell Patch 和品牌资源复放完成后，从 Shaco 产品仓根目录运行以下检查。反向复放先反向应用 Packaging Patch，再反向应用 Shell Patch。

```powershell
$PackagingPatch = (Resolve-Path 'apps/desktop/patches/windows-packaging-rc3.patch').Path
git -C $Target -c core.autocrlf=false apply --check --whitespace=error $PackagingPatch
if ($LASTEXITCODE -ne 0) { throw 'Packaging patch check failed' }
git -C $Target -c core.autocrlf=false apply --whitespace=error $PackagingPatch
if ($LASTEXITCODE -ne 0) { throw 'Packaging patch apply failed' }
git -C $Target -c core.autocrlf=false apply --reverse --check --whitespace=error $PackagingPatch
if ($LASTEXITCODE -ne 0) { throw 'Packaging patch reverse check failed' }
```

官方入口为 `pnpm run package:desktop:win:x64:unsigned --dir`。后续实际执行依 Architecture Owner 对独立试包的授权和宿主、依赖检查。正式装配继续遵循既定 S1 门禁。

## RC3 完整构建兼容候选

首次官方试包的 workspace 编译发现两处品牌适配兼容问题。共享语言模块须允许客户端环境缺少 `process.platform`，打包测试须与 Windows 已批准的产品名及资源配置一致。候选补丁为 [windows-build-compat-rc3.patch](windows-build-compat-rc3.patch)，SHA-256 为 `71026ef776b1ae37e7522be9b2eff8a030687db620b98c04752603dede319c1a`。在固定 RC3 上先应用 Shell Patch 及正式资源，再应用 Packaging Patch，最后以同一 `git apply --check`、`git apply`、`git apply --reverse --check` 顺序应用兼容补丁。回退时先反向应用兼容补丁。 [构建与复放证据](../../../../Shaco-Forge-Test/runs/V20-S1-NORMAL-DESKTOP-PACKAGING-01/report.md)

## RC3 Windows 深路径修正

应用上述补丁后，按顺序叠加以下补丁。反向复放使用相反顺序。

| 补丁 | SHA-256 | 用途 |
| --- | --- | --- |
| [windows-primary-runtime-path-rc3.patch](windows-primary-runtime-path-rc3.patch) | `4a4d841bfb1a0305ab5b6a452277d76dafb7f18ea3dee763099d901202812ea8` | Windows 使用扩展路径核验 Python RECORD 中的文件。所有文件存在性及 Office Smoke 断言保留。 |
| [windows-unsigned-short-output-rc3.patch](windows-unsigned-short-output-rc3.patch) | `2b1af346effe9e315833003464ff07ce07f38e038432496ea2e4477522999de9` | Windows x64 未签名产物可通过 `DSH_DESKTOP_UNSIGNED_OUTPUT_DIR` 指定绝对短目录。Builder 和官方包后 Smoke 共享该解析。 |

在私有环境的 PATH 中加入系统自带的 `System32\WindowsPowerShell\v1.0`。构建方指定全新、任务专属的短输出目录，避免输出清理影响已有产物。 [重跑和复放记录](../../../../Shaco-Forge-Test/runs/V20-S1-DESKTOP-PACKAGING-RETRY-01/report.md)

## Shaco Forge 新建 Profile 默认品牌

现有补丁叠加完毕后应用 [windows-shaco-profile-brand-default-rc3.patch](windows-shaco-profile-brand-default-rc3.patch)，SHA-256 为 `c9ade413a5cc58643cccdc1ba866e5d005e4598112a451bb14f884dccf831fb1`。该补丁通过原生 Profile 初始化为新建 Windows Shaco Forge Profile 写入 `brandName: Shaco Forge`，并保留已有 Profile 配置以及原生 bundle 启停。反向复放时先移除此补丁。 [来源、复放和定向测试](../../../../Shaco-Forge-Test/runs/V20-S1-SHACO-PROFILE-BRAND-DEFAULT-01/report.md)

## Windows Shaco Forge 启动进入 Workspace

在 Profile 品牌默认值补丁之后应用 [windows-shaco-auto-enter-workspace-rc3.patch](windows-shaco-auto-enter-workspace-rc3.patch)，SHA-256 为 `ee66536875a5bec1aac2d2318aa993f6028476cb87a1f038750fe6a774f4df09`。Windows Shaco Shell 在 Host 就绪并应用启动偏好后直接进入 Workspace，账号和 Provider 操作继续走原有入口。成组回退时先反向应用 Workspace 补丁，再反向应用品牌默认值补丁。 [来源、复放和定向测试](../../../../Shaco-Forge-Test/runs/V20-S2-AUTO-ENTER-WORKSPACE-01/report.md)

## Windows 内置品牌与首帧

在上述补丁全部叠加后应用 [windows-shaco-builtin-brand-rc3.patch](windows-shaco-builtin-brand-rc3.patch)，SHA-256 为 `3bf2518406ab826cee2d542cb60ead2773ac2977307019a9053ad0cbb22b9688`。此补丁含原始 0.3.4 tgz 的二进制差异，使用 Git apply 复放。品牌进入 Windows 的原生 Runtime package-set、Profile 分层与 Host 管理保护。Workspace 经品牌就绪验证后显示。成组回退时，先反向应用此补丁。 [原生构建、复放和实测](../../../../Shaco-Forge-Test/runs/V20-S2-BUILTIN-BRAND-INTEGRATION-01/report.md)

## Windows Workspace 账号入口

在内置品牌补丁之后应用 [windows-shaco-account-ui-removal-rc3.patch](windows-shaco-account-ui-removal-rc3.patch)，SHA-256 为 `9752403b1600e779748b1e3a0f94618bf9a97b1b1a7d5d974729dd6c39309e60`。Windows Workspace 隐藏账号操作、账户余额、购买和用途引导，使用原有额度警告并提供中性凭据提示。原生窗口在账号退出或过期后保留工作区。设置、模型配置和 Host 认证继续使用原有机制。沿用 `git apply --check`、`git apply` 和 `git apply --reverse --check`，成组回退时先移除此补丁。 [定向测试与复放](../../../../Shaco-Forge-Test/runs/V20-S2-ACCOUNT-UI-REMOVAL-01/report.md)

随后应用 [windows-shaco-settings-launcher-rc3.patch](windows-shaco-settings-launcher-rc3.patch)，SHA-256 为 `46023f71fcb1a6c5dc13991a7c447f7532e7f7be4a92e2df694d873774ea5fc8`。Windows Workspace 左下角使用齿轮「设置」直接打开原设置面板，省略原「更多」菜单及意见反馈。侧栏收起时使用齿轮，保留「设置」的可访问名称。成组回退时，先反向应用此补丁，再回退账号入口补丁。 [定向测试](../../../../Shaco-Forge-Test/runs/V20-S2-SETTINGS-LAUNCHER-01/tests.log) · [正反复放](../../../../Shaco-Forge-Test/runs/V20-S2-SETTINGS-LAUNCHER-01/replay.log)

## Windows 内置轻像素风

最后应用 [windows-shaco-builtin-pixel-ui-rc3.patch](windows-shaco-builtin-pixel-ui-rc3.patch)，SHA-256 为 `89f5c27bd6c5b89448c3c682c4ecbaa86ccbb89f7f8a0a0d58aab3ccddddc3bc`。补丁带有固定的 0.1.8 轻像素风归档，SHA-256 为 `ef765c426ebd3c939144acb0354a021bb380d60e00508475156dbde65a2511da`。Windows 打包链从此选择新的内置身份，沿用插件列表隐藏和管理保护，并在首次显示前检查新的品牌和主题状态。浅色下无主题偏好时默认启用像素风。成组回退时先反向应用此补丁。 [正反复放](../../../../Shaco-Forge-Test/runs/V20-S2-PIXEL-DEFAULT-INTEGRATION-01/replay.log)

随后应用 [windows-shaco-workspace-settings-trim-rc3.patch](windows-shaco-workspace-settings-trim-rc3.patch)，SHA-256 为 `98d0f7e63d03ab55616f558775c137c63217d419a8ae2df6441cbde9071a174e`。该补丁在 Windows Workspace 隐藏指定通用设置行、内置插件与 Agent 预设导航，以及侧栏全局导航的「更多」。Session Log 上传在无显式配置时由 Host 默认关闭。成组回退时先反向应用此补丁。 [定向测试](../../../../Shaco-Forge-Test/runs/V20-S2-WORKSPACE-SETTINGS-TRIM-01/tests-final.log) · [正反复放](../../../../Shaco-Forge-Test/runs/V20-S2-WORKSPACE-SETTINGS-TRIM-01/replay.log)

随后应用 [windows-shaco-default-workspace-powershell-rc3.patch](windows-shaco-default-workspace-powershell-rc3.patch)，SHA-256 为 `5809554b4f786767127e70c3ec7fe3e7bc915a8a99e0e87e828b09cc487e15cb`。Windows 默认工作区通过系统目录的绝对路径执行 PowerShell 查询「文档」，保留目录查询或创建失败时的提示。成组回退时先反向应用此补丁。 [原生只读探针](../../../../Shaco-Forge-Test/runs/V20-S2-DEFAULT-WORKSPACE-POWERSHELL-01/native-probe.json) · [正反复放](../../../../Shaco-Forge-Test/runs/V20-S2-DEFAULT-WORKSPACE-POWERSHELL-01/replay.log)

随后应用 [windows-shaco-assistant-identity-rc3.patch](windows-shaco-assistant-identity-rc3.patch)，SHA-256 为 `d6fb5e0b78e50af99f1a1d08d55831fcf2998fc90cf86dd25aa929591c1db17a`。Windows Shaco Desktop 通过装配层配置独立助手身份、桌面上下文和 Creator 的产品称呼，新默认工作区使用「文档」下的 `Shaco Forge/default-workspace`。已注册工作区保留原目录。成组回退时先反向应用此补丁。 [离线模型请求与定向测试](../../../../Shaco-Forge-Test/runs/V20-S2-SHACO-ASSISTANT-IDENTITY-01/tests.log) · [正反复放](../../../../Shaco-Forge-Test/runs/V20-S2-SHACO-ASSISTANT-IDENTITY-01/replay.log)

随后应用 [windows-shaco-unsigned-installer-rc3.patch](windows-shaco-unsigned-installer-rc3.patch)，SHA-256 为 `b55e107f584911e0583e2ea5e46ae0edf0375d787998c222c6524fb79a740690`。不带 `--dir` 的官方 Windows unsigned 命令生成当前用户 NSIS 候选，使用 Shaco 品牌资产。卸载脚本保留 Shaco AppData，真实安装与卸载行为由 VM 验收。带 `--dir` 的命令仍可用于目录构建。成组回退时先反向应用此补丁。 [完整补丁栈复放](../../../../Shaco-Forge-Test/runs/V20-S4-WINDOWS-INSTALLER-CANDIDATE-01/source-replay.log)

随后应用 [windows-shaco-formal-identity-rc3.patch](windows-shaco-formal-identity-rc3.patch)，SHA-256 为 `ac6fc2a552380afee00fa35b2eb6d7ebbb64aa0a650500f17bf2735bcd777e8a`。Windows 无凭据示例选择 `com.shacoforge.desktop` 时，发行名和 About 显示版本使用 `0.1`，Windows 及应用技术版本使用 `0.1.0`，内部 Runtime 继续按 RC3 核验。现有试验 App ID 保留原有版本。成组回退先反向应用本补丁。旧 `2.0.0` 差异留作历史证据。 [正反复放](../../../../Shaco-Forge-Test/runs/V20-S5-SHACO-01-INSTALLER-01/replay.log)

随后应用 [windows-shaco-chat-running-indicator-rc3.patch](windows-shaco-chat-running-indicator-rc3.patch)。Windows Shaco Workspace 的对话运行状态使用三格轮流点亮，显示「正在处理...」和已用时。断线时暂停计时与动画，减少动态效果时显示静态三格。成组回退时先反向应用此补丁。 SHA-256 为 `37ddca45728cae81ec29c61b82c7e483f6dde6120f00e838709b801e69fd4b1e`。

随后应用 [windows-shaco-home-hero-rc3.patch](windows-shaco-home-hero-rc3.patch)。Windows 首页标题改为「从想法，到成果」，省略预览版标签。内置轻像素插件更新至 0.1.9，默认在可见首页循环播放十秒像素 S 动画，减少动态效果时显示静态标志。补丁 SHA-256 为 `4979b01c94c4089d85e6a612e00303a20f2e695559999f4ad9a2c31636600fca`，封包 SHA-256 为 `120ab918a208e7bbdce665849fc5bc2a3463053c6315da587ed3f7c731e00921`。成组回退时先反向应用此补丁。

随后应用 [windows-shaco-home-conveyor-rc3.patch](windows-shaco-home-conveyor-rc3.patch)。新对话页内置轻像素插件 0.1.10，显示「从想法，到成果」和 13 秒纸坯加工流水线。开启减少动态效果时显示工位静帧。补丁 SHA-256 为 `5f3fd69b8b8fde2c90304cc51dfca764c35487aafa444e2122e5d88eb8744af4`，封包 SHA-256 为 `4dccb692b8a4846602a2fb5289b6d7255afd2d8981ff19b1b68289ff105e0b3f`。

随后应用 [windows-shaco-caption-divider-rc3.patch](windows-shaco-caption-divider-rc3.patch)。轻像素插件 0.1.11 将标题栏分隔线绘制在 Windows 原生窗口按钮下方，贯穿工作区全宽。补丁 SHA-256 为 `a37c584cb0d173761458305c018e4c4adf6ccf295dbf9d2145b8675f57093bd7`。

随后应用 [windows-shaco-pixel-settings-rc3.patch](windows-shaco-pixel-settings-rc3.patch)。Windows 设置使用轻像素插件 0.1.12 的面板、导航和提供商卡片样式。主题行放在字号后，沿用原生浅色、深色、跟随系统按钮及持久化设置。补丁 SHA-256 为 `baa152cfff7c2450f4c86c42e08a759b233929a80e06c9db162cc5aff0db3dca`。

随后应用 [windows-shaco-single-pixel-theme-rc3.patch](windows-shaco-single-pixel-theme-rc3.patch)。Windows 通用设置中，内置插件 0.1.13 提供唯一的「轻像素风」主题卡片，点击启用像素风并选择浅色基底。补丁 SHA-256 为 `8a5748221b81c6d413b4697cc328a374d7e731317c911c3f03326b077c69324a`。

随后应用 [windows-shaco-hide-theme-settings-rc3.patch](windows-shaco-hide-theme-settings-rc3.patch)。Windows 通用设置隐藏原生外观、内置像素主题卡片及旧版插件入口。沿用已有主题偏好和内置插件。补丁 SHA-256 为 `2e3b9bb1c5264a05367c9f6b9964a3d17c2c62f3111aef0f054e1d27e7726448`。

随后应用 [windows-shaco-chat-catalogs-rc3.patch](windows-shaco-chat-catalogs-rc3.patch)。内置轻像素插件 0.1.14 统一子智能体目录与自动化任务目录的按钮、弹层和行样式，并将会话标签选中态调整为深炭灰字和暗橙红下划线。补丁 SHA-256 为 `31f891a0b5874563f62a82285da2b510eacfabf2bf61cdd9f5b8b52bd54c262b`。

随后应用 [windows-shaco-visible-bundles-rc3.patch](windows-shaco-visible-bundles-rc3.patch)。Windows 目录版内置轻像素 UI 0.1.14 和自动化任务 0.4.0，两个插件在侧栏插件管理页和设置的内置插件清单中可见。现有和新建的 Desktop Profile 首次使用此版本时自动启用自动化任务，之后沿用用户的选择。补丁 SHA-256 为 `88363641d1712f5bc5c5f3d4d3da59f96e94ff5b840bbff75b82a617213f792f`。

随后应用 [windows-shaco-inline-colors-rc3.patch](windows-shaco-inline-colors-rc3.patch)。轻像素 UI 0.1.15 将输入框命令与引用标签设为暗橙红，悬停使用暖色底，助手 Markdown 回复链接使用棕色。补丁 SHA-256 为 `5801dd6104d1210a3f06b07e4767236a862c7d4de8b5602a728012874cd9d8d1`。

随后应用 [windows-shaco-profile-default-plugins-rc3.patch](windows-shaco-profile-default-plugins-rc3.patch)。Windows 随包提供轻像素 UI 0.1.16 和自动化任务 0.5.7，首次离线安装为普通 Profile 插件。用户可启停、卸载或换装本地版本；重启保留选择。补丁 SHA-256 为 `bb8d8dfe22219c87eb78ad9d4719732b79c090edd2ae6c952b1400de15bc5996`。

随后应用 [windows-shaco-schedule-zh-rc3.patch](windows-shaco-schedule-zh-rc3.patch)。RC3 调度功能的中文名称为「定时任务」，覆盖侧栏、任务列表、创建与会话调度提示；Shaco 多步骤计划沿用「自动化任务」。文案随 Desktop 前端构建交付，轻像素插件独立提供配色。补丁 SHA-256 为 `fb65f4f1b4d278f7b889ce24268ba443e8e87d54ed3089f116b382a811052e74`。

最后应用 [windows-shaco-retire-braun-rc3.patch](windows-shaco-retire-braun-rc3.patch)。它将随包归档更新为轻像素 0.1.21 与自动化 0.5.9，并在 Desktop Profile 锁内清理旧 Braun 的依赖及选择。历史前置补丁继续原样复放。补丁 SHA-256 为 `5f583474607f9e2817fc156d5f488a99f246c31c8d6f6ef9de7896894ed47dd8`。[复放与离线安装验证](../../../../Shaco-Forge-Test/runs/V22-UI-THEME-DECOUPLING-01/assembly.json)

随后应用 [windows-shaco-prompt-context-rc3.patch](windows-shaco-prompt-context-rc3.patch)。原生 PowerShell、Bash、Jobs、Goal 与 Workflow 说明按本步准入工具生成；文件链接指引保持常驻，present 指引按需加入。完整空技能目录用简短通知撤销旧目录。补丁 SHA-256 为 `adb78e82d1d5a881a505e36ceecdd0d781798aab77a9eee0aab225af9c2beac8`。

随后应用 [windows-shacoforge-builtin-plugin-policy-rc3.patch](windows-shacoforge-builtin-plugin-policy-rc3.patch)。Windows 产品显示名为 ShacoForge，沿用原 App ID 和数据目录。S-Pixel 0.1.27 通过安装级 Runtime 装配，默认启用，在普通管理列表隐藏并拒绝停用或卸载。S-Auto 0.5.9 与 S-Group 0.6.1 通过现有 Profile 首装回执离线安装和启用。既有 Profile 保留插件选择和独立安装的 S-Codex。补丁 SHA-256 为 `624049bcf86c7d5040921f0f734d2088b0673f20d2e36cadf17b64921c857469`。

最后应用 [windows-shacoforge-release-0.1-plugins-rc3.patch](windows-shacoforge-release-0.1-plugins-rc3.patch)。0.1 安装包将 S-Auto 首装归档更新为 0.5.14，继续使用相同的 Profile 首装回执。补丁 SHA-256 为 `f11e0826ae87103f64e0f80bef22316a24af64bf51796a79059d5fe70cf563dc`，S-Auto 归档 SHA-256 为 `0befa1a7f7e8e1a72de644f1774606ea1ceafc9fc3f201e92e8690ef3b5617ba`。
