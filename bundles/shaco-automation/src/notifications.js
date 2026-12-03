// The origin catalog reads these records; no notification is delivered to an agent inbox.
function terminal(plan, at) {
  const step = plan.steps.findLast(s => s.status !== 'PENDING')
  const kind = plan.phase === 'UNKNOWN' ? 'unknown' :
    plan.phase === 'FINISHED' ? ({COMPLETED:'completed',FAILED:'failed',BLOCKED:'blocked'})[step?.status] : undefined
  if (!kind) return
  return entry(plan, {id:plan.version + ':' + kind,kind,at,detail:
    kind === 'unknown' ? plan.issue || '执行结果待核对。' : step?.report || step?.verification || step?.title || ''})
}

function entry(plan, notice) {
  const index = plan.steps.findLastIndex(s => s.status !== 'PENDING')
  return {read:false,pending:false,step:index+1,total:plan.steps.length,...notice,detail:notice.detail.slice(0,2000)}
}

export function noticesOf(plan) {
  if (plan.notifications) return plan.notifications
  // A 0.5.0 row can supply its recorded outcome, but not earlier transient requests.
  const event = plan.events?.findLast(e => e.message === (plan.phase === 'UNKNOWN' ? '执行结果待核对' : '执行结束'))
  const previous = event && terminal(plan,event.at)
  return previous ? [previous] : []
}

export function nextNotices(previous, plan, at, update) {
  let rows = previous ? noticesOf(previous) : []
  let add = previous?.phase !== plan.phase && terminal(plan,at)
  if (update?.add) add = entry(plan,{at,...update.add})
  if (add && !rows.some(n=>n.id===add.id)) rows = [...rows,add]
  if (update?.settle || update?.reset || update?.read) rows=rows.map(n=>{
    if (n.pending && n.id===update.settle) return {...n,pending:false,settledAt:at}
    if (n.pending && update.reset) return {...n,pending:false}
    if (!n.read && update.read?.has(n.id)) return {...n,read:true}
    return n
  })
  return rows
}
