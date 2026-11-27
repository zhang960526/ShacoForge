// A dedicated final line distinguishes an invitation from prose, quoted examples
// and names in code. The opaque member ID belongs to the frozen turn roster.
export function invitations(finalText,members,authorId){
  const text=finalText.trimEnd()
  const last=[...text.matchAll(/^接话[：:]/gmu)].at(-1)
  if(!last)return []
  const start=last.index,line=text.slice(start)
  // A final line inside an unfinished literal block is never a public address.
  const before=text.slice(0,start)
  if(/^(?:[ \t]*>)/m.test(before.trimEnd().split(/\r?\n\s*\r?\n/).at(-1)??'') && !/\r?\n\s*\r?\n$/.test(before))return []
  let fence=null,inline=0
  for(const paragraph of before.split('\n')){
    const mark=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(paragraph)
    if(mark && !inline){
      if(!fence)fence=mark[1]
      else if(mark[1][0]===fence[0] && mark[1].length>=fence.length && !mark[2].trim())fence=null
      continue
    }
    if(!fence)for(const tick of paragraph.matchAll(/`+/g)){
      if(!inline)inline=tick[0].length
      else if(inline===tick[0].length)inline=0
    }
  }
  if(fence||inline)return []
  const body=line.slice(last[0].length),tokenPattern=/@(?:\{([^{}\s]+)\}|([^\s、,，@{}]+))/gu
  const tokens=[...body.matchAll(tokenPattern)]
  if(!tokens.length || body.replace(tokenPattern,'').replace(/[\s、,，]/gu,''))return []
  const mentions=[]
  for(const token of tokens){
    const key=token[1]??token[2]
    const byName=members.filter(m=>m.name===key)
    const byId=members.find(m=>m.id===key)
    if(!token[1] && byId && byName.some(m=>m.id!==byId.id))return []
    const m=token[1]?byId:byId??(byName.length===1?byName[0]:undefined)
    if(!m)return []
    if(m.id===authorId)continue
    const offset=start+3+token.index
    mentions.push({memberId:m.id,start:offset,end:offset+token[0].length,label:m.name})
  }
  return mentions
}

export function reserve(turn,requests,members){
  const batch=[]
  for(const [memberId,triggers] of requests){
    const member=members.find(m=>m.id===memberId)
    if(!member || turn.stopped || turn.stoppedMembers.includes(memberId) || !turn.roster.includes(memberId))continue
    if(turn.attempts.filter(a=>a.memberId===memberId).length>=2)continue
    const attempt={id:crypto.randomUUID(),memberId,triggers:[...new Set(triggers)],state:'reserved'}
    turn.attempts.push(attempt);batch.push({member,attempt})
  }
  return batch
}
