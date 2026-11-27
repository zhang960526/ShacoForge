import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {InputBar} from 'rc3/ui-conversation/src/client/skeleton/InputBar.tsx'
import {DraftEditorRuntime} from 'rc3/ui-conversation/src/client/input/editor/runtime.ts'
import {createComposerFileIntake} from 'rc3/ui-conversation/src/client/input/file-intake.ts'
import {ComposerControls} from './ComposerControls.jsx'
import {GroupQueueDock} from './GroupQueueDock.jsx'
import {Avatar} from './roles.jsx'
import {Activity} from './Activity.jsx'
import {IconStopFillRegular,Tooltip,QuotePreview} from '@deepseek-ai/dsh-client-ui-primitives'
import {api} from './api.js'
import {activeMention,fileToken,liveTokens,recipients} from '../mentions.js'

const emptyLexicon=new Map()
const absent=()=>undefined


export function Composer({room,fileUpload,locale,edit,restore,control,quote,setQuote,children}) {
  const [projection,setProjection]=useState(null),[paths,setPaths]=useState([]),[hovered,setHovered]=useState(null)
  const [choice,setChoice]=useState(0),[dismissed,setDismissed]=useState(null)
  const [attachments,setAttachments]=useState([]),[error,setError]=useState(''),[sending,setSending]=useState(false)
  const live=useRef(null),picker=useRef(null),inFlight=useRef(false),request=useRef(null)
  const [runtime]=useState(()=>new DraftEditorRuntime({
    onUpdate(){
      const previous=runtime.refreshProjection()
      if(previous.clipboardText!==runtime.projection.clipboardText)setError('')
      setProjection(runtime.projection)
    },
    quoteLabels:()=>({remove:'移除'}),openReference:()=>false,lexicon:()=>emptyLexicon,resolveLexicon:absent,
  }))
  useLayoutEffect(()=>runtime.register(),[runtime])
  useEffect(()=>{
    if(edit){
      runtime.appendDraft(edit.text);setQuote(edit.quote??null)
      setError(edit.needsReselect?'已撤回到草稿，请重新选择点名成员、文件引用和附件。':'')
      runtime.editor.getRootElement()?.focus({preventScroll:true})
    }
  },[runtime,edit])
  useEffect(()=>{if(quote)runtime.editor.getRootElement()?.focus({preventScroll:true})},[runtime,quote])
  const draft=projection ?? runtime.projection
  const match=draft.caret!==null && activeMention(draft.detectText,draft.caret)
  const query=match?match[1].slice(1).replace(/^"/,''):null
  const queryKey=JSON.stringify([draft.detectText,draft.caret])
  const visible=query!==null && dismissed!==queryKey
  useEffect(()=>{
    setPaths([]);setChoice(0)
    if(!visible)return
    const ctrl=new AbortController()
    const timer=setTimeout(()=>api('files',{roomId:room.id,query},ctrl.signal)
      .then(rows=>{if(!ctrl.signal.aborted)setPaths(rows)})
      .catch(e=>{if(!ctrl.signal.aborted)setError(e.message)}),100)
    return ()=>{clearTimeout(timer);ctrl.abort()}
  },[query,visible,room.id])
  const candidates=visible?[...room.members.filter(m=>m.name.includes(query)),...paths]:[]
  function pick(item){
    const {caret,detectText}=runtime.projection
    const current=caret!==null && activeMention(detectText,caret)
    if(!current || !item)return
    const file=typeof item.path==='string'
    const ref=file?{source:'group-file',ref:item.path,appearance:item.kind==='directory'?'folder':'file',clipboardText:fileToken(item),label:item.path}
      :{source:'group-member',ref:item.id,clipboardText:'@'+item.name,label:item.name}
    runtime.insertReference({start:caret-current[1].length,end:caret},ref,detectText.slice(caret,caret+1))
    runtime.editor.getRootElement()?.focus({preventScroll:true})
  }
  async function send(){
    if(inFlight.current)return
    const {clipboardText:text,occurrences}=runtime.projection
    if(!text.trim() && !attachments.length)return
    inFlight.current=true;setSending(true);setError('')
    try{
      const mentions=[],files=[]
      for(const chip of occurrences){
        const span={start:chip.offset,end:chip.offset+chip.length}
        if(chip.source==='group-member')mentions.push({...span,memberId:chip.ref})
        if(chip.source==='group-file')files.push({...span,path:chip.ref,kind:chip.appearance==='folder'?'directory':'file'})
      }
      const addressed=liveTokens(text,mentions),references=liveTokens(text,files)
      const targets=recipients(text,addressed,room.members,references)
      const key=JSON.stringify([text,addressed,references,attachments.map(a=>a.id),quote?.id])
      if(request.current?.key!==key)request.current={key,id:crypto.randomUUID()}
      const uploads=[]
      for(const {file,kind} of attachments){
        const receipts=await Promise.all(targets.map(async m=>{
          const response=kind==='image'?await fileUpload.uploadImage(m.sessionId,file,file.type,file.name):await fileUpload.upload(m.sessionId,file,file.name)
          if(!response.ok)throw Error(file.name+'：'+response.error.message)
          return [m.id,response.value.receiptId]
        }))
        uploads.push({name:file.name,kind,receipts:Object.fromEntries(receipts)})
      }
      await api('send',{roomId:room.id,text,mentions:addressed,files:references,attachments:uploads,quote:quote??undefined,requestId:request.current.id})
      runtime.setDraft('');runtime.clearHistory();setAttachments([]);setQuote(null);request.current=null
    }catch(e){setError(e.message)}finally{inFlight.current=false;setSending(false)}
  }
  function arbitrate(key,composing){
    if(composing || !candidates.length)return 'pass'
    if(key==='up'||key==='down')setChoice(i=>(i+(key==='down'?1:-1)+candidates.length)%candidates.length)
    else if(key==='enter'||key==='tab')pick(candidates[choice] ?? candidates[0])
    else if(key==='escape'||key==='tabBack')setDismissed(queryKey)
    else return 'pass'
    return 'consumed'
  }
  live.current={send,arbitrate}
  const keyboard=useMemo(()=>({
    editor:runtime.editor,caretSpan:()=>runtime.caretSpan(),paste:text=>runtime.paste(text),
    submit:()=>live.current.send(),arbitrate:(...args)=>live.current.arbitrate(...args),
    space:()=>false,dismissPopup:()=>{},bindFilePicker:binding=>{picker.current=binding;return ()=>{picker.current=null}},
  }),[runtime])
  const [registerFileIntake]=useState(createComposerFileIntake)
  function addFiles(files,directories){
    if(directories?.size)return '请通过 @ 项目文件引用目录'
    const unsupported=files.find(file=>file.type.startsWith('image/') && !['image/png','image/jpeg','image/webp','image/gif'].includes(file.type))
    if(unsupported)return '不支持的图片格式：'+unsupported.name
    setAttachments(old=>[...old,...files.map(file=>({id:crypto.randomUUID(),file,kind:file.type.startsWith('image/')?'image':'file'}))])
    return null
  }
  const input={draft:draft.clipboardText,phase:sending?'sending':'plain',queue:[],attachmentIds:attachments.map(a=>a.id)}
  // The bar checks readiness before accepting Send. Group files are staged locally,
  // then uploaded only to the recipients frozen by send(), never to a placeholder Session.
  const ready=Object.fromEntries(attachments.map(a=>[a.id,{status:'ready'}]))
  const remove=id=>setAttachments(old=>old.filter(a=>a.id!==id))
  const translate=locale.bind('conversation')
  const label=key=>key==='input.stop'?'停止本轮':key==='input.commands'?'添加附件或图片':key==='input.send'?'发送群消息':translate(key)
  const active=room.members.filter(m=>m.status==='正在回复'||m.status==='等待审批')
  const stop=memberId=>control({operation:'stop',userId:room.userId,memberId})
  return <div className="sg-compose-zone">
    {error && <div role="alert">{error}</div>}
    {candidates.length>0 && <div className="sg sg-mentions" role="listbox" aria-label="选择群成员或文件">
      {candidates.map((m,i)=><button key={m.id ?? m.path} role="option" aria-selected={choice===i} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(m)}>
        {m.path?<><strong>{m.path}</strong><span>{m.kind==='directory'?'目录':'文件'}</span></>:<><Avatar value={m.avatar} size={32}/><strong>{m.name}{room.members.filter(x=>x.name===m.name).length>1?' · '+m.id.slice(0,4):''}</strong><span>{m.modelName}</span></>}</button>)}</div>}
    {/* InputBar uses this id only to render its addressed seats and restore focus.
        All IO below goes to the room API or to explicitly selected member Sessions. */}
    <div className="sg-composer-stack">
    {room.busy && active.length>0 && <div className="sg-active-members" role="group" aria-label="正在处理的成员">
      {active.map(m=><div className="sg-active-member" key={m.id}>
        <Activity member={m} current={hovered} select={setHovered}/>
        <Tooltip portal label={'停止'+m.name} side="top" delayMs={500}>
          <button type="button" aria-label={'停止'+m.name} onClick={()=>stop(m.id)}><IconStopFillRegular size={12}/></button>
        </Tooltip>
      </div>)}
    </div>}
    {!!room.queue?.length && <GroupQueueDock room={room} control={control} restore={restore} t={translate}/>}
    {quote && <div className="sg-draft-quote"><QuotePreview text={quote.name+' · '+quote.preview} removal={{label:'取消引用',onRemove:()=>setQuote(null)}}/></div>}
    <ComposerControls locale={locale} room={room} onError={setError}>{(permission,model)=>
      <InputBar sessionId={room.id} variant="composer" occurrence="main" t={(key,vars)=>vars?translate(key,vars):label(key)}
        placeholder={room.busy?'输入下一条消息，按 Enter 排队':'发消息，@ 群成员或项目文件'} keyboard={keyboard} useInput={select=>select(input)}
        inputActions={{pruneAttachments:ids=>setAttachments(old=>old.filter(a=>ids.includes(a.id)))}}
        useAccess={()=>true} stop={()=>stop()}
        useSession={select=>select({running:room.busy,pendingSubmissions:[]})} useProjection={absent} useNotices={absent} useLexicon={absent}
        useMenuLauncher={absent} useStopShortcut={absent} useBusyEnter={absent}
        addFiles={addFiles} resolveDraftAttachments={()=>attachments} useFileUploads={select=>select(ready)}
        registerFileIntake={registerFileIntake} toggleCommandMenu={()=>{if(picker.current?.available())picker.current.open()}}
        renderSlot={(name)=>{
          if(name==='conversation.composer.dock')return children
          if(name==='conversation.input.permission'||name==='conversation.input.model')return <div data-slot={name}>{name.endsWith('permission')?permission:model}</div>
          if(name==='conversation.input.attachments' && attachments.length)return <div className="sg-attachments">{attachments.map(a=><button key={a.id} disabled={sending} title="移除附件" onClick={()=>remove(a.id)}>{a.file.name} ×</button>)}</div>
          return null
        }}/>
    }</ComposerControls></div>
  </div>
}
