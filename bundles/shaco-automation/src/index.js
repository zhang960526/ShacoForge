import { randomUUID } from 'node:crypto'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { SANDBOX_MODES } from '@deepseek-ai/dsh-sandbox-policy'
import { MAIN, canHandleChildDecision, confirm, editDraftStep, emptyPlan, executionPrompt, pausePlan, resumePrompt, storedPlan, submit, updateReport } from './plan.js'
import { createExecutionSession, executionSettings } from './execution-session.js'

import { registerInquiries } from './inquiries.js'
import { createActivityPauses } from './activity-pause.js'
import { noticesOf } from './notifications.js'
import { createTaskStore, taskSummary } from './tasks.js'

export const inject = ['commands','tools','agents','subagents','connection','storageDomain','sessionController','llm','sessionProjections',
  'workspaceRegistry','workingDirectory','sessions','agentPresets','sandboxPolicy','approval']
const text = { type: 'string', required: true }
const list = { type: 'array', required: true, items: { type: 'string' } }
const receipt = { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] }
const executing = plan => plan?.phase === 'RUNNING' || plan?.phase === 'PAUSING'
// These RC3 tools resolve an explicit sandbox widening through their own approval service.
const escalationTools = new Set(['pwsh','bash','write','edit','apply_patch'])

async function executors(ctx, agent, signal) {
  const choices = [MAIN]
  const tool = ctx.tools.get('subagent', agent)
  const backend = ctx.subagents.getProvider('spawn')
  if (!backend || !tool?.parameters?.properties?.provider || !tool.parameters.properties.model ||
      ctx.subagents.resolveMaxDepth() < 1) return choices
  const parent = agent.model.current()
  const policy = ctx.sessionProjections.stateOf(agent.session, 'subagentModelSelectionPolicy')
  const routes = Array.isArray(policy) ? policy : parent ? [parent] : []
  for (const { provider, model } of routes) {
    if (!provider || !model) continue
    try {
      await ctx.llm.resolveModelInfo(provider, model, signal)
      choices.push({ id: JSON.stringify([provider, model]), label: '子 Agent · ' + provider + ' / ' + model, provider, model })
    } catch (error) { if (signal.aborted) throw error }
  }
  return choices
}

export async function apply(ctx) {
  const domain = await ctx.storageDomain.open({ name: 'shaco_plans', version: 1, tables: { plans: { valueSchema: storedPlan } } })
  const table = domain.table('plans')
  const tasks = createTaskStore(table, storedPlan)
  const { save } = tasks
  const planning = id => tasks.list(id).find(p => p.phase === 'PLANNING')
  // Pre-dual-session records can still finish in A. New drafts never own A's ordinary turns.
  const legacyWorker = id => tasks.list(id).find(p => !p.executionSessionId && p.requestId && p.phase !== 'FINISHED')
  const forWorker = id => tasks.worker(id) ?? legacyWorker(id) ?? planning(id)
  const queues = new Map()
  // Serialize a session's read-modify-write, including receipt and UI races.
  function enqueue(id, fn) {
    id = tasks.worker(id)?.sessionId ?? id
    const tail = (queues.get(id) ?? Promise.resolve()).then(fn)
    const settled = tail.catch(() => {})
    queues.set(id, settled)
    void settled.then(() => { if (queues.get(id) === settled) queues.delete(id) })
    return tail
  }
  const inquiryGuard=registerInquiries(ctx,tasks,receipt)
  const handoffs=new Set()
  const admissions=new WeakMap()
  const approvals=new Map()
  const starts = new Map()
  const activities = createActivityPauses(ctx,starts,forWorker,enqueue,save,tasks.all())
  ctx.effect(() => async () => { activities.dispose(); await Promise.all(queues.values()); await domain.close() }, 'Shaco plan storage')
  for (const plan of tasks.all()) {
    if (['SUBMITTING','RUNNING','PAUSING'].includes(plan.phase) || (plan.phase==='PAUSED' && plan.activityPause)) {
      await save({ ...plan, phase: 'UNKNOWN', issue: 'Host 已重启，执行结果待核对。不会自动重发。' }, {reset:true})
    }
    else if (plan.notifications?.some(n=>n.pending)) await save(plan,{reset:true})
  }

  ctx.commands.register({ name: 'shaco-plan', description: '根据当前对话生成 Shaco 计划', input: { hint: '[补充说明]' },
    async handler({ agent, rawInput, signal }) {
      try {
        return await enqueue(agent.id, async () => {
          if (tasks.worker(agent.id)) throw Error('请在来源对话生成新计划')
          if (agent.session.header.origin === 'subagent' || agent.status !== 'idle') throw Error('请在空闲的主对话生成计划')
          if (legacyWorker(agent.id)) throw Error('请先处理在主对话中执行的旧计划')
          const choices = await executors(ctx, agent, signal)
          signal.throwIfAborted()
          // An idle A can retry an interrupted generation without creating an orphan.
          const plan = planning(agent.id) ?? emptyPlan(agent.id, randomUUID(), choices)
          await save({ ...plan, choices })
          agent.followup(createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text:
            '根据当前对话的最终共识，只生成本次请求对应的独立自动化任务草案。已有任务各自执行；不要把新任务写成取消或替换旧任务。只反映本任务的最新要求。顶层 title 是整个计划的短标题：用户明确指定名称时原样沿用，否则用用户的语言概括本计划，中文约 10 字。goal 单独填写完整目标。按功能分组，每个小步骤填写 stage（功能名）和 title（任务短标题），同一功能的任务连续排列。只给实际要执行的任务分步骤。调用 shaco_submit_plan；不要实施。执行者字段只能使用以下 id：'
            + JSON.stringify(choices) + '\n补充说明：' + rawInput.trim() }] }))
          return { kind: 'success', text: '正在生成草案，生成后可在对话顶部的「自动化任务」中查看。' }
        })
      } catch (error) { return { kind: 'error', text: error.message } }
    },
  })
  ctx.tools.register(defineTool({ name: 'shaco_submit_plan', description: '提交当前会话的结构化草案，等待用户确认。不得执行草案。',
    parameters: { title: { ...text, description: '整份计划的单行短标题。优先使用用户指定的计划名称。' }, goal: text, scope: list, excluded: list, deliverables: list, steps: { type: 'array', required: true,
      items: { type: 'object', additionalProperties: false, properties: { stage: text, title: text, description: text, criterion: text, executor: text, role: { type: 'string' } } } } },
    output: receipt, async execute(args, exec) {
      return enqueue(exec.agent.id, async () => {
        await save(submit(planning(exec.agent.id), args))
        exec.concludeTurn()
        return '草案已保存，等待用户确认。'
      })
    },
  }), { when: ({ agent }) => Boolean(planning(agent.id)) })

  ctx.tools.register(defineTool({ name: 'shaco_report_step', description: '按确认版本报告一个步骤。只有核对完成条件后才报 COMPLETED，填写 verification。',
    parameters: { version: text, stepId: text, status: { ...text, enum: ['RUNNING','COMPLETED','FAILED','BLOCKED'] },
      result: text, verification: { type: 'string' } }, output: receipt,
    async execute(args, exec) {
      return enqueue(exec.agent.id, async () => {
        const current = forWorker(exec.agent.id)
        if (handoffs.has(exec.agent.id)) throw Error('请等待主控本次求决或审批工具返回后再上报')
        if (activities.has(exec.agent.id)) throw Error('正在等待原 Activity 的安全边界，暂不能上报步骤')
        const updated = updateReport(current, args)
        if (updated !== current) await save(updated)
        if (updated.phase === 'PAUSED') {
          exec.concludeTurn()
          return args.stepId + ' 已完成，计划已暂停，等待用户继续。'
        }
        return args.stepId + ' · ' + args.status
      })
    },
  }), { when: ({ agent }) => { const p=forWorker(agent.id); return executing(p) || (p?.phase==='PAUSED' && !!p.activityPause) } })

  // An ordinary user turn is still usable while its plan is parked. Do not
  // let an already-streaming plan turn or a late settlement start more work.
  const ordinaryTurns = new WeakMap()
  const controlIntents = new WeakMap()
  ctx.on('agent/inbox/claimed', ({agent, message, turn}) => {
    const source = message.source
    if (source?.kind !== 'user' || !source.rpcId) return
    controlIntents.delete(agent)
    if (source.principal || message.content.length !== 1 || message.content[0].type !== 'text') return
    const input=message.content[0].text.trim()
    const explicit=/^(?:请|先|现在|帮我|\s)*(暂停|继续|恢复)(?:自动化)?(?:任务|计划)[「“]([^」”]+)[」”][。！!\s]*$/.exec(input)
    const match = explicit ?? /^(?:请|现在|先|帮我|把|将|这个|当前|执行中的|已暂停的|的|\s)*(暂停|继续|恢复)(?:一下|当前|这个|执行|运行|的|Shaco|\s)*计划(?:的执行|执行|运行|吧)?[。！!\s]*$/i.exec(input)
      ?? /^(?:请|先|现在|帮我|\s)*(暂停|继续|恢复)(?:一下|当前|这个|刚才暂停的|已暂停的|正在执行的|的|\s)*(?:自动化)?(?:任务|计划)[。！!\s]*$/.exec(input)
      ?? /^(?:请|先|现在|帮我|\s)*(?:把|将)(?:当前|这个|刚才暂停的|已暂停的)?(?:自动化)?(?:任务|计划)(暂停|继续|恢复)(?:一下|吧)?[。！!\s]*$/.exec(input)
    if (!match) return
    const action = match[1] === '暂停' ? 'pause' : 'resume'
    const worker = tasks.worker(agent.id)
    const candidates = (worker ? [worker] : tasks.list(agent.id)).filter(p => !explicit || [p.version,p.title,p.goal].includes(explicit[2])).filter(p => action === 'pause' ? ['RUNNING','PAUSING'].includes(p.phase) : p.phase === 'PAUSED')
    if (candidates.length > 1) { controlIntents.set(agent,{ turn, ambiguous:true }); return }
    const plan = candidates[0]
    if (plan) controlIntents.set(agent,{turn,action,version:plan.version,controlRevision:plan.controlRevision ?? 0})
  })
  ctx.tools.register(defineTool({ name:'shaco_control_plan', description:'用户要求暂停或继续当前计划时调用，返回 Host 实际状态。',
    parameters:{}, output:receipt, async execute(_args,exec) {
      const intent = controlIntents.get(exec.agent)
      if (!intent || intent.turn !== ctx.agents.turnBoundaryOf(exec.agent.session).lastTurn) throw Error('需要当前用户明确要求暂停计划或继续计划')
      controlIntents.delete(exec.agent)
      if (intent.ambiguous) return '有多项任务符合条件，请指定任务，例如“暂停任务「完整标题或任务 ID」”，也可通过对应任务的按钮操作。'
      const result = await operate(exec.agent.id,intent.action,intent,exec.signal,exec.agent)
      if (exec.agent.id === (result.executionSessionId ?? result.sessionId) && result.phase !== 'PAUSING') exec.concludeTurn()
      return ({PAUSING:'暂停中，正在等待安全边界',PAUSED:'已暂停',RUNNING:'执行中',FINISHED:'已结束'})[result.phase] ?? result.phase
    },
  }), {when:({agent})=>controlIntents.has(agent) && controlIntents.get(agent).turn === ctx.agents.turnBoundaryOf(agent.session).lastTurn})
  ctx.tools.register(defineTool({name:'shaco_plan_status',description:'事实查询：按顶部列表顺序读取此对话各任务、执行状态及当前步骤，无需向 B 提问。提供 automationTaskId 可查询步骤、结果与近期事件。',parameters:{automationTaskId:{type:'string'}},output:receipt,
    async execute({automationTaskId},exec) {
      const worker=tasks.worker(exec.agent.id)
      const plans=worker?[worker]:tasks.list(exec.agent.id)
      return JSON.stringify(plans.filter(p=>!automationTaskId || p.version===automationTaskId).map(p=>{
        const step=p.steps.find(s=>s.status==='RUNNING')
        return {...taskSummary(p),activityPause:p.activityPause,currentStep:step?.id,childId:step?.childId,runId:step?.runId,
          ...(automationTaskId ? {steps:p.steps.map(({id,title,status,report,verification})=>({id,title,status,report,verification})),events:p.events?.slice(-12)} : {}),
          executionAgentStatus:ctx.agents.get(p.executionSessionId ?? p.sessionId)?.status ?? 'not-loaded',
          childAgentStatus:step?.childId ? ctx.agents.get(step.childId)?.status : undefined}
      }))
    },
  }),{when:({agent})=>tasks.list(agent.id).length>0 || !!tasks.worker(agent.id)})
  ctx.on('agent/pre-step', (payload, next) => {
    const {agent,turn,messages}=payload
    if (activities.has(agent.id)) return activities.checkpoint(payload,next)
    const p = forWorker(agent.id)
    if (p?.phase !== 'PAUSED') {
      ordinaryTurns.delete(agent)
      return next()
    }
    if (messages.some(m => m.source?.kind === 'user' && m.source.rpcId &&
        m.source.rpcId !== p.requestId && m.source.rpcId !== p.resumeRequestId)) ordinaryTurns.set(agent, turn)
    return ordinaryTurns.get(agent) === turn ? next() : Promise.resolve({kind:'reject'})
  })

  function refusal(exec) {
    if (activities.deny(exec)) return 'Activity 正在暂停，新的工具操作未执行。恢复后先核对已取得的结果。'
    const inquiry=inquiryGuard(exec)
    if (inquiry!==undefined) return inquiry || undefined
    const plan = exec.agent && forWorker(exec.agent.id)
    if (!plan || plan.phase === 'FINISHED') return
    if (exec.name === 'shaco_control_plan' && controlIntents.has(exec.agent)) return
    if (plan.phase === 'PAUSED') {
      if (ordinaryTurns.get(exec.agent) !== ctx.agents.turnBoundaryOf(exec.agent.session).lastTurn ||
          exec.name === 'shaco_report_step' || (exec.name === 'subagent' && plan.steps.some(s => s.name === exec.arguments?.name))) return '计划已暂停，等待用户继续'
      return
    }
    if (exec.name === 'run_code') return // Nested capabilities pass through this same guard.
    if (plan.phase === 'PLANNING') return exec.name === 'shaco_submit_plan' ? undefined : '仅允许提交计划草案'
    if (plan.phase === 'DRAFT' || plan.phase === 'SUBMITTING') return '计划尚未确认入队'
    if (plan.phase === 'UNKNOWN') return '计划状态待核对'
    if (exec.name === 'shaco_report_step') return
    const step = plan.steps.find(s => s.status === 'RUNNING')
    if (!step) return '请先报告本步骤 RUNNING'
    if (exec.name === 'subagent') {
      const route = plan.choices.find(c => c.id === step.executor)
      const a = exec.arguments
      if (step.attempted || !route?.provider || a?.name !== step.name || a.provider !== route.provider || a.model !== route.model ||
          a.agent_preset !== undefined || a.cwd !== undefined) return '委派身份或配置与确认版不符，或该步骤已经尝试过'
      return
    }
    if (exec.name === 'subagent_fork' || exec.name === 'send_message' || /subagent/i.test(exec.name)) return '请使用确认版的原生 subagent 委派'
    if (step.executor === 'main' || ['list_agents','wait_agent'].includes(exec.name)) return
    if (!canHandleChildDecision(plan,step,exec.agent.id)) return '此步骤交由所选子 Agent 执行，主控求决需等待匹配的子运行正常返回'
    if (exec.name !== 'ask_user_question') {
      if (!escalationTools.has(exec.name)) return '此步骤交由所选子 Agent 执行'
      const args=exec.arguments
      const mode=ctx.sandboxPolicy.resolve({session:exec.agent.session}).mode
      if (!SANDBOX_MODES.includes(mode) || SANDBOX_MODES.indexOf(args.sandbox_permissions)<=SANDBOX_MODES.indexOf(mode) ||
          typeof args.justification!=='string' || !args.justification.trim() || args.run_in_background)
        return '委派后的主控操作必须是有明确理由、确需原生单次审批的前台调用'
    }
    admissions.set(exec,{version:plan.version,stepId:step.id,runId:step.runId})
  }
  ctx.tools.guard(refusal)
  ctx.on('tools/execute', async (exec, next) => {
    const id = exec.agent?.id
    if (activities.deny(exec)) throw Error('Activity 暂停期间，尚未准入的工具不执行')
    const deniedInquiry=inquiryGuard(exec)
    if (deniedInquiry) throw Error(deniedInquiry)
    const admitted=admissions.get(exec)
    if (admitted) {
      const p=tasks.worker(id)
      const s=p?.steps.find(step=>step.status==='RUNNING')
      if (p?.version!==admitted.version || s?.id!==admitted.stepId || s.runId!==admitted.runId ||
          !canHandleChildDecision(p,s,id) || refusal(exec) || handoffs.has(id))
        throw Error('委派步骤已变更或已有主控操作正在等待')
      handoffs.add(id)
      try { return await dispatch(exec,next) }
      finally { handoffs.delete(id) }
    }
    return dispatch(exec,next)
  })
  async function dispatch(exec,next) {
    const id=exec.agent?.id
    if (id && exec.name==='ask_user_question' && tasks.worker(id)) {
      let awaitingLateReply=false
      try {
        const result=await next()
        awaitingLateReply=result.value?.pending===true
        return result
      } finally { if (!awaitingLateReply) notice(id,{settle:'question:'+exec.callId}) }
    }
    if (!id || exec.name !== 'subagent') return next()
    const admission = forWorker(id)
    if (!executing(admission)) {
      const denied = refusal(exec)
      if (denied) throw Error(denied)
      return next()
    }
    await enqueue(id, async () => {
      const p = forWorker(id)
      if (!executing(p) || p.version !== admission.version) throw Error('此计划已停止派发')
      const denied = refusal(exec)
      if (denied) throw Error(denied)
      await save({ ...p, steps: p.steps.map(s => s.status === 'RUNNING' ? { ...s, attempted: true } : s) })
    })
    return next()
  }

  // Native start precedes catalog publication. Buffer that edge until the durable child name identifies the step.
  function observe(id, fn) {
    void enqueue(id, fn).catch(error => ctx.logger.warn('Shaco 计划事件保存失败：%s', error.message))
  }
  async function changeStep(id, matches, change) {
    const p = forWorker(id)
    const index = p?.steps.findIndex(matches) ?? -1
    if (!executing(p) || index < 0) return
    const steps = p.steps.slice()
    steps[index] = { ...steps[index], ...change }
    await save({ ...p, steps })
  }
  ctx.on('subagent/start', info => {
    if (executing(forWorker(info.parentSessionId))) starts.set(info.id, info)
  })
  function notice(worker, update) {
    observe(worker,async()=>{
      const p=tasks.worker(worker)
      if (p && (update.add || noticesOf(p).some(n=>n.pending && n.id===update.settle))) await save(p,update)
    })
  }
  ctx.on('user-questions/request',async(request,next)=>{
    const worker=request.agent?.id
    if (!worker || !tasks.worker(worker)) return next()
    const id='question:'+(request.wait?.callId ?? randomUUID())
    const kind=request.questions[0]?.intent?.kind==='approval'?'approval':'question'
    notice(worker,{add:{id,kind,pending:true,detail:request.questions.map(q=>q.question).join('；')}})
    try { return await next() }
    finally { if (!request.wait?.timed) notice(worker,{settle:id}) }
  },{prepend:true})
  ctx.on('agent/inbox/inserted',({agent,message})=>{
    if (message.source?.kind==='user-question-reply' && tasks.worker(agent.id))
      notice(agent.id,{settle:'question:'+message.source.callId})
  })
  ctx.on('session/event', (session, event) => {
    if (event.type==='approval/asked') {
      const worker=tasks.worker(session.id)?session.id:starts.get(session.id)?.parentSessionId
      const p=worker && tasks.worker(worker)
      if (p && session.id===worker && (ctx.approval.overrideOf(session) ?? ctx.approval.config.policy)!=='never')
        notice(worker,{add:{id:'approval:'+event.data.id,kind:'approval',pending:true,detail:[event.data.toolName,event.data.reason].filter(Boolean).join(' · ')}})
      if(p) approvals.set(event.data.id,{version:p.version,worker,actor:session.id,policy:ctx.approval.overrideOf(session),...event.data})
    }
    if (event.type==='approval/decided') {
      const ask=approvals.get(event.data.id)
      if(ask && ask.actor===session.id){
        approvals.delete(ask.id)
        observe(ask.worker,async()=>{
          const p=tasks.worker(ask.worker)
          if(p?.version!==ask.version || (ask.actor!==ask.worker && !p.steps.some(s=>s.childId===ask.actor)))return
          const {id,actor,callId,toolName,reason,policy}=ask
          await save({...p,lastApproval:{id,actor,callId,toolName,reason,policy,outcome:event.data.outcome,at:Date.now()}},{settle:'approval:'+id})
        })
      }
    }
    if (event.type==='tool/result') activities.toolResult(session.id,event.data.message)?.catch(e=>ctx.logger.warn('暂停结果保存失败：%s',e.message))
    if (event.type === 'subagent/catalog' && executing(forWorker(session.id))) {
      const { name, childId } = event.data
      const start = starts.get(childId)
      if (!start || start.parentSessionId !== session.id) return
      observe(session.id, () => changeStep(session.id, s => s.attempted && s.name === name && !s.childId,
        { childId, runId: start.runId }))
    }
    if (event.type === 'request/header' && starts.has(session.id)) {
      const info = starts.get(session.id)
      const { provider, model } = event.data.header.config
      observe(info.parentSessionId, () => changeStep(info.parentSessionId, s => s.childId === session.id && s.runId === info.runId,
        { actualProvider: provider, actualModel: model }))
    }
  })
  ctx.on('subagent/end', info => {
    if (starts.get(info.id)?.runId !== info.runId) return
    starts.delete(info.id)
    if (activities.has(info.id)) observe(info.parentSessionId,() => activities.ended(info))
    if (!executing(forWorker(info.parentSessionId))) return
    observe(info.parentSessionId, () => changeStep(info.parentSessionId, s => s.childId === info.id && s.runId === info.runId,
      { stopReason: info.stopReason }))
  })

  async function handle(endpoint, request) {
    try {
      if (!request.headers.get('content-type')?.startsWith('application/json')) throw Error('需要 JSON 请求')
      const body = await request.json()
      const signal = request.signal
      if (endpoint === 'workers') {
        if (!Array.isArray(body?.ids) || body.ids.length > 256 || !body.ids.every(id => typeof id === 'string')) throw Error('无效的会话列表')
        return Response.json(body.ids.filter(id => tasks.worker(id)), {headers:{'Cache-Control':'no-store'}})
      }
      const id = body?.sessionId
      if (typeof id !== 'string' || !id) throw Error('缺少会话身份')
      if (endpoint === 'read-notices') {
        if (!Array.isArray(body.ids) || body.ids.length>512 || !body.ids.every(x=>typeof x==='string')) throw Error('通知编号无效')
        const read=new Set(body.ids)
        await enqueue(id,async()=>{
          for (const p of tasks.list(id)) if (noticesOf(p).some(n=>!n.read&&read.has(n.id))) await save(p,{read})
        })
      }
      if (endpoint === 'catalog' || endpoint==='read-notices') {
        const worker = tasks.worker(id)
        return Response.json({sessionId:id, originSessionId:worker?.sessionId ?? id, tasks:worker ? [] : tasks.list(id).map(p=>({...taskSummary(p),usesGoalAsTitle:!p.title,notifications:noticesOf(p)}))}, {headers:{'Cache-Control':'no-store'}})
      }
      if (endpoint === 'snapshot') {
        const candidates = body.version === undefined ? tasks.list(id) : []
        const plan = body.version === undefined ? tasks.worker(id) ?? (candidates.length === 1 ? candidates[0] : undefined) : tasks.access(id,body.version)
        if (!plan && body.version === undefined && !candidates.length) return Response.json(null)
        if (!plan) throw Error('此任务不属于当前会话或已不可用')
        return Response.json(plan, {headers:{'Cache-Control':'no-store'}})
      }
      if (endpoint === 'save-step') {
        const updated = await enqueue(id, async () => {
          const current = tasks.access(id,body.version)
          const next = editDraftStep(current, body)
          if (next !== current) await save(next)
          return next
        })
        return Response.json(tasks.access(id,updated.version))
      }
      if (!['execute','pause','resume'].includes(endpoint)) throw Error('未知操作')
      const updated = await operate(id,endpoint,body,signal)
      return Response.json(tasks.access(id,updated.version))
    } catch (error) { return Response.json({ error: error.message }, { status: 409 }) }
  }

  async function operate(id,endpoint,body,signal,caller) {
    return enqueue(id, async () => {
      const p = tasks.access(id,body.version)
      if (!p || p.version !== body.version) throw Error('计划版本已改变')
      if (endpoint !== 'execute' && body.controlRevision !== (p.controlRevision ?? 0)) return p // stale click
      if (endpoint === 'pause') {
        if (p.phase==='PAUSED' || p.phase==='PAUSING') return p
        return activities.pause(p,pausePlan(p))
      }
      const resume = endpoint === 'resume'
      if (resume && p.phase==='RUNNING') return p
      if (resume && p.activityPause) return activities.resume(p)
      if (!resume && p.requestId) return p // No replay, including uncertain admission.
      const continuation = resume ? resumePrompt(p) : undefined
      if (!resume && (body.draftRevision ?? 0) !== (p.draftRevision ?? 0)) throw Error('草案已有更新，请核对后再执行')
      const target = resume ? (p.executionSessionId ?? p.sessionId) : p.sessionId
      const found = await ctx.sessionController.resolveAgent(target)
      if ('error' in found) throw found.error
      let agent = found.agent
      if (agent.id !== target || agent.session.header.origin === 'subagent' || (agent.status !== 'idle' && !(resume && caller?.id === target))) throw Error('目标会话尚未就绪')
      const requestId = randomUUID()
      let plan
      const settings = resume ? undefined : executionSettings(ctx, agent)
      if (resume) {
        plan = { ...p, resumeRequestId:requestId, controlRevision:(p.controlRevision ?? 0) + 1 }
      } else {
        const rows = body.draftRevision === undefined ? body.steps : p.steps.map(({id, description, criterion, executor}) => ({id, description, criterion, executor}))
        plan = confirm(p, body.version, rows, await executors(ctx, agent, signal), requestId)
        plan.executionSessionId = 'session-' + randomUUID()
      }
      signal.throwIfAborted()
      if (!resume) await save(plan)
      const running = { ...plan, phase: 'RUNNING' }
      try {
        if (!resume) {
          agent = await createExecutionSession(ctx, settings, plan, signal)
          const permitted = await executors(ctx, agent, signal)
          if (plan.steps.some(step => !permitted.some(choice => choice.id === step.executor))) throw Error('执行会话不可使用已确认的委派模型')
        }
        await save(running)
        const ack = await ctx.sessionController.prompt({ sessionId: agent.id, requestId, mode: 'queue',
          content: [{ type: 'text', text: continuation ?? executionPrompt(plan) }] }, signal)
        if (!ack.accepted) throw Error('未取得接纳回执')
        return running
      } catch (error) {
        await save({ ...plan, phase: 'UNKNOWN', issue: '执行会话创建或投递结果待核对，禁止自动重发。' })
        throw error
      }
    })
  }
  for (const endpoint of ['catalog','read-notices','workers','snapshot','save-step','execute','pause','resume']) {
    ctx.effect(() => ctx.connection.fetch.register({ path: '/api/shaco-plan/' + endpoint, methods: ['POST'],
      requestBody: 'buffered', fetch: request => handle(endpoint, request) }), 'Shaco plan ' + endpoint)
  }
}
