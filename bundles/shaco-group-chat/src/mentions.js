// Offsets use the textarea's UTF-16 coordinates; identity is independent of the label.
export function moveMentions(before, after, mentions) {
  let left = 0, right = 0
  while (left < before.length && left < after.length && before[left] === after[left]) left++
  while (right < before.length-left && right < after.length-left &&
    before[before.length-1-right] === after[after.length-1-right]) right++
  return mentions.flatMap(m => {
    if (m.end <= left) return [m]
    if (m.start < before.length-right) return []
    const shift = after.length-before.length
    return [{ ...m, start:m.start+shift, end:m.end+shift }]
  })
}

export function reasoningChoices(model) {
  const choices = model?.reasoning?.efforts ?? []
  return choices.some(choice => choice.id !== 'off') ? choices : []
}

// Preserve UTF-16 positions while hiding literal Markdown from address matching.
function addressable(text) {
  const literal=/^[ \t]*>[^\n]*|(?<fence>\x60{3,}|~{3,})[\s\S]*?(?:\k<fence>|(?![\s\S]))|(?<ticks>\x60+)[^\n]*?(?:\k<ticks>|$)/gm
  return text.replace(literal,value=>' '.repeat(value.length))
}
export function liveTokens(text,tokens) {
  const plain=addressable(text)
  return tokens.filter(token=>plain[token.start]!==' ')
}
export function activeMention(text,caret) {
  return /(?:^|[^a-zA-Z0-9._%+@-])(@"[^"\n]*|@[^\s@"]*)$/u.exec(addressable(text).slice(0,caret))
}
export function fileToken(file) {
  const path=file.path+(file.kind==='directory'?'/':'')
  return /\s/u.test(path)?'@"'+path+'"':'@'+path
}
export function recipients(text, mentions, members, files=[]) {
  let cursor = 0
  const plain=addressable(text)
  const ids = new Set()
  for (const m of [...mentions,...files].sort((a,b) => a.start-b.start)) {
    if(m.start<cursor || m.end<=m.start || m.end>text.length) throw Error('引用位置已失效，请重新选择')
    if(plain.slice(m.start,m.end).trim()==='') continue
    if('path' in m){
      if(text.slice(m.start,m.end)!==fileToken(m)) throw Error('文件引用已失效，请重新选择')
    }else{
      const member = members.find(item => item.id === m.memberId)
      if (!member || text.slice(m.start,m.end) !== '@'+member.name)
        throw Error('点名已失效，请重新选择成员')
      ids.add(member.id)
    }
    cursor = m.end
  }
  return ids.size ? members.filter(m => ids.has(m.id)) : members
}
