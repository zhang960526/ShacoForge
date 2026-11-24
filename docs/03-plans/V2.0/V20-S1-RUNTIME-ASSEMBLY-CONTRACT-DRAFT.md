# V20-S1 Runtime Assembly Contract 草案

```ini
STATUS = DRAFT / PENDING_OWNER_ACCEPTANCE
DISCOVERY_TASK = V20-S1-01-ASSEMBLY-DISCOVERY
IMPLEMENTATION_AUTHORIZED = NO
RUNTIME_BUILD_AUTHORIZED = NO
```

## 范围与产物

待 Owner 单独批准的 S1 目标为 Windows x64 上一个可独立冷启动的 Shaco Desktop 目录候选，装载冻结 RC3 的原生 Workspace，加载本地 Shaco Bundle，并验证隔离、启动、退出和依赖闭包。本草案只提请审查方案与门禁。签名、安装器、更新发布、默认接管外部协议、V2.1 Controller、V2.2 多 Agent 业务、DeepSeek 登录与模型调用均不在首切片。路线图将真实 Provider 配置与回复放在 V20-S3，需要另行批准凭据与模型。S1 使用无账号冷启动和本机无模型的确定性验证。S1 Closure 归 Owner 裁决。

## 固定身份与模块所有权

- **Harness** 使用 `dsh-v0.2.2-rc.3`，Commit `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`，归档 SHA-256 `b1cbb137575ad9151f0339d43879801572a619c5b2513c6b0b04f2c1893971a2`。保持 base/web profile、Workspace、Host 启停、资源解析、原生 Remote 授权、网络认证和现有 preload/IPC 行为。应用默认依赖来源为固定归档与显式锁定的包及工具工件。
- **Shell** 以 RC3 Desktop 为基座，采用可审查的最小 Shell 适配和包装配置。负责 Shaco 名称、Windows App ID、图标/托盘、文案、标题、路径设定及外部协议决策。保留官方启动链、窗口所有权检查、进程管理、Host 认证、资源完整性与 Windows ASAR 校验。
- **Bundle** 独立命名和版本标识。以 `dsh.bundle.patch` 声明增量，在 `dsh.profile.bundles` 中置于官方 base/web 之后。优先通过受支持的 profile 本地包及其确切依赖安装并离线装载。第一份 Bundle 只提供一个可辨识界面贡献和可观察的装载身份，使用包导出 `./client`、`dsh.client` 与 `ctx.slots`。需要 Host 服务时用 Cordis `Service`、`inject` 和生命周期，跨端需要时才声明 Typert Remote 及资源授权。S1 首切片没有新增 Shell IPC 或 Remote 的需求。

## RC3 装载与安全依据

路径均相对归档根。Electron 指向 `apps/desktop/package.json:11` 的 `lib/main.js`，对应 `apps/desktop/src/main.ts` 的 `main` / `app.whenReady`。其 `runtimeResources` 选定内置 `dsh` 与配套工具，`DesktopProjectManager.applyRelease` 校验 Runtime 描述符并准备 profile。 `DesktopBackendController` 管理启动、取消和清理。 `DesktopHostProcess.start` 用打包 Electron 可执行文件的 Node 模式启动 `@deepseek-ai/dsh-desktop-host/lib/index.js`，以私有 Node IPC 传递 ready、错误和停机回执。 `apps/desktop-host/src/index.ts:19–46,127–136` 从独立项目目录加载 desktop profile，通过 `runProfile` 在 127.0.0.1 随机端口启动，向主进程返回认证 URL 与 index injections。关闭时沿原生会话停机并要求子进程退出（`host-process.ts:344–369`）。

`main.ts:797–826` 让 `dsh-app://shell` 读 Shell 文档，`dsh-app://app` 从嵌入的 `@deepseek-ai/dsh-web-frontend/dist` 读 Workspace 静态文件，并经 Host 代理处理其他应用请求。 `apps/web/src/main.ts:17–37` 以 `AppWebEntry` 装载 UI，在 preload boot 返回后应用 injections 并建立 stream 地址。 `apps/desktop/src/web-document.ts:43–49,73–114` 由主进程兑换 Host cookie、重写代理请求并过滤响应凭据。 `main.ts:264–376,508–514,845–865` 保持 sandbox、contextIsolation、关闭 nodeIntegration、导航策略和按 handler 适用的 sender/origin/WebContents/mainFrame 检查。保留 WS 的绑定窗口、当前 Host 地址与 origin 验证。保留 `packages/client/connection/src/rpc-host.ts:122–155` 的 Host/Origin + Peer admission，以及 `packages/api/gateway/src/index.ts:805–828` 的资源和 principal 授权。Bundle 不得持有 cookie、launch URL 或任意 Electron 通道。原生 owner Peer 和本地扩展都须按受信代码管理。

`packages/boot/app-boot/src/profile.ts:640–712` 先从安装锚点找官方包，再找 profile 包，逐层检查平台与版本兼容性，随后读取用户 patch。 `docs/subsystems/client-modules.md:92–106` 和 `ClientModuleRegistry` 以活跃 Loader 项和 `dsh.client` 生成静态资源与引导图；`docs/subsystems/slots.md:19–54,223–226` 给出 Slot 声明与贡献契约。 `docs/cordis-tutorial/03-services.md:7–74` 和 `docs/cookbook/adding-a-remote-api.md:7–149` 给出 Host 服务和 Remote 注册范式。 `packages/experimental/terminal-bundle/package.json` 与同目录 `cordis.patch.yml` 提供成熟的 bundle 结构参考。

## 品牌与公开接口缺口

- **Workspace UI** 可用公开 Slot。 `packages/client/ui-sidebar/src/client/index.ts:88–100` 声明 `sidebar.brand.mark` 与 `sidebar.brand.name` 为 single。 `packages/client/ui-brand-official/src/client/index.ts:16–26` 在 official profile 占用这两个槽，所有 profile 都加入 home whale frame。候选先用官方 unsigned 本地 build profile，验证两槽空闲；若需去掉 whale，通过 Bundle 的组合层明确停用 `packages/bundle/web-app/cordis.patch.yml:362–363` 的官方品牌行，验证无重复占槽或无意移除别的能力。Slot 是否就绪必须以 RC3 Runtime 回执验证。
- **App ID、名称、图标与标题**。 `apps/desktop/scripts/desktop-release-environment.mjs:63–69` 提供 `DSH_DESKTOP_APP_ID`，Windows 打包有文件所有的配置。 `electron-builder-config.mjs:110–126,142–165` 固定了 productName、artifactName、协议与图标。 `main.ts:1158–1170` 固定 About 名称并依赖 Electron app.name 的默认数据路径，`locale.ts` 含固定品牌文案。候选以 Shell 适配负责这些入口与 Windows AppUserModelID 核验。Workspace 文档标题由 `apps/web/vite.config.ts:15–30` 读取 `DSH_CLIENT_TITLE`，但标准 local profile 的 `scripts/client-build-environment.ts:190–230` 会重建并收敛变量，直接从外层传入不能视为有效。优先评估只在已验证的应用窗口设置原生标题，若要求 HTML 标题一致，考虑把产品标题显式传到受控的 Web 打包配置并复核输出。迎宾与 About 文案由 Shell 单独适配。
- **两种协议分别处理**。保留内部 `dsh-app:`，它参与代理、WS、preload 和 sender 边界。外部 OS 协议 `dsh:` 由 builder 以及 `main.ts:1488–1491` 注册和处理；首切片关闭其外部注册与对应发行元数据。若后续需要 Shaco 专属外部协议，需同步处理 Shell 入口及 Windows 注册/回退验证。不能借重命名扩大 IPC 或外部链接权限。
- **可行性判定**。Bundle 与界面贡献存在公开接口。完整 Shell 品牌和数据身份不能只靠 Bundle。已定位的缺口均有 Shell、构建或 profile 侧候选，当前证据无必须改 Harness Core 的项目；若真实运行推翻候选，记录失败调用点、替代方案和风险，提交 Owner 裁决。

## 实施顺序、写入与工具链

1. 先审批工具链与身份探针。 RC3 根 `package.json:7–9` 要求 Node >=24.9.0、pnpm@11.28.5。实测默认 Node 22.19.0、pnpm 11.7.0；Codex 附带 Node 24.22.1 x64 可启动，仅为候选。优先固定经来源和 SHA-256 核验的 Windows x64 便携 Node 与 pnpm 11.28.5 包，进程级 PATH 只优先指向任务工具目录，明确 pnpm CLI 和 Node 路径，记录 execPath、架构、版本、SHA、PATH 首项、Git 与原生构建工具。可评估 Corepack 0.34.0，前提是单独指定任务缓存并验证实际分派。包下载/安装须另行批准，全局工具与用户缓存保持隔离。
2. 解决 archive → Git provenance。 `apps/desktop/scripts/package-target.ts:364–373` 无条件执行 `readDesktopBuildCommit`，后者运行真实 `git rev-parse HEAD` 和 `git status`，预先设置环境变量不绕过该步骤。优先由 Owner 另行授权获得可验证的相同提交 Git 来源，在 task 工作区核对 HEAD 和与归档的来源关系，Shell overlay 的 dirty/diff 单独记录。若只能使用归档，提请评审只在包装层显式接受并记录 archive digest、declared upstream commit、Shell diff 三元身份；不得把人工合成提交或产品仓 HEAD 冒称 RC3。Windows unsigned 仍执行文件所有的包配置与 policy 校验（`desktop-package-environment.mjs:60–101,120–128`）。先确定最小无凭据配置与政策端点隔离方案，禁止继承官方生产端点。当前 PATH 未找到 cl，常规路径无 vswhere。官方包装入口对 Windows 一律运行包含 VS C++ 探测的 `requireDesktopToolchain`，在 `--dir` 模式也会进入；只有实际需要时才评审将 installer 专用探测与 native build 探测分开，或另行准备批准的工具链。当前不能假定打包可通过。
3. Owner 批准后仅在 `TEST_ROOT/runs/<implementation-task>/` 下按 `toolchain/`、`source/`、`cache/`、`profile/`、`evidence/` 等经批准路径写入。独立定位 pnpm store、Electron cache、TEMP/TMP、npm/pnpm/Corepack home/config、`DSH_DESKTOP_PACKAGE_CACHE_DIR`、`DSH_HOME`、`DSH_AGENTS_HOME` 和 Electron userData/sessionData/logs。Electron 数据路径需在读取 locale/cache、设置 logs 和单实例锁之前建立，测得有效路径后验证。workspace 仅使用任务 Fixture，Host 环境不继承旧凭据、旧 POC/V1.2 根、默认 .dsh 或用户 patch。归档的 13 个符号链接先检验目标在白名单内及 Windows 表现。未来正式源码目录由实施授权确定；当前正式写入仅为本草案与候选索引。
4. 经容量与独立审查门禁后，在批准的单份冷缓存工作区按固定根锁安装 workspace，执行官方 Windows unsigned directory 的等价路径。候选命令形态为由已验证的 pnpm 入口运行 `package-target.ts win-x64 --unsigned --dir`，须先通过步骤 2。脚本先做 root local build，生成 Desktop lib/Web dist，再并行 pack workspace/Host/vendor/native 和 prepare-runtime，继而 prepare-packages、prepare-dsh、electron-builder `--dir --publish never`，见 `package-target.ts:267–288,481–525`。官方脚本含清除生成目录的步骤，执行前将所有目标解析到新建任务目录，历史资产路径不可入场。
5. `desktop-build-paths.mjs:45–66` 的 target 树内有 Electron 展开、packed tar、package-set、dsh-pnpm、dsh、runtime 和 artifacts，外置 cache 为 downloads/pnpm-store。 `prepare-dsh.ts:119–180` 生成独立子锁，再 prod frozen install、实体化模块、生成清单和校验。 `electron-builder-config.mjs:142–218` 将 dsh 与 node_modules 放入 app.asar，原生/Office 执行内容按规则在 app.asar.unpacked，支持包落在 resources/runtime（primary-runtime、bin、CLI 等）。校验 `verifyDesktopRuntime`、Win ASAR unpack 与 `smoke-packaged-runtime.ts`，并核对 Shaco Bundle 实际 resolve 路径和版本。构建时 Node 与 Host 的 Electron 内置 Node/ABI 分开记录。最终文件闭包、native 模块与任务工具隔离仍待实测。

## 容量预算候选

归档目录元数据实测普通文件 21,053 个、150,113,055 逻辑字节，按每文件假定 4 KiB 向上取整的规划值 204,627,968 B，另有目录及链接。压缩输入 42,861,495 B 已存在。依赖和最终包体未测。以下额度是拟申请的上限，单位 GiB，不是预测体积。

| 资产 | 初始上限 | 依据与测量 |
| --- | ---: | --- |
| 源工作副本 | 1 | 已测归档普通成员字节；展开后单独测逻辑与分配量 |
| Node/pnpm、pnpm Store 与 workspace node_modules | 8 | 未知；固定身份后一次冷缓存安装，统计共享数据与链接归属；安装若触发下载，计入探针总额度与缓存分项 |
| Electron 下载、解包及下载缓存 | 3 | 未知；计量目标 zip、解包及 builder/cache 共存 |
| 编译、package-set、dsh-pnpm 和 Runtime 暂存 | 5 | 目录可由源码确定，尺寸未知；阶段边界记录重叠峰值 |
| 单一完整可变 Windows x64 应用目录 | 5 | 未知；保留唯一可运行候选，逐阶段核对副本数 |
| Profile、State、日志 | 1 | 未知；任务专属根和测试窗口内增长 |
| 必需 Evidence | 1 | 只保留身份、校验、测量、简化日志和验收回执 |

合计候选上限 24 GiB（25,769,803,776 B）。下一步最小探针为一次经过批准的工具链/路径核验与固定锁冷缓存安装，到 install 结束即停，不执行打包；此探针总额度 9 GiB，先测来源树、工具、store 与 node_modules。确认消费者、链接归属和后续共存窗口后，再申请单次 Runtime build。完整候选装配软停线 18 GiB，留至少 12 GiB 可用空间。达到分项上限、软停线、剩余空间底线、路径逃逸、监测丢失或出现第二个独立可运行 Runtime 时，停止进新阶段并停受控写入，保留证据。只有能证明 task 全部写入计入配额、含孤立子进程且限制能生效时，24 GiB 才可称硬上限；单靠轮询只提供观测，超限前的余量和大步骤启动门禁须另行验证。若官方暂存可独立运行并与最终候选并存，先裁定不重叠的生产方式或取得 Owner 单独授权。

## 验收与 Evidence 门禁候选

- 装配录入来源与工具摘要、root/private lock hash、Shell 变更清单、Bundle 包版本、Runtime 描述符与产物校验、构建过程退出码与资产用量。测试机去除源码、全局 Node/pnpm、旧运行目录和网络下载依赖后，从唯一目录候选启动。
- 使用新 Electron profile 和新 Harness home 冷启，记录正确的应用身份、工作区、Host PID/进程树、绑定与 ready、可重复退出及残留检查。用无 DeepSeek 账号的真实 UI welcome Skip 进入 Workspace，确认 Shaco Slot 与原生 Workspace；实际调用模型属于另行授权。
- 负向检查未认证的 Host 请求、错误 origin、非拥有 frame 的受保护 IPC 和外部导航均按原生规则拒绝。停机等待 Host 生命周期结束，重启后任务数据隔离和安全规则仍成立。Host 启动失败时保留去敏诊断，并验证原生重试/恢复不遗留子进程。没有启用官方更新/发布或接管官方 OS 协议。
- Evidence 只记录去敏回执，禁止持久化启动 URL、cookie、token、凭据与私人数据。任务材料先记为 E，待独立审查、Owner 接受及 ACL/恢复验证后再决定 D 级归档。标明消费者、保留或清理候选，不从测试成功推导清理授权。

尚待 Owner 裁决：Git provenance 的输入路径，Windows unsigned 配置、VS C++ 探测与网络限制，候选工具来源与原生 ABI，Shell 标题和应用身份策略，Bundle 注入和离线包解析，单 Runtime 峰值与配额验证。首个建议授权切片只做工具链、Git 身份与冷缓存安装探针。冷启动、实际闭包和安全检查均待单独的 Runtime 实施授权。
