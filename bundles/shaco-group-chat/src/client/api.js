export async function api(action, body = {}, signal) {
  const response = await fetch('api/shaco-group/'+action,{method:'POST',credentials:'same-origin',signal,
    headers:{'content-type':'application/json'},body:JSON.stringify(body)})
  const value=await response.json()
  if (!response.ok) throw Error(value.error || '群聊服务不可用')
  return value
}

export function directory() {
  let data = {roles:[],workspaces:[],rooms:[],ready:false,error:''}, generation = 0
  const listeners = new Set()
  function update(value) {
    data=value
    for (const listener of listeners) listener()
  }
  return {
    get:()=>data, subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},
    async refresh() {
      const current=++generation
      try {
        const result=await api('index')
        if (current===generation) update({...result,ready:true,error:''})
      } catch (error) {
        if (current===generation) update({...data,error:error.message})
      }
    },
  }
}
