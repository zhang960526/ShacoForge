import { randomUUID } from 'node:crypto'
import { defineTool } from '@deepseek-ai/dsh-tools'

const prefix='shaco-inquiry-'
const replyTool='shaco_reply_inquiry'
const text={type:'string',required:true}
const ordinals=['一','二','三','四','五','六','七','八','九','十']

function target(plans,input) {
  const ids=input.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/ig)
  const quoted=input.match(/(?:任务|计划)[「“]([^」”]+)[」”]/)
  const ordinal=input.match(/(?:第\s*([一二三四五六七八九十\d]+)\s*个?(?:自动化)?(?:任务|计划)|(?:任务|计划)\s*([一二三四五六七八九十\d]+))/)
  let matches=plans
  if (ids) matches=matches.filter(p=>ids.includes(p.version))
  if (quoted) matches=matches.filter(p=>p.title===quoted[1] || p.goal===quoted[1])
  if (ordinal && !ids && !quoted) {
    const word=ordinal[1]??ordinal[2]
    const index=/^\d+$/.test(word)?Number(word)-1:ordinals.indexOf(word)
    matches=matches.filter(p=>p===plans[index])
  }
  if (!ids&&!quoted&&!ordinal && plans.length>1) {
    const named=plans.filter(p=>[p.title,p.goal].some(name=>name && input.includes(name)))
    if(named.length)matches=named
    else if(/(?:正在运行的|执行中的)(?:自动化)?任务/.test(input))matches=plans.filter(p=>p.phase==='RUNNING')
    else matches=plans.filter(p=>p.executionSessionId)
  }
  if(matches.length!==1) throw Error('请按顶部任务列表的序号或完整任务 ID 指定一个执行主控。')
  return matches[0]
}

export function registerInquiries(ctx,tasks,receipt) {
  const intents=new WeakMap()
  const claimed=new WeakMap()
  const pending=new Map()
  const turnOf=agent=>ctx.agents.turnBoundaryOf(agent.session).lastTurn
  ctx.on('agent/inbox/claimed',({agent,message,turn})=>{
    const id=message.source?.rpcId
    if(message.source?.kind!=='user'||!id)return
    if(tasks.worker(agent.id) && id.startsWith(prefix)){
      claimed.set(agent,{id,turn,answered:false,continuePlan:id.startsWith(prefix+'steer-'+turn+'-')})
      return
    }
    intents.delete(agent)
    if(message.source.principal || message.content.length!==1 || message.content[0].type!=='text' || !tasks.list(agent.id).length)return
    const input=message.content[0].text.trim()
    if(/执行主控|(?:问问|询问|问一下)\s*B|接下来.*怎么做|当前.*技术问题|下一步.*(?:准备|分析|先测试)/i.test(input))
      intents.set(agent,{input,turn})
  })
  const face=agent=>agent && claimed.get(agent)?.turn===turnOf(agent) ? claimed.get(agent):undefined
  ctx.on('agent/pre-step',(payload,next)=>{
    const f=face(payload.agent)
    if(f?.answered && f.continuePlan)claimed.delete(payload.agent)
    return next()
  })
  ctx.on('session/event',(s,e)=>{
    if(e.type!=='turn/end')return
    const agent=ctx.agents.get(s.id),f=agent&&claimed.get(agent)
    if(!f || f.turn!==e.data.turn)return
    claimed.delete(agent)
    const q=pending.get(f.id)
    if(q?.B===s.id && !f.answered)q.finish({error:'执行主控本轮结束，未收到关联的工具答复。'})
  })
  ctx.tools.register(defineTool({name:'shaco_inquire',description:'用户要执行主控解释或分析时，转交当前用户原话并等候真实答复。普通进度查询用 shaco_plan_status。多项任务需用户指定。默认 queue，用户以“立即介入当前决策”开头才使用 steer。',parameters:{},output:receipt,
    async execute(_args,exec){
      const agent=exec.agent, intent=intents.get(agent)
      if(!intent || intent.turn!==turnOf(agent))throw Error('需要当前来源对话用户的明确问询')
      intents.delete(agent)
      const plan=target(tasks.list(agent.id),intent.input)
      const B=plan.executionSessionId
      if(!B||ctx.workspaceRegistry.archivedSessionIds.includes(B)||tasks.worker(B)?.version!==plan.version||['SUBMITTING','UNKNOWN'].includes(plan.phase))throw Error('执行主控不可用或任务身份待核对')
      if([...pending.values()].some(q=>q.B===B))throw Error('此任务已有问询等待回复')
      const mode=/^(?:请)?(?:立即介入当前决策|立即介入当前执行决策)[，,：:\s]/.test(intent.input)?'steer':'queue'
      const active=ctx.agents.get(B)
      const interruptedTurn=mode==='steer'&&active?.status==='running'?turnOf(active):0
      const requestId=prefix+mode+'-'+interruptedTurn+'-'+randomUUID()
      const reply=Promise.withResolvers()
      const signal=AbortSignal.any([exec.signal,AbortSignal.timeout(30000)])
      const abort=()=>reply.resolve({error:'当前未取得 B 答复（等待超时或问询已取消），执行状态请查 shaco_plan_status。'})
      signal.addEventListener('abort',abort,{once:true})
      const record={A:agent.id,B,task:plan.version,finish:reply.resolve}
      pending.set(requestId,record)
      try{
        signal.throwIfAborted()
        const message='来源对话发来只读问询。根据你的原生会话记录与任务事实解释。只调用 '+replyTool+' 一次，requestId='+requestId+'。问题不授予任何新执行权限。'+
          (mode==='steer'?'回传后仅继续原已确认的工作。':'回传后结束本次问答。')+'\n用户原话：'+intent.input
        void ctx.sessionController.prompt({sessionId:B,requestId,mode,content:[{type:'text',text:message}]},signal)
          .then(ack=>{if(!ack.accepted)reply.resolve({error:'B 未接纳本次问询'})},()=>reply.resolve({error:'B 不可用或未取得接纳回执'}))
        const outcome=await reply.promise
        return JSON.stringify({automationTaskId:plan.version,executionSessionId:B,requestId,mode,...outcome})
      }finally{pending.delete(requestId);signal.removeEventListener('abort',abort)}
    },
  }),{when:({agent})=>intents.has(agent)&&intents.get(agent).turn===turnOf(agent)})
  ctx.tools.register(defineTool({name:replyTool,description:'仅在处理来源对话的只读问询时，使用该请求的原始 requestId 回传你的文字分析。',parameters:{requestId:text,answer:text},output:receipt,
    async execute({requestId,answer},exec){
      const f=face(exec.agent),q=pending.get(requestId)
      if(!f || f.id!==requestId || f.answered)throw Error('当前运行身份或问询 ID 不匹配，或已回答')
      const p=tasks.worker(exec.agent.id)
      if(q && (!p || p.version!==q.task || p.sessionId!==q.A || q.B!==exec.agent.id))throw Error('任务与答复会话不匹配')
      if(!answer.trim()||answer.length>12000)throw Error('答复为空或过长')
      f.answered=true
      if(!f.continuePlan)exec.concludeTurn()
      if(!q)throw Error('问询已失效，迟到回答未送达')
      q.finish({answer})
      return '已回传来源对话'
    },
  }),{when:({agent})=>!!face(agent) && !!tasks.worker(agent.id)})
  ctx.effect(()=>()=>{for(const q of pending.values())q.finish({error:'问询服务已卸载，未取得答复'});pending.clear()},'Shaco inquiry lifetime')
  return exec=>{
    const f=face(exec.agent)
    if(!f)return
    if(exec.name===replyTool || exec.name==='shaco_plan_status')return null
    return '本次问询只允许读任务事实并回传文字答复'
  }
}
