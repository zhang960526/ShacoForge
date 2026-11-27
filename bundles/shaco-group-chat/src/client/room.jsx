import React,{useCallback,useEffect,useState,useSyncExternalStore} from 'react'
import {IconChevronDownOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import {Avatar} from './roles.jsx'
import {api} from './api.js'
import {Composer} from './Composer.jsx'
import chrome from 'rc3/ui-conversation/src/client/skeleton/ConversationRoot.module.css'
import {GroupStats} from './GroupStats.jsx'
import {Transcript,useRoomFeed} from './Transcript.jsx'
export function GroupApproval({member,status,locale,renderFactorySlot}){
  const snapshot=useSyncExternalStore(status.subscribe,status.getSnapshot)
  const pending=snapshot.get(member.sessionId)?.pendingInteraction
  if(pending?.kind!=='approval' || pending.sessionId!==member.sessionId ||
    !member.approvals?.some(a=>a.callId===pending.callId && a.toolName===pending.toolName))return null
  const valid=()=>status.getSnapshot().get(member.sessionId)?.pendingInteraction===pending && pending.answerable
  return renderFactorySlot('conversation.approval.card',{requestKey:pending.key,subject:{name:member.name},callId:pending.callId,
    title:pending.displayReason?locale.resolveText(pending.displayReason):pending.reason??pending.toolName,
    canAnswer:valid,onAllow:()=>valid()?pending.answer('allowed-once'):Promise.reject(Error('审批已结束')),
    onReject:()=>valid()?pending.answer('rejected'):Promise.reject(Error('审批已结束'))})
}
function MemberSubscription({member,retain,SessionProvider,renderSlot,report}) {
  const sessionId=member.sessionId,[ref,setRef]=useState(null)
  useEffect(()=>{
    const reference=retain(sessionId)
    let mounted=true
    reference.ready.then(()=>{if(mounted)setRef(reference)}).catch(()=>{})
    return ()=>{mounted=false;reference.release()}
  },[sessionId,retain])
  return ref?<SessionProvider session={ref}>{renderSlot('shaco.group.context',{report})}
    {member.approvals?.length>0 && renderSlot('shaco.group.approval',{member})}</SessionProvider>:null
}
export function Room({roomId,openSession,retain,fileUpload,locale,store,SessionProvider,renderSlot,navigation}) {
  const [error,setError]=useState(''),[members,setMembers]=useState(false),[quote,setQuote]=useState(null)
  const feed=useRoomFeed(roomId,setError),room=feed.room
  const [contexts,setContexts]=useState({})
  const report=useCallback((id,value)=>setContexts(old=>({...old,[id]:value})),[])

  const [adding,setAdding]=useState(''),[edit,setEdit]=useState(null)
  async function action(path,data){
    try{await api(path,{roomId,...data});setError('');if(path==='membership')await store.refresh();return true}
    catch(e){setError(e.message);return false}
  }
  // The transcript and its outline share one cursor across streaming updates.
  if (!room) return <div className="sg sg-empty">{error || '正在打开群聊…'}</div>
  return <section className="sg-room-layout" data-room={room.id} data-phase="active"><div className="sg sg-room">
    <header className={chrome.header}>
      <div className={chrome.headerLeading} data-conversation-header-leading=""/>
      <div className={chrome.titleRow}><div className={'sg-heading '+chrome.titleCluster}><strong>{room.title}</strong><span className="sg-divider"/>
        <button onClick={()=>setMembers(!members)} aria-expanded={members}>群聊 · {room.members.length+1} 位成员 <IconChevronDownOutlineRegular size={14}/></button>
      </div></div>
      <div className={chrome.tabs}><div className={chrome.viewTabs} role="tablist" data-conversation-tabs="">
        <button type="button" role="tab" aria-selected="true" className={chrome.tab+' '+chrome.tabActive}>对话</button>
      </div></div>
    </header>
    {members && <div className="sg-members"><strong>群成员</strong>{room.members.map(m=><div key={m.id}><Avatar value={m.avatar} size={32}/>
      <span>{m.name}<small>{m.modelName}</small></span>
      <button onClick={()=>openSession(m.sessionId)}>成员会话</button>
      <button onClick={()=>action('membership',{operation:'remove',memberId:m.id})}>移除</button></div>)}
      {room.availableRoles?.length>0 && <div><select aria-label="添加成员" value={adding} onChange={e=>setAdding(e.target.value)}>
        <option value="">选择角色</option>{room.availableRoles.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select>
        <button disabled={!adding} onClick={async()=>{if(await action('membership',{operation:'add',roleId:adding}))setAdding('')}}>加入群聊</button></div>}
      {room.availableRoles?.length>0 && <small>新成员可读取此前的公开聊天记录。</small>}</div>}
      <Transcript feed={feed} onQuote={setQuote} setError={setError} navigation={navigation}>
        {(room.issues ?? []).map((v,i)=><p key={i} role="alert">{v.name} · {v.detail}
          {room.retryable?.includes(v.attemptId) && <button onClick={()=>action('control',{operation:'retry',attemptId:v.attemptId})}>重试该成员</button>}
          {room.members.some(m=>m.id===v.memberId) && <button onClick={()=>openSession(room.members.find(m=>m.id===v.memberId).sessionId)}>打开会话</button>}</p>)}
        {(error || room.storageError) && <p role="alert">{error || '群聊记录保存失败'}</p>}
      </Transcript></div>
      {room.members.map(m=><MemberSubscription key={m.sessionId} member={m} retain={retain} SessionProvider={SessionProvider} renderSlot={renderSlot} report={report}/>)}
      <Composer room={room} fileUpload={fileUpload} locale={locale} edit={edit} restore={setEdit} control={data=>action('control',data)} quote={quote} setQuote={setQuote}>
        <GroupStats room={room} contexts={contexts} locale={locale}/>
      </Composer>
  </section>
}
