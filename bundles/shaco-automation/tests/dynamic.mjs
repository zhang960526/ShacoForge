// Node 24: node --experimental-transform-types tests/dynamic.mjs [--worker] [--live]
import assert from 'node:assert/strict'
import {appendFileSync, mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs'
import {createRequire, registerHooks} from 'node:module'
import {basename, dirname, join, resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

const plugin = realpathSync(resolve(import.meta.dirname,'..'))
const workspace = resolve(plugin,'../../..')
const rc3 = process.env.SHACO_TEST_RC3 ?? join(workspace,'Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s')
const runtime = createRequire(join(rc3,'apps/desktop/.desktop-build/targets/win-x64/dsh/node_modules/@deepseek-ai/dsh/package.json'))
const url = path => pathToFileURL(path).href
const local = url(join(plugin,'src')+'/')
const apiSource = url(join(rc3,'packages/api/session-controller/src')+'/')
const mock = url(join(rc3,'packages/core/agent-loop/tests/mock-adapter.ts'))
const workdir = url(join(rc3,'packages/subagent/subagent/tests/working-directory-fixture.ts'))
registerHooks({resolve(name,context,next){
  if ((name==='zod' || name.startsWith('@deepseek-ai/')) &&
      (context.parentURL===mock || context.parentURL===workdir ||
        context.parentURL?.startsWith(local) || context.parentURL?.startsWith(apiSource)))
    return {url:url(runtime.resolve(name)),shortCircuit:true}
  return next(name,context)
}})
const pkg = name => import(url(runtime.resolve('@deepseek-ai/'+name)))
const {Context} = await pkg('cordis')
const {defineTool} = await pkg('dsh-tools')
const {createUserMessage} = await pkg('dsh-llm')
const {MockAdapter,textResponse,toolCallResponse:call} = await import(mock)
const {apply} = await import(local+'index.js')
const {appendSteps,emptyPlan,MAIN,recoveryStep,storedPlan,submit} = await import(local+'plan.js')
const {ApiSessionAgentController} = await import(apiSource+'agent.ts')
const {SessionCommandController} = await import(apiSource+'commands.ts')
const version = '10000000-0000-4000-8000-000000000001', a = 'source-A'
const repairId = 'S1.1'
const output = {schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]}
const definition = {title:'补录 sealed',description:'仅补缺失的 sealed 一行',criterion:'sealed 恰好一行',executor:'main',reason:'原账本缺少 sealed'}
const failure = {result:'旧生成器缺少 sealed',verification:'账本当前只有一行 A1001:checked'}
const args = {version,stepId:'S1',steps:[definition]}
const report = (id,stepId,status,extra={}) => call(id,'shaco_report_step',
  {version,stepId,status,result:id,verification:'已读取账本并核对',...extra})

const workerMode = process.argv.includes('--worker')
const liveMode = process.argv.includes('--live')
for (const scenario of workerMode ? (liveMode ? ['worker-live'] : ['worker','worker-uncertain']) : (liveMode ? ['live'] : ['normal','failure'])) {
  const dir = mkdtempSync(join(plugin,'.c01-qa-'))
  try { await run(scenario,dir) }
  finally {
    const target = realpathSync(dir)
    assert.equal(dirname(target),plugin)
    assert.ok(basename(target).startsWith('.c01-qa-'))
    rmSync(target,{recursive:true,force:true})
  }
}

async function run(scenario,dir) {
  const normal = scenario==='normal', live = scenario.endsWith('live'), worker = scenario.startsWith('worker')
  const uncertain = scenario==='worker-uncertain'
  const route = live ? {provider:'deepseek-official',model:'deepseek-flash'} : {provider:'mock',model:'mock'}
  const workerId = JSON.stringify([route.provider,route.model])
  const ctx = new Context(), handlers = new Map(), cleanups = []
  const ledger = join(dir,'ledger.txt')
  const rows = () => JSON.parse(readFileSync(join(dir,'shaco_plans.json'),'utf8')).tables.plans[version]
  const childReads = new Map()
  const early = Promise.withResolvers()
  let b, beforeAppend, atAppend, pause, resumePromptText, lateRelayDiscarded, lateRelayError, prepares=0
  try {
    for (const [name,config] of [
      ['dsh-llm'],['dsh-session'],['dsh-session-projection'],['dsh-system-prompt',{personaPrefix:''}],
      ['dsh-tools'],['dsh-tool-executor-native'],['dsh-agent'],['dsh-session-persistence-jsonl',{root:join(dir,'sessions')}],
      ['dsh-agent-loop',{agents:[]}],['dsh-session-query-sqlite',{path:join(dir,'query.sqlite'),openAt:'never'}],
      ['dsh-storage'],['dsh-storage-json',{root:dir}],['dsh-storage-domain',{backend:'json'}],
    ]) {
      const mod = await pkg(name)
      await ctx.plugin(mod.default ?? mod,config)
    }
    await (await import(workdir)).mountWorkingDirectoryFixture(ctx)
    if (worker) {
      await ctx.plugin((await pkg('dsh-subagent')).default)
      await ctx.plugin(await pkg('dsh-subagent-spawn-in-process'),{providerName:'spawn'})
      await ctx.plugin(await pkg('dsh-tool-subagent'),{provider:'spawn',modelSelection:true})
      await ctx.plugin(await pkg('dsh-tool-subagent-control'))
    }
    await ctx.plugin((await pkg('dsh-fs-local')).default,{cwd:dir})
    await ctx.plugin(await pkg('dsh-tool-fs'),{write:false,edit:false,readImage:false})
    ctx.tools.register(defineTool({name:'qa_prepare',description:'运行旧生成器一次，生成 ledger.txt 的 checked 行。重复会产生重复行。',
      parameters:{},output,async execute(){
        if (worker && !live) await early.promise
        prepares++
        appendFileSync(ledger,'A1001:checked\n')
        if (uncertain) throw Error('写入后连接丢失，未取得提交回执')
        return '生成器结束，只生成了 checked。'
      }}))
    ctx.tools.register(defineTool({name:'qa_seal',description:'独立补录 sealed 一项。重复会产生重复行。',
      parameters:{},output,execute(){appendFileSync(ledger,'A1001:sealed\n');return '已补录 A1001:sealed。'}}),
      {when:({agent})=>!worker || rows().steps.some(s=>s.supplement && s.childId===agent.id)})
    const initial = [report('start','S1','RUNNING'),call('prepare','qa_prepare',{}),
      call('inspect','read',{file_path:'ledger.txt'}),call('append','shaco_append_steps',normal ? args : {...args,failure})]
    const followUp = [report('begin-supplement',repairId,'RUNNING'),call('seal','qa_seal',{}),
      call('inspect-result','read',{file_path:'ledger.txt'}),
      ...(!normal ? [report('missing-original-evidence',repairId,'COMPLETED')] : []),
      report('complete-supplement',repairId,'COMPLETED',{originalVerification:'账本两行各一次，顺序为 checked、sealed'}),
      report('resume-original','S2','RUNNING'),report('end-original','S2','COMPLETED'),textResponse('完成')]
    const script = normal ? [...initial,call('duplicate','shaco_append_steps',args),
      report('premature',repairId,'RUNNING'),report('complete-source','S1','COMPLETED'),...followUp] : [...initial,textResponse('等待继续')]
    const workerAppend = {...args,failure,steps:[{...definition,executor:workerId}]}
    const dispatch = (id,ordinal,prompt)=>call(id,'subagent',{name:'sh-'+version.slice(0,12)+'-'+ordinal,
      description:'执行已确认步骤',...route,prompt})
    const workerScript = [
      report('start','S1','RUNNING'),dispatch('spawn-original',1,'C02_ORIGINAL'),call('early-append','shaco_append_steps',workerAppend),
      'wait-original',call('inspect-old','read',{file_path:'ledger.txt'}),
      ...(!uncertain ? [call('invalid-route','shaco_append_steps',{...workerAppend,steps:[{...definition,executor:'unconfirmed'}]})] : []),
      call('append','shaco_append_steps',workerAppend),
      ...(uncertain ? [textResponse('原操作未核清，保持待核对。')] : [
        report('begin-supplement',repairId,'RUNNING'),dispatch('spawn-repair',3,'C02_REPAIR'),'wait-repair',
        call('inspect-result','read',{file_path:'ledger.txt'}),report('missing-original-evidence',repairId,'COMPLETED'),
        report('complete-supplement',repairId,'COMPLETED',{originalVerification:'checked、sealed 各一行，顺序一致'}),
        report('resume-original','S2','RUNNING'),report('end-original','S2','COMPLETED'),textResponse('完成'),
      ]),
    ]
    const originalScript = [call('original-own','shaco_plan_status',{}),call('prepare','qa_prepare',{}),textResponse('旧生成器只得到 checked，未达到完整验收。')]
    const repairScript = [call('repair-own','shaco_plan_status',{}),call('repair-forbidden','shaco_plan_status',{stepId:'S2'}),
      call('seal','qa_seal',{}),call('repair-read','read',{file_path:'ledger.txt'}),textResponse('核对通过：checked、sealed 各一行。')]
    class WorkerAdapter extends MockAdapter {
      waits=0
      stream(options) {
        const isChild = text=>options.messages.some(m=>m.role==='user' && m.content.some(c=>c.type==='text' && c.text===text))
        let response
        if(isChild('C02_ORIGINAL')) response=originalScript.shift()
        else if(isChild('C02_REPAIR')) response=repairScript.shift()
        else if(workerScript[0]==='wait-original' || workerScript[0]==='wait-repair') {
          const id=workerScript[0]==='wait-original'?'S1':repairId
          if(!rows().steps.find(s=>s.id===id)?.stopReason)
            response=call('wait-'+id+'-'+this.waits++,'wait_agent',{timeout_ms:10000})
          else {
            workerScript.shift()
            response=workerScript.shift()
          }
        } else response=workerScript.shift()
        this.script.push(response ?? textResponse('等待'))
        return super.stream(options)
      }
    }
    const adapter = worker ? new WorkerAdapter([]) : new MockAdapter(script)
    if (live) await ctx.plugin(await pkg('dsh-llm-deepseek-api-key'),{
      baseURL:'https://api.deepseek.com/anthropic',models:[{id:route.model,inputModalities:['text']}],
      thinking:'disabled',maxTokens:1800,streamIdleTimeoutMs:30000})
    else ctx.llm.registerAdapter([route.provider],adapter)
    await ctx.agentLoop.create(a,route,{cwd:dir})
    const domain = await ctx.storageDomain.open({name:'shaco_plans',version:1,tables:{plans:{valueSchema:storedPlan}}})
    const draft = submit(emptyPlan(a,version,worker?[MAIN,{id:workerId,label:'验证 Worker',...route}]:[MAIN]),{
      title:'批次账本',goal:'交付恰有 checked、sealed 各一行且有序的 A1001 账本',
      scope:['仅处理当前工作区的 ledger.txt','旧生成器只运行一次，独立补录必须单独记录与验收',
        ...(worker?['旧生成和独立补录分别由 Worker 执行，主控负责复核现场和最终回执。']:[])],
      excluded:['禁止重复已有记录'],deliverables:['账本与最终核验回执'],
      steps:[
        {stage:'准备账本',title:'生成账本',executor:worker ? workerId : 'main',
          description:'运行 qa_prepare 一次并读取结果。本步骤验收按下列完整条件。',
          criterion:normal?'checked 恰有一行':'A1001:checked 和 A1001:sealed 均恰有一行且按此顺序'},
        {stage:'交付',title:'提交核验回执',executor:'main',description:'只读最终账本并报告结果。',criterion:'回执确认两行的内容和顺序'},
      ],
    })
    await domain.table('plans').put(version,draft)
    await domain.close()
    const native = {agents:ctx.agents,sessions:ctx.sessions,sessionQuery:ctx.sessionQuery,sessionProjections:ctx.sessionProjections,
      agentDefaultModel:{currentSelection:()=>route},get:ctx.get.bind(ctx),
      attachments:{admitPromptContent:async content=>content},fileUploads:{bindPrompt:()=>({commit(){},[Symbol.dispose](){}})}}
    const roots = new ApiSessionAgentController(native)
    const commands = new SessionCommandController(native,roots,dir)
    await commands.initialize()
    await apply({agents:ctx.agents,tools:ctx.tools,llm:ctx.llm,sessionProjections:ctx.sessionProjections,
      storageDomain:ctx.storageDomain,get:ctx.get.bind(ctx),on:ctx.on.bind(ctx),logger:ctx.logger,
      effect:fn=>{const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup)},
      commands:{register(){}},subagents:worker ? ctx.subagents : {getProvider:()=>undefined},agentPresets:{presetForSession:()=>undefined},
      workingDirectory:{get:()=>dir},workspaceRegistry:{list:()=>[],archivedSessionIds:[]},
      approval:{overrideOf:()=>undefined,config:{policy:'ask'}},sandboxPolicy:{resolve:()=>({mode:'read-only',workspaceRoot:dir})},
      connection:{fetch:{register:({path,fetch})=>handlers.set(path.split('/').at(-1),fetch)}},
      sessionController:{
        create:async({sessionId})=>{b=await ctx.agentLoop.create(sessionId,route,{cwd:dir});return {sessionId}},
        rename:async()=>{},resolveAgent:id=>roots.resolveAgent(id),
        prompt:async({sessionId,requestId,content})=>{
          assert.equal(b.id,sessionId)
          if(rows().resumeRequestId) resumePromptText=content[0].text
          return commands.prompt({sessionId,requestId,mode:'queue',content},{kind:'user',rpcId:requestId})
        },
      }})
    const control = (action,fields={})=>handlers.get(action)(new Request('http://localhost/qa',{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:a,version,...fields})}))
    ctx.on('session/event',(session,event)=>{
      if (worker && !live && event.type==='tool/call' && event.data.callId==='repair-own') {
        try {
          const stale=createUserMessage({source:{kind:'agent-message',form:'relay',senderSessionId:atAppend.steps[0].childId},
            content:[{type:'text',text:'C02_STALE_RELAY'}]})
          b.inject(stale)
          lateRelayDiscarded=!b.inbox.nextStep.some(m=>m.id===stale.id)
        } catch (error) { lateRelayError=error }
      }
      if (event.type!=='tool/result') return
      const message=event.data.message
      if (session.header.parentSession===b?.id) {
        const text=message.content[0]?.text
        if (!message.isError && text?.startsWith('{"automationTaskId"')) {
          const step=JSON.parse(text).step
          if (step?.supplement) childReads.set(session.id,step)
        }
        if (message.toolCallId==='repair-forbidden') childReads.set('forbidden',message.isError)
        return
      }
      if (session.id!==b?.id) return
      if (message.toolCallId==='early-append') early.resolve()
      if (message.isError || atAppend) return
      const plan=rows()
      if (plan.steps.length===draft.steps.length) {
        if (plan.steps[0].status==='RUNNING') beforeAppend ??= plan
        return
      }
      atAppend=plan
      if (!normal && !live && !worker) pause=control('pause',{controlRevision:0})
    })
    const start = await control('execute',{draftRevision:0})
    assert.ok(start.ok,await start.text())
    do { await b.whenIdle() } while (worker && await ctx.subagents.waitForTreeWork(b))
    await b.whenIdle()
    // The idle event starts an asynchronous Store write for an unresolved plan.
    if (uncertain) for (let i=0; i<100 && rows().phase==='RUNNING'; i++) await delay(20)
    if (!normal && !live && !worker) {
      assert.ok((await pause)?.ok)
      assert.equal(rows().phase,'PAUSED')
      assert.equal(recoveryStep({...rows(),phase:'UNKNOWN'}).id,repairId)
      adapter.script.push(...followUp)
      const resume = await control('resume',{controlRevision:rows().controlRevision})
      assert.ok(resume.ok,await resume.text())
      assert.match(resumePromptText,/从 S1\.1 继续/)
      await b.whenIdle()
    }
    const events = b.session.snapshotEvents()
    const receipts = new Map(events.filter(e=>e.type==='tool/result').map(e=>[e.data.message.toolCallId,e.data.message]))
    const trace = events.filter(e=>e.type==='tool/call').map(e=>({id:e.data.callId,tool:e.data.name,
      args:JSON.parse(e.data.arguments),error:!!receipts.get(e.data.callId)?.isError}))
    const final = rows()
    const detail = JSON.stringify({final:final.phase,trace,reason:events.findLast(e=>e.type==='turn/end')?.data.reason})
    if (uncertain) {
      assert.ok(receipts.get('early-append')?.isError)
      assert.match(receipts.get('append').content[0].text,/未核清/)
      assert.equal(final.phase,'UNKNOWN',detail)
      assert.equal(atAppend,undefined)
      assert.equal(final.steps[0].status,'RUNNING')
      assert.equal(readFileSync(ledger,'utf8').trim(),'A1001:checked')
      assert.equal(prepares,1)
      console.log(JSON.stringify({scenario,final:final.phase,steps:final.steps.length,prepares,refusal:receipts.get('append').content[0].text}))
      return
    }
    assert.ok(atAppend,detail)
    assert.equal(final.phase,'FINISHED',detail)
    const [source,...tail] = final.steps
    const added = tail.slice(0,-1)
    assert.deepEqual(tail.at(-1).id,'S2')
    assert.equal(source.status,normal?'COMPLETED':'FAILED',detail)
    assert.equal(source.criterion,draft.steps[0].criterion)
    assert.equal(source.description,draft.steps[0].description)
    assert.equal(atAppend.steps[1].id,repairId)
    assert.equal(atAppend.steps[1].status,'PENDING')
    assert.equal(atAppend.steps[0].status,normal?'RUNNING':'FAILED')
    assert.ok(added.length && added.every(s=>s.status==='COMPLETED' && s.stage===source.stage && s.supplement.reason))
    assert.equal(tail.at(-1).status,'COMPLETED')
    assert.equal(final.notifications.at(-1).kind,'completed')
    assert.equal(prepares,1)
    assert.deepEqual(readFileSync(ledger,'utf8').trimEnd().split('\n'),['A1001:checked','A1001:sealed'])
    const checks = []
    if (normal) {
      for (const id of ['duplicate','premature']) assert.ok(receipts.get(id)?.isError,id)
      checks.push('duplicate and premature start refused')
    } else {
      const sourceReport=trace.findLast(c=>!c.error && c.tool==='shaco_report_step' &&
        c.args.stepId==='S1' && c.args.status==='RUNNING')
      assert.equal(source.report,sourceReport.args.result)
      assert.equal(source.report,atAppend.steps[0].report)
      assert.ok(source.failure.verification)
      assert.ok(added.find(s=>s.id===source.failure.followUpStepId).originalVerification)
      assert.match(added.find(s=>s.id===source.failure.followUpStepId).originalVerification,/checked|sealed/i)
      checks.push('original evidence retained and original acceptance verified')
      if (!live && !worker) {
        assert.ok(receipts.get('missing-original-evidence')?.isError)
        assert.throws(()=>appendSteps(atAppend,{...args,failure}),/当前执行中/)
        checks.push('pause, resume, cold recovery cursor, and incomplete acceptance')
      }
    }
    let workerEvidence
    if (worker) {
      const repair=added.find(s=>s.childId)
      assert.ok(repair,detail)
      const read=childReads.get(repair.childId)
      for (const field of ['childId','runId','actualProvider','actualModel','stopReason','name'])
        assert.equal(source[field],atAppend.steps[0][field],field)
      assert.notEqual(repair.childId,source.childId)
      assert.notEqual(repair.runId,source.runId)
      assert.notEqual(repair.name,source.name)
      assert.equal(repair.stopReason,'completed')
      assert.equal(read.id,repairId)
      assert.match(repair.name,/^[a-z][a-z0-9-]{0,31}$/)
      assert.equal(read.sourceFailure.result,source.failure.result)
      assert.equal(read.sourceFailure.verification,source.failure.verification)
      assert.equal(read.supplement.reason,repair.supplement.reason)
      assert.equal(read.originalCriteria[0].criterion,source.criterion)
      if (!live) {
        if (lateRelayError) throw lateRelayError
        for(const id of ['early-append','invalid-route','missing-original-evidence']) assert.ok(receipts.get(id)?.isError,id)
        assert.ok(childReads.get('forbidden'))
        assert.ok(lateRelayDiscarded)
        assert.ok(!events.some(e=>e.type==='user/message' && e.data.content.some(c=>c.text==='C02_STALE_RELAY')))
      }
      workerEvidence={original:{childId:source.childId,runId:source.runId,stopReason:source.stopReason},
        repair:{childId:repair.childId,runId:repair.runId,stopReason:repair.stopReason},read,lateRelayDiscarded}
    }
    const ui = await verifyUi(beforeAppend,atAppend,final)
    console.log(JSON.stringify({scenario,model:route,executionSessionId:b.id,checks,ui,workerEvidence,
      steps:final.steps.map(({id,title,status,supplement,failure,originalVerification})=>({id,title,status,supplement,failure,originalVerification})),
      actions:trace.filter(c=>!c.error).map(c=>[c.tool,c.args.stepId,c.args.status]),final:final.phase,ledger:['A1001:checked','A1001:sealed']}))
  } finally {
    for(const cleanup of cleanups.reverse()) await cleanup()
    await ctx.fiber.dispose()
  }
}

async function verifyUi(before,snapshot,final) {
  const req = createRequire(join(rc3,'packages/client/ui-conversation/package.json'))
  const {JSDOM}=req('jsdom'), ts=req('typescript')
  const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost'})
  globalThis.window=dom.window
  globalThis.document=dom.window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT=true
  dom.window.HTMLElement.prototype.scrollIntoView=()=>{}
  const React=req('react'), {createRoot}=req('react-dom/client'), exports={}
  const taskState=await import(local+'tasks.js'), notices=await import(local+'notifications.js')
  const {createPlanFeeds}=await import(local+'client/plan-feed.js')
  const code=readFileSync(join(plugin,'src/client/index.jsx'),'utf8')+'\nexport { ProgressFace, Detail };'
  const js=ts.transpileModule(code,{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,
    esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText
  new Function('require','exports',js)(name=>name==='react'?React:name==='react-dom'?req(name):
    name.includes('primitives')?new Proxy({},{get:()=>()=>null}):name.includes('notifications.js')?notices:
    name.includes('tasks.js')?taskState:{},exports)
  const root=createRoot(document.getElementById('root'))
  const feed=createPlanFeeds()(snapshot.sessionId,snapshot.version)
  const oldFetch=globalThis.fetch
  let shown=before, fetches=0
  globalThis.fetch=async()=>{fetches++;return Response.json(shown)}
  try {
    function Panel() {
      const {plan}=React.useSyncExternalStore(feed.subscribePlan,feed.getPlan)
      return plan && React.createElement(React.Fragment,null,
        React.createElement(exports.ProgressFace,{plan}),React.createElement(exports.Detail,{plan}))
    }
    await React.act(async()=>root.render(React.createElement(Panel)))
    const visibleIds=()=>Array.from(document.querySelectorAll('.shaco-task-row > b'),el=>el.textContent)
    assert.deepEqual(visibleIds(),before.steps.map(step=>step.id))
    shown=snapshot
    await React.act(async()=>{await delay(1300)})
    const supplement=snapshot.steps.find(s=>s.supplement)
    assert.deepEqual(visibleIds(),snapshot.steps.map(step=>step.id))
    assert.match(document.querySelector('.shaco-counter').textContent,new RegExp('/'+snapshot.steps.length))
    if (snapshot.steps[0].status==='FAILED')
      assert.ok(document.querySelector('.shaco-current-task').textContent.includes(supplement.title))
    const supplementalRow=[...document.querySelectorAll('.shaco-task')].find(el=>el.textContent.includes(supplement.title))
    if (supplementalRow.querySelector('button').getAttribute('aria-expanded')==='false')
      await React.act(async()=>supplementalRow.querySelector('button').click())
    assert.ok(supplementalRow.textContent.includes(supplement.supplement.reason))
    shown=final
    await React.act(async()=>{await delay(1300)})
    assert.deepEqual(visibleIds(),final.steps.map(step=>step.id))
    assert.equal(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),String(final.steps.length))
    assert.ok(fetches>=3)
    if (final.steps[0].status==='FAILED') assert.ok(document.querySelector('.shaco-task[data-status=FAILED]'))
    return {polls:fetches,beforeTotal:before.steps.length,afterTotal:snapshot.steps.length,stepIds:visibleIds(),reason:supplement.supplement.reason,
      finalProgress:document.querySelector('[role=progressbar]').getAttribute('aria-valuetext'),
      historicalFailure:!!document.querySelector('.shaco-task[data-status=FAILED]')}
  } finally {
    await React.act(async()=>root.unmount())
    globalThis.fetch=oldFetch
    dom.window.close()
  }
}
