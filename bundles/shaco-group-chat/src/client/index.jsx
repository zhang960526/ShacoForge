import React,{useEffect,useLayoutEffect,useState,useSyncExternalStore} from 'react'
import {createPortal,flushSync} from 'react-dom'
import {Menu,IconUsersOutlineRegular,IconChevronDownOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'
import {api,directory} from './api.js'
import {Avatar,Roles} from './roles.jsx'
import {GroupApproval,Room} from './room.jsx'
import {GroupRow,useGroupActions} from './GroupRow.jsx'
import {hideMemberRows} from './member-rows.js'
import {MemberContext} from './GroupStats.jsx'
import {fileAddressFor} from 'rc3/../util/workspace-path/src/index.ts'

const panel='shaco-group-create', roomPanel='shaco-group-conversation'
function Create({store,open,workspaceId}) {
  const data=useSyncExternalStore(store.subscribe,store.get)
  const [selected,setSelected]=useState(workspaceId || ''),[picker,setPicker]=useState(false),[ids,setIds]=useState([])
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{void store.refresh()},[store])
  const work=data.workspaces.find(w=>w.id===selected) ?? data.workspaces[0]
  const toggle=id=>setIds(prev=>prev.includes(id)?prev.filter(k=>k!==id):[...prev,id])
  async function create(){
    if (busy || !work) return
    setBusy(true);setError('')
    try {const created=await api('create',{workspaceId:work.id,roleIds:ids});await store.refresh();open(created.id)}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <section className="sg sg-create"><div className="sg-heading">{work?.title || '工作区'}</div><div className="sg-tab">对话</div>
    <div className="sg-create-body"><h1>创建群聊</h1>
    <section className="sg-card"><h3>选择工作区</h3><Menu portal minWidthFromAnchor open={picker} selectedId={work?.id}
      items={data.workspaces.map(w=>({id:w.id,label:w.title}))} onSelect={id=>{setSelected(id);setPicker(false)}} onClose={()=>setPicker(false)}
      anchor={<button className="sg-choice" aria-label="选择工作区" aria-expanded={picker} onClick={()=>setPicker(!picker)}>{work?.title || '暂无已有工作区'}<IconChevronDownOutlineRegular size={16}/></button>}/></section>
    <section className="sg-card"><header><h3>选择角色</h3><span><button className="sg-link" onClick={()=>setIds(ids.length===data.roles.length?[]:data.roles.map(r=>r.id))}>全选</button> · 已选择 {ids.length} 位角色</span></header>
      {!data.roles.length && <p className="sg-muted">请先在「设置 → 角色管理」中添加角色。</p>}
      {data.roles.map(r=><label className="sg-role-pick" key={r.id}><input type="checkbox" checked={ids.includes(r.id)} onChange={()=>toggle(r.id)}/>
        <Avatar value={r.avatar} size={36}/><strong>{r.name}</strong><span>{r.modelName}</span></label>)}</section>
    {(error || data.error) && <p role="alert">{error || data.error}</p>}
    <footer><button disabled={!work || ids.length<2 || busy} className="sg-primary" onClick={create}>创建群聊</button></footer>
    {data.rooms.some(g=>g.workspaceId===work?.id && g.archived) && <details><summary>已归档群聊</summary>{data.rooms.filter(g=>g.workspaceId===work?.id && g.archived).map(g=><p key={g.id}>{g.title} <button onClick={async()=>{
      try{await api('manage',{roomId:g.id,operation:'archive',value:false});await store.refresh()}catch(e){setError(e.message)}
    }}>恢复</button></p>)}</details>}</div></section>
}

// RC3 exports Session-row decoration slots but no workspace-child slot for non-Session
// records. Mount only our rows in the expanded native workspace section; never rename,
// move or replace native rows, and release the portals when their owners disappear.
function WorkspaceGroups({store,open,leave,selection,panelInfo,menus,useContextMenu,renderFactorySlot,isActive}) {
  const actions=useGroupActions({store,leave,isActive,menus})
  const currentMenu=useSyncExternalStore(menus.active.subscribe,menus.active.getSnapshot)
  const {getTriggerProps}=useContextMenu()
  const index=useSyncExternalStore(store.subscribe,store.get)
  useLayoutEffect(()=>hideMemberRows(index.ownedSessions??[]),[index.ownedSessions])
  const activePanel=useSyncExternalStore(panelInfo.subscribe,panelInfo.getSnapshot).activePanelId
  const selected=useSyncExternalStore(selection.subscribe,selection.get)
  const [sections,setSections]=useState(new Map())
  useLayoutEffect(()=>{
    const pins=new Map()
    function sync(){
      const current=new Map()
      for(const id of new Set(index.rooms.map(g=>g.workspaceId))){
        const row=document.querySelector('[data-row-key="workspace:'+CSS.escape(id)+'"][aria-expanded="true"]')
        if(row?.parentElement) {
          current.set(id,row.parentElement)
          if(index.rooms.some(g=>g.workspaceId===id && g.pinned && !g.archived)){
            const slot=pins.get(id) ?? document.createElement('div')
            if(row.nextElementSibling!==slot)row.after(slot)
            pins.set(id,slot);current.set('pin:'+id,slot)
          }
        }
      }
      setSections(old=>old.size===current.size && [...current].every(([k,v])=>old.get(k)===v)?old:current)
    }
    sync()
    const observer=new MutationObserver(sync)
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-expanded']})
    return ()=>{observer.disconnect();for(const el of pins.values())el.remove()}
  },[index.rooms])
  return <>{[...sections].map(([id,container])=>createPortal(index.rooms.filter(g=>!g.archived && (g.pinned?'pin:':'')+g.workspaceId===id).map(g=>
    <GroupRow key={g.id} group={g} active={activePanel===roomPanel && g.id===selected} open={open} actions={actions}
      getTriggerProps={getTriggerProps} renderFactorySlot={renderFactorySlot} menuOpen={currentMenu?.kind==='shaco-group' && currentMenu.value.id===g.id}/>),container,id))}{actions.modal}</>
}
function MemberBreadcrumb({store,open,useSessions}) {
  const sessionId=useSessions(state=>Object.values(state.byId).find(s=>s.retainedBy.mainView>0)?.id)
  const {rooms}=useSyncExternalStore(store.subscribe,store.get)
  const room=rooms.find(g=>!g.archived && g.memberNames && Object.hasOwn(g.memberNames,sessionId))
  if(!room)return null
  const name=room.memberNames[sessionId]
  return <nav className="sg-member-breadcrumb" aria-label="会话层级">
    <button type="button" title={`返回群聊「${room.title}」`} onClick={()=>open(room.id)}>{room.title}</button>
    <span aria-hidden="true">/</span><span aria-current="page" title={name}>{name}</span>
  </nav>
}
function SelectedRoom({selection,openSession,retain,fileUpload,locale,store,SessionProvider,renderSlot,navigation}) {
  const key=useSyncExternalStore(selection.subscribe,selection.get)
  return key?<Room key={key} roomId={key} openSession={openSession} retain={retain} fileUpload={fileUpload} locale={locale}
    store={store} SessionProvider={SessionProvider} renderSlot={renderSlot} navigation={navigation}/>:null
}
export const inject=['slots','layout','uiWorkspace','uiSession','sessions','fileUpload','contextMenus','locale']
export function apply(ctx){
  const store=directory(),listeners=new Set()
  let current=sessionStorage.getItem(roomPanel) ?? ''
  const selection={get:()=>current,subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)}}
  const open=id=>{
    current=id;sessionStorage.setItem(roomPanel,id)
    ctx.layout.selectPanel(roomPanel)
    for(const fn of listeners)fn()
  }
  // RC3 owns file/browser tabs per foreground Session. The existing member
  // breadcrumb is also the return path after a native preview.
  function previewSurface(id){
    const sidebar=ctx.get('sidebarRight')
    if(!sidebar || !id)return
    if(sidebar.mounted.getSnapshot()!==id)flushSync(()=>ctx.uiWorkspace.openSession(id))
    return sidebar.mounted.getSnapshot()===id?sidebar:undefined
  }
  const navigation={
    file(id,path,options){
      if(!id)return
      const address=fileAddressFor(id,ctx.sessions.list.getSnapshot().byId[id]?.cwd,path)
      previewSurface(id)?.openResource(address,options?.line?{params:{line:options.line}}:undefined)
    },
    external(id,url){
      const mode=ctx.get('configForms')?.get('ui-chat')?.getSnapshot().value?.linkOpening??'sidebar'
      const sidebar=mode==='sidebar' && ctx.get('sidebarRightTabs')?.get('browser') && previewSurface(id)
      if(sidebar)sidebar.openTab('browser',{params:{url}})
      else window.open(url,'_blank','noopener,noreferrer')
    },
  }
  const openSession=id=>ctx.uiWorkspace.openSession(id)
  const retain=id=>ctx.sessions.retain(id,{source:'shacoGroupChat'})
  ctx.effect(()=>{
    const style=document.createElement('style');style.textContent=GROUP_NATIVE_STYLES+'\n'+GROUP_CSS;document.head.appendChild(style)
    const refresh=()=>{void store.refresh()}
    const ids=()=>Object.keys(ctx.sessions.list.getSnapshot().byId).filter(id=>id.startsWith('shaco-member-')).sort().join(' ')
    let latest=ids()
    const off=ctx.sessions.list.subscribe(()=>{
      const updated=ids()
      if(latest!==updated){latest=updated;refresh()}
    })
    refresh();window.addEventListener('focus',refresh)
    return ()=>{off();style.remove();window.removeEventListener('focus',refresh)}
  },'Shaco group style and workspace directory')
  ctx.slots.inject('main',function*(){
    yield ctx.slots.register({name:'main',key:panel,inject:()=>({store,open})},Create)
    yield ctx.slots.register({name:'main',key:roomPanel,children:{'shaco.group.approval':{kind:'single',scope:'session'},'shaco.group.context':{kind:'single',scope:'session'}},
      inject:()=>({selection,openSession,retain,fileUpload:ctx.fileUpload,locale:ctx.locale,store,navigation})},SelectedRoom)
  })
  ctx.slots.inject('shaco.group.context',()=>ctx.slots.register({name:'shaco.group.context'},MemberContext))
  ctx.slots.inject('shaco.group.approval',()=>ctx.slots.register({name:'shaco.group.approval',
    inject:()=>({status:ctx.uiSession.sessionStatus,locale:ctx.locale})},GroupApproval))
  ctx.slots.inject('conversation.header.leading',()=>ctx.slots.register({name:'conversation.header.leading',
    inject:()=>({store,open})},MemberBreadcrumb))
  ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id:panel,order:11,label:()=> '群聊'},IconUsersOutlineRegular))
  ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'shaco-group-rows',inject:()=>({store,open,leave:()=>ctx.layout.selectPanel(panel),selection,panelInfo:ctx.layout.panelInfo,menus:ctx.contextMenus,isActive:id=>id===current && ctx.layout.panelInfo.getSnapshot().activePanelId===roomPanel})},WorkspaceGroups))
  ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id:'shaco-roles',order:12,label:()=> '角色管理',
    children:{'shaco.group.role.execution':{kind:'single',scope:'root'}},inject:()=>({store})},Roles))
  ctx.slots.inject('settings.section.icon',()=>ctx.slots.register({name:'settings.section.icon',id:'shaco-roles'},IconUsersOutlineRegular))
}
