// Called inside the pinned official one-shot wire, before any task is sent.
export async function threadOptions(wire,signal){
  const result=await wire.guarded(wire.transport.request('config/read',{includeLayers:false},signal),signal)
  const servers=Object.keys(result.config.mcp_servers??{})
  const apps=Object.keys(result.config.apps??{}).filter(k=>k!=='_default')
  return {modelProvider:'openai',sandbox:'read-only',approvalPolicy:'never',dynamicTools:wire.selection.tools.specs,
    developerInstructions:'你是专业执行工具。文件读取、新建和编辑优先用 workspace_read、workspace_write 和 workspace_edit；命令及测试使用已有的 workspace_pwsh 或 workspace_bash。只用本次提供的工具，遵守调用方工作目录、权限和审批；拒绝后停止，不使用替代执行方式。根据真实结果答复。',
    config:{model_reasoning_effort:wire.selection.effort,web_search:'disabled',
      sandbox_workspace_write:{network_access:false},features:{shell_tool:false,unified_exec:false,apps:false,plugins:false,hooks:false,multi_agent:false,browser_use:false,computer_use:false,code_mode:false,code_mode_host:false},
      agents:{enabled:false},tools:{view_image:false},apps:{_default:{enabled:false},...Object.fromEntries(apps.map(name=>[name,{enabled:false}]))},
      mcp_servers:Object.fromEntries(servers.map(name=>[name,{enabled:false}]))}}
}

