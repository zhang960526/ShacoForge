import { randomUUID } from 'node:crypto'
import { stat } from 'node:fs/promises'
import { z } from 'zod'
import { liveTokens, reasoningChoices, recipients } from './mentions.js'
import { createRunner } from './runner.js'
import {groupStats,historyWindow,screenRow} from './experience.js'
import { createCompression } from './compression.js'
import { attachmentParts,confirmFileReferences } from './workspace.js'

export const name = 'shaco-group-chat'
export const inject = ['storageDomain','connection','sessionController','workspaceController','workspaceRegistry','agents','sessions','llm','workingDirectory','permissionPresets','fileReferences','fileUploads','agentDefaultModel','tools','tokenMeter']
const id = z.string().min(1).max(200)
const execution=z.object({provider:id,enabled:z.boolean(),model:id,effort:id})
const roleFields = z.object({
  avatar:z.number().int().min(1).max(8), name:z.string().trim().min(1).max(64), duty:z.string().trim().min(1).max(4000),
  provider:id, model:id, reasoningEffort:id.optional(),execution:execution.optional(),
})
const role = roleFields.extend({id,version:id,modelName:id})
const member = z.object({id,roleId:id,sessionId:id})
const mention = z.object({start:z.number().int().nonnegative(),end:z.number().int().positive(),memberId:id,label:z.string().optional()})
const fileRef=mention.omit({memberId:true}).extend({path:z.string().min(1).max(4096),kind:z.enum(['file','directory'])})
const upload=z.object({name:z.string().min(1).max(512),kind:z.enum(['image','file']),receipts:z.record(z.string(),id)})
const selection=z.object({provider:id,model:id,reasoningEffort:id.optional()})
const settings=z.object({permission:id.optional(),compression:selection.optional(),pinned:z.boolean().optional(),archived:z.boolean().optional(),deleting:z.boolean().optional()})
const quote=z.object({id:z.number().int().positive(),author:id,name:z.string(),preview:z.string().max(260)})
const measure=z.number().nonnegative()
const count=z.number().int().nonnegative()
const usage=z.object({inputTokens:count.optional(),outputTokens:count.optional(),totalTokens:count.optional(),
  cacheReadTokens:count.optional(),cacheWriteTokens:count.optional(),reasoningTokens:count.optional()})
const memberMetric=z.object({memberId:id,name:z.string(),turns:measure,steps:measure,llmMs:measure,toolMs:measure,ttftMs:measure,ttftSteps:measure,decodeMs:measure,decodeTokens:measure,
  calls:z.array(usage.nullable())})
const runStats=z.object({elapsed:measure.optional(),complete:z.boolean(),attempts:z.record(z.string(),memberMetric)})
const message = z.object({id:z.number().int(),author:id,name:z.string(),avatar:z.number(),model:z.string(),at:z.number(),
  reasoningEffort:id.optional(),quote:quote.optional(),runStats:runStats.optional(),
  text:z.string(),status:z.enum(['complete','writing','failed','unknown']),mentions:z.array(mention),requestId:id.optional(),
  replyTo:z.number().int().optional(),files:z.array(fileRef).optional(),attachments:z.array(upload.omit({receipts:true})).optional()})
const batch=z.object({from:count,to:count,before:count,after:count,originalCount:count,fallbackCount:count,calls:z.array(usage.nullable())})
const compressedRecord=z.object({row:message.omit({avatar:true,requestId:true}).extend({replyTo:z.number().int().nullable()}),hash:id,summaryHash:id,
  fidelity:z.literal(1).optional(),repairedFrom:id.optional(),batch:batch.optional(),
  route:z.object({provider:id,model:id,reasoningEffort:id.nullable()})})
const attempt=z.object({id,memberId:id,triggers:z.array(count),state:z.enum(['reserved','complete','failed','unknown','stopped']),messageId:count.optional(),retried:z.boolean().optional()})
const turn=z.object({userId:count,roster:z.array(id),attempts:z.array(attempt),stopped:z.boolean(),stoppedMembers:z.array(id),permission:id.optional(),uploads:z.array(upload)})
const queued=z.object({requestId:id,text:z.string(),quote:quote.optional(),mentions:z.array(mention),files:z.array(fileRef),uploads:z.array(upload),targetIds:z.array(id),error:z.string().optional()})
const room = z.object({id,workspaceId:id,title:z.string(),members:z.array(member),messages:z.array(message),nextId:z.number(),busy:z.boolean(),
  turn:turn.optional(),queue:z.array(queued).optional(),queuePaused:z.boolean().optional(),withdrawn:z.array(id).optional(),
  issues:z.array(z.object({attemptId:id.optional(),memberId:id.optional(),name:z.string(),detail:z.string()})).optional()})
const values = table => Array.from(table.entries(), ([,value]) => value)

export async function apply(ctx) {
  let closing = false
  const discovery=new AbortController()
  let tail = Promise.resolve()
  let runner
  const opening = ctx.storageDomain.open({name:'shaco_group_chat',version:1,tables:{
    roles:{valueSchema:role},rooms:{valueSchema:room},preferences:{valueSchema:settings},
    owned_sessions:{valueSchema:z.literal(true)},
    compression:{valueSchema:z.object({c:z.number().int().nonnegative(),records:z.array(compressedRecord),pending:z.array(compressedRecord).optional(),failedCalls:z.array(usage.nullable()).optional()})},
    member_sync:{valueSchema:z.object({roomId:id,memberId:id,sessionId:id,createdAt:z.number(),surfaceGeneration:z.number().int(),m:z.number().int().nonnegative()})},
  }})
  ctx.effect(() => async () => {
    closing = true
    discovery.abort()
    runner?.stop()
    // A failed open owns no handle. Its activation error is reported by apply().
    const db = await opening.catch(() => undefined)
    if (!db) return
    try {
      await tail
      await runner?.drain()
    } finally {
      await db.close()
    }
  }, 'release group chat storage')
  const db = await opening
  if (closing) return
  const roles = db.table('roles'), rooms = db.table('rooms')
  const preferences=db.table('preferences')
  const prefs=key=>preferences.get(key) ?? {}
  const compression=createCompression(ctx,rooms,preferences,db.table('compression'),key=>runner?.statsChanged(key))
  const memberSync=db.table('member_sync')
  const owned=db.table('owned_sessions')
  runner = createRunner(ctx,rooms,compression,memberSync,roster,key=>{
    if(!closing)void serialize(()=>pump(key)).catch(e=>ctx.logger.warn('Queued group delivery deferred: %s',e.message))
  })
  async function recoverOwnership(){
    // Older releases had room bindings but no ownership index. For detached
    // roots, the reserved ID format is just a candidate filter: require the
    // native journal's own Session/member/room binding before hiding a row.
    for(const group of values(rooms))for(const m of group.members){
      if(!owned.get(m.sessionId))await owned.put(m.sessionId,true)
    }
    const scanSignal=discovery.signal
    const list=await ctx.sessionController.list({},scanSignal)
    for(const {sessionId} of list.items){
      if(owned.get(sessionId)||!/^shaco-member-[0-9a-f-]{36}$/i.test(sessionId))continue
      try{
        let beforeSeq
        for(;;){
          const page=await ctx.sessionController.events({address:{kind:'session',sessionId},beforeSeq,maxMessages:12},scanSignal)
          if(page.records.some(({event})=>event.type==='plugin:shaco-group/context-v1' && event.data?.sessionId===sessionId &&
            typeof event.data.memberId==='string' && typeof event.data.roomId==='string')){
            await owned.put(sessionId,true);break
          }
          if(!page.hasMore || !page.records.length)break
          const first=page.records[0].event.seq
          if(beforeSeq!==undefined && first>=beforeSeq)break
          beforeSeq=first
        }
      }catch{ctx.logger.warn('Unable to verify historical group ownership for %s',sessionId)}
    }
  }
  tail=recoverOwnership().catch(()=>{if(!closing)ctx.logger.warn('Historical sidebar index recovery deferred')}).then(()=>closing?undefined:runner.recover())
  await tail
  if (closing) return
  function serialize(work) {
    if (closing) throw Error('群聊插件正在停用')
    const result = tail.then(work)
    tail = result.catch(() => {})
    return result
  }
  function workspace(key) {
    const found = ctx.workspaceRegistry.get(key)
    if (!found) throw Error('工作区已不存在')
    return found
  }
  function getRoom(key) {
    const value = runner.current(key)??rooms.get(key)
    if (!value) throw Error('找不到群聊')
    return value
  }
  function roster(value) {
    return value.members.map(m => {
      const r = roles.get(m.roleId)
      if (!r) throw Error('群成员引用的角色已不存在')
      return {...r, ...m}
    })
  }
  async function createMember(work,roleId){
    const m={id:randomUUID(),roleId,sessionId:'shaco-member-'+randomUUID()}
    // Publish ownership before RC3 announces the new root to other clients.
    await owned.put(m.sessionId,true)
    const created=await ctx.sessionController.create({sessionId:m.sessionId,cwd:work.path})
    if(created.sessionId!==m.sessionId)throw Error('成员会话身份不匹配')
    try{
      await ctx.sessionController.rename({sessionId:m.sessionId,title:'群成员 · '+roles.get(roleId).name})
      const found=await ctx.sessionController.resolveAgent(m.sessionId)
      if('error' in found)throw found.error
      if(!await ctx.sessions.flush(found.agent.session))throw Error('成员会话尚未持久化')
      return m
    }catch(e){await ctx.workspaceController.archiveSession({sessionId:m.sessionId});throw e}
  }
  async function launch(group,item,retry){
    const members=roster(group)
    const targets=item.targetIds.map(key=>members.find(m=>m.id===key))
    if(!targets.length || targets.some(m=>!m))throw Error('原收件人已离群，请撤回并编辑消息')
    const work=workspace(group.workspaceId)
    if(!(await stat(work.path)).isDirectory())throw Error('工作目录不可用')
    await confirmFileReferences(work.path,item.files)
    const parts=await attachmentParts(ctx,targets,item.uploads)
    const next=structuredClone(group)
    if(!group.queue?.length && !retry)next.queuePaused=false
    next.queue=next.queue?.filter(q=>q.requestId!==item.requestId)
    await runner.start(next,work.path,targets,{text:item.text,mentions:item.mentions,requestId:item.requestId,files:item.files,
      ...(item.quote?{quote:item.quote}:{}),attachments:item.uploads.map(({name,kind})=>({name,kind}))},prefs(group.id).permission,parts,item.uploads,
      retry && next.turn.attempts.find(a=>a.id===retry.id))
  }
  async function pump(key){
    const group=rooms.get(key)
    if(!group||group.busy||runner.current(key)||group.queuePaused||!group.queue?.length||prefs(key).archived||prefs(key).deleting)return
    try{await launch(group,group.queue[0])}catch(e){
      await runner.change(key,g=>{g.queuePaused=true;g.queue[0].error=e.message})
    }
  }
  async function operate(action, input, signal) {
    switch (action) {
      case 'catalog':
        return ctx.sessionController.modelCatalog()
      case 'index':
        return {roles:values(roles),workspaces:ctx.workspaceRegistry.list().map(({id,title})=>({id,title})),
          ownedSessions:[...new Set([...owned.keys(),...values(rooms).flatMap(g=>g.members.map(m=>m.sessionId))])],
          rooms:values(rooms).map(({id,workspaceId,title,members})=>({id,workspaceId,title,pinned:!!prefs(id).pinned,archived:!!prefs(id).archived,
            memberNames:Object.fromEntries(members.map(m=>[m.sessionId,roles.get(m.roleId)?.name]))}))}
      case 'page': {
        const group=getRoom(id.parse(input.roomId))
        const bounds=z.object({before:count.positive().optional(),after:count.optional(),target:count.positive().optional()}).parse(input)
        return historyWindow(group.messages,bounds).map(screenRow)
      }
      case 'stats': {
        const group=getRoom(id.parse(input.roomId))
        return groupStats(group,compression.accounting(group.id))
      }
      case 'watch': {
        const value = getRoom(id.parse(input.roomId))
        const window=input.window===undefined?null:z.object({after:count.optional(),writing:z.array(count.positive()).optional()}).parse(input.window)
        const snapshot=await runner.watch(value.id,input.cursor,signal,window)
        const p=prefs(value.id)
        return {...snapshot,availableRoles:values(roles).filter(r=>!snapshot.members.some(m=>m.roleId===r.id)).map(({id,name})=>({id,name})),permission:p.permission ?? null,compression:p.compression ?? null,
          effectiveCompression:p.compression ?? ctx.agentDefaultModel.currentSelection(),permissions:ctx.permissionPresets.catalog(),
          riskyPermissions:ctx.permissionPresets.names.filter(key=>key==='auto' || ctx.permissionPresets.resolve(key).sandbox==='danger-full-access')}
      }
      case 'files': {
        const group=getRoom(id.parse(input.roomId)),member=group.members[0]
        if(!member || prefs(group.id).archived) throw Error('群聊当前不可用')
        const found=await ctx.sessionController.resolveAgent(member.sessionId)
        if('error' in found) throw found.error
        if(ctx.workingDirectory.get(found.agent.session)!==workspace(group.workspaceId).path) throw Error('成员工作目录已改变')
        return ctx.fileReferences.list(found.agent,z.string().max(4096).parse(input.query),signal)
      }
      case 'configure':
        return serialize(async()=>{
          const group=getRoom(id.parse(input.roomId)),next={...prefs(group.id)}
          if(next.archived || next.deleting) throw Error('群聊当前不可修改')
          if(input.setting==='permission'){
            const mode=id.parse(input.value)
            const preset=ctx.permissionPresets.resolve(mode)
            if(!ctx.permissionPresets.names.includes(mode)) throw Error('权限模式不可用')
            if((preset.sandbox==='danger-full-access' || mode==='auto') && input.acknowledged!==true) throw Error('请先确认权限变更')
            next.permission=mode
          }else if(input.setting==='compression'){
            if(input.value===null) delete next.compression
            else{
              const route=selection.parse(input.value)
              const catalog=await ctx.sessionController.modelCatalog()
              const model=catalog.groups.find(p=>p.id===route.provider)?.models.find(m=>m.id===route.model)
              if(!model || (route.reasoningEffort && !reasoningChoices(model).some(e=>e.id===route.reasoningEffort))) throw Error('压缩模型或推理强度不可用')
              next.compression=route
            }
          }else throw Error('未知群聊设置')
          await preferences.put(group.id,next);runner.notify();return {ok:true}
        })
      case 'manage':
        return serialize(async()=>{
          const group=getRoom(id.parse(input.roomId)),next={...prefs(group.id)}
          if(next.deleting && input.operation!=='delete') throw Error('请先完成群聊删除')
          switch(input.operation){
            case 'pin': next.pinned=z.boolean().parse(input.value);break
            case 'archive':
              if(group.busy || runner.current(group.id)) throw Error('请在本轮回复结束后归档')
              next.archived=z.boolean().parse(input.value);next.pinned=false
              if(next.archived && group.queue?.length)await runner.change(group.id,g=>{g.queuePaused=true})
              break
            case 'rename':
              await runner.change(group.id,g=>{g.title=z.string().trim().min(1).max(128).parse(input.value)})
              runner.notify();return {ok:true}
            case 'delete':
              if(input.confirm!==true) throw Error('请先确认删除群聊')
              await preferences.put(group.id,{...next,deleting:true})
              if(runner.current(group.id)){await runner.interrupt(group.id,group.turn.userId);await runner.settled(group.id)}
              for(const m of group.members){await owned.put(m.sessionId,true);await ctx.workspaceController.archiveSession({sessionId:m.sessionId})}
              await compression.remove(group.id)
              await memberSync.deleteMany(group.members.map(m=>m.sessionId))
              await rooms.delete(group.id);runner.forget(group.id);await preferences.delete(group.id);runner.notify();return {ok:true}
            default: throw Error('不支持的群聊操作')
          }
          await preferences.put(group.id,next);runner.notify();return {ok:true}
        })
      case 'role': {
        const fields = roleFields.parse(input.fields)
        const catalog = await ctx.sessionController.modelCatalog()
        const model = catalog.groups.find(p=>p.id===fields.provider)?.models.find(m=>m.id===fields.model)
        if (!model) throw Error('所选模型当前不可用')
        if (fields.reasoningEffort && !reasoningChoices(model).some(e=>e.id===fields.reasoningEffort)) throw Error('模型不支持所选推理强度')
        return serialize(async () => {
          const key = input.id === undefined ? randomUUID() : id.parse(input.id)
          if (input.id && (!roles.get(key) || roles.get(key).version !== input.version)) throw Error('角色已变更，请重新打开')
          const previous=roles.get(key)?.execution
          if(fields.execution && JSON.stringify(fields.execution)!==JSON.stringify(previous)){
            const executor=ctx.bail('shaco-group/role-executor',fields.execution.provider)
            if(!executor)throw Error('所选执行插件未启用')
            await executor.validate(fields.execution)
          }
          const saved = {...(previous?{execution:previous}:{}),...fields,id:key,version:randomUUID(),modelName:model.name || fields.model}
          await roles.put(key,saved)
          runner.notify()
          return saved
        })
      }
      case 'removeRole':
        return serialize(async () => {
          const key = id.parse(input.id)
          if (values(rooms).some(g=>g.members.some(m=>m.roleId===key))) throw Error('角色仍被群聊引用，须先解除全部引用')
          if (!roles.get(key) || roles.get(key).version !== input.version) throw Error('角色已变更，请刷新')
          await roles.delete(key)
          return {ok:true}
        })
      case 'create':
        return serialize(async () => {
          const work = workspace(id.parse(input.workspaceId))
          if (!(await stat(work.path)).isDirectory()) throw Error('工作目录不可用')
          const keys = [...new Set(z.array(id).min(2).parse(input.roleIds))]
          if (keys.length < 2 || keys.some(k=>!roles.get(k))) throw Error('请选择至少两位有效角色')
          const group = {id:randomUUID(), workspaceId:work.id,title:keys.map(k=>roles.get(k).name).join('、')+'的群聊',
            members:[],messages:[],nextId:1,busy:false}
          const created=[]
          try {
            for(const key of keys){
              const m=await createMember(work,key);created.push(m.sessionId);group.members.push(m)
            }
            await preferences.put(group.id,{permission:ctx.permissionPresets.defaultPreset})
            await rooms.put(group.id,group)
          } catch(error) {
            if (!rooms.get(group.id)) {
              await Promise.all(created.map(sessionId=>ctx.workspaceController.archiveSession({sessionId})))
              await preferences.delete(group.id)
            }
            throw error
          }
          return {id:group.id}
        })
      case 'send':
        return serialize(async () => {
          const group = getRoom(id.parse(input.roomId))
          const requestId = z.string().uuid().parse(input.requestId)
          if (group.messages.some(m=>m.requestId===requestId)) return {accepted:true}
          if(group.withdrawn?.includes(requestId))throw Error('这条待发消息已撤回')
          if(group.queue?.some(q=>q.requestId===requestId))return {queued:true}
          const options=prefs(group.id)
          if(options.archived || options.deleting) throw Error('群聊当前不可发送')
          const text = z.string().max(16000).parse(input.text)
          if(/^\s*\/[a-z][\w-]*(?:\s|$)/iu.test(text)) throw Error('群聊不执行单会话命令；可以在讨论正文中引用命令名称')
          const uploads=z.array(upload).max(32).parse(input.attachments ?? [])
          const files=liveTokens(text,z.array(fileRef).parse(input.files ?? []))
          if (!text.trim() && !uploads.length) throw Error('请输入消息或选择附件')
          const mentions = liveTokens(text,z.array(mention.omit({label:true})).parse(input.mentions))
          const targets = recipients(text,mentions,roster(group),files)
          let quoted
          if(input.quote!==undefined){
            const key=z.object({id:count.positive(),author:id}).parse(input.quote)
            const source=group.messages[key.id-1]
            if(source?.id!==key.id || source.author!==key.author || source.status==='writing')throw Error('引用的原始消息不可用')
            quoted={...key,name:source.name,preview:source.text.slice(0,120)}
          }
          const item={text,mentions,requestId,files,uploads,targetIds:targets.map(m=>m.id),...(quoted?{quote:quoted}:{})}
          if(runner.current(group.id)||group.queue?.length){
            await runner.change(group.id,g=>{(g.queue??=[]).push(item)})
            return {queued:true}
          }
          await launch(group,item)
          return {accepted:true}
        })
      case 'control':
        return serialize(async()=>{
          const group=getRoom(id.parse(input.roomId)),op=input.operation
          if(prefs(group.id).deleting)throw Error('群聊正在删除')
          if(op==='stop')await runner.interrupt(group.id,count.parse(input.userId),input.memberId===undefined?undefined:id.parse(input.memberId))
          else if(op==='withdraw'){
            await runner.change(group.id,g=>{
              const index=g.queue?.findIndex(q=>q.requestId===input.requestId)??-1
              if(index<0)throw Error('消息已开始或已撤回')
              g.queue.splice(index,1);(g.withdrawn??=[]).push(input.requestId)
            })
          }else if(op==='resume'){
            await runner.change(group.id,g=>{g.queuePaused=false})
            await pump(group.id)
          }else if(op==='retry'){
            const turn=group.turn,a=turn?.attempts.find(a=>a.id===input.attemptId)
            if(!a||a.state!=='failed'||a.retried||turn.stopped||group.busy||runner.current(group.id)||prefs(group.id).archived)throw Error('该次请求无法安全重试')
            const u=group.messages.find(m=>m.id===turn.userId)
            const uploads=a.triggers.includes(u.id)?turn.uploads.map(x=>({...x,receipts:{[a.memberId]:x.receipts[a.memberId]}})):[]
            await launch(group,{...u,files:u.files??[],uploads,targetIds:[a.memberId]},a)
          }else throw Error('未知运行操作')
          return {ok:true}
        })
      case 'membership':
        return serialize(async()=>{
          const group=getRoom(id.parse(input.roomId)),key=group.id
          if(prefs(key).deleting||prefs(key).archived)throw Error('群聊当前不可修改')
          if(input.operation==='add'){
            const roleId=id.parse(input.roleId)
            if(!roles.get(roleId)||group.members.some(m=>m.roleId===roleId))throw Error('角色已加入或不存在')
            const m=await createMember(workspace(group.workspaceId),roleId)
            try{await runner.change(key,g=>g.members.push(m))}catch(e){await ctx.workspaceController.archiveSession({sessionId:m.sessionId});throw e}
          }else if(input.operation==='remove'){
            const m=group.members.find(m=>m.id===input.memberId)
            if(!m)throw Error('成员已离群')
            await owned.put(m.sessionId,true)
            if(runner.current(key) && group.turn.roster.includes(m.id))await runner.interrupt(key,group.turn.userId,m.id)
            await runner.waitMember(m.sessionId)
            await ctx.workspaceController.archiveSession({sessionId:m.sessionId})
            await runner.change(key,g=>{g.members=g.members.filter(x=>x.id!==m.id)})
            await memberSync.delete(m.sessionId)
          }else throw Error('未知成员操作')
          return {ok:true}
        })
      default: throw Error('未知群聊操作')
    }
  }
  for (const action of ['catalog','index','watch','page','stats','files','configure','manage','role','removeRole','create','send','control','membership']) {
    ctx.effect(() => ctx.connection.fetch.register({path:'/api/shaco-group/'+action,methods:['POST'],requestBody:'buffered',
      async fetch(request) {
        try {
          if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null,{status:415})
          const value = await operate(action,await request.json(),request.signal)
          return Response.json(value,{headers:{'cache-control':'no-store'}})
        } catch (error) {
          return Response.json({error:error instanceof z.ZodError?'群聊输入无效':error.message || '群聊操作失败'},{status:400})
        }
      }}),'Shaco group '+action)
  }
}
