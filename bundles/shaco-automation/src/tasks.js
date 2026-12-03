import {nextNotices} from './notifications.js'

export function processedStep(step) {
  return step.status === 'COMPLETED' || (step.status === 'FAILED' && !!step.failure)
}

export function currentStep(plan) {
  return plan?.steps.find(step => !processedStep(step))
}

// A plan version is its stable automation task ID. Historical rows retain their on-disk keys.
export function taskSummary(plan) {
  const active = plan.steps.findLast(step => step.status !== 'PENDING')
  const status = plan.phase === 'FINISHED' ? (['FAILED','BLOCKED'].includes(active?.status) ? active.status : 'COMPLETED') : plan.phase
  return { automationTaskId: plan.version, originSessionId: plan.sessionId, executionSessionId: plan.executionSessionId,
    title: plan.title || plan.goal || '正在生成计划', summary: active?.title || plan.deliverables[0] || plan.goal,
    lastApproval:plan.lastApproval, phase: plan.phase, status, completed: plan.steps.filter(s => s.status === 'COMPLETED').length,
    processed: plan.steps.filter(processedStep).length, total: plan.steps.length }
}

export function taskHistory(before, plan, at) {
  const added = []
  if (plan.lastApproval && before?.lastApproval?.id!==plan.lastApproval.id) added.push((plan.lastApproval.actor===plan.executionSessionId?'执行主控':'子 Agent')+' · '+plan.lastApproval.toolName+' · '+plan.lastApproval.outcome+(plan.lastApproval.policy?' · policy='+plan.lastApproval.policy:'')+' · '+(plan.lastApproval.reason??''))
  if ((before?.draftRevision ?? 0) !== (plan.draftRevision ?? 0)) added.push('已保存步骤修改')
  const previous = new Map(before?.steps.map(step => [step.id, step]))
  for (const step of plan.steps) {
    const old = previous.get(step.id)
    if (!old && step.supplement) added.push(step.id + ' · 追加任务 · ' + step.supplement.sourceStepId + ' · ' + step.title)
    if (step.childId && !old?.childId) added.push(step.id + ' · 已启动子 Agent')
    if (step.stopReason && !old?.stopReason) added.push(step.id + ' · 子 Agent ' + step.stopReason)
    if (step.status !== 'PENDING' && old?.status !== step.status)
      added.push(step.id + ' · ' + step.title + ' · ' + ({RUNNING:'执行中',COMPLETED:'已完成',FAILED:'失败',BLOCKED:'受阻'})[step.status])
  }
  if (before?.phase !== plan.phase)
    added.push(({PLANNING:'开始生成计划',DRAFT:'草案待确认',SUBMITTING:'已确认执行',RUNNING:'正在执行',PAUSING:'已请求暂停',PAUSED:'已暂停',FINISHED:'执行结束',UNKNOWN:'执行结果待核对'})[plan.phase])
  return [...(before?.events ?? []), ...added.map(message => ({at,message}))].slice(-128)
}

export function createTaskStore(table, schema) {
  const keys = new Map(), origins = new Map(), workers = new Map()
  function index(key, p) {
    keys.set(p.version, key)
    if (!origins.has(p.sessionId)) origins.set(p.sessionId, new Set())
    origins.get(p.sessionId).add(p.version)
    if (p.executionSessionId) workers.set(p.executionSessionId, p.version)
  }
  for (const [key, plan] of table.entries()) {
    if (!keys.has(plan.version) || key === plan.sessionId) index(key, plan)
  }
  const get = version => keys.has(version) ? table.get(keys.get(version)) : undefined
  const list = id => Array.from(origins.get(id) ?? [], get).reverse().sort((a,b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  const worker = id => get(workers.get(id))
  const access = (id, version) => {
    const p = get(version)
    return p && (p.sessionId === id || p.executionSessionId === id) ? p : undefined
  }
  async function save(plan, noticeUpdate) {
    const previous = get(plan.version)
    const at = Date.now()
    const value = schema.parse({...plan, notifications:nextNotices(previous, plan, at, noticeUpdate), createdAt: previous ? previous.createdAt : at, events: taskHistory(previous, plan, at)})
    const key = keys.get(plan.version) ?? plan.version
    await table.put(key, value)
    index(key, value)
    return value
  }
  return { list, worker, access, save, all: () => Array.from(keys.keys(), get) }
}
