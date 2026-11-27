// RC3 workspace, flat and Ungrouped rows expose the Session key. Its search
// result component only exposes its keyed Session identity to React.
function sessionId(row){
  const key=row.getAttribute('data-row-key')
  if(key?.startsWith('session:'))return key.slice(8)
  if(!row.matches('[class*="_searchResultRow"]'))return null
  const property=Object.keys(row).find(k=>k.startsWith('__reactFiber$'))
  for(let fiber=row[property];fiber;fiber=fiber.return){
    const id=fiber.memoizedProps?.result?.id
    if(typeof id==='string' && fiber.key===id)return id
  }
  return null
}

export function hideMemberRows(ids){
  const owned=new Set(ids),marked=new Set()
  function sync(){
    for(const el of marked)if(!el.isConnected || !owned.has(sessionId(el))){
      el.removeAttribute('data-shaco-owned-session');marked.delete(el)
    }
    for(const row of document.querySelectorAll('[data-sidebar-scrollport] [role="treeitem"]')){
      if(owned.has(sessionId(row)) && !marked.has(row)){
        row.setAttribute('data-shaco-owned-session','');marked.add(row)
      }
    }
  }
  sync()
  const observer=new MutationObserver(sync)
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-row-key','class']})
  return ()=>{observer.disconnect();for(const row of marked)row.removeAttribute('data-shaco-owned-session')}
}
