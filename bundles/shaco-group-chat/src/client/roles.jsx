import React,{useEffect,useState,useSyncExternalStore} from 'react'
import { Button,IconChevronLeftOutlineRegular,IconPlusOutlineRegular,IconCheckOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import {api} from './api.js'
import {reasoningChoices} from '../mentions.js'

export function Avatar({value,size=42}) {
  return <img className="sg-avatar" width={size} height={size} alt="" src={GROUP_AVATARS[value-1]}/>
}
const initial = {name:'',avatar:1,duty:'',model:'',provider:'',reasoningEffort:''}
function SelectField({label,children,...props}){
  return <label className="sg-field">{label}<select {...props}>{children}</select></label>
}
function Field({label,children}){
  return <div className="sg-field"><span>{label}</span>{children}</div>
}
function Editor({role,onBack,store,renderSlot}) {
  const [draft,setDraft]=useState(role ?? initial),[groups,setGroups]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const change=fields=>setDraft(old=>({...old,...fields}))
  useEffect(()=>{
    const ctrl=new AbortController()
    api('catalog',{},ctrl.signal).then(c=>{
      setGroups(c.groups)
      if (!role && c.default?.model) change({...c.default})
    }).catch(e=>{if (!ctrl.signal.aborted) setError(e.message)})
    return ()=>ctrl.abort()
  },[role])
  const models=groups.flatMap(g=>g.models.map(m=>({...m,provider:g.id})))
  const selected=models.find(m=>m.id===draft.model && m.provider===draft.provider)
  const efforts=reasoningChoices(selected)
  async function save(event) {
    event.preventDefault()
    if (!selected || busy) return
    setBusy(true);setError('')
    try {
      await api('role',{id:role?.id,version:role?.version,fields:{name:draft.name,duty:draft.duty,avatar:draft.avatar,
        provider:draft.provider,model:draft.model,execution:draft.execution,...(efforts.length && draft.reasoningEffort ? {reasoningEffort:draft.reasoningEffort} : {})}})
      await store.refresh();onBack()
    } catch(e){setError(e.message)} finally {setBusy(false)}
  }
  return <form className="sg sg-settings sg-editor" onSubmit={save}>
    <Button data-role-action="back" size="sm" onClick={onBack}><IconChevronLeftOutlineRegular size={15}/> 返回角色管理</Button>
    <h2>{role?'编辑角色':'新增角色'}</h2>
    <div className="sg-field"><span>角色头像</span><div className="sg-avatars">{GROUP_AVATARS.map((_,i)=>
      <button type="button" key={i} aria-label={'头像 '+(i+1)} aria-pressed={draft.avatar===i+1} onClick={()=>change({avatar:i+1})}>
        <Avatar value={i+1}/>{draft.avatar===i+1 && <i><IconCheckOutlineRegular size={12}/></i>}</button>)}</div></div>
    <label className="sg-field">角色名称<input required maxLength={64} value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
    <label className="sg-field">角色职责<textarea required maxLength={4000} rows={4} value={draft.duty} onChange={e=>change({duty:e.target.value})}/></label>
    <SelectField label="AI 模型" required value={selected?JSON.stringify([selected.provider,selected.id]):''}
      onChange={e=>{const [provider,model]=JSON.parse(e.target.value);const m=models.find(v=>v.provider===provider && v.id===model)
        change({provider,model,reasoningEffort:m.reasoning?.defaultEffort ?? ''})}}>
      <option value="" disabled>请选择模型</option>{groups.map(g=><optgroup label={g.name} key={g.id}>{g.models.map(m=>
        <option key={m.id} value={JSON.stringify([g.id,m.id])}>{m.name}</option>)}</optgroup>)}</SelectField>
    {efforts.length>0 && <SelectField label="推理强度" value={draft.reasoningEffort || ''} onChange={e=>change({reasoningEffort:e.target.value})}>
      <option value="">模型默认</option>{efforts.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</SelectField>}
    {renderSlot('shaco.group.role.execution',{Field,SelectField,value:draft.execution,disabled:busy,onChange:execution=>change({execution})})}
    {error && <p role="alert">{error}</p>}
    <footer><Button data-role-action="outline" variant="outline" onClick={onBack}>取消</Button><Button data-role-action="primary" variant="primary" type="submit" disabled={busy || !selected}>{role?'保存修改':'保存角色'}</Button></footer>
  </form>
}
export function Roles({store,renderSlot}) {
  const index=useSyncExternalStore(store.subscribe,store.get)
  const [editor,setEditor]=useState(),[confirm,setConfirm]=useState(),[error,setError]=useState('')
  useEffect(()=>{void store.refresh()},[store])
  if (editor!==undefined) return <Editor role={editor} store={store} renderSlot={renderSlot} onBack={()=>setEditor(undefined)}/>
  const remove=async role=>{
    try {await api('removeRole',{id:role.id,version:role.version});await store.refresh();setError('')}
    catch(e){setError(e.message)} finally{setConfirm(undefined)}
  }
  return <section className="sg sg-settings"><header><h2>角色管理</h2><Button data-role-action="outline" variant="outline" onClick={()=>setEditor(null)}><IconPlusOutlineRegular size={16}/> 新增角色</Button></header>
    {(index.error || error) && <p role="alert">{error || index.error}</p>}
    {!index.roles.length && <p className="sg-muted">尚未创建角色</p>}
    {index.roles.map(r=><div className="sg-role-row" key={r.id}><Avatar value={r.avatar}/><strong>{r.name}</strong><span>{r.modelName}</span>
      {confirm===r.id ? <><Button data-role-action="outline" variant="outline" size="sm" onClick={()=>setConfirm(undefined)}>取消</Button><Button data-role-action="danger" className="sg-danger" size="sm" onClick={()=>remove(r)}>确认删除</Button></>
      : <><Button data-role-action="outline" variant="outline" size="sm" onClick={()=>setEditor(r)}>编辑</Button><Button data-role-action="danger" className="sg-danger" size="sm" onClick={()=>{setError('');setConfirm(r.id)}}>删除</Button></>}</div>)}
  </section>
}
