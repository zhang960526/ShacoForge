import {access,realpath,stat} from 'node:fs/promises'
import {constants} from 'node:fs'
import {isAbsolute,relative,resolve,sep} from 'node:path'

export async function confirmFileReferences(cwd, files) {
  const root=await realpath(cwd)
  for(const {path,kind} of files){
    try {
      if(!path || isAbsolute(path) || path.split(/[\\/]/).includes('..')) throw Error()
      const target=await realpath(resolve(root,path))
      const rel=relative(root,target)
      if(!rel || rel==='..' || rel.startsWith('..'+sep) || isAbsolute(rel)) throw Error()
      const info=await stat(target)
      if(kind==='directory' ? !info.isDirectory() : !info.isFile()) throw Error()
      await access(target,constants.R_OK)
    }catch{throw Error('工作区引用不可访问：'+path)}
  }
}

export async function attachmentParts(ctx,targets,uploads) {
  const parts=new Map()
  for(const member of targets){
    if(!uploads.length) break
    const found=await ctx.sessionController.resolveAgent(member.sessionId)
    if('error' in found) throw found.error
    const model=await ctx.llm.resolveModelInfo(member.provider,member.model)
    const content=[]
    for(const upload of uploads){
      const receipts=Object.keys(upload.receipts)
      if(receipts.length!==targets.length || !targets.every(m=>receipts.includes(m.id))) throw Error('附件收件人与当前点名不一致，请重新发送')
      const receiptId=upload.receipts[member.id]
      const staged=ctx.fileUploads.resolve(found.agent,receiptId)
      if(!staged || staged.type!==upload.kind) throw Error(member.name+' 的附件回执无效，请重新选择文件')
      if(staged.type==='image' && model.inputModalities && !model.inputModalities.includes('image')) throw Error(member.name+' 当前模型不支持图片：'+upload.name)
      content.push({type:'file',receiptId})
    }
    parts.set(member.id,content)
  }
  return parts
}
