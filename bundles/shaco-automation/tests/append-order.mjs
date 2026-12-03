// Node 24: node --test tests/append-order.mjs
import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const plugin = resolve(import.meta.dirname,'..')
const rc3 = process.env.SHACO_TEST_RC3 ?? resolve(plugin,'../../../Shaco-Forge-Test/runs/V20-S1-OFFICIAL-UNSIGNED-DIR-TRIAL-01/s')
const runtime = createRequire(join(rc3,'apps/desktop/.desktop-build/targets/win-x64/dsh/node_modules/@deepseek-ai/dsh/package.json'))
const source = pathToFileURL(join(plugin,'src/plan.js')).href
registerHooks({resolve(name,context,next){
  if (name==='zod' && context.parentURL===source)
    return {url:pathToFileURL(runtime.resolve(name)).href,shortCircuit:true}
  return next(name,context)
}})
const {MAIN,appendSteps,emptyPlan,originalCriteria,recoveryStep,storedPlan,submit,updateReport} = await import(source)
const version = '10000000-0000-4000-8000-000000000001'
const task = title => ({title,description:title+' 的任务定义',criterion:title+' 的验收标准',executor:'main'})
const failure = {result:'实际成果未达标',verification:'现场核对记录'}
const report = (plan,stepId,status,extra={}) => updateReport(plan,
  {version,stepId,status,result:'执行回执 '+stepId,verification:'本步核验 '+stepId,...extra})
const start = (plan,id) => report(plan,id,'RUNNING')
const complete = (plan,id,originalVerification) => report(plan,id,'COMPLETED',{originalVerification})
const run = (plan,id,originalVerification) => complete(start(plan,id),id,originalVerification)
const append = (plan,stepId,titles,failed=false) => appendSteps(plan,{
  version,stepId,steps:titles.map(title=>({...task(title),reason:'追加原因 '+title})),...(failed && {failure}),
})
const ids = plan => plan.steps.map(s=>s.id)
const gate = (plan,stepId) => originalCriteria(plan,stepId).map(row=>row.stepId)

function active() {
  const draft = submit(emptyPlan('a',version,[MAIN]),{title:'追加顺序验证',goal:'按原计划交付',scope:[],excluded:[],deliverables:[],
    steps:[{...task('原任务'),stage:'生产'},{...task('原定收尾'),stage:'交付'}]})
  return start({...draft,phase:'RUNNING'},'S1')
}

test('普通追加 S1.1 后失败追加 S1.2，顺序和原验收保持在尾部',()=>{
  const original=active()
  const supplemented=append(original,'S1',['先补充'])
  let plan=storedPlan.parse(append(supplemented,'S1',['后纠错'],true))
  assert.deepEqual(ids(plan),['S1','S1.1','S1.2','S2'])
  assert.deepEqual(plan.steps[1],supplemented.steps[1])
  assert.deepEqual(plan.steps[3],original.steps[1])
  assert.deepEqual(plan.steps[0],{...original.steps[0],status:'FAILED',failure:{...failure,followUpStepId:'S1.2'}})
  assert.equal(recoveryStep({...plan,phase:'UNKNOWN'}).id,'S1.1')
  assert.throws(()=>start(plan,'S1.2'),/当前步骤/)
  assert.deepEqual(gate(plan,'S1.1'),[])
  assert.deepEqual(gate(plan,'S1.2'),['S1'])
  plan=run(plan,'S1.1','这份原验收输入尚不能生效')
  assert.equal(plan.steps[1].originalVerification,undefined)
  plan=start(plan,'S1.2')
  assert.throws(()=>complete(plan,'S1.2'),/originalVerification/)
  assert.throws(()=>start(plan,'S2'),/当前步骤/)
  plan=run(complete(plan,'S1.2','补充均完成后复核 S1'),'S2')
  assert.equal(plan.phase,'FINISHED')
  assert.equal(plan.steps[0].status,'FAILED')
})

test('连续多批追加保持同一来源的批次和批内次序',()=>{
  let plan=append(active(),'S1',['第一项','第二项'])
  plan=append(plan,'S1',['第三项'])
  plan=append(plan,'S1',['第四项','第五项'],true)
  assert.deepEqual(ids(plan),['S1','S1.1','S1.2','S1.3','S1.4','S1.5','S2'])
  for(const id of ['S1.1','S1.2','S1.3','S1.4']){
    assert.deepEqual(gate(plan,id),[])
    plan=run(plan,id)
  }
  assert.deepEqual(gate(plan,'S1.5'),['S1'])
  assert.equal(run(run(plan,'S1.5','复核原验收'),'S2').phase,'FINISHED')
})

test('补充任务再次追加时，分支和原验收都在相关尾步收尾',()=>{
  let plan=append(active(),'S1',['分支一','分支二'],true)
  plan=append(start(plan,'S1.1'),'S1.1',['分支一的先补充'])
  plan=append(plan,'S1.1',['分支一的后纠错'],true)
  assert.deepEqual(ids(plan),['S1','S1.1','S1.3','S1.4','S1.2','S2'])
  assert.equal(plan.steps[2].supplement.sourceStepId,'S1.1')
  assert.throws(()=>start(plan,'S1.2'),/当前步骤/)
  assert.deepEqual(gate(plan,'S1.3'),[])
  assert.deepEqual(gate(plan,'S1.4'),['S1.1'])
  plan=run(run(plan,'S1.3'),'S1.4','复核分支一原验收')
  plan=append(start(plan,'S1.2'),'S1.2',['分支二的正常补充'])
  assert.deepEqual(gate(plan,'S1.2'),[])
  assert.deepEqual(gate(plan,'S1.5'),['S1'])
  assert.equal(plan.steps[0].failure.followUpStepId,'S1.2')
  plan=append(plan,'S1.2',['分支二的纠错'],true)
  assert.deepEqual(ids(plan),['S1','S1.1','S1.3','S1.4','S1.2','S1.5','S1.6','S2'])
  assert.deepEqual(gate(plan,'S1.5'),[])
  assert.deepEqual(gate(plan,'S1.6'),['S1','S1.2'])
  plan=start(run(plan,'S1.5'),'S1.6')
  assert.throws(()=>complete(plan,'S1.6'),/originalVerification/)
  assert.equal(run(complete(plan,'S1.6','按原条件复核 S1 和 S1.2'),'S2').phase,'FINISHED')
})

test('旧顺序已保存时，验收仍等待存量顺序中的最后一项补充',()=>{
  const plan=append(append(active(),'S1',['先补充']),'S1',['后纠错'],true)
  const [original,first,last,closing] = plan.steps
  const legacy=storedPlan.parse({...plan,steps:[
    {...original,failure:{...original.failure,followUpStepId:'S4'}},
    {...last,id:'S4'}, {...first,id:'S3'}, closing,
  ]})
  assert.deepEqual(gate(legacy,'S4'),[])
  assert.deepEqual(gate(legacy,'S3'),['S1'])
  assert.deepEqual(ids(legacy),['S1','S4','S3','S2'])
  assert.equal(run(run(run(legacy,'S4'),'S3','复核原验收'),'S2').phase,'FINISHED')
})

test('历史平级补充继续追加，按原始根任务分配并跳过已用 ID 和 Worker 名称',()=>{
  const plan=append(active(),'S1',['已落盘的补充'],true)
  const [original,old,closing] = plan.steps
  const legacy=storedPlan.parse({...plan,steps:[
    {...original,failure:{...original.failure,followUpStepId:'S3'}},
    {...old,id:'S3',name:old.name.replace(/-3$/,'-4')}, closing,
  ]})
  const first=append(start(legacy,'S3'),'S3',['新补充一','新补充二'])
  let mixed=append(storedPlan.parse(first),'S3',['新补充三'])
  assert.deepEqual(ids(mixed),['S1','S3','S1.1','S1.2','S1.3','S2'])
  assert.deepEqual(mixed.steps[0],legacy.steps[0])
  assert.equal(mixed.steps[1].name,legacy.steps[1].name)
  assert.equal(mixed.steps[2].supplement.sourceStepId,'S3')
  const names=mixed.steps.map(step=>step.name)
  assert.equal(new Set(names).size,names.length)
  assert.ok(names.every(name=>/^[a-z][a-z0-9-]{0,31}$/.test(name)))
  assert.deepEqual(gate(mixed,'S1.3'),['S1'])
  mixed=append(start(complete(mixed,'S3'),'S1.1'),'S1.1',['混合计划的再次追加'])
  assert.deepEqual(ids(mixed),['S1','S3','S1.1','S1.4','S1.2','S1.3','S2'])
  assert.equal(mixed.steps[3].supplement.sourceStepId,'S1.1')
  mixed=run(run(complete(mixed,'S1.1'),'S1.4'),'S1.2')
  mixed=run(mixed,'S1.3','核验原验收')
  const next=append(start(mixed,'S2'),'S2',['第二根任务的补充'])
  assert.equal(next.steps.at(-1).id,'S2.1')
  assert.equal(run(complete(next,'S2'),'S2.1').phase,'FINISHED')
})
