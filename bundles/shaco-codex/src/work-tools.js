import {AsyncLocalStorage} from 'node:async_hooks'
import {randomUUID} from 'node:crypto'
import {projectToolSchema} from '@deepseek-ai/dsh-tools'
import {NativeToolExecutor} from '@deepseek-ai/dsh-tool-executor-native'

// Use the same registered operations, step admission, execution guards and
// approval pipeline as the parent. The child cannot supply an Agent or cwd.
const operations=new Set(['read','grep','glob','write','edit','pwsh','bash'])
export const parentTools=new Set(['shaco_codex','shaco_group_history','ask_user_question','session_search','session_event_search','session_event_read','session_trace','session_event_trace'])
const inner=new AsyncLocalStorage()
export function isWorkCall(exec){
  const token=inner.getStore()
  return token?.parent===exec.agent&&token.id===exec.callId&&token.name===exec.name
}
export async function workTools(ctx,parent,signal){
  const resolve=()=>ctx.tools.resolve({agent:parent,modelSelection:parent.model.current(),signal})
  const set=await resolve()
  let schemas
  try{schemas=ctx.tools.definitions(parent,set).filter(t=>operations.has(t.name)).map(t=>projectToolSchema(t,false))}
  finally{set.dispose()}
  const names=new Set(schemas.map(t=>t.name))
  const executor=new NativeToolExecutor(ctx)
  const seen=new Set(),pending=new Set()
  let failure,uncertain=false
  return {
    specs:schemas.map(t=>({name:'workspace_'+t.name,description:t.description,inputSchema:t.parameters})),
    get failure(){return failure},
    get uncertain(){return uncertain},
    drain:()=>Promise.allSettled([...pending]),
    invoke(params){
      const job=run(params);pending.add(job);job.then(()=>pending.delete(job),()=>pending.delete(job));return job
    },
  }
  async function run(p){
    const name=String(p.tool).replace(/^workspace_/,'')
    const response=(success,text)=>({success,contentItems:[{type:'inputText',text}]})
    try{
      signal.throwIfAborted()
      if(failure||p.tool!=='workspace_'+name||!names.has(name)||p.namespace||!p.callId||seen.has(p.callId))throw Error(failure||'Codex 工具请求未获授权')
      seen.add(p.callId)
      if(p.arguments?.sandbox_permissions||p.arguments?.run_in_background)throw Error('本次委派仅允许默认权限和前台工具')
      const toolSet=await resolve()
      try{
        const id='codex-'+randomUUID()
        const batch=await inner.run({parent,id,name},()=>executor.execute({agent:parent,toolSet,signal,
          calls:[{type:'tool-call',id,name,arguments:JSON.stringify(p.arguments)}]}))
        const r=batch.results[0].result
        const text=r.content.filter(b=>b.type==='text').map(b=>b.text).join('\n')
        if(r.isError)throw Error(text||'工作区工具执行失败')
        if(name==='pwsh'||name==='bash'){
          const v=r.value
          if(v.jobId){
            uncertain=true
            const jobs=ctx.get('jobs')
            jobs.kill(v.jobId,parent.id,'Codex 前台工具超时')
            const job=await jobs.wait(v.jobId,8000,parent.id)
            if(['running','stopping'].includes(job.status))throw Error('前台命令终态未确认')
            uncertain=false
            throw Error('Codex 命令超时，已停止任务')
          }
          if(v.exitCode!==0||v.aborted||v.timedOut||v.sandbox?.denied||v.sandbox?.runnerFailed)throw Error('命令未成功（退出码 '+v.exitCode+'）。'+text)
        }
        return response(true,text)
      }finally{toolSet.dispose()}
    }catch(e){failure=String(e.message??e).slice(0,600);return response(false,failure)}
  }
}

