import {existsSync,realpathSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'

// Let RC3 own the actual console executable in its hidden Windows Job.
// Resolve the exact platform dependency of the bundled CLI, never a PATH entry.
export function launchCodex(ctx,spec){
  if(process.platform!=='win32')return ctx.subprocess.spawn(spec)
  const require=createRequire(import.meta.url)
  const manifest=require.resolve('@openai/codex/package.json')
  const root=realpathSync(dirname(manifest))
  const target={x64:'x86_64',arm64:'aarch64'}[process.arch]
  if(!target)throw Error('不支持的 Windows Codex 架构：'+process.arch)
  let packageDir=root
  try{packageDir=dirname(createRequire(manifest).resolve('@openai/codex-win32-'+process.arch+'/package.json'))}
  catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error}
  const exe=join(packageDir,'vendor',target+'-pc-windows-msvc','bin','codex.exe')
  if(!existsSync(exe))throw Error('找不到插件自带的 Codex 可执行文件')
  return ctx.subprocess.spawn({...spec,argv:[exe,'app-server','--stdio'],
    env:{...spec.env,CODEX_MANAGED_PACKAGE_ROOT:root,CODEX_MANAGED_BY_PNPM:'1'}})
}
