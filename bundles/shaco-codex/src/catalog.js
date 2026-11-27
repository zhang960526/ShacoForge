import {JsonRpcLineTransport} from '@deepseek-ai/dsh-sdk-protocol'
import {codexAppServerArgv,disposeCodexChild} from 'official-codex-run'
import {launchCodex} from './launch.js'

export async function listModels(ctx,signal){
  const child=launchCodex(ctx,{argv:codexAppServerArgv(),cwd:import.meta.dirname,graceMs:3000,stdio:{stdin:'pipe',stdout:'pipe',stderr:'pipe'},signal})
  child.stderr?.resume()
  const wire=new JsonRpcLineTransport(child.stdout,child.stdin)
  try{
    wire.start()
    await wire.request('initialize',{clientInfo:{name:'shaco-forge',version:'0.1.0'},capabilities:{experimentalApi:false}},signal)
    wire.notify('initialized')
    const models=[],seen=new Set()
    let cursor=null
    do{
      const page=await wire.request('model/list',{cursor,limit:100},signal)
      for(const item of page.data){
        const efforts=item.supportedReasoningEfforts?.map(e=>e.reasoningEffort)??[]
        if(!item.hidden&&item.model&&efforts.length)models.push({id:item.model,name:item.displayName||item.model,efforts,defaultEffort:item.defaultReasoningEffort,isDefault:item.isDefault})
      }
      cursor=page.nextCursor
      if(cursor&&seen.has(cursor))throw Error('Codex 模型分页异常')
      seen.add(cursor)
    }while(cursor)
    if(!models.length)throw Error('Codex 没有返回可选模型')
    return models
  }finally{await disposeCodexChild(wire,child)}
}

