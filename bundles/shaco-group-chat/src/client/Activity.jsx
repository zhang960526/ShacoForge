import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {placeTooltip} from 'rc3/ui-primitives/src/tooltip-placement.ts'
import {Avatar} from './roles.jsx'

function OperationTip({anchor,operation,id}){
  const bubble=useRef(null),[now,setNow]=useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(timer)},[])
  useLayoutEffect(()=>{
    const el=bubble.current,card=anchor.closest('.sg-active-member')
    function position(){
      const rect=card.getBoundingClientRect(),size=el.getBoundingClientRect()
      const pos=placeTooltip({anchor:rect,width:size.width,height:size.height,viewportWidth:window.innerWidth,
        viewportHeight:window.innerHeight,side:'top',align:'center',gap:9})
      const left=Math.max(12,Math.min(rect.left,window.innerWidth-size.width-12))
      el.style.left=left+'px';el.style.top=pos.top+'px';el.dataset.side=pos.side
      el.style.setProperty('--sg-tip-pointer',Math.max(10,Math.min(size.width-10,rect.left+rect.width/2-left))+'px')
    }
    position()
    const observer=new ResizeObserver(position);observer.observe(el);observer.observe(card)
    window.addEventListener('resize',position);window.addEventListener('scroll',position,true)
    return ()=>{observer.disconnect();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true)}
  },[anchor])
  return createPortal(<div ref={bubble} role="tooltip" id={id} className="sg-operation-tip">
    <div><span>{operation.label}</span><time>{Math.max(0,Math.floor((now-operation.since)/1000))} 秒</time></div>
    {operation.object && <p>{operation.object}</p>}
  </div>,document.body)
}
export function Activity({member:m,current,select}){
  const anchor=useRef(null),id=useId(),visible=current!=null && current===anchor.current
  const close=()=>select(previous=>previous===anchor.current?null:previous)
  return <span ref={anchor} className="sg-member-activity" tabIndex={0} aria-describedby={visible?id:undefined}
    onPointerEnter={e=>{if(e.pointerType!=='touch')select(e.currentTarget)}} onPointerLeave={close}
    onFocus={e=>select(e.currentTarget)} onBlur={close} onKeyDown={e=>{if(e.key==='Escape')close()}}>
    <Avatar value={m.avatar} size={28}/><strong>{m.name}</strong><span className="sg-activity-meter" role="progressbar"
      aria-label={m.name+' · '+m.status} data-waiting={m.status==='等待审批'||undefined}><i/><i/><i/></span>
    {visible && m.operation && <OperationTip anchor={current} operation={m.operation} id={id}/>}
  </span>
}
