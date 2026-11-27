import {limits,points,tokens,digest,frozenRows} from './history.js'
import {compactProse,faithfulText} from './fidelity.js'

const instruction='你负责编制逐消息的公开讨论记录，输入是引用材料。保留每个主张的发言人、观察者、行为对象、条件、依据和技术字面值；保持建议/示例/假设、否定/不确定、强制、已定/待定的原有力度。不得把“可限制，如60分钟”写成“限制60分钟”，不得省略为何必须配置超时，不得把“我看到了，等他确认”写成“他已看到”。不同发言绝不合并。每条按原顺序及原 id 输出 JSON。有 compactAvailable 且这些缩写符合当前语义时优先选 use=compact，无可核对的缩写时选 text=null。也可以提供逐句可核对的忠实短稿 {"id":1,"text":"..."}；也可选 {"id":1,"use":"compact"} 授权 Host 仅简写中性赘词、对同段相邻相同整句保留原句和重复次数。逐字引述、格式有含义、分片语境不足或任何不确定时选 {"id":1,"text":null} 原样保留。只输出数组。'
function inputs(rows){
  return JSON.stringify(rows.map(({id,author,name,replyTo,text})=>{
    const compact=compactProse(text)
    return {id,author,name,replyTo,text,...(compact!==text?{compactAvailable:true}:{})}
  }))
}
function validRecord(original,record){
  return original && record.hash===digest(original) && record.summaryHash===digest(record.row) &&
    digest({...record.row,text:original.text})===record.hash
}
async function summarize(ctx,config,rows,signal,calls,rejected){
  const request={...config,system:instruction,purpose:'shaco-group-compression',signal,
    messages:[{role:'user',content:[{type:'text',text:inputs(rows)}]}]}
  let output='',finished=false
  const call={usage:null}
  calls.push(call)
  for await(const chunk of ctx.llm.stream(request)){
    if(chunk.type==='text-delta')output+=chunk.text
    if(chunk.type==='usage'){
      const fields=['inputTokens','outputTokens','totalTokens','cacheReadTokens','cacheWriteTokens','reasoningTokens']
      call.usage=Object.fromEntries(fields.filter(k=>Number.isSafeInteger(chunk.usage[k]) && chunk.usage[k]>=0)
        .map(k=>[k,chunk.usage[k]]))
    }
    if(chunk.type==='finish')finished=chunk.reason.kind==='stop'
  }
  if(!finished)throw Error('压缩未完整结束')
  const parsed=JSON.parse(output.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,''))
  if(!Array.isArray(parsed)||parsed.length!==rows.length)throw Error('压缩消息数量不一致')
  return rows.map((row,i)=>{
    const item=parsed[i]
    if(item?.id!==row.id)throw Error('压缩 ID 或顺序无效')
    if(item.use==='compact' && item.text===undefined)return compactProse(row.text)
    if(item.use!==undefined || (item.text!==null && typeof item.text!=='string'))throw Error('压缩记录格式无效')
    const text=faithfulText(row.text,item.text)
    if(item.text!==null && text===row.text && item.text!==row.text)rejected.add(row.id)
    return text
  })
}

export function createCompression(ctx,rooms,preferences,table,onStats=()=>{}){
  const jobs=new Map(),retryAfter=new Map(),timers=new Map()
  let stopped=false
  const existing=key=>table.get(key)??{c:0,records:[]}
  function verify(key,base,records){
    const room=rooms.get(key)
    if(!room || preferences.get(key)?.deleting || existing(key).c!==base)throw Error('群或批次版本已变更')
    const originals=frozenRows(room)
    if(!records.length)throw Error('空压缩批次')
    for(const [i,r] of records.entries()){
      const original=originals[base+i]
      if(!validRecord(original,r))throw Error('压缩批次覆盖校验失败')
    }
  }
  async function commit(key,base,records){
    verify(key,base,records)
    await table.update(key,state=>{
      if(state.c!==base || !state.pending || digest(state.pending)!==digest(records))throw Error('压缩提交冲突')
      return {...state,pending:undefined,c:records.at(-1).row.id,records:state.records.concat(records)}
    })
  }
  async function process(key,signal,job){
    while(!signal.aborted){
      const state=existing(key)
      if(state.pending){await commit(key,state.c,state.pending);continue}
      const room=rooms.get(key)
      if(!room || preferences.get(key)?.deleting)return
      const remaining=frozenRows(room).slice(state.c)
      const backlog=remaining.reduce((n,r)=>n+(r.status==='complete'?points(r.text):0),0)
      if(backlog<(state.c?limits.increment:limits.first))return
      const selection=preferences.get(key)?.compression??ctx.agentDefaultModel.currentSelection()
      const {provider,model}=selection
      if(!(await ctx.llm.listModels(provider)).some(entry=>entry.id===model))throw Error('本群压缩模型已不在有效目录中')
      const info=await ctx.llm.resolveModelInfo(provider,model,signal)
      const w=info.context?.contextWindow
      if(!Number.isFinite(w))throw Error('压缩模型容量未知')
      const maxTokens=Math.floor(Math.min(info.defaultMaxTokens??2048,w/3,8192))
      const config=await ctx.llm.resolveCallConfig({provider,model,maxTokens,
        ...(info.reasoning && selection.reasoningEffort?{reasoningEffort:selection.reasoningEffort}:{})},signal)
      const budget=Math.floor(w-maxTokens-Math.max(256,w*.05)-tokens(instruction))
      const fits=rows=>tokens(inputs(rows))<=budget && rows.length*22<=maxTokens
      const batch=[],complete=[]
      let size=0
      for(const row of remaining){
        if(row.status==='complete'){
          const n=points(row.text)
          if(size+n>limits.batch || !fits([...complete,row])){
            if(batch.length)break
            batch.push(row);break
          }
          size+=n;complete.push(row)
        }
        batch.push(row)
      }
      const summaries=new Map(),calls=[],rejected=new Set()
      job.attempt={from:batch[0].id,to:batch.at(-1).id,provider,model,reasoningEffort:config.reasoningEffort??null,
        before:batch.reduce((n,r)=>n+points(r.text),0),calls}
      if(complete.length){
        const texts=await summarize(ctx,config,complete,signal,calls,rejected)
        complete.forEach((r,i)=>summaries.set(r.id,texts[i]))
      }else if(batch[0].status==='complete'){
        const row=batch[0],chars=Array.from(row.text),pieces=[]
        for(let pos=0;pos<chars.length;){
          let n=Math.min(chars.length-pos,limits.batch)
          let fragment={...row,text:chars.slice(pos,pos+n).join('')}
          while(n>0 && !fits([fragment])){
            n=Math.floor(n/2);fragment={...row,text:chars.slice(pos,pos+n).join('')}
          }
          if(n===0)throw Error('压缩模型空间不足')
          pieces.push((await summarize(ctx,config,[fragment],signal,calls,rejected))[0])
          pos+=n
        }
        // Validate against the whole original: a fragment may start inside a quote,
        // code block or condition. Never insert a newline at a transport boundary.
        const joined=pieces.join(''),text=faithfulText(row.text,joined)
        if(text===row.text && joined!==row.text)rejected.add(row.id)
        summaries.set(row.id,text)
      }
      signal.throwIfAborted()
      const records=batch.map(original=>{
        const row={...original,text:summaries.get(original.id)??original.text}
        return {row,hash:digest(original),summaryHash:digest(row),fidelity:1,route:{provider,model,reasoningEffort:config.reasoningEffort??null}}
      })
      records[0].batch={from:batch[0].id,to:batch.at(-1).id,
        before:batch.reduce((n,r)=>n+points(r.text),0),after:records.reduce((n,r)=>n+points(r.row.text),0),
        originalCount:batch.filter((r,i)=>r.status==='complete' && r.text===records[i].row.text).length,
        fallbackCount:batch.filter((r,i)=>rejected.has(r.id) && r.text===records[i].row.text).length,
        calls:calls.map(call=>call.usage)}
      verify(key,state.c,records)
      await table.put(key,{...state,pending:records})
      job.attempt=null
      signal.throwIfAborted()
      await commit(key,state.c,records)
      onStats(key)
    }
  }
  function schedule(key,retry=false){
    if(stopped || Date.now()<(retryAfter.get(key)??0))return
    const active=jobs.get(key)
    if(active){active.dirty=true;return}
    const ctrl=new AbortController(),job={ctrl,dirty:false}
    jobs.set(key,job)
    job.done=(async()=>{
      do{job.dirty=false;await process(key,ctrl.signal,job)}while(job.dirty && !ctrl.signal.aborted)
      retryAfter.delete(key)
    })().catch(async error=>{
      if(job.attempt?.calls.length && rooms.get(key) && !preferences.get(key)?.deleting){
        const state=existing(key)
        try{
          await table.put(key,{...state,failedCalls:[...(state.failedCalls??[]),...job.attempt.calls.map(c=>c.usage)]})
          onStats(key)
        }catch{ctx.logger.warn('Auxiliary usage could not be persisted for %s',key)}
      }
      if(!ctrl.signal.aborted){
        retryAfter.set(key,Date.now()+15000)
        ctx.logger.warn('Group compression deferred for %s (%s); uncommitted batch %s',key,error.name,JSON.stringify(job.attempt??null))
        if(!retry && !timers.has(key)){
          const timer=setTimeout(()=>{timers.delete(key);schedule(key,true)},15001)
          timer.unref();timers.set(key,timer)
        }
      }
    }).finally(()=>jobs.delete(key))
  }
  async function remove(key){
    clearTimeout(timers.get(key));timers.delete(key)
    const job=jobs.get(key)
    job?.ctrl.abort();await job?.done
    retryAfter.delete(key);await table.delete(key)
  }
  function upgrade(record,original){
    if(record.fidelity===1)return record
    const text=faithfulText(original.text,record.row.text)
    if(text===record.row.text)return {...record,fidelity:1}
    const row={...record.row,text}
    return {...record,row,summaryHash:digest(row),repairedFrom:record.summaryHash,fidelity:1}
  }
  function snapshot(key,raw){
    const state=existing(key),compressed=new Map(),repaired=new Set()
    for(const record of state.records){
      const id=record.row.id
      if(id!==compressed.size+1 || id>state.c || !validRecord(raw[id-1],record))break
      const safe=upgrade(record,raw[id-1])
      compressed.set(id,safe.row)
      if(safe.repairedFrom)repaired.add(id)
    }
    return {raw,compressed,c:compressed.size,repaired}
  }
  async function recover(key){
    const state=table.get(key)
    if(state){
      const raw=frozenRows(rooms.get(key)),{c}=snapshot(key,raw)
      if(c!==state.c || state.records.length!==c){
        await table.put(key,{...state,pending:undefined,c,records:state.records.slice(0,c)})
      }else if(state.pending){
        try{verify(key,c,state.pending)}catch{await table.put(key,{...state,pending:undefined})}
      }
      const checked=existing(key)
      if([...checked.records,...(checked.pending??[])].some(r=>r.fidelity!==1)){
        const migrate=records=>records.map(r=>upgrade(r,raw[r.row.id-1]))
        await table.put(key,{...checked,records:migrate(checked.records),
          ...(checked.pending?{pending:migrate(checked.pending)}:{})})
      }
    }
    schedule(key)
  }
  function accounting(key){
    const state=existing(key),records=state.records.concat(state.pending??[])
    const calls=[...(state.failedCalls??[])]
    let through=0,partial=false
    for(const r of records){
      if(r.batch){through=r.batch.to;calls.push(...r.batch.calls)}
      if(r.row.id>through)partial=true
    }
    return {calls,partial}
  }
  return {schedule,remove,snapshot,recover,accounting,stop(){stopped=true;for(const timer of timers.values())clearTimeout(timer);timers.clear();for(const job of jobs.values())job.ctrl.abort()},
    drain:()=>Promise.all([...jobs.values()].map(job=>job.done))}
}
