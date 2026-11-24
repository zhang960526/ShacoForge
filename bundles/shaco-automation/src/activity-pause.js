// A parked pre-step retains RC3's own live activation. No model prompt or tool is replayed.
export function createActivityPauses(ctx, starts, forWorker, enqueue, save, recovered) {
  const stopped = new Set(recovered.filter(p => p.activityPause).map(p => p.activityPause.childId))
  const gates = new Map() // indexed by both participants, never by the origin conversation
  function release(g, proceed) {
    if (gates.get(g.childId) !== g) return
    gates.delete(g.childId)
    gates.delete(g.worker)
    g.signal.abort(proceed)
  }
  function bound(p, g) {
    const s = p?.steps.find(s => s.id === g.stepId)
    const run = starts.get(g.childId)
    return !g.uncertain && p?.version === g.version && p.executionSessionId === g.worker &&
      s?.status === 'RUNNING' && s.childId === g.childId && s.runId === g.runId &&
      !s.stopReason && run?.local && run.provider === 'spawn' && run.runId === g.runId && run.parentSessionId === g.worker
  }
  async function unknown(p, g, issue) {
    if (p.activityPause?.childId) stopped.add(p.activityPause.childId)
    try { await save({...p,phase:'UNKNOWN',issue}) }
    finally { if (g) release(g,false) }
  }
  async function pause(p, paused) {
    const s = p.steps.find(s => s.status === 'RUNNING')
    if (!p.executionSessionId || !s?.attempted || s.stopReason) return save(paused)
    const g = {worker:p.executionSessionId,version:p.version,stepId:s.id,childId:s.childId,runId:s.runId,denied:new Set(),signal:new AbortController()}
    if (!bound(p,g)) throw Error('无法确认本地执行身份，未暂停或重发 Activity')
    gates.set(g.worker,g)
    gates.set(g.childId,g)
    try { return await save({...paused,activityPause:{stepId:s.id,childId:s.childId,runId:s.runId}}) }
    catch (e) { release(g,false); throw e }
  }
  async function resume(p) {
    const g = gates.get(p.executionSessionId)
    if (p.phase === 'UNKNOWN') throw Error('原 Activity 状态待核对，禁止重发')
    if (p.phase !== 'PAUSED') throw Error('当前操作尚未停稳')
    const check = () => g?.parked && ctx.agents.get(g.childId)===g.parked && g.parked.status==='running' && bound(p,g) && g.childId===p.activityPause.childId &&
      g.runId===p.activityPause.runId && g.stepId===p.activityPause.stepId
    if (!check()) {
      await unknown(p,g,'原 Activity 等待点或身份已失效，禁止重发。')
      throw Error('原 Activity 无法核对')
    }
    const running = await save({...p,activityPause:undefined,phase:'RUNNING',controlRevision:(p.controlRevision ?? 0)+1})
    if (!check()) {
      await unknown(p,g,'恢复时原 Activity 已结束，禁止重发。')
      throw Error('原 Activity 已结束')
    }
    release(g,true)
    return running
  }
  async function checkpoint({agent,signal}, next) {
    if (stopped.has(agent.id)) return {kind:'reject'}
    const g = gates.get(agent.id)
    if (!g) return next()
    if (agent.id === g.childId) {
      try {
        // RC3 completes the whole foreground tool batch before entering this hook.
        await ctx.sessions.flush(agent.session)
        await enqueue(g.worker,async () => {
          if (gates.get(g.childId)!==g) return
          const p=forWorker(g.worker)
          if (!bound(p,g) || p.phase!=='PAUSING' || signal.aborted) {
            await unknown(p,g,'子 Agent 检查点与活动记录不符。')
            return
          }
          g.parked=agent
          await save({...p,phase:'PAUSED'})
        })
      } catch (e) {
        await enqueue(g.worker,() => gates.get(g.childId)===g && unknown(forWorker(g.worker),g,'无法确认子会话日志或暂停检查点。'))
        throw e
      }
    }
    // The wait is outside both the storage queue and RC3 tool admission.
    const wake=AbortSignal.any([signal,g.signal.signal])
    if (!wake.aborted) await new Promise(resolve => wake.addEventListener('abort',resolve,{once:true}))
    if (signal.aborted) await enqueue(g.worker,() => gates.get(g.childId)===g && unknown(forWorker(g.worker),g,'等待原 Activity 时会话被中断，禁止重发。'))
    return !signal.aborted && g.signal.signal.reason===true ? next() : {kind:'reject'}
  }
  function deny(exec) {
    const id=exec.agent?.id
    const g=gates.get(id)
    if (g && id===g.childId) g.denied.add(exec.callId)
    return !!g || stopped.has(id)
  }
  function toolResult(id, message) {
    const g=gates.get(id)
    if (!g || id!==g.childId || g.denied.delete(message.toolCallId) || !message.isError) return
    // An already-admitted body can fail after writing. Never replay it on resume.
    g.uncertain=true
    return enqueue(g.worker,()=>gates.get(id)===g && unknown(forWorker(g.worker),g,
      '暂停前已准入的工具返回错误，副作用待核对：'+message.toolCallId))
  }
  async function ended(info) {
    const g=gates.get(info.id)
    if (!g || g.runId!==info.runId) return
    const p=forWorker(g.worker)
    if (!g.parked && info.stopReason==='completed') {
      // Child's final reply beat the checkpoint. Let B verify it and park at the step boundary.
      await save({...p,activityPause:undefined})
      release(g,true)
    } else await unknown(p,g,'暂停期间原生子运行已结束，结果待核对。')
  }
  return {pause,resume,checkpoint,ended,deny,toolResult,has:id=>gates.has(id)||stopped.has(id),
    dispose(){for(const g of gates.values())release(g,false)}}
}
