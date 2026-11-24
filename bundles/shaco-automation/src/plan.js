import { z } from 'zod'

const label = z.string().trim().min(1).max(4000)
const lines = z.array(label).max(64)
const shortTitle = z.string().trim().min(1).max(128)
const status = z.enum(['PENDING','RUNNING','COMPLETED','FAILED','BLOCKED'])
export const executor = z.object({ id: label, label, provider: label.optional(), model: label.optional() })
const step = z.object({
  id: label, name: label, description: label, criterion: label, role: z.string().max(128),
  stage: shortTitle.optional(), title: shortTitle.optional(),
  executor: label, status, report: z.string(), verification: z.string(), attempted: z.boolean(),
  childId: z.string().optional(), runId: z.string().optional(), stopReason: z.string().optional(),
  actualProvider: z.string().optional(), actualModel: z.string().optional(),
})
export const storedPlan = z.object({
  sessionId: label, version: z.string().uuid(), phase: z.enum(['PLANNING','DRAFT','SUBMITTING','RUNNING','PAUSING','PAUSED','FINISHED','UNKNOWN']),
  title: shortTitle.optional(), goal: z.string(), scope: lines, excluded: lines, deliverables: lines, steps: z.array(step).max(32),
  createdAt: z.number().optional(), events: z.array(z.object({ at: z.number(), message: z.string() })).max(128).optional(),
  draftRevision: z.number().int().nonnegative().optional(),
  executionSessionId: label.optional(),
  lastApproval:z.object({id:label,actor:label,policy:z.string().optional(),callId:z.string().optional(),toolName:label,reason:z.string().optional(),outcome:z.enum(['allowed-once','rejected','cancelled','unavailable']),at:z.number()}).optional(),
  notifications:z.array(z.object({id:label,kind:z.enum(['completed','failed','blocked','unknown','approval','question']),at:z.number(),step:z.number(),total:z.number(),detail:z.string(),pending:z.boolean(),read:z.boolean()})).optional(),
  activityPause: z.object({stepId:label,childId:label,runId:label}).optional(),
  controlRevision: z.number().int().nonnegative().optional(), resumeRequestId: z.string().uuid().optional(),
  choices: z.array(executor), requestId: z.string().uuid().optional(), issue: z.string().optional(),
})
export const editedSteps = z.array(z.object({ id: label, description: label, criterion: label, executor: label }).strict()).min(1).max(32)
export const MAIN = { id: 'main', label: '主 Agent' }
const draftFields = z.object({ role: z.string().trim().max(128), executor: label, description: label, criterion: label }).strict()
export function editDraftStep(plan, {version, stepId, original, fields}) {
  if (plan?.phase !== 'DRAFT' || plan.version !== version) throw Error('此版本已不能编辑，请查看最新计划')
  const step = plan.steps.find(s => s.id === stepId)
  if (!step) throw Error('未知步骤')
  const before = draftFields.parse(original)
  const next = draftFields.parse(fields)
  if (!plan.choices.some(c => c.id === next.executor)) throw Error('执行 Agent 不在当前计划选项中')
  if (Object.keys(next).every(k => step[k] === next[k])) return plan
  if (Object.keys(before).some(k => step[k] !== original[k])) throw Error('此步骤已更新，请取消编辑后重新打开')
  return { ...plan, draftRevision: (plan.draftRevision ?? 0) + 1,
    steps: plan.steps.map(s => s.id === stepId ? { ...s, ...next } : s) }
}
export function emptyPlan(sessionId, version, choices) {
  return { sessionId, version, choices, phase: 'PLANNING', goal: '', scope: [], excluded: [], deliverables: [], steps: [] }
}
export function submit(plan, input) {
  if (plan?.phase !== 'PLANNING') throw Error('此会话没有待生成的计划')
  if (!input.steps.length || input.steps.length > 32) throw Error('计划应包含 1 至 32 步')
  const stages = new Set()
  let previousStage
  const steps = input.steps.map((item, index) => {
    const stage = shortTitle.parse(item.stage)
    if (stage !== previousStage && stages.has(stage)) throw Error('同一 STP 的小步骤必须连续排列')
    stages.add(stage)
    previousStage = stage
    if (!plan.choices.some(option => option.id === item.executor)) throw Error('执行者必须来自本会话的可选项')
    return { ...item, stage, title: shortTitle.parse(item.title), id: 'S' + (index + 1), name: 'sh-' + plan.version.slice(0, 12) + '-' + (index + 1),
      role: item.role ?? '', status: 'PENDING', report: '', verification: '', attempted: false }
  })
  return storedPlan.parse({ ...plan, phase: 'DRAFT', title: shortTitle.regex(/^[^\r\n]+$/, '计划短标题须为单行').parse(input.title), goal: label.parse(input.goal), scope: input.scope,
    excluded: input.excluded, deliverables: input.deliverables, steps })
}
export function confirm(plan, version, edits, choices, requestId) {
  if (!plan || plan.version !== version || plan.phase !== 'DRAFT') throw Error('草案版本或状态已改变，请刷新。')
  const rows = editedSteps.parse(edits)
  if (rows.length !== plan.steps.length) throw Error('步骤数量不匹配')
  const steps = plan.steps.map((step, index) => {
    const row = rows[index]
    if (step.id !== row.id || !choices.some(option => option.id === row.executor)) throw Error('步骤编号或执行者已经不可用')
    return { ...step, ...row }
  })
  return { ...plan, choices, steps, requestId, phase: 'SUBMITTING' }
}
export function executionPrompt(plan) {
  return ['执行以下用户已确认的独立自动化任务。按顺序处理，每步先调用 shaco_report_step 报 RUNNING。纯文本交付和业务工具限制也需要按此协议上报状态。',
    'main 步骤由你执行；其他步骤必须用原生 subagent，name 使用步骤的 name，provider 和 model 严格按 choices 指定。把任务和完成条件传给子 Agent。',
    '等待子 Agent 真实返回，再核对完成条件。每步用 shaco_report_step 报 COMPLETED 并给出实际核验依据，失败或受阻如实报告，不重试。',
    '委派步骤中，若子 Agent 的结束回执留下待用户决定的问题，由执行主控在本步骤调用原生 ask_user_question，取得真实答案后再上报。若确认计划中的具体操作确需主控以自己的身份申请更宽沙箱权限，使用原生前台工具、本次操作所需的最窄 sandbox_permissions 和明确的 justification；等待真实审批与工具结果。选择答案不是授权；拒绝或结果不明时报告受阻，不重试、不转授子 Agent。',
    'role 只作展示。全部结束后向用户汇总。', JSON.stringify({ version: plan.version, title: plan.title, goal: plan.goal, scope: plan.scope,
      excluded: plan.excluded, deliverables: plan.deliverables, choices: plan.choices,
      steps: plan.steps.map(({id,name,stage,title,description,criterion,role,executor}) => ({id,name,stage,title,description,criterion,role,executor})) })].join('\n')
}
function hasChildReceipt(plan, step) {
  const route = plan.choices.find(choice => choice.id === step.executor)
  return Boolean(step.childId && step.runId && step.stopReason === 'completed' &&
    route?.provider && route.model && step.actualProvider === route.provider && step.actualModel === route.model)
}

// Only the bound execution root can handle a decision after this exact delegated step returns.
export function canHandleChildDecision(plan, step, agentId) {
  return plan.phase === 'RUNNING' && plan.executionSessionId === agentId &&
    step.status === 'RUNNING' && step.executor !== 'main' && step.attempted && hasChildReceipt(plan, step)
}

export function updateReport(plan, args) {
  if (!plan || !['RUNNING','PAUSING','FINISHED'].includes(plan.phase) || args.version !== plan.version) throw Error('计划未在运行或确认版本无效')
  const step = plan.steps.find(s => s.id === args.stepId)
  if (!step) throw Error('未知步骤')
  if (step.status === 'COMPLETED' && args.status === 'COMPLETED') return plan
  if (plan.phase === 'PAUSING' && step.status !== 'RUNNING') throw Error('暂停中，只能收尾已经开始的步骤')
  if (plan.steps.find(s => s.status !== 'COMPLETED') !== step || !['PENDING','RUNNING'].includes(step.status)) throw Error('当前步骤不允许此变更')
  if (args.status === 'COMPLETED') {
    if (step.status !== 'RUNNING' || !args.verification?.trim()) throw Error('需要执行中的步骤及完成条件核验依据')
    if (step.executor !== 'main') {
      if (!hasChildReceipt(plan,step)) throw Error('缺少匹配的子 Agent 执行与正常结束证据')
      if (plan.notifications?.some(n => n.pending && n.step === plan.steps.indexOf(step)+1))
        throw Error('本步骤的用户问题或权限申请仍待处理')
    }
  }
  const steps = plan.steps.map(s => s !== step ? s : { ...s, status: args.status, report: label.parse(args.result),
    verification: args.status === 'COMPLETED' ? label.parse(args.verification) : '' })
  const terminal = steps.every(s => s.status === 'COMPLETED') || ['FAILED','BLOCKED'].includes(args.status)
  let phase = plan.phase
  if (terminal) phase = 'FINISHED'
  else if (phase === 'PAUSING' && args.status === 'COMPLETED') phase = 'PAUSED'
  return { ...plan, steps, phase }
}

export function pausePlan(plan) {
  if (plan.phase !== 'RUNNING') throw Error('仅运行中的计划可以暂停')
  return { ...plan, controlRevision: (plan.controlRevision ?? 0) + 1,
    phase: plan.steps.some(s => s.status === 'RUNNING') ? 'PAUSING' : 'PAUSED' }
}

export function resumePrompt(plan) {
  if (plan.phase !== 'PAUSED') throw Error('等待当前步骤收尾后再继续')
  const remaining = plan.steps.filter(s => s.status === 'PENDING')
  if (!remaining.length || plan.steps.some(s => !['PENDING','COMPLETED'].includes(s.status))
    || remaining.some(s => s.attempted || s.childId || s.runId)) throw Error('存在未核清的执行记录，不能自动继续')
  const completed = plan.steps.filter(s => s.status === 'COMPLETED').map(s => ({id:s.id,result:s.report,verification:s.verification}))
  return '继续原会话中已经确认的 Shaco 计划，从 ' + remaining[0].id + ' 开始。已完成的步骤仅作上下文，禁止重新执行：'
    + JSON.stringify(completed) + '\n' + executionPrompt({ ...plan, steps: remaining })
}
