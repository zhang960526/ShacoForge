import {relative,isAbsolute,sep} from 'node:path'
import {realpathSync} from 'node:fs'
export {threadOptions} from './thread.js'
export function verifyScope(result,selection,cwd){
  const policy=result.sandbox
  const root=realpathSync(cwd)
  if(realpathSync(result.thread.cwd)!==root||result.modelProvider!=='openai'||result.model!==selection.model||result.reasoningEffort!==selection.effort)
    throw Error('Codex 未确认本次工作目录、模型或推理强度')
  if(result.approvalPolicy!=='never')throw Error('Codex 审批模式与官方无人值守模式不符')
  if(policy?.type!=='readOnly'||policy.networkAccess!==false)throw Error('Codex 未确认只读、无网络的原生执行环境')
  if(selection.sandbox==='workspace-write'){
    const rel=relative(realpathSync(selection.workspaceRoot),root)
    if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('工作目录超出父会话授权')
  }
}

