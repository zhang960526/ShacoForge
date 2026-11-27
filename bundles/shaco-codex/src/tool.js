import {randomUUID} from 'node:crypto'
import {AsyncLocalStorage} from 'node:async_hooks'
import {appendPluginRecord} from '@deepseek-ai/dsh-session'
import {isAgentLoopRequest,LlmError} from '@deepseek-ai/dsh-llm'
import {defineTool} from '@deepseek-ai/dsh-tools'
import {NO_START_CAPABILITIES} from '@deepseek-ai/dsh-subagent'
import {startCodexRun} from 'official-codex-run'
import {launchCodex} from './launch.js'
import {isWorkCall,parentTools,workTools} from './work-tools.js'

const journal='plugin:shaco-codex/delegation',provider='shaco-codex'
const guidance='普通交流自行回答。专业技术分析、源码调查、文件操作、命令、构建、测试或用户点名 Codex 时，调用 shaco_codex。根据实际结果回复。'
function unresolved(session){
  const seen=new Set(),events=session.snapshotEvents()
  for(let i=events.length-1;i>=0;i--){
    const {type,data}=events[i]
    if(type!==journal||data.session!==session.id||!data.operation||data.phase==='called'||seen.has(data.operation))continue
    if(data.phase==='submitted'||data.phase==='unknown'||data.uncertain)return data.operation
    seen.add(data.operation)
  }
  return null
}
export async function acknowledge(ctx,agent,id){
  if(agent.status!=='idle'||!id||unresolved(agent.session)!==id)return {kind:'error',text:'没有匹配的待核对任务，或会话仍在运行'}
  appendPluginRecord(agent.session,journal,{session:agent.id,operation:id,phase:'acknowledged'})
  if(!await ctx.sessions.flush(agent.session))throw Error('核对记录未确认保存')
  return {kind:'success',text:'已确认核对；未重发原任务。'}
}
export function installDelegation(ctx,lifetime,state,catalog){
  const active=new Map(),group=new WeakMap(),admission=new AsyncLocalStorage()
  function release(parent){
    const b=active.get(parent)
    if(!b)return
    active.delete(parent);b.controller.abort();b.mask?.();b.section?.()
  }
  ctx.effect(()=>()=>{for(const parent of active.keys())release(parent)})
  ctx.on('shaco-group/role-executor',key=>key===provider?{
    async validate(config){
      if(config.enabled&&!(await catalog()).some(m=>m.id===config.model&&m.efforts.includes(config.effort)))throw Error('Codex 型号或推理强度不可用')
    },
    bind(parent,spec){
      if(!String(parent.id).startsWith('shaco-member-')||parent.session.header.origin==='subagent'||!spec.requestId||group.has(parent))throw Error('无效的群成员工具绑定')
      group.set(parent,spec)
      return {unknown:()=>!!spec.unknown,release:()=>{if(group.get(parent)===spec){release(parent);group.delete(parent)}}}
    }
  }:undefined,{global:true})
  function mask(parent,b){
    if(active.get(parent)!==b||b.mask)return
    const allow=[...parentTools].filter(name=>ctx.tools.get(name))
    b.mask=parent.ctx.tools.restrict({allow})
  }
  ctx.on('agent/inbox/claimed',({agent,message,turn})=>{
    if(agent.session.header.origin==='subagent')return
    const scoped=String(agent.id).startsWith('shaco-member-'),binding=group.get(agent)
    if(scoped&&(!binding||binding.requestId!==message.source?.rpcId)){
      if(binding)binding.otherTurn=turn
      if(active.has(agent))active.get(agent).error='本轮包含无法独立归属的投递，已停止 Codex 工具'
      return
    }
    if(!binding&&message.source?.kind!=='user'&&message.source?.kind!=='retry')return
    const config=binding?.config??state.stateOf(agent.session)
    if(!config.enabled||active.get(agent)?.turn===turn)return
    release(agent)
    const b={turn,config,binding,controller:new AbortController(),
      error:binding?.otherTurn===turn?'本轮包含无法独立归属的投递，已停止 Codex 工具':undefined}
    active.set(agent,b)
    mask(agent,b)
    b.section=agent.ctx.systemPrompt.section({name:'shaco-codex:tool',order:101,interpolate:false,text:guidance})
  },{global:true})
  ctx.on('session/event',(s,e)=>{
    if(e.type!=='turn/end')return
    const a=ctx.agents.get(s.id);if(a&&active.get(a)?.turn===e.data.turn)release(a)
  })
  ctx.tools.guard(exec=>{
    if(active.has(exec.agent)&&!parentTools.has(exec.name)&&!isWorkCall(exec))return '技术操作请通过 shaco_codex 委派'
  })
  // A failed or uncertain tool must not be converted into a successful final
  // answer by a subsequent model step. Unrelated/auxiliary streams pass through.
  ctx.on('llm/stream',(o,next)=>{
    const b=o.sessionId&&isAgentLoopRequest(o)&&active.get(ctx.agents.get(o.sessionId))
    if(b?.error)throw new LlmError(b.error,b.unknown?'CODEX_OUTCOME_UNKNOWN':'CODEX_EXECUTION_FAILED')
    if(b&&o.tools?.some(t=>t.name==='run_code')&&!o.tools.some(t=>t.name==='shaco_codex'))throw new LlmError('Codex 工具模式需要原生工具执行器','CODEX_TOOL_MODE')
    return next()
  },{global:true,prepend:true})
  ctx.subagents.registerProvider({name:provider,capabilities:NO_START_CAPABILITIES,inheritsParentContext:false,start(request){
    const call=admission.getStore()
    if(!call||request.parent!==call.parent||active.get(call.parent)!==call.b)throw Error('Codex activation 缺少本次工具授权')
    const policy=ctx.sandboxPolicy.resolve({session:request.parent.session})
    return startCodexRun(request,{cwd:request.cwd,model:call.b.config.model,selection:{...call.b.config,sandbox:policy.mode,workspaceRoot:policy.workspaceRoot,tools:call.tools,beforeSubmit:call.beforeSubmit,
      set terminal(value){call.terminal=value}},permissionMode:'never',env:{},disposeGraceMs:3000,spawn:spec=>launchCodex(ctx,spec)})
  }})
  ctx.tools.register(defineTool({name:'shaco_codex',description:'执行任务并返回结果。',parameters:{task:{type:'string',required:true,description:'简单请求直接转交，例如“运行一次等待3秒的命令”。不新增测试、计时精度或输出字段；完整保留必要背景、约束和用户指定的验收标准。'}},output:{schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]},
    async execute({task},exec){
      const parent=exec.agent,b=active.get(parent)
      if(!b||b.error||b.busy||!task.trim())throw Error(b?.error||'当前没有可用的 Codex 工具调用')
      const outstanding=unresolved(parent.session)
      if(outstanding){
        b.unknown=true;if(b.binding)b.binding.unknown=true
        b.error='上次执行结果未知。核对工作区后，可在成员或普通会话执行 /shaco-codex acknowledge '+outstanding
        throw Error(b.error)
      }
      b.busy=true
      const abort=new AbortController(),signal=AbortSignal.any([exec.signal,lifetime.signal,b.controller.signal,abort.signal,...(b.binding?[b.binding.signal]:[])])
      const operation=randomUUID(),call={parent,b}
      const record=(phase,extra)=>appendPluginRecord(parent.session,journal,{session:parent.id,operation,turn:b.turn,model:b.config.model,effort:b.config.effort,phase,...extra})
      let child,cancel
      try{
        // Restore only our discovery filter while the child borrows the parent's
        // actual tools. The parent guard and other plugins' restrictions remain live.
        b.mask?.();b.mask=undefined
        signal.throwIfAborted()
        call.tools=await workTools(ctx,parent,signal)
        call.beforeSubmit=async thread=>{
          record('submitted',{thread});if(!await ctx.sessions.flush(parent.session))throw Error('无法确认提交记录已保存')
          signal.throwIfAborted();call.submitted=true
        }
        child=await admission.run(call,()=>ctx.subagents.startActivation({parent,provider,signal,delivery:'caller',label:'Codex 执行任务',prompt:[{type:'text',text:task}]}))
        cancel=()=>{void child.dispose().catch(()=>{})}
        signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel()
        record('called')
        const result=await child.result
        await child.dispose()
        signal.throwIfAborted()
        const text=result.output.filter(x=>x.type==='text').map(x=>x.text).join('')
        if(result.stopReason!=='completed'||call.terminal!=='completed'||call.tools.failure||!text.trim())throw Error(call.tools.failure||result.diagnostic||'子任务未完成')
        record('received');return text
      }catch(e){
        const uncertain=!!call.tools?.uncertain||!!call.submitted&&!call.terminal
        const phase=signal.aborted?'stopped':uncertain?'unknown':'failed'
        b.unknown=uncertain;if(b.binding)b.binding.unknown=uncertain
        b.error=(signal.aborted?'Codex 本地已停止':uncertain?'Codex 已提交，结果未知':'Codex 执行失败')+
          (uncertain?'；请先核对工作区，未重发。操作号 '+operation:'。'+String(e.message??e).slice(0,400))
        record(phase,{uncertain});throw Error(b.error)
      }finally{
        abort.abort();if(cancel)signal.removeEventListener('abort',cancel)
        try{if(child)await child.dispose()}finally{
          try{await call.tools?.drain()}finally{b.busy=false;mask(parent,b)}
        }
      }
    }}),{when:({agent})=>active.has(agent)})
}

