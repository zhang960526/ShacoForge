import React,{useState} from 'react'
import {Menu,RiskConfirmation,PermissionIconReadOnlyRegular,PermissionIconWorkspaceWriteRegular,
  PermissionIconFullAccessRegular,PermissionIconAutoReviewRegular,IconChevronDownOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import permissionCss from 'rc3/ui-permission-presets/src/client/PermissionSelect.module.css'
import {CompressionModel} from './CompressionModel.jsx'
import {api} from './api.js'


const presets={
  'read-only':['只读',PermissionIconReadOnlyRegular],
  'workspace-write':['工作区内修改',PermissionIconWorkspaceWriteRegular],
  'danger-full-access':['完全访问',PermissionIconFullAccessRegular],
  auto:['自动审批审查',PermissionIconAutoReviewRegular],
}
export function ComposerControls({room,onError,children,locale}) {
  const [menu,setMenu]=useState(''),[risk,setRisk]=useState(null),[ack,setAck]=useState(false)
  const [saving,setSaving]=useState(false)
  const options=room.permissions.options
  const permission=room.permission
  const PermissionIcon=presets[permission]?.[1] ?? PermissionIconWorkspaceWriteRegular
  const label=p=>presets[p.value]?.[0] ?? p.name
  async function configure(setting,value,acknowledged=false){
    setSaving(true);setMenu('')
    try{await api('configure',{roomId:room.id,setting,value,acknowledged});onError('')}
    catch(e){onError(e.message)}finally{setSaving(false)}
  }
  function choosePermission(value){
    setMenu('')
    if(room.riskyPermissions.includes(value)){setAck(false);setRisk(value)}
    else void configure('permission',value)
  }
  const permissionControl=<Menu open={menu==='permission'} items={options.map(p=>({id:p.value,label:label(p)}))} selectedId={permission}
      onSelect={choosePermission} onClose={()=>setMenu('')} side="top" portal
      anchor={<button type="button" className={permissionCss.trigger} aria-label="群聊工作区权限" title="群聊权限，从下一轮开始生效" disabled={saving} onClick={()=>setMenu(menu==='permission'?'':'permission')}>
        <span className={permissionCss.triggerIcon}><PermissionIcon size={16}/></span><span className={permissionCss.triggerLabel}>{presets[permission]?.[0] ?? permission ?? '沿用成员权限'}</span><IconChevronDownOutlineRegular size={12}/></button>}/>
  return <>{children(permissionControl,<CompressionModel room={room} locale={locale} onError={onError}/>)}
    <RiskConfirmation open={!!risk} acknowledged={ack} onAcknowledgedChange={setAck} onCancel={()=>setRisk(null)}
      title={'启用'+(presets[risk]?.[0] ?? '该权限')+'？'} description={options.find(p=>p.value===risk)?.description || '此预设允许更广的文件和命令访问。'}
      acknowledgeLabel="我了解此权限的影响" cancelLabel="取消" closeLabel="关闭" confirmLabel="确认启用"
      onConfirm={()=>{if(ack){void configure('permission',risk,true);setRisk(null)}}}/>
  </>
}
