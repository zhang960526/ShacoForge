import React,{useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {useStatDialog} from 'rc3/ui-chat/src/client/chat/stat-dialog.ts'
import panelCss from 'rc3/ui-chat/src/client/chat/stat-dialog.module.css'
import {HoverCard,HoverCardGroup,IconGaugeOutlineRegular,IconDatabaseOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import {formatCacheHitPercent,formatTokens} from 'rc3/ui-chat/src/client/chat/token-format.ts'
import {contextOccupancy} from 'rc3/ui-conversation/src/client/context-occupancy.ts'
import css from 'rc3/ui-chat/src/client/chat/StatsPills.module.css'
import {api} from './api.js'

export function MemberContext({sessionId,report,useProjection}){
  const pressure=useProjection('contextPressure'),parts=useProjection('contextBreakdown'),model=useProjection('modelSelection')?.lastUsed
  useEffect(()=>{report(sessionId,{reading:contextOccupancy(pressure),parts,model:model?.model})},[report,sessionId,pressure,parts,model?.model])
  return null
}
const seconds=n=>n==null?'未知':(n/1000).toFixed(1)+' 秒'
const number=n=>n==null?'未知':n.toLocaleString('zh-CN')
function hit(t){
  const v=t && formatCacheHitPercent(t.cacheHits,t.cacheInput)
  return v==null?'未知':v+'%'+(t.comparable<t.count?'（部分）':'')
}
function field(t,key){
  return t?.[key]==null?'未知':number(t[key])+(t.samples[key]<t.count?'（部分）':'')
}
function usage(t){return '未缓存输入 '+field(t,'input')+' · 缓存读取 '+field(t,'read')+' · 输出 '+field(t,'output')+' · 总计 '+field(t,'total')+' · 命中 '+hit(t)}
function Pill({id,title,icon,summary,children,dialog}){
  const selected=dialog.selected===id,open=selected && dialog.open
  return <span className={css.anchor} ref={selected?dialog.rootRef:undefined} style={selected?{anchorName:dialog.anchorName}:undefined}>
    <HoverCard inline grouped fitContent disabled={dialog.open} anchor={
      <button type="button" className={css.pill} data-composer-stat={id} aria-label={title+' · '+summary} aria-haspopup="dialog" aria-expanded={open}
        onClick={()=>{dialog.select(id);dialog.setOpen(!open)}}>{icon}<span className={css.label}>{summary}</span></button>}
      content={<div className="sg-stat-details"><strong>{title}</strong>{children}</div>}/>
    {open && createPortal(<div ref={dialog.panelRef} role="dialog" aria-label={title} className={panelCss.panel} style={{positionAnchor:dialog.anchorName}}>
      <div className={panelCss.title}><span className={panelCss.titleLabel}>{icon}{title}</span><span className={panelCss.titleValue}>{summary}</span></div>
      <div className={panelCss.titleRule} aria-hidden="true"/><div className="sg-stat-details">{children}</div>
    </div>,document.body)}
  </span>
}
export function GroupStats({room,contexts,locale}){
  const [stats,setStats]=useState(null),[selected,select]=useState(null)
  const seat=useStatDialog()
  const dialog={...seat,selected,select}
  useEffect(()=>{
    const ctrl=new AbortController()
    api('stats',{roomId:room.id},ctrl.signal).then(s=>{if(!ctrl.signal.aborted)setStats(s)}).catch(()=>{if(!ctrl.signal.aborted)setStats(null)})
    return ()=>ctrl.abort()
  },[room.id,room.userId,room.busy,room.statsRevision])
  const members=stats?.members??[],steps=members.reduce((n,m)=>n+m.steps,0)
  const valid=room.members.map(m=>contexts[m.sessionId]?.reading?.percent).filter(Number.isFinite)
  const partial=stats?.partial?'（部分）':''
  const unmeasured=room.members.filter(m=>!members.some(row=>row.id===m.id))
  const t=stats?.overall,translate=locale.bind('chat')
  const overall=t?.total==null?'未知':formatTokens(t.total,translate)+' tok'
  const partialUsage=stats?.partial||stats?.auxPartial||t?.samples.total<t?.count
  return <HoverCardGroup className="sg-stats">
    <Pill dialog={dialog} id="activity" title="群聊运行统计" icon={<IconGaugeOutlineRegular size={14}/>} summary={(stats?.rounds??'—')+' 轮 · '+(!stats||(!members.length&&stats.rounds)?'未知':steps)+' 步'+partial}>
      <p>实际经过 {seconds(stats?.elapsed)}{partial}</p>
      <p>成员累计模型 {seconds(members.length?members.reduce((n,m)=>n+m.llmMs,0):null)} · 工具 {seconds(members.length?members.reduce((n,m)=>n+m.toolMs,0):null)}{partial}</p>
      {members.map(m=><p key={m.id}>{m.name} · {m.steps} 步{partial} · TTFT {seconds(m.ttftSteps?m.ttftMs/m.ttftSteps:null)} · TPS {m.decodeMs?(1000*m.decodeTokens/m.decodeMs).toFixed(1):'未知'}</p>)}
      {unmeasured.map(m=><p key={m.id}>{m.name} · 暂无可确认的运行数据</p>)}
    </Pill>
    <Pill dialog={dialog} id="usage" title="Token 用量" icon={<IconDatabaseOutlineRegular size={14}/>} summary={overall+(partialUsage?'（部分）':'')+' · 缓存 '+hit(t)}>
      <p>全部已记录调用{partialUsage?'（部分）':''} · {usage(t)}</p><p>群成员{partial} · {usage(stats?.tokens)}</p>
      {members.map(m=><p key={m.id}>{m.name}{partial} · {usage(m.tokens)}</p>)}
      {unmeasured.map(m=><p key={m.id}>{m.name} · 暂无可确认的用量</p>)}
      <p>群聊总控模型 · {stats?.aux?.count||stats?.auxPartial?usage(stats?.aux):'无已记录调用'}</p>
    </Pill>
    <Pill dialog={dialog} id="context" title="成员上下文占用" icon={<span aria-hidden="true">◔</span>} summary={valid.length?Math.max(...valid)+'%':'未知'}>
      {room.members.map(m=>{const c=contexts[m.sessionId],r=c?.reading,b=c?.parts
        return <p key={m.id}>{m.name} · {c?.model??'模型未知'} · {r?number(r.usedTokens)+' / '+number(r.contextWindow)+' · '+r.percent+'%':'占用未知'}
          {b && <small>估算组成 · 系统 {number(b.systemTokens)} · 工具 {number(b.toolsTokens)} · 消息 {number(b.messageTokens)}</small>}</p>})}
    </Pill>
  </HoverCardGroup>
}
