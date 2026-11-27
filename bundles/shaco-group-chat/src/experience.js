import {lastAssistantStreamChunk} from '@deepseek-ai/dsh-llm'
import {sessionStatsProjectionDefinition as stats} from 'rc3-session-stats'

// The claimed native turn is the attribution boundary, including all retries and tool steps.
export function settledMetrics(session,end,branch){
  const events=[]
  for(let seq=end.seq;seq>=0;seq--){
    const e=session.eventAt(seq)
    if(e?.data?.turn!==branch.turn)continue
    events.push(e)
    if(e.type==='turn/start')break
  }
  events.reverse()
  if(events[0]?.type!=='turn/start')return null
  const timing=stats.wire.view(events.reduce((state,e)=>stats.apply(state,e),stats.init()))
  // Same replacement boundary as tokenUsage: a step or retry opens one billing
  // bucket. A later settlement replaces its embedded sample, never adds it again.
  const calls=[]
  for(const e of events){
    if(e.type==='step/start'||e.type==='llm/retry-started')calls.push(null)
    if(calls.length && (e.type==='assistant/attempt'||e.type==='assistant/message')){
      const u=e.data.usage??lastAssistantStreamChunk(e.data.stream,'usage')?.usage
      if(u)calls[calls.length-1]=u
    }
  }
  return {memberId:branch.member.id,name:branch.member.name,...timing,calls}
}

export function toolOperation(data,time){
  let args
  try{args=typeof data.arguments==='string'?JSON.parse(data.arguments):data.arguments}catch{}
  const labels={read:'正在读取文件',write:'正在写入文件',edit:'正在编辑文件',bash:'运行命令',pwsh:'运行命令',powershell:'运行命令',shaco_group_history:'正在查询公开历史'}
  const label=Object.hasOwn(labels,data.name)?labels[data.name]:'正在调用工具'
  let object
  if(['read','write','edit'].includes(data.name)){
    const path=args?.file_path
    if(typeof path==='string' && !/[\r\n\x00-\x1f?#]/.test(path))object=path.slice(0,200)
  }else if(['bash','pwsh','powershell'].includes(data.name)){
    const cmd=typeof args?.command==='string'?args.command.trim():''
    const description=typeof args?.description==='string'?args.description.trim():''
    // RC3 shell cards use the call's human-readable description. Fall back to
    // the restricted command summary when the description contains credentials or echoes the command.
    const sensitive=/(?:bearer\s+\S+|(?:password|passwd|token|api[_-]?key|secret)\s*[:=]\s*\S+|:\/\/[^\s/@]+:[^\s/@]+@)/i
    if(description && !(cmd && description.includes(cmd)) && !sensitive.test(description)){
      object=description.replace(/\s+/g,' ').slice(0,200)
    }else{
      object=/^(?:pnpm|npm|yarn) (?:run )?(?:test|build|lint)$/.test(cmd)?cmd:
        /^(git|pnpm|npm|yarn|node|dotnet|python|cargo)(?:\s|$)/.exec(cmd)?.[1]
    }
  }else if(data.name==='shaco_group_history' && Number.isSafeInteger(args?.from))object='消息 #'+args.from
  return {label,object,since:time}
}

// RC3 Session history asks for 50 messages and two turns, capped at 500.
// A targeted jump uses its 200-message seek budget and starts a fresh window.
export function historyWindow(rows,{before,after,target}={}){
  let start,end
  if(after!==undefined){start=after;end=Math.min(rows.length,start+50)}
  else{
    end=Math.min(rows.length,before===undefined?rows.length:before-1)
    const size=target===undefined?50:200
    if(target!==undefined)end=Math.min(rows.length,target+Math.floor(size/2))
    start=end
    let turns=0
    while(start>0 && end-start<500 && (end-start<size || turns<2)){
      if(rows[--start].author==='user')turns++
    }
  }
  return rows.slice(start,end)
}
export function outlineRow(m){
  return {id:m.id,name:m.name,user:m.author==='user',preview:m.text.slice(0,240).replace(/\s+/g,' ').trim().slice(0,m.author==='user'?50:120)}
}
export function screenRow(m){
  const {runStats,...row}=m
  return row
}
export function groupStats(group,aux){
  const users=group.messages.filter(m=>m.author==='user')
  const members=new Map()
  let elapsed=0,measured=0,partial=false
  for(const m of users){
    const run=m.runStats
    if(!run){partial=true;continue}
    if(run.elapsed!==undefined){elapsed+=run.elapsed;measured++}
    if(!run.complete)partial=true
    for(const a of Object.values(run.attempts)){
      let row=members.get(a.memberId)
      if(!row){row={id:a.memberId,name:a.name,calls:[],steps:0,llmMs:0,toolMs:0,ttftMs:0,ttftSteps:0,decodeMs:0,decodeTokens:0};members.set(a.memberId,row)}
      for(const k of ['steps','llmMs','toolMs','ttftMs','ttftSteps','decodeMs','decodeTokens'])row[k]+=a[k]
      row.calls.push(...a.calls)
    }
  }
  return {rounds:users.length,partial,elapsed:measured?elapsed:null,members:[...members.values()].map(({calls,...m})=>({...m,tokens:tokenTotals(calls)})),
    tokens:tokenTotals([...members.values()].flatMap(m=>m.calls)),aux:tokenTotals(aux.calls),auxPartial:aux.partial,
    overall:tokenTotals([...members.values()].flatMap(m=>m.calls).concat(aux.calls))}
}
export function tokenTotals(calls){
  const sum={count:calls.length,samples:{},cacheInput:0,cacheHits:0,comparable:0}
  for(const u of calls){
    if(!u)continue
    const input=u.uncachedInputTokens??u.inputTokens,output=u.outputTokens,read=u.cacheReadTokens,write=u.cacheWriteTokens
    const total=u.totalTokens??([input,output,read,write].every(Number.isSafeInteger)?input+output+read+write:undefined)
    for(const [k,v] of Object.entries({input,output,read,total})){
      if(!Number.isSafeInteger(v)||v<0)continue
      sum[k]=(sum[k]??0)+v;sum.samples[k]=(sum.samples[k]??0)+1
    }
    if(Number.isSafeInteger(read)&&Number.isSafeInteger(total)&&Number.isSafeInteger(output)&&total-output>=read){
      sum.cacheInput+=total-output;sum.cacheHits+=read;sum.comparable++
    }
  }
  return sum
}
