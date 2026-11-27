import React,{useEffect,useState} from 'react'
import {Button,Modal,IconUsersOutlineRegular,IconPinOutlineRegular,IconPinFillRegular,IconArchiveOutlineRegular,Tooltip} from '@deepseek-ai/dsh-client-ui-primitives'
import css from 'rc3/ui-workspace/src/client/rows/Rows.module.css'
import {api} from './api.js'

const kind='shaco-group'
export function useGroupActions({menus,store,leave,isActive}) {
  const [dialog,setDialog]=useState(null),[title,setTitle]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  async function apply(group,operation,value){
    setBusy(true);setError('')
    try{
      await api('manage',{roomId:group.id,operation,confirm:operation==='delete',value})
      if(['delete','archive'].includes(operation) && isActive(group.id))leave()
      setDialog(null);await store.refresh()
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  function choose(group,op){
    setError('')
    if(op==='delete'){
      api('watch',{roomId:group.id}).then(snapshot=>setDialog({group,op,pending:snapshot.queue.length,
        active:snapshot.inFlight})).catch(e=>setError(e.message))
    }else if(op==='rename'){setTitle(group.title);setDialog({group,op})}
    else void apply(group,op,op==='pin'?!group.pinned:true)
  }
  useEffect(()=>menus.register({id:'shaco-group.actions',target:kind,order:100,resolve:({id})=>{
    const group=store.get().rooms.find(g=>g.id===id && !g.archived)
    if(!group)return []
    return [
      {id:'pin',label:group.pinned?'取消置顶':'置顶群聊',icon:{key:group.pinned?'workspace.unpin':'workspace.pin'}},
      {id:'rename',label:'重命名',icon:{key:'workspace.rename'}},
      {id:'archive',label:'归档群聊',icon:{key:'workspace.archive'},separatorBefore:true},
      {id:'delete',label:'删除群聊',icon:{key:'workspace.delete'},danger:true},
    ].map(action=>({...action,run:()=>choose(group,action.id)}))
  }}),[menus,store,isActive,leave])
  const close=()=>{setDialog(null);setError('')}
  const modal=<Modal open={!!dialog || !!error} title={dialog?.op==='rename'?'重命名群聊':dialog?.op==='delete'?'删除群聊':'群聊操作'} closeLabel="关闭" onClose={close}
    footer={<><Button variant="outline" disabled={busy} onClick={close}>取消</Button>{dialog && <Button variant="primary" disabled={busy || (dialog.op==='rename'&&!title.trim())} onClick={()=>apply(dialog.group,dialog.op,dialog.op==='rename'?title:true)}>{dialog.op==='rename'?'保存':'确认删除'}</Button>}</>}>
    {dialog?.op==='rename' && <input aria-label="群名称" maxLength={128} autoFocus value={title} onChange={e=>setTitle(e.target.value)}/>}
    {dialog?.op==='delete' && <p>删除「{dialog.group.title}」的公开记录和成员关系。当前在途 {dialog.active} 个、待发 {dialog.pending} 条，将停止并撤销。群专属 Session 将归档，原生日志保留。</p>}{error && <p role="alert">{error}</p>}
  </Modal>
  return {choose,busy,modal}
}

export function GroupRow({group,active,open,getTriggerProps,renderFactorySlot,menuOpen,actions}) {
  const target={kind,value:{id:group.id}}
  const pinLabel=group.pinned?'取消置顶':'置顶群聊'
  return <div className={['sg-workspace-row',css.sessionRow,active&&css.selected,menuOpen&&css.menuOpen].filter(Boolean).join(' ')}
    role="treeitem" data-group-row={group.id} aria-selected={active} aria-current={active?'page':undefined}
    onClick={()=>open(group.id)} {...getTriggerProps(target,{onKeyDown:e=>{
      if(e.currentTarget===e.target && (e.key==='Enter'||e.key===' ') && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey){e.preventDefault();open(group.id)}
    }})}>
    <span className={css.slot}><IconUsersOutlineRegular size={14}/></span><span className={css.title} title={group.title}>{group.title}</span>
    {group.pinned && <span className={css.rowResting}><IconPinFillRegular size={14}/></span>}
    <span className={css.rowActions} onClick={e=>e.stopPropagation()}>
      {renderFactorySlot('contextMenu.button',{target,label:'群聊操作',className:css.iconButton})}
      <Tooltip label="归档群聊" portal side="bottom" align="end"><button className={css.iconButton} type="button" aria-label="归档群聊" disabled={actions.busy} onClick={()=>actions.choose(group,'archive')}><IconArchiveOutlineRegular size={14}/></button></Tooltip>
      <Tooltip label={pinLabel} portal side="bottom" align="end"><button className={css.iconButton} type="button" aria-label={pinLabel} disabled={actions.busy} onClick={()=>actions.choose(group,'pin')}>{group.pinned?<IconPinFillRegular size={14}/>:<IconPinOutlineRegular size={14}/>}</button></Tooltip>
    </span>
  </div>
}
