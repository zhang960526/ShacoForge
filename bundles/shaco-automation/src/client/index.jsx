import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { NotificationBell } from './notification-bell.jsx'
import { noticesOf } from '../notifications.js'
import { currentStep, processedStep } from '../tasks.js'
import { createPortal } from 'react-dom'
import { IconCheckCircleFillRegular, IconClockOutlineRegular, IconChevronDownOutlineRegular, IconDeliverDocRegular, IconFlatListOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconWarningOutlineRegular, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { createPlanFeeds, request } from './plan-feed.js'

const tabKind = 'shacoPlan'
const tabId = '@shaco-forge/shaco-automation/detail'
const labels = { PLANNING: '生成中', DRAFT: '待确认', SUBMITTING: '投递中', RUNNING: '执行中', PAUSING:'暂停中', PAUSED:'已暂停', FINISHED: '已结束', UNKNOWN: '待核对',
  PENDING: '待执行', COMPLETED: '已完成', FAILED: '失败', BLOCKED: '受阻' }

// "5/9" means the fifth task has started, even while it is still running.
function position(plan) {
  return (plan?.steps ?? []).findLastIndex(step => step.status !== 'PENDING')
}

function StatusIcon({ status }) {
  if (status === 'COMPLETED' || status === 'FINISHED') return <IconCheckCircleFillRegular className="shaco-status-done" size={15}/>
  if (status === 'PAUSED') return <IconPauseOutlineRegular size={15}/>
  if (status === 'DRAFT' || status === 'PENDING') return <IconClockOutlineRegular size={15}/>
  if (['FAILED','BLOCKED','UNKNOWN'].includes(status)) return <IconWarningOutlineRegular size={15}/>
  if (['RUNNING','SUBMITTING','PLANNING'].includes(status)) return <StateDot state="ongoing" size={15}/>
  return <span className="shaco-status-pending" aria-hidden="true"/>
}

function MainProgress({sessionId, task, bind, openDetails, switcher, layers, direction}) {
  const taskId = task.automationTaskId
  const feed = useMemo(() => bind(sessionId,taskId),[bind,sessionId,taskId])
  const {plan,error,editing,pendingAction} = useSyncExternalStore(feed.subscribePlan,feed.getPlan)
  // Retain the last face while the next task snapshot is loading.
  const [shown,setShown] = useState(plan)
  const [motion,setMotion] = useState(null)
  const [band,setBand] = useState(null)
  useLayoutEffect(() => {
    if (!plan || plan === shown) return
    if (plan.version !== shown?.version) {
      const duration = band && Number(getComputedStyle(band).getPropertyValue('--shaco-card-turn-ms'))
      setMotion(shown && direction && duration > 0 ? {from:shown,direction,duration} : null)
    }
    setShown(plan)
  },[plan,shown,direction,band])
  useEffect(() => {
    if (!motion) return
    const timer = setTimeout(() => setMotion(null),motion.duration)
    return () => clearTimeout(timer)
  },[motion])
  const anchor = useRef(null)
  useLayoutEffect(() => {
    // Keep the card outside the scroller, but align it to RC3's live message
    // column (including its width preference, side padding and scrollbar).
    const header = anchor.current?.closest('header[data-window-drag]')
    if (!header) return
    const host = document.createElement('div')
    host.className = 'shaco-plan-band'
    const root = header.closest('[data-phase]') ?? header.parentElement
    const selector = '[data-conversation-session="' + CSS.escape(sessionId) + '"] [data-slot="conversation.view"] [data-chat-flow]'
    let flow
    function align() {
      if (!flow?.isConnected) return
      const box = flow.getBoundingClientRect()
      if (!box.width) return
      const left = box.left - host.getBoundingClientRect().left
      host.style.setProperty('--shaco-message-left', left + 'px')
      host.style.setProperty('--shaco-message-width', box.width + 'px')
    }
    const resize = new ResizeObserver(align)
    function bindFlow() {
      if (flow && root.contains(flow)) return
      const next = root.querySelector(selector)
      if (next === flow) return
      if (flow) resize.unobserve(flow)
      flow = next
      if (flow) {
        header.after(host)
        resize.observe(flow)
        align()
        setBand(host)
      } else {
        host.remove()
        setBand(null)
      }
    }
    resize.observe(root)
    bindFlow()
    const mounted = new MutationObserver(bindFlow)
    mounted.observe(root, { childList: true, subtree: true })
    return () => { mounted.disconnect(); resize.disconnect(); host.remove(); setBand(null) }
  }, [sessionId])
  return <><span ref={anchor} hidden/>{band && createPortal(
    <section className="shaco-plan-tracker" data-task-id={shown?.version} data-layers={layers} aria-label="任务进度">
      {shown ? <div key={shown.version} className="shaco-card-stack" data-slide={motion?.direction}>
        <div className="shaco-live-face" ref={el => { if (el) el.inert = shown.version !== taskId }}>
          <ProgressFace plan={shown} {...feed} openDetails={() => openDetails(task)} editing={editing} pendingAction={pendingAction}/>
        </div>
        {motion && <div className="shaco-exiting-face" ref={el => { if (el) el.inert = true }} aria-hidden="true"><ProgressFace plan={motion.from}/></div>}
      </div> : <span role="status">{error || '正在读取任务进度…'}</span>}
      {switcher}
      {error && shown && <span role="alert">{error}</span>}
    </section>,band)}</>
}

// Keep the native task conversation title and place its origin before it.
function OriginCrumb({sessionId, catalog, useSessions, openSession}) {
  const anchor = useRef(null)
  const [host,setHost] = useState(null)
  const origin = catalog.originSessionId
  const title = useSessions(s => s.byId[origin]?.displayTitle)
  useLayoutEffect(() => {
    const nav = anchor.current?.closest('header')?.querySelector('nav')
    if (!nav) return
    const span = document.createElement('span')
    nav.prepend(span)
    setHost(span)
    return () => span.remove()
  },[sessionId])
  const back = <button className="shaco-origin-link" title="返回任务所属对话" aria-label="返回任务所属对话" onClick={() => openSession(origin)}>{title || '来源对话'}</button>
  return <><span hidden ref={anchor}/>{host ? createPortal(<>{back}<span aria-hidden="true"> / </span></>,host) : back}</>
}

// Keep RC3's pending interaction alive until the user opens its owning conversation.
function RetainExecutionSession({id,retain}) {
  useEffect(()=>{
    const ref=retain(id)
    ref.ready.catch(()=>{})
    return ()=>ref.release()
  },[id,retain])
  return null
}

function Header({ sessionId, getPlan, subscribePlan, readNotices, bind, openDetails, openSession, useSessions, useSessionStatus, retain }) {
  const { plan: catalog, error } = useSyncExternalStore(subscribePlan, getPlan)
  const popup = useRef(null)
  const anchorName='--shaco-catalog-'+React.useId().replaceAll(':','')
  const [expanded,setExpanded] = useState(false)
  const observed = useRef(null)
  const selectionKey = 'shaco-task/selected/' + sessionId
  const [selected,setSelected] = useState(() => ({id:sessionStorage.getItem(selectionKey)}))
  const sessions = useSessions(s => s.byId)
  const statuses = useSessionStatus(s => s)
  function select(task,direction) {
    sessionStorage.setItem(selectionKey,task.automationTaskId)
    setSelected({id:task.automationTaskId,direction})
  }
  function canOpenTask(task) {
    return Boolean(task.executionSessionId && sessions[task.executionSessionId] && task.phase !== 'SUBMITTING')
  }
  function openTask(task) {
    if (!canOpenTask(task)) return
    select(task)
    openSession(task.executionSessionId)
  }
  const tasks = catalog?.tasks ?? []
  useEffect(() => {
    if (!catalog) return
    const previous = observed.current
    observed.current = new Map(tasks.map(t => [t.automationTaskId,t.phase]))
    const draft = tasks.find(t => t.phase === 'DRAFT' && previous && previous.get(t.automationTaskId) !== 'DRAFT')
    if (draft) { select(draft); openDetails(draft) }
  }, [catalog])
  if (catalog && catalog.originSessionId !== sessionId)
    return <OriginCrumb sessionId={sessionId} catalog={catalog} useSessions={useSessions} openSession={openSession}/>
  if (!tasks.length && !error) return null
  const index = Math.max(0,tasks.findIndex(t => t.automationTaskId === selected.id))
  const current = tasks[index]
  const arrows = tasks.length > 1 && <span className="shaco-task-switch">
    <button type="button" aria-label="上一个任务" title="上一个任务" onClick={() => select(tasks[(index+tasks.length-1)%tasks.length],'up')}>↑</button>
    <span className="shaco-task-number" aria-label={'第 ' + (index+1) + ' 个，共 ' + tasks.length + ' 个任务'}>{index+1}/{tasks.length}</span>
    <button type="button" aria-label="下一个任务" title="下一个任务" onClick={() => select(tasks[(index+1)%tasks.length],'down')}>↓</button>
  </span>
  function toggle() {
    const panel = popup.current
    if (panel.matches(':popover-open')) { panel.hidePopover(); return }
    panel.showPopover()
  }
  return <>
    <button style={{anchorName}} className="shaco-catalog-button" aria-haspopup="dialog" aria-expanded={expanded} onClick={toggle}
      title={tasks.length === 1 ? tasks[0].title + ' · ' + labels[tasks[0].status] : '查看此对话的自动化任务'}>
      <IconDeliverDocRegular size={15}/>自动化任务 · {tasks.length}<IconChevronDownOutlineRegular size={12}/>
    </button>
    <NotificationBell key={sessionId} tasks={tasks} readNotices={readNotices} canOpenTask={canOpenTask} openTask={openTask}/>
    {createPortal(<div ref={popup} style={{positionAnchor:anchorName}} popover="auto" onToggle={e => setExpanded(e.currentTarget.matches(':popover-open'))} role="dialog" aria-label="此对话的自动化任务" className="shaco-catalog"><div className="shaco-catalog-list">
      {error && <p role="alert">{error}</p>}
      {tasks.map(task => {
        const target = task.executionSessionId
        const available = canOpenTask(task)
        const hint = available ? '进入任务对话' : target ? '执行对话暂不可用' : '确认执行后可进入任务对话'
        return <button disabled={!available} key={task.automationTaskId} className="shaco-catalog-row" data-task-id={task.automationTaskId}
        title={[task.title,task.summary,labels[task.status],task.automationTaskId.slice(0,8),hint].filter(Boolean).join(' · ')} onClick={() => {popup.current.hidePopover(); openTask(task)}}>
        <StatusIcon status={task.status}/><span className="shaco-catalog-title">{task.title}</span>{tasks.some(other => other !== task && other.title === task.title) && <code>{task.automationTaskId.slice(0,8)}</code>}<small>{statuses.get(target)?.pendingInteraction ? '待处理' : labels[task.status]} · {task.processed ?? task.completed}/{task.total}</small>
      </button>})}
    </div></div>,document.body)}
    {tasks.map(t=>{
      const B=t.executionSessionId
      return B && sessions[B] && (['RUNNING','PAUSING','PAUSED','SUBMITTING'].includes(t.phase)||statuses.get(B)?.running||statuses.get(B)?.pendingInteraction)
        ? <RetainExecutionSession key={B} id={B} retain={retain}/> : null
    })}
    {current && <MainProgress key={sessionId} direction={selected.direction} sessionId={sessionId} task={current} bind={bind} openDetails={openDetails} switcher={arrows} layers={Math.min(tasks.length-1,2)}/>}
  </>
}

function ProgressMeter({steps, status}) {
  const processed = steps.filter(processedStep).length
  const percent = steps.length ? 100 * processed / steps.length : 0
  const showFront = ['RUNNING','PAUSING','PAUSED'].includes(status) && percent < 100
  return <div className="shaco-progress-meter" role="progressbar" data-status={status}
    aria-label={steps.some(s=>s.failure) ? '已处理步骤' : '已完成步骤'} aria-valuemin={0} aria-valuemax={steps.length || 1} aria-valuenow={processed}
    aria-valuetext={processed + ' / ' + steps.length} style={{'--shaco-meter-done':percent + '%'}}>
    <span className="shaco-progress-fill"/>
    {showFront && <span className="shaco-progress-activity" aria-hidden="true"><span/></span>}
  </div>
}

function ProgressFace({plan, controlPlan, executePlan, openDetails, editing, pendingAction}) {
  const [error,setError] = useState('')
  const index = position(plan)
  const last = plan.steps[index]
  const next = currentStep(plan)
  const status = plan.phase === 'FINISHED' ? last?.status : plan.phase
  const current = last?.status === 'RUNNING' || plan.phase === 'FINISHED' ? last : next ?? last
  const caption = plan.phase === 'UNKNOWN' ? (plan.reviewing ? '正在核对' : '待核对') :
    ({RUNNING:'正在执行', COMPLETED:'已完成', FAILED:'失败步骤', BLOCKED:'受阻步骤'})[current?.status] ?? '待执行'
  const resume = plan.phase === 'PAUSED' || (plan.phase === 'UNKNOWN' && !!plan.executionSessionId)
  const waiting = ({execute:'启动中',pause:'暂停中',resume:'恢复中'})[pendingAction] ||
    (plan.reviewing ? '恢复核对中' : ({SUBMITTING:'启动中',PAUSING:'暂停中'})[plan.phase])
  const action = waiting || (resume ? '继续' : ({DRAFT:'执行',RUNNING:'暂停'})[plan.phase])
  const ActionIcon = action === '暂停' ? IconPauseOutlineRegular : IconPlayOutlineRegular
  async function control() {
    if (waiting || editing) return
    setError('')
    try {
      if (plan.phase === 'DRAFT') await executePlan(plan.version,plan.draftRevision ?? 0)
      else await controlPlan(resume ? 'resume' : 'pause',plan.version,plan.controlRevision ?? 0)
    } catch (e) { setError(e.message) }
  }
  return <div className="shaco-plan-face">
      <div className="shaco-card-head">
        <div className="shaco-card-info" role="status">
          <strong className="shaco-band-state" data-status={status}><StatusIcon status={status}/>{labels[status]}</strong>
          <b className="shaco-counter">步骤 {last?.failure && current ? plan.steps.indexOf(current)+1 : index+1}/{plan.steps.length}</b>
          <span className="shaco-plan-title" title={plan.title || plan.goal}>{plan.title || Array.from(plan.goal).slice(0,10).join('')}</span>
        </div>
        <div className="shaco-card-actions">
          <button type="button" onClick={openDetails} title="查看计划详情"><IconFlatListOutlineRegular size={16}/>计划详情</button>
          {action && <button type="button" className="shaco-plan-control" disabled={!!waiting || editing} aria-busy={!!waiting} onClick={control}
            title={editing ? '请先保存或取消步骤编辑' : undefined}>{waiting ? <StateDot state="ongoing" size={16}/> : <ActionIcon size={16}/>} {action}</button>}
        </div>
      </div>
      <div className="shaco-current-task" title={current?.title || current?.description}>{current ? caption + '：' + (current.title || current.description) : labels[plan.phase]}</div>
      <ProgressMeter steps={plan.steps} status={status}/>
      {error && <p role="alert">{error}</p>}
  </div>
}

function StepValue({ label, value }) {
  const full = value || '未指定'
  return <div className="shaco-step-value"><dt>{label}</dt><dd title={full}>{full}</dd></div>
}

function TaskDetail({step, plan, editable, editor, begin, change, cancel, save, busy}) {
  const selected = plan.choices.find(choice => choice.id === step.executor)
  const fields = editable && editor?.id === step.id ? editor.fields : null
  return <div className="shaco-task-detail">
    {fields ? <form onSubmit={e => { e.preventDefault(); save() }}>
      <fieldset disabled={busy}>
        <label>执行角色<input maxLength={128} value={fields.role} onChange={e => change('role', e.target.value)}/></label>
        <label>执行 Agent<select value={fields.executor} onChange={e => change('executor', e.target.value)}>
          {plan.choices.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label>任务说明<textarea required maxLength={4000} value={fields.description} onChange={e => change('description', e.target.value)}/></label>
        <label>完成条件<textarea required maxLength={4000} value={fields.criterion} onChange={e => change('criterion', e.target.value)}/></label>
        {editor.error && <p role="alert">{editor.error}</p>}
        <div className="shaco-step-actions"><button type="button" onClick={cancel}>取消</button>
          <button type="submit" disabled={!fields.description.trim() || !fields.criterion.trim()}>保存</button></div>
      </fieldset>
    </form> : <>
      <dl>
        <StepValue label="执行角色" value={step.role}/>
        <StepValue label="执行 Agent" value={selected?.label || step.executor}/>
        <StepValue label="任务说明" value={step.description}/>
        <StepValue label="完成条件" value={step.criterion}/>
        {step.supplement && <StepValue label={'追加原因 · ' + step.supplement.sourceStepId} value={step.supplement.reason}/>}
        {step.report && <StepValue label="Agent 报告" value={step.report}/>}
        {step.childId && <StepValue label="子会话" value={step.childId + ' · ' + (step.stopReason ?? (plan.activityPause?.childId===step.childId ? labels[plan.phase] : '已启动'))}/>}
        {step.actualModel && <StepValue label="实际模型" value={step.actualProvider + ' / ' + step.actualModel}/>}
        {step.verification && <StepValue label="核验依据" value={step.verification}/>}
        {step.failure && <StepValue label="失败事实" value={step.failure.result}/>}
        {step.failure && <StepValue label="失败依据" value={step.failure.verification}/>}
        {step.originalVerification && <StepValue label="原条件核验" value={step.originalVerification}/>}
      </dl>
      {editable && <div className="shaco-step-actions"><button type="button" disabled={busy || !!editor}
        title={editor ? '请先保存或取消 ' + editor.id + ' 的编辑' : undefined} onClick={() => begin(step)}>编辑</button></div>}
    </>}
  </div>
}

function Detail({ plan, executePlan, saveStep, trackEditor, navigationRevision, noticeId, pendingAction }) {
  const [editor, setEditor] = useState(null)
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const [failure, setFailure] = useState('')
  const starting = pendingAction === 'execute' || plan.phase === 'SUBMITTING'
  const editable = plan.phase === 'DRAFT' && !starting
  const index = position(plan)
  const focus = (plan.steps[index]?.failure && currentStep(plan)?.id) || plan.steps[Math.max(0,index)]?.id
  const focusKey = [focus, editable, navigationRevision].join('/')
  const [selection, setSelection] = useState(null)
  const expanded = selection?.key === focusKey ? selection.id : editable ? null : focus
  const notice=noticeId && noticesOf(plan).find(n=>n.id===noticeId)
  const reportTarget=useRef(null)
  const currentRow = useRef(null)
  useEffect(() => {
    if (notice && reportTarget.current) {
      const target=reportTarget.current
      const section=target.closest('details')
      if(section)section.open=true
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'nearest',container:'nearest'})
      return
    }
    if (!editable && currentRow.current) {
      const group = currentRow.current.closest('details')
      if (group) group.open = true
      currentRow.current.scrollIntoView({ block: 'nearest', container: 'nearest' })
    }
  }, [focusKey, editable, notice?.id])
  const hasEditor = !!editor && editable
  useLayoutEffect(() => hasEditor ? trackEditor() : undefined,[hasEditor,trackEditor])
  const rows = plan.steps
  function begin({ id, role, executor, description, criterion }) {
    const original = { role, executor, description, criterion }
    setEditor({ id, original, fields: original })
  }
  function change(field, value) {
    setEditor(old => ({ ...old, error: '', fields: { ...old.fields, [field]: value } }))
  }
  async function save() {
    if (!editor || sending.current || !editable) return
    sending.current = true
    setBusy(true)
    try {
      await saveStep(plan.version, editor.id, editor.original, editor.fields)
      setEditor(null)
    } catch (e) { setEditor(old => old && ({ ...old, error: e.message })) }
    finally { sending.current = false; setBusy(false) }
  }
  async function start() {
    if (sending.current || editor || !editable) return
    sending.current = true
    setBusy(true)
    setFailure('')
    try { await executePlan(plan.version, plan.draftRevision ?? 0) }
    catch (e) { setFailure(e.message) }
    finally { sending.current = false; setBusy(false) }
  }
  const groups = []
  for (const [i, step] of rows.entries()) {
    if (!groups.length || groups.at(-1).stage !== step.stage) groups.push({ stage: step.stage, start: i, steps: [] })
    groups.at(-1).steps.push(step)
  }
  function taskRow(step) {
    const choice = plan.choices.find(c => c.id === step.executor)
    return <div key={step.id} className="shaco-task" data-status={step.status} ref={focus === step.id ? currentRow : undefined}>
      <button className="shaco-task-row" aria-expanded={expanded === step.id} disabled={busy} onClick={() => {
        setSelection({key:focusKey,id:expanded === step.id ? null : step.id})
      }}>
        <span className="shaco-step-icon" title={labels[step.status]} aria-label={labels[step.status]}><StatusIcon status={step.status}/></span>
        <b>{step.id}</b><span className="shaco-step-title">{step.title || step.description}</span>
        <span className="shaco-task-meta">{[step.role, choice?.model || choice?.label].filter(Boolean).join(' · ')}</span>
        <IconChevronDownOutlineRegular size={14} className="shaco-chevron"/>
      </button>
      {expanded === step.id && <TaskDetail step={step} plan={plan} editable={editable} editor={editor} begin={begin} change={change} cancel={() => setEditor(null)} save={save} busy={busy}/>}
    </div>
  }
  return <>
    <header className="shaco-plan-heading"><IconDeliverDocRegular size={24}/><div>
      <h2>{plan.title || plan.goal || labels[plan.phase]}</h2>
      {plan.title && plan.goal && plan.title !== plan.goal && <p>{plan.goal}</p>}
      {plan.deliverables.length > 0 && <p>{plan.deliverables.join('；')}</p>}
    </div></header>
    {plan.issue && <p role="alert">{plan.issue}</p>}
    {['PAUSING','PAUSED'].includes(plan.phase) && <p role="status">{plan.phase === 'PAUSING' ? '暂停中，等待安全边界。' : '计划已暂停，等待继续。'}</p>}
    {rows.length > 0 && <details className="shaco-criteria" open><summary>验收条件<IconChevronDownOutlineRegular size={14}/></summary>
      <ul>{rows.map(s => <li key={s.id}><input type="checkbox" disabled checked={s.status === 'COMPLETED'} aria-label={labels[s.status]}/>
        <span>{s.criterion}</span></li>)}</ul></details>}
    {(plan.scope.length > 0 || plan.excluded.length > 0) && <details className="shaco-scope"><summary>计划范围<IconChevronDownOutlineRegular size={14}/></summary>
      {[[ '已确认范围', plan.scope ],[ '不在范围内', plan.excluded ]].map(([title,values]) => values.length > 0 &&
        <section key={title}><b>{title}</b><ul>{values.map((v,i) => <li key={i}>{v}</li>)}</ul></section>)}
    </details>}
    {groups.map(({stage, start, steps}, i) => {
      const tasks = steps.map(taskRow)
      if (!stage) return <React.Fragment key={start}>{tasks}</React.Fragment>
      return <details className="shaco-stage" key={start} open><summary><span className="shaco-stage-code">STP{String(i+1).padStart(2,'0')}</span>{stage}</summary>{tasks}</details>
    })}
    {notice && !['completed','failed','blocked'].includes(notice.kind) && <section ref={reportTarget} tabIndex={-1} className="shaco-report-target" aria-label="通知原文">
      <b>{{approval:'权限审批',question:'执行问题',unknown:'状态未知'}[notice.kind]} · 步骤 {notice.step}/{notice.total}</b><p>{notice.detail}</p>
    </section>}
    {rows.some(s => s.failure || (s.report && ['COMPLETED','FAILED','BLOCKED'].includes(s.status))) && <details className="shaco-results" open>
      <summary>关键结果</summary>{rows.filter(s => s.failure || (s.report && ['COMPLETED','FAILED','BLOCKED'].includes(s.status))).map(s => <div key={s.id} tabIndex={-1} ref={notice && ['completed','failed','blocked'].includes(notice.kind) && rows[notice.step-1]?.id===s.id ? reportTarget : undefined} className="shaco-report-target"><p><b>{s.id}</b> · {s.failure ? '失败 · ' + s.failure.result : s.report}</p>{notice && rows[notice.step-1]?.id===s.id && s.verification && <p><b>核验依据</b> · {s.verification}</p>}</div>)}</details>}
    <details className="shaco-events"><summary>执行记录</summary>{plan.events?.length ? <ol>{plan.events.map((e,i) =>
      <li key={i}><time>{new Date(e.at).toLocaleTimeString()}</time> {e.message}</li>)}</ol> : <p>此任务尚无事件记录。</p>}</details>
    {failure && <p role="alert">{failure}</p>}
    {(editable || starting) && <button className="shaco-plan-start" disabled={starting || busy || !!editor || !rows.length} aria-busy={starting} onClick={start}>
      {starting ? <><StateDot state="ongoing" size={16}/> 启动中</> : '确认并执行'}</button>}
  </>
}
const addressPrefix = 'dsh-resource://shaco-task/'
function PlanTab({sessionId, useTabInfo, bind}) {
  const { navigation } = useTabInfo().tab
  const parts = navigation.address?.startsWith(addressPrefix) ? navigation.address.slice(addressPrefix.length).split('/') : []
  const taskId = parts.length === 2 && encodeURIComponent(sessionId) === parts[0] ? parts[1] : null
  const feed = useMemo(() => bind(sessionId,taskId),[sessionId,taskId,bind])
  const {plan,loaded,error,pendingAction} = useSyncExternalStore(feed.subscribePlan,feed.getPlan)
  return <section className="shaco-plan-tab" aria-label="自动化任务详情">
    {error && <p role="alert">{error}</p>}
    {taskId && plan ? <>
      <Detail key={taskId} plan={plan} {...feed} pendingAction={pendingAction} navigationRevision={navigation.revision} noticeId={navigation.params?.noticeId}/>
    </> : <p>{!taskId ? '请在主对话的进度条选择任务，再点击「查看计划详情」。' : loaded ? '任务不可用' : '读取中…'}</p>}
  </section>
}

function WorkerRow({sessionId,lookup}) {
  const [worker,setWorker] = useState(false)
  useEffect(() => lookup(sessionId,setWorker),[sessionId,lookup])
  if (!worker) return null
  return <span className="shaco-background-worker"><style>{'[data-row-key^="session:"]:has(.shaco-background-worker) {display:none!important}'}</style></span>
}

// RC3's trailing row seat is root-scoped. Resolve only mounted row IDs in batches
// without opening sessions. A worker ID is reserved before RC3 can publish its row.
function workerLookup() {
  const waiting = new Map()
  const known = new Map()
  let timer
  async function flush() {
    timer = undefined
    const rows = Array.from(waiting.entries()).slice(0,256)
    try {
      const ids = rows.map(([id]) => id)
      const workers = new Set(await request(undefined,'workers',{ids}))
      for (const [id,listeners] of rows) {
        known.set(id,workers.has(id))
        for (const fn of waiting.get(id) ?? listeners) fn(workers.has(id))
        waiting.delete(id)
      }
    } catch { /* Keep ordinary rows accessible while the host is unavailable. */ }
    if (waiting.size && !timer) timer = setTimeout(flush,1000)
  }
  return (id,fn) => {
    if (known.has(id)) { fn(known.get(id)); return }
    if (!waiting.has(id)) waiting.set(id,new Set())
    const listeners = waiting.get(id)
    listeners.add(fn)
    if (!timer) timer = setTimeout(flush,0)
    return () => { listeners.delete(fn); if (!listeners.size && waiting.get(id) === listeners) waiting.delete(id) }
  }
}

export const inject = ['slots','sidebarRight','sidebarRightTabs','uiWorkspace','sessions']
export function apply(ctx) {
  ctx.effect(()=>{const style=document.createElement('style');style.textContent=SHACO_PLAN_CSS;document.head.append(style);return ()=>style.remove()},'Shaco task styles')
  const bind = createPlanFeeds()
  const lookup = workerLookup()
  const retain=id=>ctx.sessions.retain(id,{source:'shacoTaskApproval'})
  const openSession = target => ctx.uiWorkspace.openSession(target)
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: tabId, kind: tabKind, patterns:[addressPrefix+'**'], priority:'builtin', title:() => '计划详情',
  }), 'Shaco automation task tab')
  ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name:'sidebar.right.pane.tab',key:tabId,inject:() => ({bind}),
  },PlanTab))
  ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name:'sidebar.right.pane.tab.title',key:tabId,
  },({useTabInfo}) => <>{useTabInfo().tab.navigation.params?.taskTitle || '计划详情'}</>))
  ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({
    name:'conversation.session.header.actions',id:'shaco-automation-tasks',order:12,
    inject: sessionId => ({...bind(sessionId),bind,openSession,retain,openDetails:(task,noticeId) => {
      if (ctx.sidebarRight.mounted.getSnapshot() === sessionId)
        ctx.sidebarRight.openResource(addressPrefix+encodeURIComponent(sessionId)+'/'+task.automationTaskId,
          {kind:tabKind,params:{taskTitle:task.usesGoalAsTitle ? task.title.slice(0,24) : task.title,noticeId}})
    }}),
  },Header))
  ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register({
    name:'sidebar.session.row.trailing',id:'shaco-task-worker',inject:() => ({lookup}),
  },WorkerRow))
}
