import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Switch,IconCheckOutlineRegular,IconChevronRightOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import {registerTrace} from './trace.js'
export const inject=['slots','remote','remote.commands','uiConversation']
const label='使用 Codex 执行任务'
async function models(signal){
  const r=await fetch('api/shaco-codex/models',{method:'POST',credentials:'same-origin',signal,headers:{'content-type':'application/json'},body:'{}'})
  const result=await r.json()
  if(!r.ok)throw Error(result.error||'读取 Codex 模型失败')
  return result
}
function Settings({prefs,locked,save,reportFailure,dismiss}){
  const [list,setList]=useState([]),[busy,setBusy]=useState(false)
  const [pane,setPane]=useState(null)
  const panel=useRef(null),trigger=useRef(null)
  const [css,setCss]=useState({})
  useLayoutEffect(()=>{
    // RC3's private CSS module hash varies between Desktop builds. Use the
    // namespace of the live ModelSelect menu so the loaded theme owns the rows.
    const menu=panel.current.closest('[role="menu"]')
    const key=[...(menu?.classList??[])].find(c=>c.endsWith('_menu'))
    if(!key)return
    const prefix=key.slice(0,-4)
    const keys=['menu','cell','cellLabel','cellValue','cellChevron','groups','option','modelOption','optionCopy','modelName','check','selected']
    setCss(Object.fromEntries(keys.map(k=>[k,prefix+k])))
  },[])
  useLayoutEffect(()=>{
    if(pane)(panel.current?.querySelector('[aria-checked="true"]')??panel.current?.querySelector('button'))?.focus()
  },[pane])
  const mounted=useRef(false),saving=useRef(false)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  useEffect(()=>{
    if(!prefs.enabled||list.length)return
    const controller=new AbortController()
    models(controller.signal).then(setList,e=>{if(!controller.signal.aborted)reportFailure(e.message)})
    return ()=>controller.abort()
  },[prefs.enabled,list.length])
  const selected=list.find(m=>m.id===prefs.model)
  async function change(enabled,modelId,effort){
    if(saving.current||locked)return
    saving.current=true;setBusy(true)
    try{
      if(!enabled){await save('off');return}
      const catalog=list.length?list:await models()
      if(!mounted.current)return
      setList(catalog)
      const model=catalog.find(m=>m.id===modelId)??catalog.find(m=>m.isDefault)??catalog[0]
      if(!model)throw Error('没有可用 Codex 模型')
      await save(['on',model.id,model.efforts.includes(effort)?effort:model.defaultEffort??model.efforts[0]].join(' '))
      return true
    }catch(e){if(mounted.current)reportFailure(e.message)}
    finally{saving.current=false;if(mounted.current)setBusy(false)}
  }
  function back(){
    setPane(null)
    requestAnimationFrame(()=>panel.current?.querySelector('[data-setting="'+trigger.current+'"]')?.focus())
  }
  const modelPane=pane==='model'
  const options=modelPane?list.map(m=>[m.id,m.name]):(selected?.efforts??[]).map(e=>[e,e[0].toUpperCase()+e.slice(1)])
  function cell(id,title,value){
    return <button type="button" role="menuitem" className={css.cell} data-setting={id} aria-label={title+'，'+value} disabled={locked||busy||!list.length}
      onClick={()=>{trigger.current=id;setPane(id)}}><span className={css.cellLabel}>{title}</span><span className={css.cellValue}>{value}</span><IconChevronRightOutlineRegular className={css.cellChevron}/></button>
  }
  if(pane)return <div ref={panel} className={css.groups+' scrollable'} data-shaco-codex-pane="" onKeyDown={e=>{
    if(e.key==='Escape'||e.key==='ArrowLeft'||(e.key==='Tab'&&e.shiftKey)){e.preventDefault();e.stopPropagation();back();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const buttons=[...panel.current.querySelectorAll('button')],index=buttons.indexOf(document.activeElement)
      buttons[(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()
      e.preventDefault()
    }
    e.stopPropagation()
  }}>
    {/* Keep MenuSurface's aria-hidden material visible. Its native tint is
        painted above an opaque host token, so chat text cannot bleed through. */}
    <style>{'.'+css.menu+':has([data-shaco-codex-pane]){background-color:var(--dsw-alias-bg-base)}'+
      ':is(.'+css.menu+', .'+css.menu+' *):has([data-shaco-codex-pane]) > :not([aria-hidden="true"]):not([data-shaco-codex-pane]):not(:has([data-shaco-codex-pane])){display:none}'}</style>
    {options.map(([id,name])=>{
      const checked=id===(modelPane?prefs.model:prefs.effort)
      return <button key={id} type="button" role="menuitemradio" aria-checked={checked} disabled={locked||busy}
        className={[css.option,modelPane&&css.modelOption,checked&&css.selected].filter(Boolean).join(' ')}
        onClick={async()=>{if(await change(true,modelPane?id:prefs.model,modelPane?undefined:id))dismiss()}}>
        <span className={css.optionCopy}><span className={css.modelName}>{name}</span></span><span className={css.check}>{checked&&<IconCheckOutlineRegular/>}</span>
      </button>
    })}
  </div>
  return <div ref={panel}>
    <div className={css.cell}><span className={css.cellLabel}>{label}</span><span className={css.cellValue} aria-hidden="true"/><Switch checked={prefs.enabled} disabled={locked||busy} label={label} onChange={v=>change(v,prefs.model,prefs.effort)}/></div>
    {prefs.enabled&&<>
      {cell('model','Codex 模型',selected?.name??prefs.model)}
      {cell('effort','Codex 推理强度',prefs.effort.charAt(0).toUpperCase()+prefs.effort.slice(1))}</>}
  </div>
}
function Options(props){
  const prefs=props.useProjection('shacoCodexSelection')
  const child=props.useSession(s=>s.subagent!==null)
  const descendant=props.useSessions(s=>s.byId[props.sessionId]?.origin==='subagent')
  if(!prefs||child||descendant||String(props.sessionId).startsWith('shaco-member-'))return null
  return <Settings key={props.sessionId} prefs={prefs} {...props}/>
}
function RoleOptions({value,onChange,disabled,Field,SelectField}){
  const enabled=value?.enabled===true
  const [list,setList]=useState([]),[error,setError]=useState('')
  useEffect(()=>{
    if(!enabled)return
    const ctrl=new AbortController()
    models(ctrl.signal).then(items=>{if(!ctrl.signal.aborted){setList(items);setError('')}},e=>{if(!ctrl.signal.aborted)setError(e.message)})
    return ()=>ctrl.abort()
  },[enabled])
  const selected=list.find(m=>m.id===value?.model)
  function choose(id){
    const m=list.find(item=>item.id===id)
    onChange({provider:'shaco-codex',enabled:true,model:id,effort:m?.defaultEffort??m?.efforts[0]??''})
  }
  return <>
    <Field label={label}><Switch label={label} checked={enabled} disabled={disabled} onChange={v=>onChange(v?
      {provider:'shaco-codex',enabled:true,model:value?.model??'',effort:value?.effort??''}:
      value?.model?{...value,enabled:false}:undefined)}/></Field>
    {enabled&&<>
      <SelectField label="Codex 模型" aria-label="Codex 模型" required disabled={disabled} value={value.model} onChange={e=>choose(e.target.value)}>
        <option value="" disabled>{error||'请选择 Codex 模型'}</option>
        {!selected&&value.model&&<option value={value.model}>{value.model}</option>}
        {list.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
      </SelectField>
      <SelectField label="Codex 推理强度" aria-label="Codex 推理强度" required disabled={disabled} value={value.effort}
        onChange={e=>onChange({...value,effort:e.target.value})}>
        {(selected?.efforts??(value.effort?[value.effort]:[])).map(e=><option key={e} value={e}>{e}</option>)}
      </SelectField>
    </>}
  </>
}
export function apply(ctx){
  registerTrace(ctx)
  ctx.slots.inject('shaco.group.role.execution',()=>ctx.slots.register({name:'shaco.group.role.execution',id:'shaco-codex'},RoleOptions))
  ctx.slots.inject('conversation.input.model.options',()=>ctx.slots.register({
    name:'conversation.input.model.options',id:'shaco-codex',order:20,
    inject:sessionId=>({async save(args){
      const response=await ctx.remote.commands.execute(sessionId,'/shaco-codex '+args,[])
      if(!response.ok)throw Error(response.error.message)
      if(response.value?.result?.kind!=='success')throw Error(response.value?.result?.text||'Codex 设置保存失败')
    }}),
  },Options))
}

