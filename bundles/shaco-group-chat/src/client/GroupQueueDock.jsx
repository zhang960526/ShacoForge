import React,{useState} from 'react'
import {IconQueueOutlineRegular,IconChevronDownOutlineRegular,IconChevronUpOutlineRegular,
  IconEditOutlineRegular,IconTrashOutlineRegular,IconSendOutlineRegular,Tooltip} from '@deepseek-ai/dsh-client-ui-primitives'
import css from 'rc3/ui-conversation/src/client/queue/QueueDock.module.css'

function Action({label,disabled,onClick,children}){
  return <Tooltip portal label={label} side="bottom" delayMs={500}>
    <button type="button" className={css.action} aria-label={label} disabled={disabled} onClick={onClick}>{children}</button>
  </Tooltip>
}

export function GroupQueueDock({room,control,restore,t}){
  const [expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false)
  const queue=room.queue
  async function withdraw(item,edit){
    setBusy(true)
    try{
      if(await control({operation:'withdraw',requestId:item.requestId}) && edit)restore(item)
    }finally{setBusy(false)}
  }
  return <div className={css.dock} data-queue-dock="" aria-label="待发送消息">
    <div className={css.panel}>
      {queue.length>1 && <button type="button" className={css.header} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        <span className={css.lead}><IconQueueOutlineRegular/></span>
        <span className={css.count}>{t('queue.count',{n:queue.length})}</span>
        <span className={css.chevron}>{expanded?<IconChevronDownOutlineRegular/>:<IconChevronUpOutlineRegular/>}</span>
      </button>}
      {(queue.length===1||expanded) && <ul className={css.list}>{queue.map(item=>{
        const preview=[item.text,...(item.attachmentNames??[])].filter(Boolean).join(' · ')
        return <li className={css.row} key={item.requestId}>
          {queue.length===1 && <span className={css.lead}><IconQueueOutlineRegular/></span>}
          <span className={css.preview} title={preview}><span className="sg-queue-preview">{preview}</span>
            {item.error && <span role="alert">{item.error}</span>}</span>
          <div className={css.actions}>
            {((!item.needsReselect && item.text)||item.error) && <Action label="撤回并编辑" disabled={busy} onClick={()=>withdraw(item,true)}><IconEditOutlineRegular size={14}/></Action>}
            <Action label="撤回" disabled={busy} onClick={()=>withdraw(item,false)}><IconTrashOutlineRegular size={14}/></Action>
          </div>
        </li>
      })}</ul>}
      {room.queuePaused && <button type="button" className={css.header} onClick={()=>control({operation:'resume'})}>
        <IconSendOutlineRegular size={14}/>继续待发送队列
      </button>}
    </div>
  </div>
}
