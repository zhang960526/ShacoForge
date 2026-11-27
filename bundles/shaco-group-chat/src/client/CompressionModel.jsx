import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {IconCheckOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import {ModelSelect} from 'rc3/ui-model-selection/src/client/ModelSelect.tsx'
import css from 'rc3/ui-model-selection/src/client/ModelSelect.module.css'
import {api} from './api.js'
import {reasoningChoices} from '../mentions.js'

// ModelSelect also accepts a controlled snapshot. React already notifies it
// when the room watch, catalog, or selection request changes.
const subscribe = () => () => {}

export function CompressionModel({room,locale,onError}) {
  const [catalog,setCatalog]=useState({groups:[],failures:[],status:'loading',error:null})
  const [saving,setSaving]=useState(false)
  const [pending,setPending]=useState(null)
  const loading=useRef(null)
  const load=useCallback(async()=>{
    if(loading.current)return
    const ctrl=new AbortController()
    loading.current=ctrl
    try{
      const result=await api('catalog',{},ctrl.signal)
      if(!ctrl.signal.aborted)setCatalog({
        groups:result.groups.map(group=>({...group,models:group.models.map(model=>
          model.reasoning && !reasoningChoices(model).length?{...model,reasoning:undefined}:model)})),
        failures:result.failures ?? [],status:'ready',error:null,
      })
    }catch(e){
      if(!ctrl.signal.aborted)setCatalog(last=>({...last,status:'error',error:e.message}))
    }finally{if(loading.current===ctrl)loading.current=null}
  },[])
  useEffect(()=>{
    void load()
    return ()=>{loading.current?.abort();loading.current=null}
  },[load])

  const current=room.effectiveCompression ?? null
  const directory=useMemo(()=>{
    const state={...catalog,current,pending}
    return {subscribe,getSnapshot:()=>state}
  },[catalog,current,pending])

  async function select(value){
    setSaving(true);setPending(value)
    try{
      await api('configure',{roomId:room.id,setting:'compression',value})
      return {ok:true}
    }catch(e){return {ok:false,error:{code:'group/compression',message:e.message}}}
    finally{setPending(null);setSaving(false)}
  }
  const translate=locale.bind('model')
  const t=(key,vars)=>key==='menu.model'?'群聊总控模型'
    :key.startsWith('trigger.aria')||key==='trigger.selectAria'?'群聊总控模型'
    :translate(key,vars)
  function inherit(dismiss){
    dismiss?.()
    void select(null).then(result=>{if(!result.ok)onError(result.error.message)})
  }
  const missing=room.compression && catalog.status!=='loading' &&
    !catalog.groups.some(g=>g.id===current?.provider && g.models.some(m=>m.id===current.model))
  return <>
    <ModelSelect available locked={saving || catalog.status==='loading'} directory={directory}
      load={load} select={select} t={t} resolveText={text=>locale.resolveText(text)}
      renderSlot={(name,props,options)=>name==='conversation.input.model.label'?options.fallback:
        <button type="button" role="menuitemradio" aria-checked={!room.compression} className={css.cell}
          disabled={props.locked} onClick={()=>inherit(props.dismiss)}>继承普通聊天默认配置
          {!room.compression && <IconCheckOutlineRegular size={14}/>}</button>}/>
    {missing && <button type="button" disabled={saving} onClick={()=>inherit()}>恢复继承</button>}
  </>
}
