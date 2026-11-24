import { SANDBOX_MODES, setSandboxMode } from '@deepseek-ai/dsh-sandbox-policy'
import { setApprovalPolicy } from '@deepseek-ai/dsh-user-approval'

export function executionSettings(ctx, source) {
  const workspaces = ctx.workspaceRegistry.list().filter(w => w.sessionIds.includes(source.id))
  if (workspaces.length > 1 || ctx.workspaceRegistry.archivedSessionIds.includes(source.id)) throw Error('来源会话的工作区身份异常或已归档')
  const route = source.model.current()
  if (!route) throw Error('来源会话未选择模型')
  const selection = { ...route }
  const agentPreset = ctx.agentPresets.presetForSession(source.session)
  const cwd = ctx.workingDirectory.get(source.session)
  const sandbox = ctx.sandboxPolicy.resolve({session:source.session})
  const approval = ctx.approval.overrideOf(source.session) ?? ctx.approval.config.policy ?? 'ask'
  return {selection, agentPreset, cwd, sandbox, approval,
    location:workspaces.length ? {workspaceId:workspaces[0].id} : {cwd:source.session.header.cwd ?? cwd} }
}

export async function createExecutionSession(ctx, settings, plan, signal) {
  const {selection, agentPreset, cwd, sandbox, approval, location} = settings
  await ctx.llm.resolveCallConfig(selection)
  signal.throwIfAborted()
  const created = await ctx.sessionController.create({
    sessionId:plan.executionSessionId, agentPreset,
    ...location,
  })
  if (created.sessionId !== plan.executionSessionId) throw Error('执行会话身份与预留身份不一致')
  const found = await ctx.sessionController.resolveAgent(created.sessionId)
  if ('error' in found) throw found.error
  const agent = found.agent
  if (agent.id !== plan.executionSessionId || agent.id === plan.sessionId || agent.session.header.origin === 'subagent' || agent.status !== 'idle') throw Error('新执行会话不是空闲的独立根会话')
  const native = ctx.sandboxPolicy.resolve({session:agent.session})
  if (native.workspaceRoot !== sandbox.workspaceRoot ||
      native.additionalWritableRoots?.some(path => !sandbox.additionalWritableRoots?.includes(path))) throw Error('执行会话文件权限边界与来源不兼容')
  // Copy only restrictions. Never transfer one-shot grants or raise B above its native default.
  if (SANDBOX_MODES.indexOf(native.mode) > SANDBOX_MODES.indexOf(sandbox.mode)) setSandboxMode(agent.session,sandbox.mode)
  if (approval === 'never' && ctx.approval.overrideOf(agent.session) !== 'never') setApprovalPolicy(agent.session,'never')
  agent.model.select(selection)
  if (ctx.workingDirectory.get(agent.session) !== cwd) await ctx.workingDirectory.set(agent,cwd,signal)
  await ctx.sessionController.rename({sessionId:agent.id,title:'自动化任务 · ' + (plan.title || Array.from(plan.goal).slice(0,32).join(''))})
  return agent
}
