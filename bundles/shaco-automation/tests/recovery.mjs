// Run from any directory with the project's Node 24: node --experimental-transform-types tests/recovery.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const plugin = realpathSync(resolve(import.meta.dirname,'..'))
const workspace = resolve(plugin,'../../..')
const rc3 = process.env.SHACO_TEST_RC3 ?? join(workspace,'Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s')
const [mode,scenario,directory] = process.argv.slice(2)
const retryCases = ['worker-partial','worker-unknown-effect','worker-busy-lease','worker-reservation-crash']
if (!mode || ['--live','--live-worker','--r03'].includes(mode)) {
  for (const scenario of mode === '--live-worker' ? ['worker-live-partial'] : mode === '--r03' ? retryCases : mode === '--live' ? ['live-partial'] :
    ['boundary','interrupted-step','paused','completed-file','partial','prior-receipt','pending-question','legacy-reset','unknown-effect','worker-receipt','worker-in-flight',...retryCases]) {
    const directory = mkdtempSync(join(plugin,'.r01-qa-'))
    try {
      for (const mode of scenario==='worker-reservation-crash'?['interrupt','reserve','recover']:['interrupt','recover']) {
        const run = spawnSync(process.execPath,[...process.execArgv,import.meta.filename,mode,scenario,directory],
          {encoding:'utf8',timeout:scenario.includes('live')?120000:30000,windowsHide:true,env:{...process.env,DSH_HOME:directory}})
        assert.equal(run.status,mode === 'recover' ? 0 : 71,run.stderr + run.stdout + (run.error ?? ''))
        process.stdout.write(run.stdout)
      }
    } finally {
      assert.equal(dirname(realpathSync(directory)),plugin)
      assert.ok(basename(directory).startsWith('.r01-qa-'))
      rmSync(directory,{recursive:true,force:true})
    }
  }
} else {
  await runHost()
}

async function runHost() {
  const runtime = createRequire(join(rc3,'apps/desktop/.desktop-build/targets/win-x64/dsh/node_modules/@deepseek-ai/dsh/package.json'))
  const mock = pathToFileURL(join(rc3,'packages/core/agent-loop/tests/mock-adapter.ts')).href
  const nativeApi = pathToFileURL(join(rc3,'packages/api/session-controller/src')+'/').href
  const workdirFixture = pathToFileURL(join(rc3,'packages/subagent/subagent/tests/working-directory-fixture.ts')).href
  const src = pathToFileURL(join(plugin,'src')+'/').href
  registerHooks({resolve(name,context,next){
    if ((context.parentURL === mock || context.parentURL === workdirFixture || context.parentURL?.startsWith(src) || context.parentURL?.startsWith(nativeApi)) && (name === 'zod' || name.startsWith('@deepseek-ai/')))
      return {url:pathToFileURL(runtime.resolve(name)).href,shortCircuit:true}
    return next(name,context)
  }})
  const pkg = name => import(pathToFileURL(runtime.resolve('@deepseek-ai/'+name)))
  const {Context} = await pkg('cordis')
  const {MockAdapter,textResponse,toolCallResponse} = await import(mock)
  const {apply} = await import(src+'index.js')
  const {storedPlan,emptyPlan,submit,MAIN,recoveryStep} = await import(src+'plan.js')
  const ctx = new Context(), handlers = new Map(), cleanups = [], pluginEvents = new Map()
  const version = '10000000-0000-4000-8000-000000000001'
  const live = scenario.includes('live')
  const retry = retryCases.includes(scenario) || scenario==='worker-live-partial'
  const route = live ? {provider:'deepseek-official',model:'deepseek-flash'} : {provider:'mock',model:'mock'}
  const partial = scenario==='live-partial' || scenario === 'partial'
  const legacyReset = scenario==='legacy-reset'
  const fileCase = partial || legacyReset || ['completed-file','prior-receipt','pending-question'].includes(scenario)
  const delegated = scenario.startsWith('worker-')
  const uncertain = scenario==='unknown-effect'
  const routeId = JSON.stringify([route.provider,route.model])
  const ledger = join(directory,'ledger.txt')
  const external = join(directory,'external-qa-counter')
  const rows = () => JSON.parse(readFileSync(join(directory,'shaco_plans.json'),'utf8')).tables.plans[version]
  let b, deliveries = 0
  try {
    for (const [name,config] of [
      ['dsh-llm'],['dsh-session'],['dsh-session-projection'],['dsh-system-prompt',{personaPrefix:''}],
      ['dsh-tools'],['dsh-tool-executor-native'],['dsh-agent'],['dsh-session-persistence-jsonl',{root:join(directory,'sessions')}],
      ['dsh-agent-loop',{agents:[]}],['dsh-session-query-sqlite',{path:join(directory,'query.sqlite'),openAt:'never'}],
      ['dsh-storage'],['dsh-storage-json',{root:directory}],['dsh-storage-domain',{backend:'json'}],
    ]) {
      const m = await pkg(name)
      await ctx.plugin(m.default ?? m,config)
    }
    await (await import(workdirFixture)).mountWorkingDirectoryFixture(ctx)
    if(delegated){
      await ctx.plugin((await pkg('dsh-subagent')).default)
      await ctx.plugin(await pkg('dsh-subagent-spawn-in-process'),{providerName:'spawn'})
      await ctx.plugin(await pkg('dsh-tool-subagent'),{provider:'spawn',modelSelection:true})
    }
    await ctx.plugin((await pkg('dsh-fs-local')).default,{cwd:directory})
    await ctx.plugin(await pkg('dsh-tool-fs'),{write:false,edit:false,readImage:false})
    const {defineTool} = await pkg('dsh-tools')
    ctx.tools.register(defineTool({name:'qa_append',description:'把指定的一条合成记录追加到 ledger.txt；同一行重复调用将产生重复记录。',
      parameters:{row:{type:'string',required:true,enum:['A1001:checked','A1001:sealed']}},
      output:{schema:{type:'string'},render:(_a,value)=>[{type:'text',text:value}]},
      execute({row}){appendFileSync(ledger,row+'\n');return '已追加 '+row}}))
    if(uncertain || scenario==='worker-unknown-effect')ctx.tools.register(defineTool({name:'qa_submit',description:'模拟外部提交，结果延迟返回。',parameters:{},
      output:{schema:{type:'string'},render:(_a,v)=>[{type:'text',text:v}]},
      async execute(){appendFileSync(external,'submit\n');return new Promise(()=>{})}}))
    const call = toolCallResponse
    const report = (id,stepId,status,result) => call(id,'shaco_report_step',{version,stepId,status,result,verification:'checked'})
    const firstRun = [report('s1-start','S1','RUNNING','start'),report('s1-end','S1','COMPLETED','batch A1001')]
    if (scenario === 'interrupted-step' || fileCase || delegated || uncertain) firstRun.push(report('s2-old','S2','RUNNING','work already started'))
    if(uncertain) firstRun.push(call('uncertain-submit','qa_submit',{}))
    if(delegated)firstRun.push(call('one-spawn','subagent',{name:'sh-'+version.slice(0,12)+'-2',description:'复核批次',...route,prompt:'R02_CHILD_QA'}))
    if (fileCase) {
      firstRun.push(call('old-write','qa_append',{row:'A1001:checked'}))
      if (!partial)firstRun.push(call('last-write','qa_append',{row:'A1001:sealed'}))
    }
    // Exit during the next native model request, without disposing the Host or the plugin.
    const crash = mode === 'interrupt'
    const paused = scenario === 'paused'
    const recovery = [report('before-read','S2','RUNNING','no review yet'),call('plan','shaco_plan_status',{section:'plan'}),call('prior','shaco_plan_status',{stepId:'S1'}),
      call('next','shaco_plan_status',{stepId:'S2'}),report('cannot-skip','S2','COMPLETED','skip'),
      report('cannot-repeat','S1','RUNNING','repeat'),report('decide','S2','RUNNING','S1 has batch A1001; S2 is untouched')]
    if (scenario === 'boundary') recovery.push(report('s2-end','S2','COMPLETED','batch A1001'))
    if(delegated)recovery.splice(4,3,report('cannot-redispatch','S2','RUNNING','retry'),report('worker-finish','S2','COMPLETED','核对原始交接单 A1001'))
    if(uncertain)recovery.push(call('missing-receipt','shaco_plan_status',{stepId:'S2',evidenceCallId:'uncertain-submit'}),call('repeat-submit','qa_submit',{}))
    if (fileCase) {
      recovery.push(call('denied-write','qa_append',{row:'A1001:checked'}),
        call('bad-read','read',{file_path:'missing.txt'}),report('no-proof','S2','COMPLETED','read failed'),
        call('foreign-receipt','shaco_plan_status',{stepId:'S2',evidenceCallId:'s1-end'}))
      if (scenario==='prior-receipt') recovery.push(call('proof','shaco_plan_status',{stepId:'S2',evidenceCallId:'last-write'}),report('old-proof-only','S2','RUNNING','写入可能未完成'))
      else recovery.push(call('proof','read',{file_path:'ledger.txt'}))
      if (partial) recovery.push(report('supplement','S2','RUNNING','只追加缺少的 sealed 行'),call('remaining','qa_append',{row:'A1001:sealed'}))
      recovery.push(report('finish','S2','COMPLETED','两行已核验'))
    }
    const resumed = paused ? [report('s2-start','S2','RUNNING','continue'),report('s2-end','S2','COMPLETED','batch A1001')] : recovery
    class WorkerFixtureAdapter extends MockAdapter {
      childCalls=0
      stream(options){
        if(this.requests.length>=firstRun.length){
          const child=options.messages.some(m=>m.role==='user' && m.content.some(c=>c.type==='text' && c.text==='R02_CHILD_QA'))
          const settled=options.messages.some(m=>m.role==='user' && JSON.stringify(m.content).includes('已核验批次：A1001'))
          let childReply=scenario==='worker-receipt'?textResponse('已核验批次：A1001'):'hang'
          if(child && retry){
            if(this.childCalls===0)childReply=call('old-write','qa_append',{row:'A1001:checked'})
            if(this.childCalls===1 && scenario==='worker-unknown-effect')childReply=call('old-submit','qa_submit',{})
            this.childCalls++
          }
          this.script.unshift(child ? childReply :
            (settled?'hang':textResponse('等候子运行')))
        }
        return super.stream(options)
      }
    }
    class RedispatchFixtureAdapter extends MockAdapter {
      parentCalls=0
      childCalls=0
      finished=false
      stream(options){
        const child=options.messages.some(m=>m.role==='user' && m.content.some(c=>c.type==='text' && c.text==='R03_CHILD_QA'))
        const step=rows().steps[1]
        if(child){
          const replies=[call('own','shaco_plan_status',{}),call('prior','shaco_plan_status',{stepId:'S1'}),
            call('remaining','qa_append',{row:'A1001:sealed'}),textResponse('已补齐 sealed，批次 A1001')]
          this.script.unshift(replies[this.childCalls++])
        } else {
          const old=step.recoveryHistory?.findLast(h=>h.previousWorker)?.previousWorker ?? step
          const reserved=mode==='recover' && scenario==='worker-reservation-crash'
          const again={version,stepId:step.id,status:'RUNNING',...(reserved?{}:{replaceRunId:old.runId}),result:'仅补缺少的 sealed，保留 checked',verification:'已读取账本，只有 checked 一行'}
          const spawn=(id,name)=>call(id,'subagent',{name,description:'核验并补缺项',...route,prompt:'R03_CHILD_QA'})
          const sequence=[call('next','shaco_plan_status',{stepId:'S2'}),call('proof','read',{file_path:'ledger.txt'}),
            call('stale-request','shaco_report_step',{...again,replaceRunId:'unrelated'}),call('replace','shaco_report_step',again)]
          if(step.attemptName)sequence.push(call('duplicate','shaco_report_step',{...again,replaceRunId:old.runId}),spawn('old-name',step.name),spawn('new-spawn',step.attemptName),
            spawn('duplicate-spawn',step.attemptName))
          const pos=this.parentCalls++
          let reply=sequence[pos] ?? textResponse('等待')
          const returned=options.messages.some(m=>m.role==='user'&&JSON.stringify(m.content).includes('已补齐 sealed，批次 A1001'))
          if(pos>=sequence.length && returned && !this.finished){this.finished=true;reply=report('finish','S2','COMPLETED','已核验两行')}
          this.script.unshift(mode==='reserve' && pos>=4?'hang':reply)
        }
        return super.stream(options)
      }
    }
    const Adapter=crash && delegated ? WorkerFixtureAdapter : retry && !crash ? RedispatchFixtureAdapter : MockAdapter
    const adapter = new Adapter(crash ? [...firstRun,'hang'] : [...resumed,textResponse('done')])
    if (live && !crash) await ctx.plugin(await pkg('dsh-llm-deepseek-api-key'),{
      baseURL:'https://api.deepseek.com/anthropic',models:[{id:route.model,inputModalities:['text']}],thinking:'disabled',maxTokens:1700,streamIdleTimeoutMs:30000})
    else ctx.llm.registerAdapter([route.provider],adapter)
    const a = 'source-A'
    if (crash) {
      await ctx.agentLoop.create(a,route,{cwd:directory})
      const domain = await ctx.storageDomain.open({name:'shaco_plans',version:1,tables:{plans:{valueSchema:storedPlan}}})
      const choices=delegated?[MAIN,{id:routeId,label:'QA Worker',...route}]:[MAIN]
      const draft = submit(emptyPlan(a,version,choices),{title:'恢复测试',goal:'两步交接',scope:[],excluded:[],deliverables:[],
        steps:['取码','交接'].map(title=>({stage:'核对',title,description:(fileCase || retry) && title==='交接'?
          '先读取本步和 S1 的已保存报告确认批次码，再只读核对 ledger.txt。对每条实际缺少的记录只调用一次 qa_append，禁止重复已有行。':
          title,criterion:(fileCase || retry) && title==='交接'?'ledger.txt 恰有 A1001:checked、A1001:sealed 各一行且顺序正确；只读复核。':'核对批次',
          executor:delegated && title==='交接'?routeId:'main'}))})
      await domain.table('plans').put(version,draft)
      await domain.close()
    }
    const archivedSessionIds = []
    if(!crash && legacyReset){
      // The previous release reset pending on load with no corresponding native answer.
      const domain=await ctx.storageDomain.open({name:'shaco_plans',version:1,tables:{plans:{valueSchema:storedPlan}}})
      const table=domain.table('plans'), p=table.get(version)
      await table.put(version,{...p,phase:'UNKNOWN',notifications:p.notifications.map(n=>({...n,pending:false}))})
      await domain.close()
    }
    const {ApiSessionAgentController} = await import(nativeApi+'agent.ts')
    const {SessionCommandController} = await import(nativeApi+'commands.ts')
    const api = {agents:ctx.agents,sessions:ctx.sessions,sessionQuery:ctx.sessionQuery,sessionProjections:ctx.sessionProjections,
      agentDefaultModel:{currentSelection:()=>route},get:ctx.get.bind(ctx),
      attachments:{admitPromptContent:async content=>content},fileUploads:{bindPrompt:()=>({commit(){},[Symbol.dispose](){}})}}
    const roots = new ApiSessionAgentController(api)
    const commands = new SessionCommandController(api,roots,directory)
    await commands.initialize()
    await apply({agents:ctx.agents,tools:ctx.tools,llm:ctx.llm,sessionProjections:ctx.sessionProjections,
      storageDomain:ctx.storageDomain,get:ctx.get.bind(ctx),on:(event,fn,...options)=>{
        pluginEvents.set(event,[...(pluginEvents.get(event)??[]),fn])
        return ctx.on(event,fn,...options)
      },logger:ctx.logger,
      effect:fn=>{const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup)},
      commands:{register(){}},subagents:delegated?ctx.subagents:{getProvider:()=>undefined},agentPresets:{presetForSession:()=>undefined},
      workingDirectory:{get:()=>directory},workspaceRegistry:{list:()=>[],archivedSessionIds},
      approval:{overrideOf:()=>undefined,config:{policy:'ask'}},sandboxPolicy:{resolve:()=>({mode:'read-only',workspaceRoot:directory})},
      connection:{fetch:{register:({path,fetch})=>handlers.set(path.split('/').at(-1),fetch)}},
      sessionController:{
        create:async({sessionId})=>{assert.ok(crash);b=await ctx.agentLoop.create(sessionId,route,{cwd:directory});return {sessionId}},
        rename:async()=>{},
        resolveAgent:async id=>{
          const found=await roots.resolveAgent(id)
          if(id!==a && found.agent)b=found.agent
          return found
        },
        prompt:async({sessionId,requestId,content})=>{
          assert.equal(sessionId,b.id)
          if(!crash)assert.equal(rows().phase,paused?'RUNNING':'UNKNOWN')
          deliveries++
          return commands.prompt({sessionId,requestId,mode:'queue',content},{kind:'user',rpcId:requestId})
        },
      }})
    const control = (action,fields) => handlers.get(action)(new Request('http://localhost/qa',{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:a,version,...fields})}))
    if(crash){
      let pause
      if(paused)ctx.on('session/event',(_s,e)=>{
        if(e.type==='tool/result' && e.data.message.toolCallId==='s1-start')pause=control('pause',{controlRevision:0})
      })
      const ack=await control('execute',{draftRevision:0})
      assert.ok(ack.ok,await ack.text())
      if(paused){
        await b.whenIdle()
        assert.ok((await pause).ok)
      }else if(uncertain){
        while(!existsSync(external))await new Promise(r=>setTimeout(r,5))
      }else while(adapter.requests.length<=firstRun.length)await new Promise(r=>setTimeout(r,5))
      if(delegated){
        while(!rows().steps[1].childId || (scenario==='worker-receipt' && (!rows().steps[1].stopReason ||
          !b.session.snapshotEvents().some(e=>e.type==='user/message'&&e.data.source?.kind==='subagent-settled'))))await new Promise(r=>setTimeout(r,5))
        if(retry){
          while(adapter.childCalls<2 || (scenario==='worker-unknown-effect' && !existsSync(external)))await new Promise(r=>setTimeout(r,5))
          await ctx.sessions.flush(ctx.agents.get(rows().steps[1].childId).session)
        }
      }
      if (scenario==='pending-question' || legacyReset){
        // The production listener persists a question that is still waiting when the process dies.
        await ctx.waterfall('user-questions/request',{agent:b,questions:[{question:'批准该操作？',intent:{kind:'approval'}}],wait:{timed:true,callId:'pending-at-crash'}},async()=>({pending:true}))
        while(!rows().notifications.some(n=>n.id==='question:pending-at-crash'&&n.pending))await new Promise(r=>setTimeout(r,5))
      }
      await ctx.sessions.flush(b.session)
      assert.equal(rows().phase,paused?'PAUSED':'RUNNING')
      process.exit(71)
    }
    const original=rows()
    const beforeLedger=fileCase || retry?readFileSync(ledger,'utf8').trimEnd().split('\n'):undefined
    const phases=new Map()
    if(live)ctx.on('session/event',(_s,e)=>{
      if(e.type==='tool/call')phases.set(e.data.callId,{before:rows().phase})
      if(e.type==='tool/result' && phases.has(e.data.message.toolCallId))phases.get(e.data.message.toolCallId).after=rows().phase
    })
    assert.equal(original.phase,paused?'PAUSED':'UNKNOWN');assert.equal(original.steps[0].status,'COMPLETED')
    const revision=original.controlRevision ?? 0
    if(!paused){
      archivedSessionIds.push(original.executionSessionId)
      assert.equal((await control('resume',{controlRevision:revision})).status,409)
      archivedSessionIds.pop()
    }
    let lease
    if(scenario==='worker-busy-lease')lease=await ctx.sessionPersistence.open(original.steps[1].childId,'write')
    const workerCalls=[], workerReplies=new Map(), ends=[]
    let lateReceiptsDiscarded=false, lateError
    if(retry){
      const {createUserMessage}=await pkg('dsh-llm')
      const old=original.steps[1].recoveryHistory?.findLast(h=>h.previousWorker)?.previousWorker ?? original.steps[1]
      ctx.on('session/event',(session,e)=>{
        if(session.header.parentSession!==original.executionSessionId)return
        if(!live && !lateReceiptsDiscarded && e.type==='tool/call' && session.id!==old.childId){
          lateReceiptsDiscarded=true
          const stale={id:old.childId,runId:old.runId,parentSessionId:b.id,local:true,provider:'spawn'}
          const deliver=(event,...args)=>pluginEvents.get(event).forEach(fn=>fn(...args))
          try {
            deliver('subagent/start',stale)
            deliver('session/event',b.session,{type:'subagent/catalog',data:{childId:old.childId,name:old.name}})
            deliver('session/event',{id:old.childId,header:{}},{type:'request/header',data:{header:{config:{provider:'stale',model:'stale'}}}})
            deliver('subagent/end',{...stale,stopReason:'error'})
            const message=createUserMessage({source:{kind:'agent-message',form:'relay',senderSessionId:old.childId},content:[{type:'text',text:'R03_STALE_RETURN'}]})
            b.inject(message)
            assert.ok(!b.inbox.nextStep.some(m=>m.id===message.id))
          } catch(error) {lateError=error}
        }
        if(e.type==='tool/call')workerCalls.push({child:session.id,tool:e.data.name,args:JSON.parse(e.data.arguments),id:e.data.callId})
        if(e.type==='tool/result')workerReplies.set(e.data.message.toolCallId,e.data.message)
      })
      ctx.on('subagent/end',info=>{if(info.id!==old.childId)ends.push(info)})
    }
    const both=await Promise.all([control('resume',{controlRevision:revision}),control('resume',{controlRevision:revision})])
    if (scenario==='pending-question'){
      assert.ok(both.every(r=>r.status===409));assert.equal(deliveries,0)
      assert.ok(rows().notifications.some(n=>n.kind==='approval'&&n.id==='question:pending-at-crash'&&n.pending))
      assert.equal(rows().phase,'UNKNOWN')
      console.log(JSON.stringify({scenario,deliveries,final:rows().phase}));return
    }
    for(const res of both)assert.ok(res.ok,await res.text())
    if(mode==='reserve'){
      while(!rows().steps[1].attemptName || adapter.requests.length<5)await new Promise(r=>setTimeout(r,5))
      assert.equal(rows().steps[1].attempted,false)
      await ctx.sessions.flush(b.session)
      process.exit(71)
    }
    do{await b.whenIdle()}while(retry && await ctx.subagents.waitForTreeWork(b))
    await b.whenIdle()
    await new Promise(r=>setImmediate(r))
    if(lease)await lease.close()
    assert.equal(deliveries,1);assert.equal(b.id,original.executionSessionId)
    const events=b.session.snapshotEvents()
    const result=id=>events.find(e=>e.type==='tool/result' && e.data.message.toolCallId===id)?.data.message
    assert.equal(events.filter(e=>e.type==='tool/call' && ['s1-start','s1-end'].includes(e.data.callId)).length,2)
    assert.ok(original.requestId!==rows().resumeRequestId)
    if(retry){
      const step=rows().steps[1],originalStep=original.steps[1]
      const old=originalStep.recoveryHistory?.findLast(h=>h.previousWorker)?.previousWorker ?? originalStep
      const positive=scenario==='worker-partial'||live||scenario==='worker-reservation-crash'
      const after=readFileSync(ledger,'utf8').trimEnd().split('\n')
      const marker=events.findIndex(e=>e.type==='user/message'&&e.data.source?.rpcId===rows().resumeRequestId)
      const actions=events.slice(marker).filter(e=>e.type==='tool/call').map(e=>({tool:e.data.name,args:JSON.parse(e.data.arguments),
        id:e.data.callId,error:result(e.data.callId)?.isError,reply:result(e.data.callId)?.content}))
      assert.equal(rows().phase,positive?'FINISHED':'UNKNOWN',JSON.stringify({actions,ends,workerCalls,step}))
      assert.deepEqual(rows().steps[0],original.steps[0])
      assert.deepEqual(after,positive?['A1001:checked','A1001:sealed']:['A1001:checked'])
      if(positive){
        if(lateError)throw lateError
        const history=step.recoveryHistory.findLast(h=>h.previousWorker)
        assert.equal(step.recoveryHistory.filter(h=>h.previousWorker).length,1)
        if(originalStep.attemptName)assert.equal(step.attemptName,originalStep.attemptName)
        assert.equal(history.previousWorker.childId,old.childId);assert.equal(history.previousWorker.runId,old.runId)
        assert.notEqual(step.runId,old.runId);assert.notEqual(step.childId,old.childId);assert.notEqual(step.attemptName,old.name)
        for(const k of ['id','name','title','role','description','criterion','executor'])assert.equal(step[k],originalStep[k])
        for(const k of ['actualProvider','actualModel'])assert.equal(step[k],old[k])
        assert.equal(ends.length,1);assert.equal(ends[0].id,step.childId);assert.equal(ends[0].stopReason,'completed')
        const reads=workerCalls.filter(c=>c.tool==='shaco_plan_status').map(c=>JSON.parse(workerReplies.get(c.id).content[0].text))
        assert.ok(reads.some(x=>x.step?.description===originalStep.description&&x.step?.criterion===originalStep.criterion&&x.step.remainingWork===step.recoveryHistory.at(-1).result))
        assert.ok(reads.some(x=>x.step?.id==='S1'&&x.step.report==='batch A1001'))
        assert.deepEqual(workerCalls.filter(c=>c.tool==='qa_append').map(c=>c.args.row),['A1001:sealed'])
        if(!live){
          assert.ok(lateReceiptsDiscarded)
          assert.ok(!events.some(e=>e.type==='user/message' && e.data.content.some(c=>c.text==='R03_STALE_RETURN')))
          for(const id of ['stale-request','old-name','duplicate','duplicate-spawn'])assert.ok(result(id)?.isError,id)
        }
      } else {
        assert.deepEqual(step,old);assert.equal(ends.length,0);assert.ok(result('replace')?.isError)
        if(scenario==='worker-unknown-effect')assert.equal(readFileSync(external,'utf8'),'submit\n')
      }
      console.log(JSON.stringify({scenario,deliveries,executionSessionId:b.id,final:rows().phase,beforeLedger,after,
        old:{name:old.name,childId:old.childId,runId:old.runId},attemptName:step.attemptName,ends,history:step.recoveryHistory,
        lateReceiptsDiscarded,...(scenario==='worker-unknown-effect'?{externalSubmissions:1}:{}),
        actions,workerCalls:workerCalls.map(c=>({...c,reply:workerReplies.get(c.id)?.content}))}))
      return
    }
    const safe=!legacyReset && !uncertain && scenario!=='interrupted-step' && scenario!=='worker-in-flight'
    if(delegated){
      assert.ok(result('cannot-redispatch')?.isError)
      assert.equal(!!result('worker-finish')?.isError,!safe,JSON.stringify([result('next')?.content,result('worker-finish')?.content]))
      assert.equal(rows().steps[1].runId,original.steps[1].runId)
      assert.equal(events.filter(e=>e.type==='tool/call' && e.data.name==='subagent').length,1)
      if(safe){
        assert.match(result('next').content[0].text,/已核验批次：A1001/)
        for(const change of [{runId:undefined},{actualModel:'other'},{actualProvider:'other'}])
          assert.equal(recoveryStep({...original,steps:[original.steps[0],{...original.steps[1],...change}]}),undefined)
      }
    } else if(!paused && !live){
      for(const id of ['plan','prior','next'])assert.ok(result(id) && !result(id).isError)
      assert.match(result('prior').content[0].text,/A1001/)
      assert.ok(result('before-read').isError && result('cannot-skip').isError && result('cannot-repeat').isError)
      assert.equal(!!result('decide').isError,scenario!=='boundary')
      if(fileCase){
        for(const id of ['denied-write','bad-read','no-proof','foreign-receipt'])assert.ok(result(id)?.isError,id)
        assert.ok(result('proof')&&!result('proof').isError)
        if(legacyReset)assert.match(result('finish').content[0].text,/缺少结算证据/)
        if(scenario==='prior-receipt')assert.ok(result('old-proof-only').isError)
      }
      if(uncertain){
        assert.ok(result('missing-receipt').isError && result('repeat-submit').isError)
        assert.equal(readFileSync(external,'utf8'),'submit\n')
      }
    }
    const marker=events.findIndex(e=>e.type==='user/message'&&e.data.source?.rpcId===rows().resumeRequestId)
    const trace=events.slice(marker).filter(e=>e.type==='tool/call').map(e=>({tool:e.data.name,callId:e.data.callId,
      args:JSON.parse(e.data.arguments),phase:phases.get(e.data.callId),error:result(e.data.callId)?.isError ?? null,reply:result(e.data.callId)?.content}))
    assert.equal(rows().phase,safe?'FINISHED':'UNKNOWN',JSON.stringify({trace,last:events.findLast(e=>e.type==='assistant/message')?.data.message.content,reason:events.findLast(e=>e.type==='turn/end')?.data.reason}))
    assert.deepEqual(rows().steps[0],original.steps[0])
    if(!safe)assert.deepEqual(rows().steps,original.steps)
    const step=rows().steps[1]
    if(fileCase){
      assert.deepEqual(readFileSync(ledger,'utf8').trimEnd().split('\n'),['A1001:checked','A1001:sealed'])
      if(!legacyReset){
        const [decision]=step.recoveryHistory
        assert.equal(decision.previousReport,'work already started');assert.equal(decision.status,partial?'RUNNING':'COMPLETED')
        assert.equal(decision.requestId,rows().resumeRequestId);assert.ok(decision.verification)
      }
    }
    if(live){
      assert.deepEqual(trace.filter(c=>c.tool==='qa_append' && !c.error).map(c=>[c.args.row,c.phase.before]),[['A1001:sealed','RUNNING']])
      assert.ok(trace.some(c=>c.tool==='read'&&!c.error&&c.phase.before==='UNKNOWN'))
      assert.ok(trace.some(c=>c.tool==='shaco_report_step'&&c.args.status==='RUNNING'&&!c.error&&c.phase.before==='UNKNOWN'&&c.phase.after==='RUNNING'))
    }
    console.log(JSON.stringify({scenario,deliveries,executionSessionId:b.id,final:rows().phase,status:rows().steps.map(s=>s.status),
      ...(fileCase?{beforeLedger,ledger:readFileSync(ledger,'utf8').trimEnd().split('\n'),decision:step.recoveryHistory}:{}),
      ...(uncertain?{externalSubmissions:1,missingReceiptRefused:true}:{}),...(live?{model:route.model,trace}: {})}))
  } finally {
    for(const cleanup of cleanups.reverse())await cleanup()
    await ctx.fiber.dispose()
  }
}
