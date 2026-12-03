import { z } from 'zod'
import { currentStep, processedStep } from './tasks.js'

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
  supplement: z.object({ sourceStepId: label, reason: label }).optional(),
  failure: z.object({ result: label, verification: label, followUpStepId: label }).optional(),
  originalVerification: label.optional(),
  attemptName: label.optional(),
  recoveryHistory: z.array(z.object({
    requestId:z.string().uuid(), status:z.enum(['RUNNING','COMPLETED']), evidence:z.string(),
    previousReport:z.string(), previousVerification:z.string(), result:label, verification:label,
    previousWorker:z.object({name:label,childId:label,runId:label,actualProvider:label,actualModel:label,
      stopReason:z.string().optional(),wasPaused:z.boolean()}).optional(),
  })).optional(),
})
export const storedPlan = z.object({
  sessionId: label, version: z.string().uuid(), phase: z.enum(['PLANNING','DRAFT','SUBMITTING','RUNNING','PAUSING','PAUSED','FINISHED','UNKNOWN']),
  title: shortTitle.optional(), goal: z.string(), scope: lines, excluded: lines, deliverables: lines, steps: z.array(step),
  createdAt: z.number().optional(), events: z.array(z.object({ at: z.number(), message: z.string() })).max(128).optional(),
  draftRevision: z.number().int().nonnegative().optional(),
  executionSessionId: label.optional(),
  lastApproval:z.object({id:label,actor:label,policy:z.string().optional(),callId:z.string().optional(),toolName:label,reason:z.string().optional(),outcome:z.enum(['allowed-once','rejected','cancelled','unavailable']),at:z.number()}).optional(),
  notifications:z.array(z.object({id:label,kind:z.enum(['completed','failed','blocked','unknown','approval','question']),at:z.number(),step:z.number(),total:z.number(),detail:z.string(),pending:z.boolean(),read:z.boolean(),settledAt:z.number().optional()})).optional(),
  activityPause: z.object({stepId:label,childId:label,runId:label}).optional(),
  controlRevision: z.number().int().nonnegative().optional(), resumeRequestId: z.string().uuid().optional(),
  choices: z.array(executor), requestId: z.string().uuid().optional(), issue: z.string().optional(),
})
export const editedSteps = z.array(z.object({ id: label, description: label, criterion: label, executor: label }).strict()).min(1).max(32)
export const MAIN = { id: 'main', label: '主 Agent' }
const draftFields = z.object({ role: z.string().trim().max(128), executor: label, description: label, criterion: label }).strict()
const supplements = z.array(z.object({
  title: shortTitle, description: label, criterion: label, executor: label, reason: label,
}).strict()).min(1)

export function appendSteps(plan, args) {
  const source = currentStep(plan)
  if (!plan || plan.version !== args.version || !(plan.phase === 'RUNNING' || (plan.phase === 'PAUSING' && args.failure)) ||
      source?.id !== args.stepId || source.status !== 'RUNNING')
    throw Error('仅能为当前执行中步骤追加任务')
  if (source.executor !== 'main' && (!hasSettledWorker(plan,source) || (!args.failure && source.stopReason !== 'completed')))
    throw Error('须等待匹配的 Worker 结算，异常结束仅可交接为已核清的失败')
  const index = plan.steps.indexOf(source)
  let root = source
  for (let i=index-1; root.supplement && i>=0; i--) {
    if (plan.steps[i].id === root.supplement.sourceStepId) root = plan.steps[i]
  }
  if (root.supplement || !/^S[1-9]\d*$/.test(root.id)) throw Error('无法确认追加任务所属的原始步骤')
  const rows = supplements.parse(args.steps)
  if (rows.some(s=>!plan.choices.some(choice=>choice.id===s.executor)))
    throw Error('补充任务的执行者必须来自已确认的计划')
  const existing = row => JSON.stringify([row.title,row.description,row.criterion,row.executor])
  const seen = new Set(plan.steps.filter(s => s.supplement?.sourceStepId === source.id).map(existing))
  let ordinal = plan.steps.length
  let suffix = 0
  const ids = new Set(plan.steps.map(s => s.id))
  const names = new Set(plan.steps.map(s => s.name))
  const idPrefix = root.id + '.'
  const namePrefix = 'sh-' + plan.version.slice(0,12) + '-'
  const added = rows.map(({reason,...row}) => {
    const key = existing(row)
    if (seen.has(key)) throw Error('该补充任务已存在，请读取最新步骤目录')
    seen.add(key)
    let id, name
    do { id = idPrefix + ++suffix } while (ids.has(id))
    do { name = namePrefix + ++ordinal } while (names.has(name))
    return { ...row, id, name,
      stage:source.stage, role:'', status:'PENDING', report:'', verification:'', attempted:false,
      supplement:{sourceStepId:source.id,reason} }
  })
  const steps = plan.steps.slice()
  let insertAt = index + 1
  while (steps[insertAt]?.supplement?.sourceStepId === source.id) insertAt++
  if (args.failure) {
    steps[index] = { ...source, status:'FAILED', failure:{
      result:label.parse(args.failure.result), verification:label.parse(args.failure.verification),
      followUpStepId:added.at(-1).id,
    } }
  }
  steps.splice(insertAt,0,...added)
  return { ...plan, steps, phase:plan.phase === 'PAUSING' ? 'PAUSED' : plan.phase }
}

// The last related supplement verifies the original criteria, even after another append.
export function originalCriteria(plan, stepId) {
  const lastSupplement = new Map()
  const criteria = []
  for (let i=plan.steps.length-1; i>=0; i--) {
    const step = plan.steps[i]
    const tail = lastSupplement.get(step.id)
    if (step.failure && (tail ?? step.failure.followUpStepId) === stepId)
      criteria.unshift({stepId:step.id,criterion:step.criterion})
    const sourceId = step.supplement?.sourceStepId
    if (sourceId && !lastSupplement.has(sourceId)) lastSupplement.set(sourceId,tail ?? step.id)
  }
  return criteria
}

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
export function executionPrompt(plan, resumeStepId) {
  if (plan.executionSessionId) return [
    (resumeStepId ? '继续已确认计划 ' : '执行已确认计划 ') + plan.version + '。用 shaco_plan_status 查 section=plan 目录，上报和追加的 version 填目录里的 automationTaskId。',
    resumeStepId ? '从 ' + resumeStepId + ' 继续，保留已完成步骤及已交接的失败步骤。沿用已核对的全局约束；上下文缺失时按 section 补读 goal、scope、excluded、deliverables。'
      : '分别读 section=goal、scope、excluded、deliverables，核对目标与全局约束。',
    '按序只读当前 stepId 的任务和验收条件，前置结果按需用 stepId 查。用 shaco_report_step(version,stepId,status,result) 先报 RUNNING，纯文本任务也须上报。main 自行执行；role 仅作展示。',
    '其他步骤用原生 subagent，照录本步 name 和目录的 provider、model。默认 prompt 原样发：「先用 shaco_plan_status({}) 读本步，再读 goal、scope、excluded、deliverables。若本步附有 sourceFailure 或 originalCriteria，按已有成果和原验收要求只补缺项。执行后逐项核验并返回已完成项、未达成项及证据。」仅有 Store 以外的新技术决定时追加简短补充。',
    '等真实子运行返回再核验。需用户决定时主控调用 ask_user_question；需扩大权限时仅为确认范围内自己的前台操作申请最窄 sandbox_permissions 并给出 justification。答案不等于授权，不转授；等待真实审批与工具结果，拒绝或不明报 BLOCKED。',
    '以当前步骤的完整验收条件为准。只完成部分、工具正常返回或打算以后补齐，都不能报 COMPLETED 或跳到下一原定步骤。普通工具错误先在本步核对并纠正。',
    'Worker 结算后核对回执和实际成果，原生正常结束只证明运行已结束。需要独立补充时，在当前步仍为 RUNNING 时调用 shaco_append_steps，executor 使用目录中的原确认选项。',
    '新增任务若用于补齐当前步骤尚未满足的验收条件，必须同次填写 failure 的失败事实与核对依据，保留已有成果。只有当前步骤的验收独立于新增任务时，才可省略 failure。收到回执后重读目录并按顺序执行。结算或副作用仍不明时停止并说明疑点，保持待核对。',
    '全部条件已核验才报 COMPLETED，填写实际 verification。若本步详情有 originalCriteria，逐项复核原条件，并用 originalVerification 记录实际依据，通过后才继续原计划。确认无法纠正才报 FAILED，明确受阻报 BLOCKED。全部结束后汇总。',
  ].join('\n')
  // Older single-session plans have no execution root bound to the original-text reader.
  return ['执行以下用户已确认的独立自动化任务。按顺序处理，每步先调用 shaco_report_step 报 RUNNING。纯文本交付和业务工具限制也需要按此协议上报状态。',
    'main 步骤由你执行；其他步骤必须用原生 subagent，name 使用步骤的 name，provider 和 model 严格按 choices 指定。把任务和完成条件传给子 Agent。',
    '等待子 Agent 真实返回，再核对完成条件。每步用 shaco_report_step 报 COMPLETED 并给出实际核验依据，失败或受阻如实报告，不重试。',
    '委派步骤中，若子 Agent 的结束回执留下待用户决定的问题，由执行主控在本步骤调用原生 ask_user_question，取得真实答案后再上报。若确认计划中的具体操作确需主控以自己的身份申请更宽沙箱权限，使用原生前台工具、本次操作所需的最窄 sandbox_permissions 和明确的 justification；等待真实审批与工具结果。选择答案不是授权；拒绝或结果不明时报告受阻，不重试、不转授子 Agent。',
    'role 只作展示。全部结束后向用户汇总。', JSON.stringify({ version: plan.version, title: plan.title, goal: plan.goal, scope: plan.scope,
      excluded: plan.excluded, deliverables: plan.deliverables, choices: plan.choices,
      steps: plan.steps.map(({id,name,stage,title,description,criterion,role,executor}) => ({id,name,stage,title,description,criterion,role,executor})) })].join('\n')
}
export function hasSettledWorker(plan, step) {
  const route = plan.choices.find(choice => choice.id === step.executor)
  return Boolean(step.attempted && step.childId && step.runId && step.stopReason &&
    route?.provider && route.model && step.actualProvider === route.provider && step.actualModel === route.model)
}

function hasChildReceipt(plan,step) {
  return step.stopReason === 'completed' && hasSettledWorker(plan,step)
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
  if (currentStep(plan) !== step || !['PENDING','RUNNING'].includes(step.status)) throw Error('当前步骤不允许此变更')
  let originalVerification
  if (args.status === 'COMPLETED') {
    if (step.status !== 'RUNNING' || !args.verification?.trim()) throw Error('需要执行中的步骤及完成条件核验依据')
    const delegated = step.executor !== 'main'
    if (delegated && !hasChildReceipt(plan,step)) throw Error('缺少匹配的子 Agent 执行与正常结束证据')
    const stepNumber = plan.steps.indexOf(step) + 1
    // Approval-intent questions keep a question: ID even though the UI shows them as approvals.
    if (plan.notifications?.some(n => n.pending && n.step === stepNumber &&
      (delegated || n.kind === 'question' || n.id.startsWith('question:'))))
      throw Error('本步骤的用户问题或权限申请仍待处理')
    if (originalCriteria(plan,step.id).length) {
      if (!args.originalVerification?.trim()) throw Error('须按原验收条件复核并填写 originalVerification')
      originalVerification = label.parse(args.originalVerification)
    }
  }
  const steps = plan.steps.map(s => s !== step ? s : { ...s, status: args.status, report: label.parse(args.result),
    verification: args.status === 'COMPLETED' ? label.parse(args.verification) : '',
    ...(originalVerification && {originalVerification}) })
  const terminal = steps.every(processedStep) || ['FAILED','BLOCKED'].includes(args.status)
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

// Never discard a previous attempt or cross a dirty later step.
export function recoveryStep(plan) {
  if (plan?.phase !== 'UNKNOWN') return
  const index = plan.steps.findIndex(s => !processedStep(s))
  const step = plan.steps[index]
  const noChild = s => !s.attempted && !s.childId && !s.runId && !s.stopReason && !s.actualProvider && !s.actualModel
  const untouched = s => s.status === 'PENDING' && noChild(s) && !s.attemptName && !s.report && !s.verification && !s.recoveryHistory?.length
  if (!step || !plan.steps.slice(index+1).every(untouched)) return
  const pause = plan.activityPause
  if (pause && (step.executor === 'main' || pause.stepId !== step.id || pause.childId !== step.childId || pause.runId !== step.runId)) return
  const route = plan.choices.find(c=>c.id===step.executor)
  const bound = step.attempted && step.childId && step.runId && route?.provider && route.model &&
    step.actualProvider === route.provider && step.actualModel === route.model
  const reserved = step.attemptName && step.recoveryHistory?.some(h=>h.previousWorker) && noChild(step)
  if (untouched(step) || (step.status === 'RUNNING' &&
      (step.executor === 'main' ? noChild(step) : bound || reserved))) return step
}

export function recoveryPrompt(plan) {
  const intro = '核对已确认计划 ' + plan.version + '。在 UNKNOWN 期间只能核验：用 shaco_plan_status 读取 section=plan、当前 stepId 及所需前置报告，按需补读全局约束。禁止重做已完成或已交接的步骤。如当前详情有 originalCriteria，完成时须按原条件复核并填写 originalVerification。'
  const step = recoveryStep(plan)
  if (!step) return intro + '当前没有可安全接续的步骤。只说明疑点，保持待核对，不补报、不重派。'
  if (step.status === 'PENDING') return intro + '若确认下一步尚未执行，调用 shaco_report_step(version,stepId,status=RUNNING,result=核对依据)，取得成功回执后按确认版执行并核验上报。'
  if (step.executor !== 'main') return intro +
    '原 Worker 有匹配的正常回执且已达到验收条件时，核验后直接报 COMPLETED。否则先用 read 核对原权限和任务范围内的实际成果。' +
    '仅当能排除重复副作用并确定剩余工作时，用 shaco_report_step 报 RUNNING，replaceRunId 填当前旧 runId（已预留但尚未派发的尝试省略此字段），result 只写剩余工作，verification 写明现场依据。' +
    '取得回执后用返回的新 name 和原 provider、model 原生派发一次。让新 Worker 先用 shaco_plan_status({}) 读取原步骤及补做说明、按 stepId 查所需前置结果，仅补缺项，回传验收证据。未核清就停在 UNKNOWN。'
  return intro + '步骤显示 RUNNING 是中断前的记录。先用原权限下的 read 核验实际成果，或用 stepId 和 evidenceCallId 读取本步已知业务回执；委派步核对原 Worker 返回。' +
    '若成果已全部满足验收，直接调用 shaco_report_step 报 COMPLETED，填写 result 和 verification。' +
    '若 main 仅部分完成，必须先再次调用 shaco_report_step，status=RUNNING，result 明确仅补哪部分，verification 写出已观察的证据。这个上报会解锁剩余工作；等它成功后才可执行缺少的操作，然后核验并上报完成。' +
    '有无法排除的重复副作用、缺可靠证据或审批不明时，保持 UNKNOWN 并说明疑点，不试做、不重派、不沿用旧审批。'
}

export function resumePrompt(plan) {
  if (plan.phase !== 'PAUSED') throw Error('等待当前步骤收尾后再继续')
  const remaining = plan.steps.filter(s => s.status === 'PENDING')
  if (!remaining.length || plan.steps.some(s => s.status !== 'PENDING' && !processedStep(s))
    || remaining.some(s => s.attempted || s.childId || s.runId)) throw Error('存在未核清的执行记录，不能自动继续')
  if (plan.executionSessionId) return executionPrompt(plan, remaining[0].id)
  const completed = plan.steps.filter(s => s.status === 'COMPLETED').map(s => ({id:s.id,result:s.report,verification:s.verification}))
  return '继续原会话中已经确认的 Shaco 计划，从 ' + remaining[0].id + ' 开始。已完成的步骤仅作上下文，禁止重新执行：'
    + JSON.stringify(completed) + '\n' + executionPrompt({ ...plan, steps: remaining })
}
