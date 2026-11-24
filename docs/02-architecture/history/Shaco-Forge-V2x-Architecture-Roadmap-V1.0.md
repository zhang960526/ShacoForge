# Shaco Forge V2.x 总体架构与版本路线设计 V1.0

> **文档性质**：Architecture Owner 交接设计稿；产品方向与版本拆分已确定，具体模块接口及实施细节须在对应版本验证后冻结。  
> **编写日期**：2026-11-17  
> **适用范围**：V2.0、V2.1、V2.2 及后续沿用同一第二代工程的版本  
> **状态**：供 Architecture Owner 正式确认与新开发对话接管；非代码实施授权、非产品验收报告。

## 1. 总体决定

**保留 Shaco Forge 产品身份，采用第二代 V2.x 工程。** 以官方 DeepSeek Harness 为通用运行时，保留其经过验证和用户认可的 Workspace、聊天、Session、插件及 Agent 基础能力；在其上建立 **Shaco Desktop Shell + Shaco Bundle + Shaco 业务控制层**。仅在经证据证明的必要位置定制 Desktop 外壳，不默认 Fork 或重写 Harness Core。

产品按独立版本交付与验收，不一次性捆绑全部功能：

| 版本 | 唯一主目标 | 明确不提前做 |
|---|---|---|
| **V2.0** | 自有品牌与 UI、无强制 DeepSeek 账号登录、普通聊天和模型配置、插件基础架构、独立工程与 Windows 发行 | 正式自动化执行控制器；多 Agent 业务协作 |
| **V2.1** | 计划驱动的自动化 Agent：生成、编辑、执行、暂停、继续、未来步骤安全修订、验收与恢复 | 通用多 Agent 团队编排产品 |
| **V2.2** | 按计划驱动的多 Agent 协作：角色/模型、任务调度、独立上下文、审计、纠偏、回收与恢复 | 不改变 V2.1 的安全与授权边界 |

V2.0、V2.1、V2.2 **共用一个产品工程、一个 QA 仓库、一个上游资产中心**；版本身份由 Git SHA、Tag、Release Manifest 表达，不复制版本目录。

## 2. 已验证事实与待验证事项（2026-11-17 基线）

### 2.1 已有依据

- **G1 PASS**：原样 `dsh-v0.2.2-rc.3` Desktop 可以安装并加载本地 Shaco Bundle。
- **G2 PASS**：Shaco React 计划页可通过官方 Remote 访问 Host，持久化五步计划，并验证陈旧版本请求拒绝与重启后状态读回。
- **B0 Desktop Shell LIMITED CLOSED**：隔离 Windows 开发态原型已验证无账号/无 API Key 进入工作区、侧栏品牌、Windows 原生窗口标题与图标、Bundle 自动加载、默认计划页、会话与草稿、匿名 Host/Remote 401、基本进程隔离和失败恢复。启动竞态 P1 已纠偏并通过独立 Reviewer 复审。Owner Closure 的原始独审文件/签名未取得，归档如实标记 `REPORTED / UNKNOWN`。
- **GATE-01~03**：B0 归档、V2.x 三根目录与双 Git、RC3 固定上游来源登记已具备开发准入依据；网页版只读 MCP 已核对结构、Git 工作树状态和 Manifest。归档本体的大文件 SHA-256 复算与完整解包检查由本地 Codex 报告，Owner 未另行全量重算。

### 2.2 尚不能声称完成

- **G3 BLOCKED**：原生 Developer/Reviewer 子 Agent 已取得 Session、Activation 和初始消息身份，但首次工具准入未形成有效回执，根因尚未闭合。
- **G4–G7 NOT TESTED**：自动化双 Revision、安全暂停继续、独立 Review、崩溃 `UNKNOWN/HOLD` 与插件重载安全未通过真实闭环。
- **V2.0 待验证**：脱离旧 POC Runtime 的独立装配与冷启动；无 DeepSeek 账号的实际 Provider 配置/回复；正式 Windows 安装、协议、图标、更新、签名、回滚及数据隔离。
- B0 样本增量目录大小 **68.92 MiB 不能作为 V2.0 最终包体积**；冷启动时间、内存和分发体积尚无可比较的正式测量。

**决策规则**：`VERIFIED` 只用于直接核验的事实，`REPORTED` 用于有报告但未直接复核的结论，证据不足为 `UNKNOWN`；不把设计、演示或模型声明当作正式完成。

## 3. 目标分层与模块所有权

```text
Shaco Forge V2.x Desktop Shell
  ├─ Shaco 品牌 / 无强制账号启动 / 原生窗口、托盘与安装更新
  ▼
官方 Harness Workspace UI（最大化复用）
  ├─ 聊天 / 会话 / 工作区 / 模型设置 / 侧栏 / 通用交互
  ▼  Slots + Client Module + Remote
Shaco Bundle（自有业务模块，可按实现需要拆分）
  ├─ V2.0：品牌组件、示例面板、轻量工具/图表扩展能力
  ├─ V2.1：Automation UI + Plan Controller + Control Store
  └─ V2.2：Agent Team / Orchestration UI + 调度策略
  ▼
官方 Harness Host / Runtime
  ├─ Provider 与凭据服务 / Session / Agent / Tools
  └─ SubagentManager / 插件生命周期 / 原生安全接口
```

### 3.1 Desktop Shell：只管理产品外壳

- 负责 Windows 产品名、图标、窗口/托盘、首次启动、默认入口、应用标识、数据目录、安装、更新与恢复外壳。
- **不要求 DeepSeek 账号才能进入工作区**；不展示与 Shaco 无关的欢迎页或办公/开发用途选择。DeepSeek 专属账号入口是否隐藏应以用户可见结果核验。
- **不得因此绕过** Host 环回身份认证、受信 Renderer、IPC/Remote 授权或 Provider 凭据保护。未配置模型时仍可进入工作区，发起模型调用时才需配置受支持的 API Key / OAuth / Provider 凭据。
- 保留官方优秀的主体 UI 和常用功能；Renderer 标题、恢复页、菜单、托盘、任务栏、安装器等品牌残留在 V2.0 收尾。
- 上游差异应当可列出、可重放、可回归；不把改动散落到 Harness Core。

### 3.2 Shaco Bundle：只管理自有产品功能

- 使用公开 Slots、Client Module、Remote、Host Service 与插件装配能力实现页面和业务逻辑。
- V2.0 可以提供一个验证页面、图表或 Dashboard 扩展样本；**不预做 V2.1 正式计划业务**。现有“Shaco 计划”只是证明扩展可行的 POC。
- V2.1/V2.2 可以是同一 Bundle 内的隔离模块，也可以在技术验证后拆分；**不为了形式上的插件数量引入重复 Host、Session 或 Agent Manager**。
- 插件装配、启停、升级时不得丢失未结算任务；正式业务状态由 Shaco Control Store 裁决，而不是依赖 UI 或 Agent 自述。

### 3.3 Harness Runtime：尽量沿用原生能力

复用官方 Host、模型 Provider、Session、工具、原生子 Agent 和生命周期接口；仅当明确的公开 API 缺口无法通过安全的 Bundle 适配解决时，才提交证据审查最小上游变更。`startActivation()` 的存在不意味着 V2.1 已拥有可证明的一次性业务准入与跨进程副作用恢复。

## 4. V2.0：基础产品与 UI

### 4.1 必需交付

1. **独立产品体验**：Shaco 品牌、直接工作区入口、无强制 DeepSeek 账号、必要官方登录/用途 UI 收敛、品牌残留清理。
2. **基础可用**：普通聊天、工作区、会话历史、模型/Provider 配置与持久化、常用插件页面和轻量图表能力。
3. **工程独立**：仅依赖固定上游输入及声明的构建依赖，不再隐式引用旧 POC Runtime 或 V1.2 源码路径。
4. **发行基础**：Windows 构建与安装、图标/App ID/快捷方式/协议、独立数据目录、更新源、回滚和卸载行为。正式用户数据不得落入 QA 缓存目录。
5. **安全回归**：Host/Remote/IPC 身份与权限、独立实例、失败恢复；保留未来正式执行所需的原生插件与 Agent 接口。

### 4.2 V2.0 明确不做

不实现正式计划派发、自动纠偏控制器、活动授权事务、动态 Revision 生效、多 Agent 通用协作 UI 或团队业务状态机。原生通用 Agent/插件能力可存在，但不以其“可用”冒充 V2.1/V2.2 产品验收。

### 4.3 建议里程碑与验收

- **V20-S0 工程基线**：双 Git、测试分区、Harness Manifest 和 B0 Closure。当前具备准入依据。
- **V20-S1 独立装配**：在旧 POC/V1.2 路径不可访问条件下，基于受控 RC3 资产构建并冷启动 Shell + Bundle；复核 Host/Remote/IPC 与恢复。
- **V20-S2 产品 UI**：品牌与登录/用途入口完成收敛；官方聊天、会话、插件及自有页面交互回归。
- **V20-S3 Provider**：隔离档案使用获授权测试凭据，验证无 DeepSeek 账号的实际模型选择、完整回复及重启后配置读取；Evidence 脱敏。
- **V20-S4 Windows 发行候选**：在真实 Windows 测试环境验收独立安装/共存、更新、回滚、图标、签名策略、许可和数据保留。
- **V20-S5 独立 Review 与 Owner Closure**：所有 V2.0 必需验收项可追溯；未达成不得发布 `2.0.0`。

## 5. V2.1：计划驱动自动化 Agent

### 5.1 用户产品目标

以简洁 UI 提供 **生成计划、开始执行、暂停、继续执行** 四类主要操作；计划详情支持编辑、版本化保存、步骤进度和必要授权提示。异常优先由系统内部处理，但新权限、预算、目标或不确定副作用不得自动越权处理。支持执行时编辑未来步骤，并在安全边界生效。

### 5.2 必须由 Shaco 控制的正式事实

| 对象 | 核心责任 |
|---|---|
| Plan / Revision | 稳定身份、不可变有效版本、候选版本与 CAS 应用 |
| Step / Activity | 用户可见阶段、依赖、输入、角色、工具、验收边界 |
| Attempt / Dispatch | 一次合法执行的身份、授权、幂等键及资源占用 |
| Session / Activation | Harness 提供上下文和执行实例；不等于业务完成 |
| Control Store | 正式业务权威：状态、回执、审计与恢复证据 |

Shaco Controller 在持久化合法派发资格后才能授权受保护工具；原生 `startActivation()` 必须与 Attempt、权限、工具调用和结果身份绑定。Worker 输出、AgentTeam 标记和 UI 状态均不能直接越过 Store 的正式验收条件。

### 5.3 暂停、继续与动态修改

- 用户可随时**请求暂停**，但只有已启动工具、副作用及资源归属结算后，才能宣称 `PAUSED`；中间状态明确呈现。
- 对未派发步骤可修改候选；进行中的 Attempt 固定原 Revision。新的 Revision 在安全暂停点按 CAS 应用，旧派发资格撤销并防迟到结果污染。
- 对无法证明执行是否产生副作用的情况保留 `UNKNOWN/HOLD`，不得盲目重发、自动释放资源或通过换版绕过保护。
- 恢复必须重新核验有效计划、依赖、身份、权限、已完成成果和旧执行结算，不以 Session 恢复替代业务恢复。

### 5.4 进入与退出门禁

V2.1 开始前优先解除现有 **G3 首次工具准入 BLOCKED**，继而按范围验证 G4–G7。必须有真实授权与回执、双 Revision、暂停与继续、必要独立审计、崩溃对账及插件停用/恢复证据，才可进行 V2.1 版本验收。V2.0 的完成不能代替此门禁。

## 6. V2.2：计划驱动多 Agent 协作

### 6.1 产品目标

用户可配置角色与模型；主控依正式计划将具体 Activity 分派给具有独立上下文的子 Agent，接收报告、检查依赖、安排独立 Review、纠偏、返工和继续。支持暂停时修改未来计划，保持 V2.1 的授权及恢复语义。

### 6.2 编排原则

- **默认按需、分阶段创建，串行为主**。只对无依赖且工作区/工具/资源确实不冲突的任务允许受控并行；不预创建长时间闲置的审计或文档 Agent。
- 不同子 Agent 有独立对话上下文，但可能共享文件系统；对并发写入要有真实的文件/资源边界。
- 子 Agent 报告后及时结算 Activation 与资源；审计失败进入纠偏后再复审，不能让同一身份审查自己修改的候选。
- 上下文采用精简任务摘要和 Evidence 索引；长任务保存可恢复的已核验事实，不将完整日志无限灌入主控。
- 主控只提出下一步和调度建议，Shaco Host/Control Store 仍负责合法派发、暂停、回执、资源释放与最终业务完成判定。

### 6.3 与开发协作模型区分

`astra_advisor`、`sol_developer`、`terra_reviewer`、`luna_documenter` 是**本地 Codex 开发协作**的自定义 Agent 角色，不能直接等同于 V2.2 产品内置角色。V2.2 产品应有自己的角色/模型配置与用户可见状态，不将某一开发模型名称固化为产品运行时依赖。

## 7. 工程目录与双 Git 管理

固定工程根目录：`C:\Project\Shaco-Forge-V2.0`。

```text
C:\Project\Shaco-Forge-V2.0\
├── Shaco-Forge\                 # 产品 Git：正式源码、Contract、构建与架构文档
│   ├── apps\                    # 建议：Desktop Shell 等产品入口
│   ├── bundles\                 # 建议：Shaco 自有插件与 UI
│   ├── packages\                # 建议：共享 Contract / 业务模块
│   ├── scripts\                 # 建议：产品构建、打包与发布
│   ├── docs\                    # 建议：正式架构、治理、ADR
│   └── .git\
├── Shaco-Forge-Test\            # 非整体 Git 工作树
│   ├── qa\                      # QA 独立 Git：测试源码、小型脱敏夹具
│   │   └── .git\
│   ├── runs\                    # 任务隔离的数据库、日志和截图
│   ├── artifacts\               # 临时构建物、安装候选
│   ├── cache\                   # 可重建依赖和工具缓存
│   ├── protected\               # 待实施真实权限的正式 Evidence 区
│   └── manifests\               # 资产与版本身份索引
└── Shaco-Forge-Upstream\
    ├── harness-dsh-v0.2.2-rc.3\
    │   └── dsh-38a6a5c.tar.gz
    └── upstream-manifest.json
```

上述产品仓内部的 `apps/bundles/packages` 是**建议模块组织**，由 V2.0 实施阶段以最小结构确定，不等于现在都已创建。当前核验的两个 Git 均在 `main`、无 Commit/远端，后续首个正式提交由独立授权的开发对话管理。

**资产原则**：产品 Git 不保存运行缓存；QA Git 不保存运行数据库与大型 Evidence；所有测试以 Task ID 隔离；测试脚本通过受控根目录变量定位三方资产，不散落绝对路径。只有满足消费完成、无活跃依赖、无 `UNKNOWN/HOLD`、保留义务解除及明确授权时才能清理。`protected/` 当前仅有路径约定，真正的权限控制须另行实施和验证。

正式 Evidence Manifest 至少包含：`product_commit`、`qa_commit`、`upstream_commit`、`upstream_archive_sha256`、`lockfile_hash`、`test_run_id`、`evidence_path`、`evidence_sha256`、验收结果与证据来源状态。仓库没有 Commit 时不得捏造 SHA，应明确标记未建立。

## 8. 上游冻结、升级与发行

- 固定来源 `dsh-v0.2.2-rc.3`，Commit `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`，归档 SHA-256 `b1cbb137575ad9151f0339d43879801572a619c5b2513c6b0b04f2c1893971a2`；以新工程的 `upstream-manifest.json` 为输入索引。
- 该版本属于预发布基线。升级上游先独立验证公开 API、装配、权限、数据兼容和 Windows 发布链；不可在生产自动跟随最新上游。
- 上游许可为 MIT，但独立分发还须核对第三方依赖与品牌/素材许可。不能将公开源码可用等同于发布资产已获全覆盖许可。
- 必须使用 Shaco 独立 App ID、签名/更新源、用户数据目录和安装身份，验证与官方 Desktop 共存、卸载不误删、更新/回滚不破坏业务记录。
- 不得以关闭认证、放宽沙箱或二次实现原生 Agent Manager 换取表面成功。

## 9. 版本验收与治理

| 版本 | 关键退出条件 | 不可替代的证据 |
|---|---|---|
| **V2.0** | 独立安装/启动、普通聊天与 Provider、品牌/入口、插件加载、权限与恢复、更新和数据隔离全部达到批准的范围 | 干净 Windows/VM 安装记录、模型完整响应、身份与安全回归、独立 Review |
| **V2.1** | 计划真实执行、暂停继续、Revision 生效、UNKNOWN/HOLD 与恢复、安全审计闭环 | Attempt/回执、持久化与冷恢复、工具/资源归属、G3–G7 对应验收 |
| **V2.2** | 多 Agent 真实协作、角色隔离、依赖与并发调度、审计纠偏、资源回收、异常恢复 | 原生实例身份、独立上下文、候选与 Review 身份、跨进程结果及无冲突证据 |

按照现行项目协作 V6.12：网页版 ChatGPT 是 Architecture Owner；本地 Codex 是默认唯一写入端，项目 MCP 仅供网页版只读核验；TYPE 3/4 主控只读协调，写入和执行验证交授权 Worker；只有网页版 Owner 可以正式 Closure。协作中默认不使用 DeepSeek **模型**，除非用户明确重新授权；使用 DeepSeek Harness **框架**不等于选择 DeepSeek 模型。

## 10. 旧工程与新工程关系

- 旧 `C:\Project\Shaco-Forge-V1.1` 仍属于 V1.2 工作线；旧 `C:\Project\Shaco-Forge` 仍有历史 V1.0.1 资产。
- 旧 `C:\Project\Shaco-Forge-Test` 存放 G1–G3、B0、P1 与 Closure 的原始 Evidence，不因 V2.0 新建工作区而移动或清理。
- 新产品只能按批准范围提取 V1.2 的业务契约、授权/暂停/恢复规则与必要素材，**不整体复制旧复杂启动链和兼容补丁**。
- 不在 V1.2 完成冻结和资产核验前删除、覆盖、重置旧目录；V2.x 的独立开发不构成旧工程迁移授权。

## 11. 待决策与下一步

### 已确定、不再重复争论

方案 B；V2.0 / 2.1 / 2.2 顺序；单一 V2.x 工程根；三个顶层子目录；两个源码 Git；测试和正式 Evidence 外置；B0 仅限原型 Closure；正式功能必须独立测试与 Review。

### 待各阶段验证或冻结

- V2.0：Shell 与 Bundle 的最终模块物理布局、真正独立装配、可选 DeepSeek 账号 UI 隐藏范围、Provider 实测、Windows 打包/更新/许可，以及 `protected` 的真实权限。
- V2.1：G3 首次执行准入根因、G4–G7 的业务控制与恢复闭环。
- V2.2：产品级角色/模型路由、调度并发预算、共享工作区资源隔离与跨进程协作恢复。

**下一步是由 Architecture Owner 确认本文档的总体边界，作为 V2.0 新开发对话的输入。** 具体实施由新的开发对话另行授权；本文档本身不创建源码、不启动正式实现，也不宣布 V2.0 产品验收通过。
