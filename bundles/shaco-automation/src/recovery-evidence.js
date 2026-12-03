// Older hosts cleared pending flags on restart without recording an actual settlement.
export async function oldInteractionsSettled(query, agent, plan, step, signal) {
  const number = plan.steps.indexOf(step)+1
  const unresolved = new Set(plan.notifications?.filter(n=>n.step===number && !n.settledAt &&
    (n.kind==='approval' || n.kind==='question')).map(n=>n.id))
  if (!unresolved.size) return true
  if (!query) return false
  const observation = await query.observeSession(agent.id,{signal,projectionMode:'none'})
  try {
    for (const e of observation.events) {
      if (e.seq < observation.inheritedEventCount) continue
      const d = e.data
      if (e.type==='approval/decided') unresolved.delete('approval:'+d.id)
      if (e.type==='user/message' && d.source?.kind==='user-question-reply')
        unresolved.delete('question:'+d.source.callId)
      if (e.type==='tool/result' && !d.message.isError && !d.error && unresolved.has('question:'+d.message.toolCallId)) {
        try {
          if (JSON.parse(d.message.content[0]?.text).answers?.length) unresolved.delete('question:'+d.message.toolCallId)
        } catch { /* No affirmative settlement in this receipt. */ }
      }
    }
    return !unresolved.size
  } finally { observation[Symbol.dispose]() }
}

// Read an immutable cut of B's own history, only for the step already bound to this review.
// An old receipt is evidence for the model, never a request to replay the tool.
export async function stepReceipt(query, agent, plan, step, turn, callId, signal) {
  if (!query) return
  const observation = await query.observeSession(agent.id,{signal,projectionMode:'none'})
  try {
    if (observation.header.id !== plan.executionSessionId || observation.header.origin === 'subagent') return
    let startCall, started = false, requested, relay, catalogued = false
    for (const e of observation.events) {
      if (e.seq < observation.inheritedEventCount) continue
      const d = e.data
      if (e.type === 'turn/start' && d.turn >= turn) break
      if (step.executor !== 'main') {
        if (e.type === 'subagent/catalog' && d.childId === step.childId && d.name === (step.attemptName ?? step.name)) catalogued = true
        if (!catalogued) continue
        const messages = e.type === 'agent/inbox/spliced' ? d.inserted : []
        for (const m of messages) {
          if (m.source?.senderSessionId !== step.childId) continue
          if (m.source.kind === 'agent-message') relay = m.content.slice(1)
          if (m.source.kind === 'subagent-settled') {
            if (m.source.stopReason !== 'completed') return
            const content = m.content.slice(2)
            const output = content.length ? content : relay
            if (output?.length) return {ref:'worker:'+step.childId+'/'+step.runId+'@'+e.seq,output}
            return
          }
        }
      } else if (e.type === 'tool/call') {
        if (d.name === 'shaco_report_step') {
          let a
          try { a = JSON.parse(d.arguments) } catch { continue }
          if (a.version === plan.version && a.stepId === step.id && a.status === 'RUNNING') startCall = d.callId
        } else if (started && d.callId === callId && !d.name.startsWith('shaco_') && d.name !== 'run_code') requested = d
      } else if (e.type === 'tool/result' && !d.message.isError && !d.error) {
        if (d.message.toolCallId === startCall) started = true
        if (requested && d.message.toolCallId === requested.callId) {
          const output = d.message.content.filter(block=>block.type==='text' && block.text.trim())
          if (!output.length) return
          if (requested.name === 'ask_user_question') {
            // A timed-out tool result is successful transport but supplies no answer.
            try { if (!JSON.parse(output[0].text).answers?.length) return } catch { return }
          }
          return {ref:requested.name+':'+callId+'@'+e.seq,output}
        }
      }
    }
  } finally { observation[Symbol.dispose]() }
}

// RC3 cancels an inbox wait by detaching its listeners and timer.
function abortedWait(name, isError, error) {
  return name === 'wait_agent' && isError === true && error?.code === 'ABORTED' && error.name === 'AbortError'
}

// Keep the native single-writer lease until the Store commits the retirement.
// Reading under this lease does not activate the old child or synthesize crash receipts.
export async function lockStoppedWorker(ctx, parent, step, signal) {
  const persistence = ctx.get('sessionPersistence')
  if (!persistence || ctx.agents.get(step.childId)) throw Error('原 Worker 仍驻留或持久化服务不可用，保持待核对')
  const handle = await persistence.open(step.childId,'write',{signal})
  try {
    if (handle.header.origin !== 'subagent' || handle.header.parentSession !== parent.id || handle.inheritedEventCount)
      throw Error('原 Worker 的会话归属不符')
    const parentLog = await ctx.get('sessionQuery').observeSession(parent.id,{signal,projectionMode:'none'})
    try {
      const name = step.attemptName ?? step.name
      if (!parentLog.events.some(e=>e.seq>=parentLog.inheritedEventCount && e.type==='subagent/catalog' &&
          e.data.childId===step.childId && e.data.name===name && e.data.childCreatedAt===handle.header.createdAt))
        throw Error('原 Worker 与主控目录不匹配')
    } finally { parentLog[Symbol.dispose]() }
    const {events} = await handle.read(0,undefined,{signal})
    const descriptor = events.find(e=>e.type==='subagent/descriptor')?.data
    const route = events.findLast(e=>e.type==='request/header')?.data.header.config
    if (descriptor?.provider!=='spawn' || route?.provider!==step.actualProvider || route?.model!==step.actualModel)
      throw Error('原 Worker 的本地运行与模型身份无法核实')
    const calls = new Map(), jobs = new Set(), approvals = new Set()
    for (const {type,data} of events) {
      if (type==='subagent/catalog') throw Error('旧 Worker 存在下级运行，任务保持待核对')
      if (type==='tool/call' && !['read','shaco_plan_status'].includes(data.name)) calls.set(data.callId,data.name)
      if (type==='tool/result' && abortedWait(calls.get(data.message.toolCallId),data.message.isError,data.error))
        calls.delete(data.message.toolCallId)
      if (type==='tool/result' && !data.message.isError && !data.error) {
        const id = data.message.toolCallId
        if (calls.get(id)==='ask_user_question') {
          try { if (!Array.isArray(JSON.parse(data.message.content[0]?.text).answers)) continue } catch { continue }
        }
        calls.delete(id)
      }
      if (type==='user/message' && data.source?.kind==='user-question-reply' && calls.get(data.source.callId)==='ask_user_question')
        calls.delete(data.source.callId)
      if (type==='tool/ptc-dispatch' && data.isError && !['read','shaco_plan_status'].includes(data.name) &&
          !abortedWait(data.name,data.isError,data.error))
        throw Error('原 Worker 的嵌套操作结果不确定')
      if (type==='tool/ptc-dispatch' && data.name==='ask_user_question' && !data.isError) {
        try { if (Array.isArray(JSON.parse(data.content[0]?.text).answers)) continue } catch { /* No settled answer. */ }
        calls.set(data.subCallId,'ask_user_question')
      }
      if (type==='job/registered') jobs.add(data.jobId)
      if (type==='job/settled' && data.producerReported && data.status==='completed') jobs.delete(data.jobId)
      if (type==='approval/asked') approvals.add(data.id)
      if (type==='approval/decided') approvals.delete(data.id)
    }
    if (calls.size || jobs.size || approvals.size) throw Error('原 Worker 有未核清的操作、作业或审批，不能重新派发')
    return handle
  } catch (error) {
    await handle.close()
    throw error
  }
}
