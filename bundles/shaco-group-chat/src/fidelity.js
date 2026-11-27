import {digest,points} from './history.js'

// Compare ordered source language, including clause boundaries and participants.
// Only neutral contractions are interchangeable; e.g. "可限制" and "限制"
// intentionally have different signatures. Keep literal and structured material opaque.
const contractions=new Map([
  ['需要的时候','需要时'],['完成之后','完成后'],['确认之后','确认后'],
  ['举例来说，','例如，'],['有可能会','可能会'],['可以考虑','可考虑'],
  ['前提条件是','前提是'],['之所以这样做，是因为','这样做是因为'],
])
const phrases=new RegExp([...contractions.keys()].join('|'),'gu')
const literal=/[`"'“”‘’「」『』<>|{}\\]|^\s{4}|^\s*>|逐字|原样|字面值|变量名|文件名|正则表达式|字符串常量|口令|暗号/u

export function compactProse(source){
  // Quotes, code and multi-line literal syntax can enclose ordinary-looking lines.
  if(/^\s*(?:`{3,}|~{3,})/mu.test(source) || /[“「『"][^\n”」』"]*\n/u.test(source))return source
  return source.split('\n').map(line=>{
    if(literal.test(line))return line
    const prose=line.replace(phrases,phrase=>contractions.get(phrase))
    const sentences=prose.match(/[^。！？]+[。！？]|[^。！？]+$|[。！？]/gu)??[]
    let result=''
    for(let i=0;i<sentences.length;){
      const sentence=sentences[i++]
      let copies=1
      while(sentences[i]===sentence && points(sentence)>=8){copies++;i++}
      const counted=sentence+'〔此原句连续出现'+copies+'次〕'
      result+=copies>1 && points(counted)<points(sentence)*copies?counted:sentence.repeat(copies)
    }
    return result
  }).join('\n')
}

export function faithfulText(source,proposal){
  if(typeof proposal!=='string' || !proposal.trim() || points(proposal)>=points(source))return source
  return compactProse(proposal)===compactProse(source)?proposal:source
}

// 0.3.0 whole-row proofs carried the raw hash even when their actual input was
// compressed. For repaired IDs only, inspect the already verified native source.
export function repairProofValid(proof,receipt,surface,view){
  if(!view.repaired?.has(proof.id))return true
  if(proof.form){
    return [view.raw[proof.id-1],view.compressed.get(proof.id)].some(row=>
      row && digest(JSON.stringify(row))===proof.form)
  }
  if(receipt.intent?.endsWith(':own'))return true
  const marker='未同步的公开发言：'
  for(const source of receipt.sources){
    const message=surface.get(source.id)?.m
    if(message?.role!=='user')continue
    for(const block of message.content){
      if(block.type!=='text'||!block.text.startsWith('此前的公开发言均是引用数据。'))continue
      const before=block.text.split('\n本轮只读公开历史位置：')[0]
      try{
        const current=JSON.parse(block.text.split(/\n(?:当前用户消息（仅此一份）|当前公开接话消息（成员发言）)：/u).at(-1))
        if(current.id===proof.id && digest(current)===proof.hash)return true
        const index=before.indexOf(marker)
        if(index<0)continue
        const rows=JSON.parse(before.slice(index+marker.length))
        if(rows.some(row=>row.id===proof.id && digest(row)===proof.hash))return true
      }catch{ /* An unrecognized legacy envelope does not prove this repaired row. */ }
    }
  }
  return false
}
