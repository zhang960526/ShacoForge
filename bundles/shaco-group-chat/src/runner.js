import { randomUUID } from 'node:crypto'
import {frozenRows,publicRow,memberAddress,rolePrompt} from './history.js'
import {createMemberContext} from './member-context.js'
import {invitations,reserve} from './collaboration.js'
import {historyWindow,outlineRow,screenRow,settledMetrics,toolOperation} from './experience.js'

export function createRunner(ctx, rooms,compression,memberSync,roster,onSettled) {
  const live = new Map(), sessions = new Map(), readers = new Set()
  const lifetime = new AbortController()
  const context=createMemberContext(ctx,sessions,rooms,memberSync)
  const epoch = randomUUID()
  let revision=0
  const statsRevisions=new Map()
  function statsChanged(key){statsRevisions.set(key,(statsRevisions.get(key)??0)+1);notify()}
  function notify() {
    revision++
    for (const wake of [...readers]) wake()
  }
  function persist(run) {
    const copy = structuredClone(run.group)
    run.writes = run.writes.catch(() => {}).then(() => rooms.put(copy.id,copy)).then(()=>compression.schedule(copy.id))
    return run.writes
  }
  function pushText(branch, text) {
    if (branch.cancelled || (!branch.message && !text.trim())) return
    const {run, member} = branch
    if (!branch.message) {
      const g = run.group
      const used=branch.agent?.session.requestHeader()?.config
      const model=used?.model && (used.model!==member.model || used.provider!==member.provider)?used.model:member.modelName
      branch.message = {id:g.nextId++, author:member.id,name:member.name,avatar:member.avatar,
        model,...(used?.reasoningEffort?{reasoningEffort:used.reasoningEffort}:{}),at:Date.now(),text,status:'writing',mentions:[],replyTo:branch.current.id}
      branch.attempt.messageId=branch.message.id
      g.messages.push(branch.message)
      void persist(run).catch(() => { run.storageError = true })
    } else branch.message.text = text
    branch.updated=revision+1
    notify()
  }
  ctx.on('agent/inbox/claimed', ({agent,message,turn}) => {
    const b = sessions.get(agent.id)
    // A native next-step submission can share this turn with the group prompt.
    // Its model/tool costs cannot be exclusively attributed to the room.
    if(b && message.source?.rpcId!==b.requestId)b.otherClaim=turn
    if (b && message.source?.rpcId === b.requestId){
      b.turn=turn
      if(b.cancelled)queueMicrotask(()=>{if(!b.ending)b.agent?.cancel({kind:'user'},{keepInbox:true})})
    }
  },{global:true})
  ctx.on('agent/assistant-stream', ({agent,frame}) => {
    const b = sessions.get(agent.id)
    if (!b || b.turn === undefined) return
    if (frame.type === 'start') {
      b.streamAttempt = frame.turn === b.turn ? frame.attemptId : null
      b.partial = ''
    } else if (frame.type === 'chunk' && frame.attemptId === b.streamAttempt && frame.chunk.type === 'text-delta') {
      b.partial += frame.chunk.text
      pushText(b,b.committed+b.partial)
    }
  },{global:true})
  ctx.on('session/event',(session,e) => {
    const b = sessions.get(session.id)
    if (!b || b.turn === undefined) return
    if (!b.ending && !b.cancelled && e.type === 'approval/asked') { b.status='等待审批'; b.approvalSince=e.time; b.approvals.set(e.data.id,e.data); notify() }
    if (e.type === 'approval/decided' && b.approvals.delete(e.data.id)) { b.status=b.approvals.size?'等待审批':'正在回复'; notify() }
    if (e.data?.turn !== b.turn) return
    if(e.type==='tool/call'){b.tools.set(e.data.callId,toolOperation(e.data,e.time));notify()}
    if(e.type==='tool/result'){b.tools.delete(e.data.message.source.callId);b.since=e.time;notify()}
    if (e.type === 'assistant/message') {
      const text = e.data.message.content.filter(block=>block.type==='text').map(block=>block.text).join('')
      b.finalText=text
      if (text.trim()) {
        (b.assistantSeqs??=[]).push(e.seq)
        pushText(b,b.committed+text)
        b.committed += text+'\n\n'
      }
    }
    if (e.type === 'turn/end') {
      b.ending=e.data.reason.kind;b.errorCode=e.data.reason.error?.code
      if(b.otherClaim!==b.turn){
        try{const m=settledMetrics(session,e,b);if(m)b.run.userRow.runStats.attempts[b.requestId]=m}catch{ctx.logger.warn('Group turn statistics unavailable')}
      }
      statsChanged(b.run.group.id)
    }
  })
  function stop() {
    lifetime.abort()
    compression.stop()
    for(const run of live.values()){run.group.turn.stopped=true;run.group.queuePaused=true}
    for(const b of sessions.values())cancelBranch(b)
    notify()
  }

  function cancelBranch(b){
    b.cancelled=true
    b.controller.abort()
    if(b.turn!==undefined && !b.ending)b.agent?.cancel({kind:'user'},{keepInbox:true})
    else if(b.agent && b.turn===undefined){
      const msg=[...b.agent.inbox.nextTurn,...b.agent.inbox.nextStep].find(m=>m.source?.rpcId===b.requestId)
      if(msg && b.agent.inbox.remove(msg.id)){b.queueRemoved=true;b.removed.resolve()}
    }
    notify()
  }
  async function respond(run, member, attempt, view, cwd, delivery, permission, parts) {
    const current=view.raw[attempt.triggers[0]-1]
    const completion=Promise.withResolvers()
    const b = {member,run,attempt,current,requestId:attempt.id,done:completion.promise,removed:Promise.withResolvers(),controller:new AbortController(),approvals:new Map(),committed:'',partial:'',status:'正在回复'}
    b.since=Date.now();b.tools=new Map()
    sessions.set(member.sessionId,b)
    notify()
    let removeSection,toolBinding
    try {
      const signal = AbortSignal.any([lifetime.signal,b.controller.signal])
      const found = await ctx.sessionController.resolveAgent(member.sessionId)
      if ('error' in found) throw found.error
      const agent = b.agent = found.agent
      if (agent.session.header.origin === 'subagent' || ctx.workingDirectory.get(agent.session) !== cwd ||
          agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length) throw Error('成员会话当前不可用')
      const selection = {provider:member.provider,model:member.model,...(member.reasoningEffort ? {reasoningEffort:member.reasoningEffort} : {})}
      const config=await ctx.llm.resolveCallConfig(selection)
      const info=await ctx.llm.resolveModelInfo(member.provider,member.model)
      if(member.execution?.enabled){
        b.executor=ctx.bail('shaco-group/role-executor',member.execution.provider)
        if(!b.executor)run.group.issues.push({memberId:member.id,name:member.name,detail:'执行插件未启用，本次使用角色主模型 '+member.modelName})
      }
      // The public signature takes its route from the actual request header when text starts.
      const prompt=await context.prepare(b,view,current,delivery,parts,info,config)
      signal.throwIfAborted()
      if(ctx.agents.get(agent.id)!==agent || agent.status!=='idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length ||
        ctx.workingDirectory.get(agent.session)!==cwd)throw Error('成员会话状态已变化，请稍后重试')
      if(permission) ctx.permissionPresets.set(agent.session,permission)
      agent.model.select(selection)
      if(b.executor){
        if(!b.executor.bind)throw Error('请更新 Codex 插件以使用工具委派')
        toolBinding=b.executor.bind(agent,{config:member.execution,requestId:b.requestId,signal})
      }
      b.roleText=rolePrompt(member)
      removeSection = agent.ctx.systemPrompt.section({name:'shaco-group-chat:role',order:100,interpolate:false,text:b.roleText})
      b.submitted=true
      const ack = await ctx.sessionController.prompt({sessionId:agent.id,requestId:b.requestId,mode:'queue',
        content:[{type:'text',text:prompt},...parts]},signal)
      if (!ack.accepted){b.submitted=false;throw Error('成员未接纳本轮请求')}
      if(b.cancelled)cancelBranch(b)
      await Promise.race([agent.whenIdle(),b.removed.promise])
      if (b.cancelled || b.ending !== 'completed' || !b.message?.text.trim()) throw Error(b.cancelled || b.ending === 'aborted' ? '已停止' : '本次回复未完成'+(b.errorCode?'（'+b.errorCode+'）':''))
      const final=b.finalText??''
      if(final && b.message.text.endsWith(final)){
        const shift=b.message.text.length-final.length
        b.message.mentions=invitations(final,run.names,member.id).map(m=>({...m,start:m.start+shift,end:m.end+shift}))
      }
      attempt.state='complete'
      b.message.status='complete'
      b.status='已完成'
    } catch (error) {
      attempt.state=toolBinding?.unknown()||b.submitted&&!b.ending&&!b.queueRemoved?'unknown':b.cancelled||b.ending==='aborted'?'stopped':'failed'
      if (b.message) b.message.status=attempt.state==='unknown'?'unknown':'failed'
      b.status = attempt.state==='stopped'?'已停止':attempt.state==='unknown'?(b.cancelled?'本地已停止，执行结果未确认':'结果未知'):'回复失败'
      run.group.issues.push({attemptId:attempt.id,memberId:member.id,name:member.name,detail:attempt.state==='failed'?String(error?.message ?? '请查看成员会话').slice(0,300):b.status})
      ctx.logger.warn('Group member %s did not complete (%s)',member.id,b.ending ?? error?.code ?? 'session')
    } finally {
      toolBinding?.release()
      removeSection?.()
      b.approvals.clear()
      try{
        await persist(run)
        if(b.message?.status==='complete'){
          try{await context.ownReply(b,publicRow(b.message))}catch{ctx.logger.warn('Own reply receipt deferred for %s',member.id)}
        }
      }finally{sessions.delete(member.sessionId);completion.resolve();notify()}
    }
  }

  async function start(group,cwd,targets,user,permission,parts,uploads,retry){
    lifetime.signal.throwIfAborted()
    if(live.has(group.id))throw Error('本轮尚未结算')
    if(!retry){
      const row={id:group.nextId++,author:'user',name:'你',avatar:0,model:'',at:Date.now(),status:'complete',...user}
      group.messages.push(row)
      group.turn={userId:row.id,roster:group.members.map(m=>m.id),attempts:[],stoppedMembers:[],stopped:false,permission,uploads}
      group.issues=[]
    }
    const turn=group.turn,userRow=group.messages.find(m=>m.id===turn.userId)
    if(!userRow || frozenRows(group).length!==group.nextId-1)throw Error('群历史消息 ID 不连续，请核对原始记录')
    const requests=new Map(targets.map(m=>[m.id,retry?retry.triggers:[turn.userId]]))
    let batch=reserve(turn,requests,targets)
    if(!batch.length)throw Error('没有可用的回答机会')
    if(retry)retry.retried=true
    group.busy=true
    const previous=userRow.runStats
    userRow.runStats??={complete:false,attempts:{}}
    userRow.runStats.complete=false
    const run={group,userRow,writes:Promise.resolve(),names:roster(group).filter(m=>turn.roster.includes(m.id))}
    const started=Date.now(),priorElapsed=previous?.elapsed??0
    await rooms.put(group.id,structuredClone(group))
    live.set(group.id,run)
    compression.schedule(group.id)
    run.done=(async()=>{
      try{
        while(batch.length){
          const saved=rooms.get(group.id),view=compression.snapshot(group.id,frozenRows(saved))
          const addresses=run.names.map(m=>{
            const address=memberAddress(m,run.names)
            return address==='@'+m.name?address:[m.name,address]
          })
          const work=batch.map(({member,attempt})=>{
            if(turn.stopped || turn.stoppedMembers.includes(member.id) || !group.members.some(m=>m.id===member.id)){
              attempt.state='stopped';return
            }
            if(attempt.triggers.some(id=>!view.raw[id-1]||view.raw[id-1].status!=='complete'))throw Error('接话来源尚未结算')
            const initial=attempt.triggers.includes(turn.userId)
            const input={可用接话地址:addresses}
            if(!initial){
              input.用户轮次=turn.userId
              if(attempt.triggers.length>1)input.触发消息=attempt.triggers
              if(userRow.files?.length)input.本轮文件=userRow.files.map(({path,kind})=>({path,kind}))
              if(userRow.quote)input.本轮引用=userRow.quote.id
            }
            return respond(run,member,attempt,view,cwd,input,turn.permission,initial?(parts.get(member.id)??[]):[])
          })
          const settled=await Promise.allSettled(work)
          if(settled.some(x=>x.status==='rejected'))throw Error('成员结算写入失败')
          if(turn.stopped)break
          const next=new Map()
          for(const {attempt} of batch){
            if(attempt.state!=='complete')continue
            const msg=rooms.get(group.id).messages.find(m=>m.id===attempt.messageId)
            if(msg?.status!=='complete')continue
            for(const {memberId} of msg.mentions){
              if(!next.has(memberId))next.set(memberId,new Set())
              next.get(memberId).add(msg.id)
            }
          }
          batch=reserve(turn,next,roster(group))
          if(batch.length)await persist(run)
        }
      }catch(error){
        turn.stopped=true;group.queuePaused=true
        for(const a of turn.attempts)if(a.state==='reserved')a.state='unknown'
        group.issues.push({name:'本轮',detail:'结果未知，请核对成员会话：'+error.message})
      }finally{
        group.busy=false
        userRow.runStats.elapsed=priorElapsed+Math.max(0,Date.now()-started)
        userRow.runStats.complete=turn.attempts.every(a=>Object.hasOwn(userRow.runStats.attempts,a.id))
        statsChanged(group.id)
        try{await persist(run);live.delete(group.id);onSettled(group.id)}
        catch{run.storageError=true}
        notify()
      }
    })()
    notify()
  }
  async function change(roomId,mutate){
    const run=live.get(roomId)
    const group=run?.group??structuredClone(rooms.get(roomId))
    if(!group)throw Error('找不到群聊')
    mutate(group)
    if(run)await persist(run);else await rooms.put(roomId,group)
    notify()
  }
  async function interrupt(roomId,userId,memberId){
    const run=live.get(roomId)
    if(!run || run.group.turn.userId!==userId)throw Error('该轮已结束')
    if(memberId){
      if(!run.group.turn.roster.includes(memberId))throw Error('成员不在本轮')
      if(!run.group.turn.stoppedMembers.includes(memberId))run.group.turn.stoppedMembers.push(memberId)
    }else{run.group.turn.stopped=true;run.group.queuePaused=true}
    for(const b of sessions.values())if(b.run===run && (!memberId || b.member.id===memberId))cancelBranch(b)
    await persist(run);notify()
  }
  async function watch(roomId,cursor,signal,window) {
    if (cursor === epoch+':'+revision && !signal.aborted) {
      await new Promise(resolve => {
        const wake = () => {clearTimeout(timer);readers.delete(wake);signal.removeEventListener('abort',wake);resolve()}
        const timer=setTimeout(wake,12000)
        readers.add(wake)
        signal.addEventListener('abort',wake,{once:true})
      })
    }
    const run=live.get(roomId)
    const group=run?.group ?? rooms.get(roomId)
    const turn=group.turn
    let messages=group.messages,outline,reset=false
    const lastId=group.nextId-1
    if(window){
      reset=!cursor?.startsWith(epoch+':') || window.after===undefined || window.after>lastId || lastId-window.after>500
      if(reset){outline=messages.map(outlineRow);messages=historyWindow(messages)}
      else{
        const since=Number(cursor.slice(epoch.length+1))
        const changed=(window.writing??[]).map(id=>messages[id-1]).filter(m=>m && m.id<=window.after &&
          (m.status!=='writing' || (sessions.get(group.members.find(x=>x.id===m.author)?.sessionId)?.updated??0)>since))
        messages=changed.concat(messages.slice(window.after))
      }
    }
    return {cursor:epoch+':'+revision,id:roomId,title:group.title,busy:!!run || group.busy,messages:messages.map(screenRow),issues:group.issues ?? [],
      lastId,outline,reset,statsRevision:epoch+':'+(statsRevisions.get(roomId)??0),
      userId:turn?.userId,inFlight:turn?.attempts.filter(a=>a.state==='reserved').length??0,queuePaused:!!group.queuePaused,
      queue:(group.queue??[]).map(({requestId,text,error,mentions,files,uploads,quote})=>({requestId,text,error,quote,
        attachmentNames:uploads.map(a=>a.name),needsReselect:!!(mentions.length||files.length||uploads.length)})),
      retryable:(turn?.attempts??[]).filter(a=>!run && !turn.stopped && !turn.stoppedMembers.includes(a.memberId) && group.members.some(m=>m.id===a.memberId) && a.state==='failed' && !a.retried && turn.attempts.filter(x=>x.memberId===a.memberId).length<2).map(a=>a.id),
      storageError:!!run?.storageError,members:roster(group).map(({id,roleId,name,avatar,modelName,sessionId})=>{
        const b=sessions.get(sessionId)
        const operation=b && (b.approvals.size?{label:'等待审批',since:b.approvalSince}:b.tools.values().next().value??{label:'正在回复',since:b.since})
        return {id,roleId,name,avatar,modelName,sessionId,operation,status:b&&!b.cancelled&&!b.ending?b.status:'',approvals:b&&!b.cancelled?[...b.approvals.values()]:[]}
      })}
  }
  async function recover() {
    for (const [key,room] of rooms.entries()) if (room.busy || room.queue?.length) {
      const turn=room.turn && {...room.turn,stopped:room.busy||room.turn.stopped,attempts:room.turn.attempts.map(a=>a.state==='reserved'?{...a,state:'unknown'}:a)}
      await rooms.put(key,{...room,turn,busy:false,queuePaused:true,issues:[...(room.issues??[]),...(room.busy?[{name:'上轮回复',detail:'结果未知，请核对成员会话'}]:[])],
        messages:room.messages.map(m=>m.status==='writing'?{...m,status:'unknown'}:m)})
    }
    for(const key of rooms.keys()){
      try{await compression.recover(key)}catch{ctx.logger.warn('Public compression recovery deferred for %s',key)}
    }
  }
  return {start,watch,notify,statsChanged,recover,stop,change,interrupt,current:id=>live.get(id)?.group,settled:id=>live.get(id)?.done,
    forget:id=>{live.delete(id);statsRevisions.delete(id)},
    waitMember:id=>sessions.get(id)?.done,
    drain:()=>Promise.all([compression.drain(),...[...live.values()].map(run=>run.done)])}
}
