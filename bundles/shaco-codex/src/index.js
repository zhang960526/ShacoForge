import {z} from 'zod'
import {appendPluginRecord} from '@deepseek-ai/dsh-session'
import {installDelegation,acknowledge} from './tool.js'
import {listModels} from './catalog.js'

export const inject=['sessionProjections','commands','connection','agents','sessions','llm','tools','subagents','subprocess','sandboxPolicy']
const record='plugin:shaco-codex/selection'
const selection=z.object({enabled:z.boolean(),model:z.string(),effort:z.string()})
const defaults={enabled:false,model:'',effort:''}
const ordinary=agent=>agent.session.header.origin!=='subagent'&&!String(agent.id).startsWith('shaco-member-')
export async function apply(ctx){
  const lifetime=new AbortController()
  ctx.effect(()=>()=>lifetime.abort())
  const state=await ctx.sessionProjections.register({
    key:'shacoCodexSelection',stateVersion:1,stateSchema:selection,init:()=>({...defaults}),
    apply:(prev,e)=>e.type===record?(selection.safeParse(e.data).data??prev):prev,
    wire:{viewSchema:selection,view:value=>value},
  })
  let cached,pending
  async function catalog(){
    if(cached)return cached
    if(!pending)pending=listModels(ctx,AbortSignal.any([lifetime.signal,AbortSignal.timeout(20000)]))
      .then(models=>{cached=models;return models}).finally(()=>{pending=undefined})
    return pending
  }
  ctx.effect(()=>ctx.connection.fetch.register({path:'/api/shaco-codex/models',methods:['POST'],requestBody:'buffered',async fetch(){
    try{return Response.json(await catalog(),{headers:{'cache-control':'no-store'}})}
    catch{return Response.json({error:'无法读取本地 Codex 模型列表，请检查 Codex 是否可用。'},{status:503})}
  }}),'Codex model list')
  ctx.commands.register({definitionId:'@shaco-forge/shaco-codex',name:'shaco-codex',description:'设置当前普通会话的 Codex 委派',recordInput:false,
    async handler({agent,rawInput,signal}){
      if(rawInput.trim().startsWith('acknowledge '))return acknowledge(ctx,agent,rawInput.trim().slice(12))
      if(!ordinary(agent))return {kind:'error',text:'仅支持普通会话'}
      const prior=state.stateOf(agent.session)
      const args=rawInput.trim().split(/\s+/)
      let value
      if(args.length===1&&args[0]==='off')value={...prior,enabled:false}
      else{
        if(args.length!==3||args[0]!=='on')return {kind:'error',text:'Codex 配置无效'}
        const model=(await catalog()).find(m=>m.id===args[1])
        if(!model?.efforts.includes(args[2]))return {kind:'error',text:'Codex 模型或推理强度不可用'}
        value={enabled:true,model:model.id,effort:args[2]}
      }
      signal?.throwIfAborted()
      if(agent.status!=='idle')return {kind:'error',text:'请等待当前任务结束后再切换'}
      appendPluginRecord(agent.session,record,value)
      if(!await ctx.sessions.flush(agent.session))return {kind:'error',text:'无法确认会话设置已保存'}
      return {kind:'success'}
    }})
  installDelegation(ctx,lifetime,state,catalog)
}
