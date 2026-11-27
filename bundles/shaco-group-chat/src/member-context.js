import {appendPluginRecord} from '@deepseek-ai/dsh-session'
import {isAgentLoopRequest} from '@deepseek-ai/dsh-llm'
import {defineTool} from '@deepseek-ai/dsh-tools'
import {authorizedHistory,digest,scopedPage,memberBudget,planDelivery,publicRow,readableRow,memberAddress} from './history.js'
import {repairProofValid} from './fidelity.js'

const journal='plugin:shaco-group/context-v1'
const scope=(b,session)=>({roomId:b.run.group.id,memberId:b.member.id,sessionId:session.id,createdAt:session.header.createdAt})
const matches=(record,key)=>Object.keys(key).every(k=>record[k]===key[k])
const whole=row=>({id:row.id,hash:digest(row)})
const textBlocks=m=>m.content.filter(b=>b.type==='text').map(b=>b.text)
function visible(session){
  return new Map(session.surface.nodes.flatMap(seq=>{
    const event=session.eventAt(seq),m=event&&session.deriveEventMessage(event)
    return m?[[m.id,{seq,m}]]:[]
  }))
}
function journalFor(session,b){
  const key=scope(b,session)
  return session.snapshotEvents().filter(e=>e.type===journal && matches(e.data,key)).map(e=>e.data)
}
function covers(receipt,surface){
  return receipt.sources.every(s=>{
    const actual=surface.get(s.id)
    return actual?.seq===s.seq && digest(textBlocks(actual.m))===s.hash
  })
}
function folded(records,surface,view){
  const ids=new Set(),fragments=new Map(),stale=new Set()
  for(const r of records){
    if(r.kind!=='receipt' || !covers(r,surface))continue
    let delivered
    for(const p of r.proofs){
      if(p.deliveredHash){
        const raw=view.raw[p.id-1]
        if(!raw || p.originHash!==digest(raw))continue
        if(!delivered){
          delivered=new Map()
          for(const s of r.sources){
            const msg=surface.get(s.id)?.m
            if(msg?.role!=='user')continue
            for(const text of textBlocks(msg)){
              try{
                const packet=JSON.parse(text)
                for(const row of [...(packet.未同步历史??[]),packet.当前用户消息??packet.当前接话来源]){
                  if(row?.id)delivered.set(row.id,digest(row))
                }
              }catch{ /* Only a recognized group delivery proves a readable row. */ }
            }
          }
        }
        if(delivered.get(p.id)!==p.deliveredHash)continue
        if(p.summaryHash && digest(view.compressed.get(p.id)??null)!==p.summaryHash){stale.add(p.id);continue}
        ids.add(p.id);continue
      }
      if(!view.raw[p.id-1] || p.hash!==digest(view.raw[p.id-1]))continue
      if(!repairProofValid(p,r,surface,view)){stale.add(p.id);continue}
      if(!p.form){ids.add(p.id);continue}
      const key=p.id+':'+p.form
      if(!fragments.has(key))fragments.set(key,[])
      fragments.get(key).push(p)
    }
  }
  for(const parts of fragments.values()){
    let end=0
    for(const p of parts.sort((a,b)=>a.start-b.start)){
      if(p.start>end)break
      end=Math.max(end,p.end)
    }
    if(end>=parts[0].total)ids.add(parts[0].id)
  }
  let m=0
  while(ids.has(m+1))m++
  for(const id of ids)stale.delete(id)
  return {ids,m,stale}
}
function sourcesFor(surface,actual){
  const sources=new Map()
  for(const {seq,m} of surface.values()){
    const key=m.role==='user'?m.source?.rpcId:m.role==='tool'&&!m.isError?m.toolCallId:null
    const sent=actual.get(m.id)
    if(!key || !sent)continue
    const blocks=textBlocks(m),transmitted=new Set(textBlocks(sent).map(digest))
    for(const text of blocks){
      const payload=digest(text)
      if(transmitted.has(payload))sources.set(JSON.stringify([m.role,key,payload]),{id:m.id,seq,hash:digest(blocks)})
    }
  }
  return sources
}
export function createMemberContext(ctx,sessions,rooms,checkpoints){
  async function saveIndex(b,session){
    if(!await ctx.sessions.flush(session))throw Error('成员上下文回执未持久化')
    const records=journalFor(session,b),surface=visible(session)
    const current=folded(records,surface,b.view)
    const key=scope(b,session),old=checkpoints.get(b.member.sessionId)
    const surfaceGeneration=session.surface.contentGeneration
    if(!old || !matches(old,key) || old.m!==current.m || old.surfaceGeneration!==surfaceGeneration)
      await checkpoints.put(b.member.sessionId,{...key,surfaceGeneration,m:current.m})
    return {...current,records,surface}
  }
  function recordIntent(b,intent){
    appendPluginRecord(b.agent.session,journal,{...scope(b,b.agent.session),kind:'intent',...intent})
  }
  async function confirmMain(b,o){
      const session=b.agent.session,records=journalFor(session,b),surface=visible(session)
      const actual=new Map(o.messages.map(m=>[m.id,m]))
      const sources=sourcesFor(surface,actual)
      const observed=new Set(records.filter(r=>r.kind==='receipt'&&covers(r,surface)).map(r=>r.intent))
      for(const intent of records.filter(r=>r.kind==='intent' && !observed.has(r.intent))){
        const source=sources.get(JSON.stringify([intent.role,intent.requestId??intent.callId,intent.payload]))
        if(source)appendPluginRecord(session,journal,{...scope(b,session),kind:'receipt',intent:intent.intent,
          sources:[source],proofs:intent.proofs})
      }
      b.reserved=0
      // Accounting failures never turn a valid native model request into a failed chat.
      await saveIndex(b,session)
  }
  ctx.on('llm/stream',(o,next)=>(async function*(){
    const b=sessions.get(o.sessionId)
    if(!isAgentLoopRequest(o) || !b?.agent || b.turn===undefined || b.ending || !b.view){yield*next();return}
    let confirmed=false
    for await(const chunk of next()){
      if(!confirmed && !o.signal?.aborted && !(chunk.type==='finish' && ['aborted','error'].includes(chunk.reason.kind))){
        confirmed=true
        try{await confirmMain(b,o)}catch{ctx.logger.warn('Member context checkpoint deferred for %s',b.member.id)}
      }
      yield chunk
    }
  })(),{global:true})
  async function prepare(b,view,current,delivery,parts,info,config){
    b.view=view
    const session=b.agent.session
    let covered=new Set()
    try{
      const saved=await saveIndex(b,session)
      covered=saved.ids
      if(saved.stale.size)delivery={...delivery,历史勘误:'旧摘要可能有误，以公开原文为准',涉及消息:[...saved.stale]}
      // A crash can leave an accepted prompt on the surface with its intent but
      // no main-call receipt. It will already be in the next native request.
      // Omit its duplicate here; only confirmMain may turn it into a receipt.
      const confirmed=new Set(saved.records.filter(r=>r.kind==='receipt'&&covers(r,saved.surface)).map(r=>r.intent))
      const pending=saved.records.filter(r=>r.kind==='intent'&&!confirmed.has(r.intent))
      if(pending.length){
        const native=new Map([...saved.surface].map(([id,item])=>[id,item.m]))
        const sources=sourcesFor(saved.surface,native),provisional=[]
        for(const intent of pending){
          const source=sources.get(JSON.stringify([intent.role,intent.requestId??intent.callId,intent.payload]))
          if(source)provisional.push({kind:'receipt',sources:[source],proofs:intent.proofs})
        }
        covered=folded([...saved.records,...provisional],saved.surface,view).ids
      }
    }catch{ctx.logger.warn('Member context evidence unavailable for %s',b.member.id)}
    const render=(row,summary)=>readableRow(row,b.run.names,summary)
    const key=current.author==='user'?'当前用户消息':'当前接话来源'
    const location='group-history://'+b.requestId+'/'
    const access={前缀:location,原文至:view.raw.length,压缩至:view.c}
    const packet={...delivery,历史查询:access,[key]:render(current,false)}
    if(b.run.names.some(m=>m.id!==b.member.id && m.name===b.member.name))packet.你的地址=memberAddress(b.member,b.run.names)
    const budget=memberBudget(ctx,b.agent,info,config,JSON.stringify(packet),parts)
    const plan=planDelivery(view.raw,view.compressed,covered,current.id,budget??0,render)
    b.history={location,session,budget:()=>memberBudget(ctx,b.agent,info,config,'',[])??512}
    if(plan.gaps)access.未同步=plan.gaps
    const history=plan.rows.length?JSON.parse(plan.text):[]
    const prompt=JSON.stringify({...(history.length?{未同步历史:history}:{}),...packet})
    // Bind each readable representation to its native prompt AND its frozen
    // original. A compressed representation also depends on that summary version.
    const proof=(row,shown,summary)=>({id:row.id,originHash:digest(view.raw[row.id-1]),deliveredHash:digest(shown),
      ...(summary?{summaryHash:digest(row)}:{})})
    const proofs=plan.rows.map((row,i)=>proof(row,history[i],plan.tier==='mixed' && view.compressed.has(row.id)))
    proofs.push(proof(current,packet[key],false))
    recordIntent(b,{intent:b.requestId,role:'user',requestId:b.requestId,payload:digest(prompt),proofs})
    return prompt
  }
  function permitted(agent){
    const b=sessions.get(agent?.id)
    return b && authorizedHistory(b,agent,rooms.get(b.run.group.id))?b:null
  }
  ctx.tools.register(defineTool({name:'shaco_group_history',
    description:'只读群历史。location=本轮前缀加 raw（原文）或 compressed（摘要）。from/to 是含端点的消息ID；keyword 搜正文。按 next.from/offset 续页，保留 to/keyword。chunk 为记录的 JSON 片段。',
    parameters:{location:{type:'string',required:true},from:{type:'integer'},to:{type:'integer'},keyword:{type:'string'},offset:{type:'integer'}},
    output:{schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]},
    execute(args,exec){
      const b=permitted(exec.agent)
      exec.signal.throwIfAborted()
      if(!b)throw Error('本次历史读取授权已失效')
      const page=scopedPage(b,args,Math.max(0,b.history.budget()-(b.reserved??0)))
      b.reserved=(b.reserved??0)+Buffer.byteLength(page.text)
      // Only a subsequent main request carrying the actual tool message can confirm it.
      recordIntent(b,{intent:b.requestId+':'+exec.callId,role:'tool',callId:exec.rootCallId??exec.callId,payload:digest(page.text),proofs:page.proofs})
      return page.text
    },
  }),{when:({agent})=>!!permitted(agent)})
  async function ownReply(b,row){
    const session=b.agent.session,surface=visible(session)
    const events=(b.assistantSeqs??[]).map(seq=>session.eventAt(seq))
    if(!events.length || events.some(e=>!e || !surface.has(e.data.message.id)))return
    const text=events.map(e=>textBlocks(e.data.message).join('')).filter(t=>t.trim()).join('\n\n')
    if(text!==row.text)return
    appendPluginRecord(session,journal,{...scope(b,session),kind:'receipt',intent:b.requestId+':own',
      sources:events.map(e=>({id:e.data.message.id,seq:e.seq,hash:digest(textBlocks(e.data.message))})),proofs:[whole(row)]})
    await saveIndex({...b,view:{...b.view,raw:[...b.view.raw,...b.run.group.messages.slice(b.view.raw.length).map(publicRow)]}},session)
  }
  return {prepare,ownReply}
}
