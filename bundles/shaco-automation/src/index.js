import { randomUUID } from 'node:crypto'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { SANDBOX_MODES } from '@deepseek-ai/dsh-sandbox-policy'
import { MAIN, appendSteps, canHandleChildDecision, confirm, editDraftStep, emptyPlan, executionPrompt, hasSettledWorker, originalCriteria, pausePlan, recoveryPrompt, recoveryStep, resumePrompt, storedPlan, submit, updateReport } from './plan.js'
import { createExecutionSession, executionSettings } from './execution-session.js'

import { registerInquiries } from './inquiries.js'
import { createActivityPauses } from './activity-pause.js'
import { noticesOf } from './notifications.js'
import { createTaskStore, currentStep, taskSummary } from './tasks.js'
import { lockStoppedWorker, oldInteractionsSettled, stepReceipt } from './recovery-evidence.js'

export const inject = ['commands','tools','agents','subagents','connection','storageDomain','sessionController','llm','sessionProjections',
  'workspaceRegistry','workingDirectory','sessions','agentPresets','sandboxPolicy','approval']
const text = { type: 'string', required: true }
const planVersion = { ...text, description:'已确认计划的 UUID，取 shaco_plan_status 返回的 automationTaskId。' }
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
  const retired = new Set(tasks.all().flatMap(p=>p.steps.flatMap(s=>[
    ...(s.failure && s.childId ? [s.childId] : []),
    ...(s.recoveryHistory ?? []).flatMap(h=>h.previousWorker ? [h.previousWorker.childId] : []),
  ])))
  const reviews = new WeakMap() // A click grants only its claimed message in this Host lifetime.
  const appendedAt = new WeakMap()
  const activities = createActivityPauses(ctx,starts,forWorker,enqueue,save,tasks.all())
  ctx.effect(() => async () => { activities.dispose(); await Promise.all(queues.values()); await domain.close() }, 'Shaco plan storage')
  for (const plan of tasks.all()) {
    if (['SUBMITTING','RUNNING','PAUSING'].includes(plan.phase) || (plan.phase==='PAUSED' && plan.activityPause)) {
      await save({ ...plan, phase: 'UNKNOWN', issue: 'Host 已重启，执行结果待核对。不会自动重发。' })
    }
    else if (plan.phase !== 'UNKNOWN' && plan.notifications?.some(n=>n.pending)) await save(plan,{reset:true})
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

  ctx.tools.register(defineTool({ name: 'shaco_report_step', description: '按确认版本报告步骤。只有当前步骤的全部验收条件已满足才报 COMPLETED，并填写实际 verification。部分完成仍需补齐。',
    parameters: { version: planVersion, stepId: text, status: { ...text, enum: ['RUNNING','COMPLETED','FAILED','BLOCKED'] },
      result: text, verification: { type: 'string' },
      originalVerification:{type:'string',description:'本步详情有 originalCriteria 时，逐项按原条件验收后填写实际依据。'},
      replaceRunId:{type:'string',description:'仅重派中断的 Worker 时填写已核实的旧 runId。'} }, output: receipt,
    async execute(args, exec) {
      return enqueue(exec.agent.id, async () => {
        const current = forWorker(exec.agent.id)
        if (handoffs.has(exec.agent.id)) throw Error('请等待主控本次求决或审批工具返回后再上报')
        if (activities.has(exec.agent.id)) throw Error('正在等待原 Activity 的安全边界，暂不能上报步骤')
        let base = current
        const review = reviews.get(exec.agent)
        let oldWorker
        let decisionProof
        if (args.replaceRunId !== undefined && current?.phase !== 'UNKNOWN') throw Error('重派请求已经失效')
        if (current?.phase === 'UNKNOWN') {
          const step = recoveryStep(current)
          if (!step || !reviewTurn(exec.agent,current) || review.readStepId !== args.stepId ||
              step.id !== args.stepId || recoveryBusy(exec.agent,current)) {
            throw Error('需要原主控在本次核对中读取可恢复的当前步骤，且无旧工作或交互在途')
          }
          // A reserved B may exist even if the original start failed before configuration finished.
          if (!current.steps.some(s => s.status === 'COMPLETED') && !exec.agent.session.snapshotEvents().some(e =>
            e.type === 'user/message' && e.data.source.kind === 'user' && e.data.source.rpcId === current.requestId))
            throw Error('尚无原计划在此会话开始执行的记录，计划保持待核对')
          base = {...current,phase:'RUNNING',issue:undefined}
          if (step.status === 'PENDING') {
            if (args.status !== 'RUNNING' || args.replaceRunId !== undefined) throw Error('未执行步骤必须先报 RUNNING，无需替换旧运行')
          } else {
            if (!review.interactionsSettled) throw Error('该步骤的旧问题或审批缺少结算证据，保持待核对')
            const proof = review.proof
            if (!proof || proof.stepSeq === ctx.agents.turnBoundaryOf(exec.agent.session).lastStepStartSeq ||
                !args.verification?.trim()) throw Error('须先取得实际成果或原生回执，再说明核验依据；证据不足时保持待核对')
            if (!['COMPLETED','RUNNING'].includes(args.status)) throw Error('恢复仅接受核验完成或继续剩余工作')
            if (args.status === 'RUNNING' && !proof.fresh) throw Error('补做前须只读核实现有成果；历史回执不能确认当前仍缺哪些操作')
            const record = {requestId:review.requestId,status:args.status,evidence:proof.ref,
              previousReport:step.report,previousVerification:step.verification,result:args.result,verification:args.verification}
            const next = {...step,recoveryHistory:[...(step.recoveryHistory ?? []),record]}
            if (step.executor !== 'main' && args.status === 'RUNNING' && step.attempted) {
              if (!step.runId || args.replaceRunId !== step.runId) throw Error('重派必须指定当前旧 runId')
              oldWorker = step
              decisionProof = proof
              record.previousWorker = {name:step.attemptName ?? step.name,childId:step.childId,runId:step.runId,
                actualProvider:step.actualProvider,actualModel:step.actualModel,stopReason:step.stopReason,wasPaused:!!current.activityPause}
              Object.assign(next,{attemptName:'sh-r-'+review.requestId.replaceAll('-','').slice(0,26),
                attempted:false,childId:undefined,runId:undefined,actualModel:undefined,actualProvider:undefined,stopReason:undefined})
              base.activityPause = undefined
            } else if (args.replaceRunId !== undefined) throw Error('此恢复动作不接受旧 runId')
            base.steps = current.steps.map(s=>s===step ? next : s)
          }
        }
        const updated = updateReport(base, args)
        if (oldWorker) {
          if (!(await executors(ctx,exec.agent,exec.signal)).some(c=>c.id===oldWorker.executor))
            throw Error('原确认模型路由当前不可用')
          const lease = await lockStoppedWorker(ctx,exec.agent,oldWorker,exec.signal)
          try {
            exec.signal.throwIfAborted()
            if (!reviewTurn(exec.agent,current) || reviews.get(exec.agent)!==review || review.proof!==decisionProof || recoveryBusy(exec.agent,current))
              throw Error('原运行或恢复回合已改变')
            retired.add(oldWorker.childId)
            await save(updated)
          } finally { await lease.close() }
        } else if (updated !== current) await save(updated)
        if (base !== current) {
          claimedExecution.set(exec.agent,review)
          review.decidedAt = ctx.agents.turnBoundaryOf(exec.agent.session).lastStepStartSeq
          if (updated.phase === 'FINISHED') exec.concludeTurn()
          const resumed = updated.steps.find(s=>s.id===args.stepId)
          if (args.status==='RUNNING' && resumed.attemptName)
            return '已确认剩余工作。用原生 subagent 派发一次，name='+resumed.attemptName+'，使用原确认路由；让 Worker 读取本步及前置结果，仅补：'+args.result
        }
        if (updated.phase === 'PAUSED') {
          exec.concludeTurn()
          return args.stepId + ' 已完成，计划已暂停，等待用户继续。'
        }
        return args.stepId + ' · ' + args.status
      })
    },
  }), { when: ({ agent }) => { const p=forWorker(agent.id); return executing(p) || (p?.phase==='PAUSED' && !!p.activityPause) || reviewTurn(agent,p) } })

  ctx.tools.register(defineTool({ name:'shaco_append_steps',
    description:'原执行主控为当前步骤追加任务，执行者来自已确认的计划。委派步骤须等待已绑定的 Worker 结算。新增任务若用于补齐当前步骤未达成的验收条件，必须填写 failure 并一次保存原失败和补充步骤。独立补充可省略 failure。',
    parameters:{
      version:planVersion, stepId:text,
      failure:{type:'object',additionalProperties:false,properties:{result:text,verification:text}},
      steps:{type:'array',required:true,items:{type:'object',additionalProperties:false,
        properties:{title:text,reason:text,description:text,criterion:text,executor:text}}},
    }, output:receipt,
    async execute(args,exec) {
      const agent = exec.agent
      return enqueue(agent.id,async()=>{
        const plan = tasks.worker(agent.id)
        if (plan?.executionSessionId !== agent.id || ctx.agents.get(agent.id) !== agent ||
            ctx.workspaceRegistry.archivedSessionIds.includes(agent.id)) throw Error('仅原执行主控可以追加任务')
        const source = currentStep(plan)
        const updated = appendSteps(plan,args)
        const previous = new Set(plan.steps.map(s=>s.id))
        const added = updated.steps.filter(s=>!previous.has(s.id))
        const delegated = source.executor !== 'main'
        const busy = () => activities.has(agent.id) || handoffs.has(agent.id) ||
          (delegated && (starts.has(source.childId) || ctx.agents.get(source.childId))) ||
          noticesOf(plan).some(n=>n.pending) || [...approvals.values()].some(a=>a.worker===agent.id) ||
          ctx.sessionProjections.stateOf(agent.session,'userQuestions')?.questions.active.length ||
          [agent.id,...(delegated ? [source.childId] : [])].some(id=>
            ctx.get('jobs')?.list(id).some(job=>job.owner===id && ['running','stopping'].includes(job.status)))
        if (busy() || ((args.failure || delegated) && !await oldInteractionsSettled(ctx.get('sessionQuery'),agent,plan,source,exec.signal)))
          throw Error('本步骤仍有待处理的操作、问题或审批，请先核对实际结果')
        if (added.some(step=>step.executor !== 'main')) {
          const allowed = await executors(ctx,agent,exec.signal)
          if (added.some(step=>!allowed.some(choice=>choice.id===step.executor))) throw Error('补充任务的执行者当前不可用')
        }
        const lease = delegated ? await lockStoppedWorker(ctx,agent,source,exec.signal) : undefined
        const retire = delegated && args.failure
        try {
          exec.signal.throwIfAborted()
          if (busy()) throw Error('本步骤仍有待处理的操作、问题或审批，请先核对实际结果')
          if (retire) retired.add(source.childId)
          try { await save(updated) }
          catch (error) {
            if (retire) retired.delete(source.childId)
            throw error
          }
        } finally { await lease?.close() }
        appendedAt.set(agent,ctx.agents.turnBoundaryOf(agent.session).lastStepStartSeq)
        if (updated.phase === 'PAUSED') exec.concludeTurn()
        return JSON.stringify({phase:updated.phase,currentStep:currentStep(updated)?.id,
          addedStepIds:added.map(s=>s.id),next:'重读最新步骤目录和当前步骤。'})
      })
    },
  }), { when: ({agent})=>{
    const plan = tasks.worker(agent.id)
    const step = currentStep(plan)
    return executing(plan) && step?.status==='RUNNING' && (step.executor==='main' || hasSettledWorker(plan,step))
  } })

  // An ordinary user turn is still usable while its plan is parked. Do not
  // let an already-streaming plan turn or a late settlement start more work.
  const ordinaryTurns = new WeakMap()
  const controlIntents = new WeakMap()
  const claimedExecution = new WeakMap()
  function reviewTurn(agent,plan) {
    const review = reviews.get(agent)
    return plan?.phase === 'UNKNOWN' && !!review?.turn && agent.status === 'running' && ctx.agents.get(agent.id) === agent &&
      plan.executionSessionId === agent.id && plan.resumeRequestId === review.requestId &&
      ctx.agents.turnBoundaryOf(agent.session).lastTurn === review.turn
  }
  function recoveryBusy(agent,plan) {
    const goal = ctx.get('goals')?.get(agent)
    const jobs = ctx.get('jobs')
    return ctx.workspaceRegistry.archivedSessionIds.includes(agent.id) ||
      agent.inbox.nextTurn.length || agent.inbox.nextStep.length ||
      handoffs.has(agent.id) || activities.has(agent.id) || noticesOf(plan).some(n => n.pending) ||
      [...approvals.values()].some(a => a.worker === agent.id) ||
      [...starts.values()].some(run => run.parentSessionId === agent.id) ||
      ctx.agents.list().some(a => a.session.header.parentSession === agent.id) ||
      ctx.sessionProjections.stateOf(agent.session,'userQuestions')?.questions.active.length ||
      (goal?.phase === 'active' && goal.activation === 'armed') ||
      [agent.id,...plan.steps.map(s=>s.childId).filter(Boolean)].some(id =>
        jobs?.list(id).some(job => job.owner === id && ['running','stopping'].includes(job.status)))
  }
  ctx.on('agent/inbox/claimed', ({agent, message, turn}) => {
    const source = message.source
    const review = reviews.get(agent)
    if (review) {
      if (!review.turn && source?.kind === 'user' && source.rpcId === review.requestId) review.turn = turn
      else reviews.delete(agent)
    }
    if (source?.kind !== 'user' || !source.rpcId) return
    const worker = tasks.worker(agent.id)
    if (worker?.phase === 'RUNNING' && source.rpcId === (worker.resumeRequestId ?? worker.requestId)) {
      claimedExecution.set(agent, {requestId:source.rpcId, turn})
    }
    controlIntents.delete(agent)
    if (source.principal || message.content.length !== 1 || message.content[0].type !== 'text') return
    const input=message.content[0].text.trim()
    const explicit=/^(?:请|先|现在|帮我|\s)*(暂停|继续|恢复)(?:自动化)?(?:任务|计划)[「“]([^」”]+)[」”][。！!\s]*$/.exec(input)
    const match = explicit ?? /^(?:请|现在|先|帮我|把|将|这个|当前|执行中的|已暂停的|的|\s)*(暂停|继续|恢复)(?:一下|当前|这个|执行|运行|的|Shaco|\s)*计划(?:的执行|执行|运行|吧)?[。！!\s]*$/i.exec(input)
      ?? /^(?:请|先|现在|帮我|\s)*(暂停|继续|恢复)(?:一下|当前|这个|刚才暂停的|已暂停的|正在执行的|的|\s)*(?:自动化)?(?:任务|计划)[。！!\s]*$/.exec(input)
      ?? /^(?:请|先|现在|帮我|\s)*(?:把|将)(?:当前|这个|刚才暂停的|已暂停的)?(?:自动化)?(?:任务|计划)(暂停|继续|恢复)(?:一下|吧)?[。！!\s]*$/.exec(input)
    if (!match) return
    const action = match[1] === '暂停' ? 'pause' : 'resume'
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
  function workerAssignment(agent) {
    const run = starts.get(agent.id)
    if (!run?.local || run.provider !== 'spawn' || ctx.agents.get(agent.id) !== agent ||
        agent.session.header.origin !== 'subagent' || agent.session.header.parentSession !== run.parentSessionId) return
    const plan = tasks.worker(run.parentSessionId)
    if (!executing(plan) || plan.executionSessionId !== run.parentSessionId) return
    const step = plan.steps.find(s => s.childId === agent.id && s.runId === run.runId &&
      s.executor !== 'main' && s.status === 'RUNNING' && s.attempted && !s.stopReason)
    if (step) return {plan,step}
  }
  const planFields = ['goal','scope','excluded','deliverables']
  ctx.tools.register(defineTool({name:'shaco_plan_status',description:'读取当前对话的任务状态。提供 automationTaskId 可查步骤结果与近期事件。执行主控 B 可省略任务 ID，按 section 或 stepId 读取确认原文。委派 Worker 无参数读取自身步骤，按 section 读取全局约束或可读步骤目录，按 stepId 读取已完成前置步骤的结果。',parameters:{
    automationTaskId:{type:'string'},
    section:{type:'string',enum:['plan',...planFields],description:'plan 返回有序步骤目录；goal、scope、excluded、deliverables 分别返回目标、范围、排除项、交付物。'},
    stepId:{type:'string',description:'按目录中的步骤 ID 读取该步完整定义、状态、执行报告及核验结果。与 section 二选一。'},
    evidenceCallId:{type:'string',description:'仅原主控核对中断的 main 步时，与 stepId 一同读取该步已知调用 ID 的原生业务结果。'},
  },output:receipt,
    async execute({automationTaskId,section,stepId,evidenceCallId},exec) {
      const worker=tasks.worker(exec.agent.id)
      const assignment = workerAssignment(exec.agent)
      if (assignment || section !== undefined || stepId !== undefined || evidenceCallId !== undefined) {
        const plan = assignment?.plan ?? worker
        if (!plan || (!assignment && plan.executionSessionId !== exec.agent.id) ||
            (automationTaskId !== undefined && automationTaskId !== plan.version)) throw Error('仅执行主控或当前绑定的 Worker 可读取自己的任务原文')
        const identity = {automationTaskId:plan.version}
        if (section !== undefined && stepId !== undefined) throw Error('请选择 section 或 stepId 其中一项')
        const reviewing = reviewTurn(exec.agent,plan) ? recoveryStep(plan) : undefined
        if (evidenceCallId !== undefined && (!reviewing || reviewing.id !== stepId ||
            reviewing.executor !== 'main' || reviewing.status !== 'RUNNING'))
          throw Error('仅当前恢复回合可读取中断主控步骤的业务回执')
        const own = assignment?.step
        const previous = own && plan.steps.slice(0,plan.steps.indexOf(own)).filter(s => s.status === 'COMPLETED')
        if (section === undefined) {
          if (own && stepId !== undefined && stepId !== own.id) {
            const prior = previous.find(s => s.id === stepId)
            if (!prior) throw Error('仅可读取自身步骤及已完成的前置结果')
            const {id,status,report,verification} = prior
            return JSON.stringify({...identity,step:{id,status,report,verification}})
          }
          const step = own ?? plan.steps.find(s => s.id === stepId)
          if (!step) throw Error('当前任务没有此步骤')
          let visibleStep = step.attemptName ? {...step,confirmedName:step.name,name:step.attemptName,
            remainingWork:step.recoveryHistory?.findLast(h=>h.status==='RUNNING')?.result} : step
          if (step.supplement) {
            const criteria = originalCriteria(plan,step.id)
            if (criteria.length) visibleStep = {...visibleStep,originalCriteria:criteria}
            if (own) {
              const source = plan.steps.find(s=>s.id===step.supplement.sourceStepId && s.failure)
              if (source) {
                const {id,criterion,report,failure} = source
                visibleStep = {...visibleStep,sourceFailure:{id,criterion,report,result:failure.result,verification:failure.verification}}
              }
            }
          }
          if (reviewing === step) {
            const review = reviews.get(exec.agent)
            review.readStepId = step.id
            if (step.status === 'RUNNING') review.interactionsSettled = await oldInteractionsSettled(ctx.get('sessionQuery'),exec.agent,plan,step,exec.signal)
            if (step.status === 'RUNNING' && (evidenceCallId || step.executor !== 'main')) {
              review.proof = undefined
              const proof = step.executor !== 'main' && step.stopReason !== 'completed' ? undefined :
                await stepReceipt(ctx.get('sessionQuery'),exec.agent,plan,step,review.turn,evidenceCallId,exec.signal)
              if (reviews.get(exec.agent) !== review || !reviewTurn(exec.agent,tasks.worker(exec.agent.id))) throw Error('恢复回合已失效')
              if (proof) {
                review.proof = {ref:proof.ref,stepSeq:ctx.agents.turnBoundaryOf(exec.agent.session).lastStepStartSeq,fresh:false}
                return JSON.stringify({...identity,step:visibleStep,evidence:proof})
              }
              if (evidenceCallId) throw Error('未找到本步骤匹配的成功业务回执')
            }
          }
          return JSON.stringify({...identity,step:visibleStep})
        }
        if (section === 'plan' && own)
          return JSON.stringify({...identity,stepId:own.id,completedStepIds:previous.map(s => s.id)})
        if (section === 'plan') return JSON.stringify({...identity,title:plan.title,phase:plan.phase,choices:plan.choices,
          steps:plan.steps.map(({id,stage,title,executor,status,supplement}) => {
            const route = plan.choices.find(choice => choice.id === executor)
            return {id,stage,title,executor,status,sourceStepId:supplement?.sourceStepId,provider:route?.provider,model:route?.model}
          })})
        if (!planFields.includes(section)) throw Error('未知的任务原文栏目')
        return JSON.stringify({...identity,[section]:plan[section]})
      }
      const plans=worker?[worker]:tasks.list(exec.agent.id)
      return JSON.stringify(plans.filter(p=>!automationTaskId || p.version===automationTaskId).map(p=>{
        const step=p.steps.find(s=>s.status==='RUNNING') ?? (['RUNNING','PAUSED','UNKNOWN'].includes(p.phase) ? currentStep(p) : undefined)
        return {...taskSummary(p),activityPause:p.activityPause,currentStep:step?.id,childId:step?.childId,runId:step?.runId,
          ...(automationTaskId ? {steps:p.steps.map(({id,title,status,report,verification,supplement,failure,originalVerification})=>
            ({id,title,status,report,verification,supplement,failure,originalVerification})),events:p.events?.slice(-12)} : {}),
          executionAgentStatus:ctx.agents.get(p.executionSessionId ?? p.sessionId)?.status ?? 'not-loaded',
          childAgentStatus:step?.childId ? ctx.agents.get(step.childId)?.status : undefined}
      }))
    },
  }),{when:async ({agent})=>{
    if (tasks.list(agent.id).length || tasks.worker(agent.id)) return true
    const run = starts.get(agent.id)
    if (!run?.local || run.provider !== 'spawn') return false
    // RC3 wakes the child and publishes its catalog entry in the same stack.
    // Let that entry join the origin's write queue before checking its durable binding.
    await Promise.resolve()
    await queues.get(tasks.worker(run.parentSessionId)?.sessionId)
    return !!workerAssignment(agent)
  }})
  ctx.on('agent/pre-step', (payload, next) => {
    const {agent,turn,messages}=payload
    if (retired.has(agent.id)) return {kind:'reject'}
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
    if (retired.has(exec.agent?.id)) return '旧 Worker 尝试已结束'
    if (sameDecisionBatch(exec.agent)) return '请先取得本次计划更新的回执，再执行后续工作'
    if (activities.deny(exec)) return 'Activity 正在暂停，新的工具操作未执行。恢复后先核对已取得的结果。'
    const inquiry=inquiryGuard(exec)
    if (inquiry!==undefined) return inquiry || undefined
    const plan = exec.agent && forWorker(exec.agent.id)
    if (!plan || plan.phase === 'FINISHED') return
    if (exec.name === 'shaco_control_plan' && controlIntents.has(exec.agent)) return
    if (plan.phase === 'PAUSED') {
      if (ordinaryTurns.get(exec.agent) !== ctx.agents.turnBoundaryOf(exec.agent.session).lastTurn ||
          exec.name === 'shaco_report_step' || (exec.name === 'subagent' && plan.steps.some(s => (s.attemptName ?? s.name) === exec.arguments?.name))) return '计划已暂停，等待用户继续'
      return
    }
    if (exec.name === 'run_code') return // Nested capabilities pass through this same guard.
    if (plan.phase === 'PLANNING') return exec.name === 'shaco_submit_plan' ? undefined : '仅允许提交计划草案'
    if (plan.phase === 'DRAFT' || plan.phase === 'SUBMITTING') return '计划尚未确认入队'
    if (exec.name === 'shaco_plan_status' && plan.executionSessionId === exec.agent.id) return
    if (plan.phase === 'UNKNOWN') {
      if (reviewTurn(exec.agent,plan)) {
        if (exec.name === 'shaco_report_step' && ['RUNNING','COMPLETED'].includes(exec.arguments?.status)) return
        const step = recoveryStep(plan)
        if (exec.name === 'read' && step?.status === 'RUNNING' && reviews.get(exec.agent).readStepId === step.id &&
            exec.arguments?.sandbox_permissions === undefined && !recoveryBusy(exec.agent,plan)) return
      }
      return '计划状态待核对'
    }
    if (exec.name === 'shaco_report_step' || exec.name === 'shaco_append_steps') return
    const step = plan.steps.find(s => s.status === 'RUNNING')
    if (!step) return '请先报告本步骤 RUNNING'
    if (exec.name === 'subagent') {
      const route = plan.choices.find(c => c.id === step.executor)
      const a = exec.arguments
      if (step.attempted || !route?.provider || a?.name !== (step.attemptName ?? step.name) || a.provider !== route.provider || a.model !== route.model ||
          a.agent_preset !== undefined || a.cwd !== undefined) return '委派身份或配置与确认版不符，或该步骤已经尝试过'
      return
    }
    if (exec.name === 'subagent_fork' || exec.name === 'send_message' || /subagent/i.test(exec.name)) return '请使用确认版的原生 subagent 委派'
    if (step.executor === 'main' || ['list_agents','wait_agent'].includes(exec.name)) return
    if (exec.name === 'read' && plan.executionSessionId === exec.agent.id && hasSettledWorker(plan,step) &&
        exec.arguments?.sandbox_permissions === undefined) return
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
  function sameDecisionBatch(agent) {
    const recovered = reviews.get(agent)?.decidedAt
    const appended = appendedAt.get(agent)
    if (recovered == null && appended == null) return false
    const seq = ctx.agents.turnBoundaryOf(agent.session).lastStepStartSeq
    return seq != null && (seq === recovered || seq === appended)
  }
  ctx.on('tools/execute', async (exec, next) => {
    const id = exec.agent?.id
    if (retired.has(id)) throw Error('旧 Worker 尝试已结束')
    if (sameDecisionBatch(exec.agent)) throw Error('请先取得本次计划更新的回执，再执行后续工作')
    if (activities.deny(exec)) throw Error('Activity 暂停期间，尚未准入的工具不执行')
    const deniedInquiry=inquiryGuard(exec)
    if (deniedInquiry) throw Error(deniedInquiry)
    if (tasks.worker(id)?.phase === 'UNKNOWN') {
      const denied = refusal(exec)
      if (denied) throw Error(denied)
      if (exec.name === 'read') {
        const review = reviews.get(exec.agent)
        review.proof = undefined
        const result = await next()
        if (!result.isError && typeof result.value?.path === 'string' && Array.isArray(result.value.lines) &&
            reviews.get(exec.agent) === review && reviewTurn(exec.agent,tasks.worker(id))) {
          review.proof = {ref:'read:'+exec.callId+' '+result.value.path,
            stepSeq:ctx.agents.turnBoundaryOf(exec.agent.session).lastStepStartSeq,fresh:true}
        }
        return result
      }
    }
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
  function checkStopped(agent) {
    const claim = claimedExecution.get(agent)
    if (!claim || agent.status !== 'idle') return
    observe(agent.id, async () => {
      const p = tasks.worker(agent.id)
      if (p?.phase !== 'RUNNING' || (p.resumeRequestId ?? p.requestId) !== claim.requestId ||
          ctx.agents.get(agent.id) !== agent || agent.status !== 'idle') return
      // RC3 closes each turn before retiring the driver; another turn may already be queued.
      const boundary = ctx.agents.turnBoundaryOf(agent.session)
      if (boundary.openTurnStartSeq !== null || boundary.lastTurn < claim.turn ||
          agent.inbox.nextTurn.length || agent.inbox.nextStep.length) return
      if (activities.has(agent.id) || handoffs.has(agent.id) || noticesOf(p).some(n => n.pending) ||
          Array.from(starts.values()).some(run => run.parentSessionId === agent.id)) return
      const step = currentStep(p)
      if (!step || (step.childId && !step.stopReason)) return
      const goal = ctx.get('goals')?.get(agent)
      if ((goal?.phase === 'active' && goal.activation === 'armed') ||
          ctx.get('jobs')?.list(agent.id).some(job => job.owner === agent.id && ['running','stopping'].includes(job.status))) return
      await save({...p, phase:'UNKNOWN', issue:`执行主控第 ${boundary.lastTurn} 轮已结束，未收到步骤 ${step.id} 的完成或终止上报，执行结果待核对。`})
    })
  }
  ctx.on('agent/status', ({agent, status}) => {
    if (status === 'idle') {
      reviews.delete(agent)
      checkStopped(agent)
    }
  })
  ctx.on('goal/changed', ({agent}) => checkStopped(agent))
  async function changeStep(id, matches, change) {
    const p = forWorker(id)
    const index = p?.steps.findIndex(s=>s.status==='RUNNING' && matches(s)) ?? -1
    if (!executing(p) || index < 0) return
    const steps = p.steps.slice()
    steps[index] = { ...steps[index], ...change }
    await save({ ...p, steps })
  }
  ctx.on('subagent/start', info => {
    if (!retired.has(info.id) && executing(forWorker(info.parentSessionId))) starts.set(info.id, info)
  })
  function notice(worker, update) {
    observe(worker,async()=>{
      const p=tasks.worker(worker)
      if (p && (update.add || noticesOf(p).some(n=>n.pending && n.id===update.settle))) await save(p,update)
    })
    if (update.settle) checkStopped(ctx.agents.get(worker))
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
    if (retired.has(message.source?.senderSessionId) && tasks.worker(agent.id)) {
      agent.inbox.remove(message.id)
      return
    }
    if (message.source?.kind==='user-question-reply' && tasks.worker(agent.id))
      notice(agent.id,{settle:'question:'+message.source.callId})
  })
  ctx.on('session/event', (session, event) => {
    if (event.type === 'job/settled') checkStopped(ctx.agents.get(session.id))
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
        checkStopped(ctx.agents.get(ask.worker))
      }
    }
    if (event.type==='tool/result') activities.toolResult(session.id,event.data.message)?.catch(e=>ctx.logger.warn('暂停结果保存失败：%s',e.message))
    if (event.type === 'subagent/catalog' && executing(forWorker(session.id))) {
      const { name, childId } = event.data
      const start = starts.get(childId)
      if (!start || start.parentSessionId !== session.id) return
      observe(session.id, () => changeStep(session.id, s => s.attempted && (s.attemptName ?? s.name) === name && !s.childId,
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
    checkStopped(ctx.agents.get(info.parentSessionId))
  })

  function clientSnapshot(plan) {
    if (plan?.phase === 'UNKNOWN' && plan.executionSessionId && plan.resumeRequestId &&
        reviews.get(ctx.agents.get(plan.executionSessionId))?.requestId === plan.resumeRequestId)
      return {...plan,reviewing:true}
    return plan
  }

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
        return Response.json(clientSnapshot(plan), {headers:{'Cache-Control':'no-store'}})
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
      return Response.json(clientSnapshot(tasks.access(id,updated.version)))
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
      if (resume && p.phase==='UNKNOWN') {
        if (!p.executionSessionId || !p.requestId || ctx.workspaceRegistry.archivedSessionIds.includes(p.executionSessionId))
          throw Error('原执行会话不可用，计划保持待核对')
        const found = await ctx.sessionController.resolveAgent(p.executionSessionId)
        if ('error' in found) throw found.error
        const agent = found.agent
        if (agent.id !== p.executionSessionId || ctx.agents.get(agent.id) !== agent || agent.session.header.origin === 'subagent')
          throw Error('恢复必须使用原执行主控')
        if (reviews.has(agent)) return p
        const requireIdle = () => {
          signal.throwIfAborted()
          if (ctx.agents.get(agent.id) !== agent || agent.status !== 'idle' || recoveryBusy(agent,p) ||
              ctx.agents.turnBoundaryOf(agent.session).openTurnStartSeq !== null)
            throw Error('原执行会话不可用或仍有待处理工作，计划保持待核对')
        }
        requireIdle()
        const requestId = randomUUID()
        const pending = await save({...p,resumeRequestId:requestId,controlRevision:(p.controlRevision ?? 0)+1})
        requireIdle()
        reviews.set(agent,{requestId})
        try {
          const ack = await ctx.sessionController.prompt({sessionId:agent.id,requestId,mode:'queue',
            content:[{type:'text',text:recoveryPrompt(p)}]},signal)
          if (!ack.accepted) throw Error('未取得恢复核对指令的接纳回执')
          return pending
        } catch (error) {
          reviews.delete(agent)
          throw error
        }
      }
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
