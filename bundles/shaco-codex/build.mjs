import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'

// Compile the pinned MIT one-shot runner. Only the per-call settings at the wire
// boundary differ. Refuse to build if a newer upstream no longer matches.
const source=process.env.DSH_RC3_SOURCE
if(!source)throw Error('Set DSH_RC3_SOURCE to the prepared Harness RC3 source tree.')
const upstream=resolve(source,'packages/subagent/subagent-codex')
if(JSON.parse(await readFile(join(upstream,'package.json'))).version!=='0.2.2-rc.3')throw Error('Expected Harness RC3')
function edit(text,anchor,value){
  if(text.split(anchor).length!==2)throw Error('Unexpected RC3 source near '+anchor)
  return text.replace(anchor,()=>value)
}
const native={name:'official-codex',setup(builder){
  builder.onResolve({filter:/^official-codex-run$/},()=>({path:join(upstream,'src/run.ts')}))
  builder.onResolve({filter:/^shaco-codex-policy$/},()=>({path:resolve('src/policy.js')}))
  builder.onLoad({filter:/[\\/]subagent-codex[\\/]src[\\/](run|wire)\.ts$/},async({path})=>{
    let contents=(await readFile(path,'utf8')).replaceAll('\r\n','\n')
    if(path.endsWith('run.ts'))contents=edit(contents,'    spec.model,\n','    spec.model,\n    spec.selection,\n')
    else{
      contents='import { verifyScope,threadOptions } from "shaco-codex-policy"\n'+contents
      contents=edit(contents,'private readonly model?: string,','private readonly model?: string,\n    private readonly selection?: any,')
      contents=edit(contents,'experimentalApi: false','experimentalApi: true')
      contents=edit(contents,'...THREAD_PERMISSION_PARAMS[this.permissionMode],','...await threadOptions(this,signal),')
      contents=edit(contents,"case 'item/commandExecution/requestApproval':","case 'item/tool/call':\n          this.validateRunIds(params);return this.selection.tools.invoke(params)\n        case 'item/commandExecution/requestApproval':")
      contents=edit(contents,"const response = object(await this.guarded(this.transport.request('turn/start', {","await this.selection.beforeSubmit(threadId);signal.throwIfAborted()\n      const response = object(await this.guarded(this.transport.request('turn/start', {")
      contents=edit(contents,'turnCompleted.resolve({','this.selection.terminal=turn.status\n    turnCompleted.resolve({')
      contents=edit(contents,"const thread = object(response.thread, 'thread/start thread')","verifyScope(response, this.selection, cwd)\n    const thread = object(response.thread, 'thread/start thread')")
      contents=edit(contents,'input: texts.map','model:this.model, effort:this.selection.effort,\n        input: texts.map')
    }
    return {contents,loader:'ts',resolveDir:join(upstream,'src')}
  })
}}
await build({entryPoints:['src/index.js'],bundle:true,platform:'node',format:'esm',outfile:'lib/index.js',plugins:[native],external:['@deepseek-ai/*','zod']})
await build({entryPoints:['src/client.jsx'],bundle:true,format:'cjs',jsx:'automatic',outfile:'lib/client.js',external:['react','react/jsx-runtime','@deepseek-ai/dsh-client-ui-primitives'],banner:{js:'window.__ModuleLoader__.load({ id:"@shaco-forge/shaco-codex",factory:(require)=>{var module={exports:{}};var exports=module.exports;'},footer:{js:'return module.exports;}});'}})

