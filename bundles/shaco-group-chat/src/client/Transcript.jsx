import React,{memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {IconCopyOutlineRegular,IconContextInjectionOutlineRegular,MarkdownDelegateProvider,MarkdownText,QuotePreview,writeClipboard} from '@deepseek-ai/dsh-client-ui-primitives'
import {TurnNavigator} from 'rc3/ui-chat/src/client/chat/TurnNavigator.tsx'
import {Avatar} from './roles.jsx'
import {api} from './api.js'

const labels={code:{copyLabel:'复制',copiedLabel:'已复制'},footnotes:'脚注'}
const clock=at=>new Date(at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
function preview(m){return m.text.slice(0,240).replace(/\s+/g,' ').trim().slice(0,m.author==='user'?50:120)}
export function useRoomFeed(roomId,setError){
  const [room,setRoom]=useState(null),[outline,setOutline]=useState([]),[rows,setRows]=useState([])
  const following=useRef(true),seek=useRef(null),list=useRef(null),pageRequest=useRef(null)
  useEffect(()=>{
    const ctrl=new AbortController()
    async function follow(){
      let cursor,after,writing=new Set()
      while(!ctrl.signal.aborted){
        try{
          const data=await api('watch',{roomId,cursor,window:{after,writing:[...writing]}},ctrl.signal)
          if(ctrl.signal.aborted)break
          const {messages,outline:initial,...state}=data
          const afterSnapshot=after
          if(data.reset){writing.clear();pageRequest.current?.abort();following.current=true;seek.current=null;setRows(messages);setOutline(initial)}
          else if(messages.length){
            setRows(old=>{
              const first=old[0]?.id??1,last=old.at(-1)?.id??0
              const incoming=messages.filter(m=>m.id>=first && (m.id<=last || last===afterSnapshot))
              if(!incoming.length)return old
              const next=old.slice()
              for(const m of incoming)next[m.id-first]=m
              return following.current?next.slice(-500):next.slice(0,500)
            })
            setOutline(old=>{
              let next=old
              for(const m of messages){
                if(m.status==='writing' && old[m.id-1]?.preview)continue
                const item={id:m.id,name:m.name,user:m.author==='user',preview:preview(m)}
                if(old[m.id-1]?.preview===item.preview && old[m.id-1]?.name===item.name)continue
                if(next===old)next=old.slice()
                next[m.id-1]=item
              }
              return next
            })
          }
          for(const m of messages){if(m.status==='writing')writing.add(m.id);else writing.delete(m.id)}
          after=data.lastId;cursor=data.cursor;setRoom(state)
        }catch(e){if(ctrl.signal.aborted)break;setError(e.message);await new Promise(r=>setTimeout(r,900))}
      }
    }
    void follow()
    return ()=>{ctrl.abort();pageRequest.current?.abort()}
  },[roomId,setError])
  const load=useCallback(async(bounds)=>{
    if(pageRequest.current && !bounds.target)return
    pageRequest.current?.abort()
    const ctrl=new AbortController()
    pageRequest.current=ctrl
    try{
      const page=await api('page',{roomId,...bounds},ctrl.signal)
      if(ctrl.signal.aborted||!page.length)return
      const el=list.current
      if(!el)return
      if(bounds.target){seek.current={id:bounds.target,offset:0};following.current=false}
      else{
        const anchor=[...el.querySelectorAll('[data-message]')].find(n=>n.getBoundingClientRect().bottom>el.getBoundingClientRect().top)
        if(anchor)seek.current={id:Number(anchor.dataset.message),offset:anchor.getBoundingClientRect().top-el.getBoundingClientRect().top}
      }
      setRows(old=>{
        if(bounds.target)return page.map(m=>old.find(o=>o.id===m.id)??m)
        if(bounds.before===old[0]?.id)return page.concat(old).slice(0,500)
        if(bounds.after===old.at(-1)?.id)return old.concat(page).slice(-500)
        return old
      })
    }catch(e){if(!ctrl.signal.aborted)setError(e.message)}
    finally{if(pageRequest.current===ctrl)pageRequest.current=null}
  },[roomId,setError])
  return {room,rows,outline,list,following,seek,load}
}

function messageText(m){
  let text=m.text
  for(const token of [...m.mentions].reverse())if(token.label)text=text.slice(0,token.start)+'@'+token.label+text.slice(token.end)
  return text
}
function UserText({m,openFile}){
  const pieces=[],spans=[...m.mentions,...(m.files??[])].sort((a,b)=>a.start-b.start)
  let pos=0
  for(const t of spans){
    pieces.push(m.text.slice(pos,t.start))
    const label=m.text.slice(t.start,t.end)
    pieces.push(t.path?<button type="button" className="sg-file-ref" key={t.start} onClick={()=>openFile(t.path)}>{label}</button>:<mark key={t.start}>{label}</mark>)
    pos=t.end
  }
  return <>{pieces}{m.text.slice(pos)}</>
}
const Message=memo(function Message({m,onQuote,onJump,setError,navigation,sessionId}){
  const openFile=useCallback((path,options)=>navigation.file(sessionId,path,options),[navigation,sessionId])
  const openExternalLink=useCallback(url=>navigation.external(sessionId,url),[navigation,sessionId])
  const human=m.author==='user'
  return <article data-message={m.id} data-author={m.author} data-status={m.status} className={human?'sg-human':''}>
    <Avatar value={human?8:m.avatar}/><div className="sg-message"><div className="sg-byline">
      {!human && <><b>{m.name}</b><span>· {m.model}{m.reasoningEffort?' '+m.reasoningEffort[0].toUpperCase()+m.reasoningEffort.slice(1):''}</span></>}<time>{clock(m.at)}</time></div>
      {m.quote && <button type="button" className="sg-sent-quote" onClick={()=>onJump(m.quote.id)} title="定位引用原文"><QuotePreview text={m.quote.name+' · '+m.quote.preview}/></button>}
      <div className="sg-bubble">{human?<UserText m={m} openFile={openFile}/>:<MarkdownDelegateProvider openFile={openFile} openExternalLink={openExternalLink}>
        <MarkdownText text={messageText(m)} labels={labels} streaming={m.status==='writing'}/></MarkdownDelegateProvider>}</div>
      {!!m.attachments?.length && <small>{m.attachments.map(f=>f.name).join('、')}</small>}
      {['failed','unknown'].includes(m.status) && <small>{m.status==='failed'?'回复中断':'结果未知'}</small>}
      {m.status!=='writing' && <div className="sg-message-actions">
        <button className="sg-copy" aria-label="复制消息" title="复制消息" onClick={async()=>{if(!await writeClipboard(messageText(m)))setError('无法访问剪贴板')}}><IconCopyOutlineRegular size={14}/></button>
        <button className="sg-copy" aria-label="引用消息" title="引用消息" onClick={()=>onQuote({id:m.id,author:m.author,name:m.name,preview:preview(m)})}><IconContextInjectionOutlineRegular size={14}/></button>
      </div>}
    </div></article>
})
export function Transcript({feed,onQuote,setError,navigation,children}){
  const {rows,outline,room,list,following,seek,load}=feed
  const [active,setActive]=useState(null),[busy,setBusy]=useState(null)
  const jump=useCallback(async id=>{
    const el=list.current,target=el?.querySelector('[data-message="'+id+'"]')
    following.current=false
    if(target){el.scrollTop+=target.getBoundingClientRect().top-el.getBoundingClientRect().top;setActive(id)}
    else{setBusy(id);await load({target:id});setBusy(null)}
  },[list,following,load])
  const first=rows[0]?.id,last=rows.at(-1)?.id
  useLayoutEffect(()=>{
    const el=list.current
    if(!el)return
    if(seek.current){
      const {id,offset}=seek.current;seek.current=null
      const target=el.querySelector('[data-message="'+id+'"]')
      if(target){el.scrollTop+=target.getBoundingClientRect().top-el.getBoundingClientRect().top-offset;setActive(id)}
    }else if(following.current){el.scrollTop=el.scrollHeight;setActive(last??null)}
  },[rows,list,seek,following,last])
  function scroll(){
    const el=list.current
    const nearEnd=el.scrollHeight-el.clientHeight-el.scrollTop<4
    following.current=last===room.lastId && nearEnd
    const visible=[...el.querySelectorAll('[data-message]')].find(n=>n.getBoundingClientRect().bottom>el.getBoundingClientRect().top+1)
    setActive(nearEnd?last:Number(visible?.dataset.message)||first)
    if(el.scrollTop<1 && first>1)void load({before:first})
    else if(nearEnd && last<room.lastId)void load({after:last})
  }
  const items=useMemo(()=>{
    let round=0
    return outline.map(m=>{
      if(m.user)round++
      return {turn:m.id,prompt:'第 '+round+' 轮 · '+m.name,response:m.preview,anchor:{kind:m.id>=first&&m.id<=last?'loaded':'unloaded'}}
    })
  },[outline,first,last])
  return <div className="sg-transcript"><div className="sg-scroll" ref={list} onScroll={scroll}><div className="sg-history">
    {rows.map(m=><Message key={m.id} m={m} onQuote={onQuote} onJump={jump} setError={setError} navigation={navigation}
      sessionId={room.members.find(member=>member.id===m.author)?.sessionId??room.members[0]?.sessionId}/>)}
    {!rows.length && <p className="sg-empty">开始群聊，或 @ 一位成员</p>}{children}
  </div></div><TurnNavigator items={items} activeTurn={active} busyTurn={busy} onNavigate={item=>jump(item.turn)}
    t={(key,v)=>key==='chat.turnNavigation.label'?'群聊消息导航':'定位消息 #'+v.turn}/>
  </div>
}
