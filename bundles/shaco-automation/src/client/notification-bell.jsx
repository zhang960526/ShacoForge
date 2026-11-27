import React, {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {IconCheckCircleFillRegular,IconCloseCircleFillRegular,IconWarningTriangleOutlineRegular,IconShieldOutlineRegular,IconChevronDownOutlineRegular,IconChevronRightOutlineRegular,IconQuestionOutlineRegular,IconEllipsisOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives'

const types={
  completed:['完成报告',IconCheckCircleFillRegular],failed:['失败报告',IconCloseCircleFillRegular],
  blocked:['任务受阻',IconWarningTriangleOutlineRegular],approval:['权限审批',IconShieldOutlineRegular],
  question:['执行问题',IconQuestionOutlineRegular],unknown:['状态未知',IconEllipsisOutlineRegular],
}

function displayTime(at) {
  const date=new Date(at),now=new Date(),yesterday=new Date(now)
  yesterday.setDate(now.getDate()-1)
  const time=date.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
  if(date.toDateString()===now.toDateString())return time
  if(date.toDateString()===yesterday.toDateString())return '昨天 '+time
  return date.toLocaleDateString('zh-CN')+' '+time
}

function displayTitle(title) {
  const named=title.match(/(?:名为|独立的?|新建|创建|生成|建立)\s*[「《【“"]([^」》】”"]+)[」》】”"]/u)
  if(named)return named[1]
  if(/^(?:提交|生成)一个独立的新?任务草案[：:]/u.test(title))return '独立任务草案'
  return title
}

function brief(n) {
  const raw=n.detail.trim().replace(/\s+/g,' ')
  const conclusion=raw.replace(/^S\d+\s*(?:已)?完成[，。:：\s]*/u,'')
  const lead=conclusion.split(/[。；;\n]|(?:started|done)\.log\b|(?:原始顺序|核验依据|日志明细)[：:]/iu)[0].trim().replace(/[，,：:\s]+$/u,'')
  if(n.kind==='completed' && /^(?:判定|结论[为：:]?)\s*FILE_CHECK_PASS$/.test(lead))return '文件检查完成，FILE_CHECK_PASS'
  const fallback={completed:'步骤已完成，详见报告',failed:'执行失败，详见报告',blocked:'任务受阻，详见报告',unknown:'执行结果待核对',approval:'等待权限审批',question:'有执行问题需要确认'}
  if(!lead || /^(?:[A-Z]:[\\/]|\w+\.(?:log|json|txt)\b|\{)/i.test(lead))return fallback[n.kind]
  const chars=Array.from(lead)
  return chars.length>42?chars.slice(0,41).join('')+'…':lead
}

export function NotificationBell({tasks,readNotices,canOpenTask,openTask}){
  const anchorName='--shaco-bell-'+React.useId().replaceAll(':','')
  const entries=tasks.flatMap(task=>(task.notifications??[]).map(n=>({task,n}))).sort((a,b)=>b.n.at-a.n.at)
  const unread=entries.filter(x=>!x.n.read)
  const [filter,setFilter]=useState('all')
  const [menu,setMenu]=useState(false)
  const [open,setOpen]=useState(false)
  const [error,setError]=useState('')
  const panel=useRef(null),timer=useRef(),pinned=useRef(false)
  const visible=entries.filter(({n})=>filter==='all'||(filter==='unread'?!n.read:n.kind===filter))
  function cancelHide(){clearTimeout(timer.current)}
  function hide(){cancelHide();panel.current?.hidePopover();pinned.current=false}
  function show(){cancelHide();if(!panel.current.matches(':popover-open'))panel.current.showPopover()}
  function leave(){cancelHide();if(!pinned.current)timer.current=setTimeout(hide,220)}
  useEffect(()=>()=>clearTimeout(timer.current),[])
  async function visit({task,n}){
    try{
      setError('')
      if(!n.read)await readNotices([n.id])
      if(panel.current?.matches(':popover-open')){hide();openTask(task)}
    }catch(e){setError(e.message)}
  }
  return <>
    <button type="button" style={{anchorName}} className="shaco-notice-bell" title="任务通知" aria-label={'任务通知，'+unread.length+' 条未读'} aria-haspopup="dialog" aria-expanded={open}
      onPointerEnter={e=>{if(e.pointerType==='mouse')show()}} onPointerLeave={leave}
      onClick={()=>{if(pinned.current&&open)hide();else {pinned.current=true;show()}}}>
      <svg className="shaco-bell-glyph" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M4 17c2-2 2-5 2-8a6 6 0 1 1 12 0c0 3 0 6 2 8H4zM10 20a2 2 0 0 0 4 0"/></svg>
      {!!unread.length&&<b className="shaco-notice-count">{unread.length>99?'99+':unread.length}</b>}
    </button>
    {createPortal(<section ref={panel} style={{positionAnchor:anchorName}} popover="auto" className="shaco-notices" role="dialog" aria-label="自动化任务通知" onPointerEnter={cancelHide} onPointerLeave={leave}
      onPointerDownCapture={()=>{cancelHide();pinned.current=true}} onFocusCapture={cancelHide} onToggle={e=>{const shown=e.currentTarget.matches(':popover-open');setOpen(shown);if(!shown){pinned.current=false;setMenu(false);setError('')}}}>
      <header><strong>通知</strong>
        <span className="shaco-notice-filter" onPointerDown={()=>setMenu(false)}>
          <svg className="shaco-filter-glyph" aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M2 3h12l-5 6v4l-2-1V9z"/></svg>
          <select aria-label="筛选通知" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="all">全部</option><option value="unread">未读</option>
            {Object.entries(types).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
          </select>
          <IconChevronDownOutlineRegular size={12} aria-hidden="true"/>
        </span>
        <button type="button" aria-label="更多通知操作" aria-expanded={menu} onClick={()=>setMenu(!menu)}><IconEllipsisOutlineRegular size={16}/></button>
        {menu&&<button type="button" className="shaco-notice-all" disabled={!unread.length} onClick={async()=>{
          try{await readNotices(unread.map(x=>x.n.id));setMenu(false)}catch(e){setError(e.message)}
        }}>全部标为已读</button>}
      </header>
      {error&&<p role="alert">{error}</p>}
      <div className="shaco-notice-list">{visible.length?visible.map(item=>{
        const {task,n}=item,[label,Icon]=types[n.kind]
        return <button key={task.automationTaskId+'/'+n.id} type="button" className="shaco-notice-row" data-kind={n.kind} data-unread={!n.read} disabled={!canOpenTask(task)} onClick={()=>visit(item)}
          title={task.title+(canOpenTask(task)?'（进入任务对话）':'（执行对话暂不可用）')}>
          <span className="shaco-notice-icon"><Icon size={21}/></span>
          <span className="shaco-notice-head"><b>{label}</b><span className="shaco-notice-title" title={task.title}>{task.usesGoalAsTitle ? displayTitle(task.title) : task.title}</span></span>
          <time dateTime={new Date(n.at).toISOString()}>{displayTime(n.at)}</time>
          <span className="shaco-notice-sub"><small>步骤 {n.step}/{n.total}</small><span className="shaco-notice-message">{brief(n)}</span>{n.pending&&<em>待操作</em>}</span>
          <span className="shaco-notice-end">{!n.read&&<i className="shaco-unread-dot" aria-label="未读"/>}<IconChevronRightOutlineRegular size={14}/></span>
        </button>
      }):<p>{entries.length?'没有符合筛选条件的通知':'暂无任务通知'}</p>}</div>
    </section>,document.body)}
  </>
}
