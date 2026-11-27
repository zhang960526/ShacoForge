const titles={called:'已调用 Codex',received:'已收到答复',failed:'Codex 执行失败',stopped:'Codex 本地已停止',unknown:'Codex 结果未知'}
const clock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})

// Project only onto the trajectory target. The parent model never receives
// these display records as conversation input.
export function registerTrace(ctx){
  ctx.uiConversation.events.register({
    kind:'shaco-codex-delegation',target:'trajectory',
    match:e=>e.type==='plugin:shaco-codex/delegation'&&Object.hasOwn(titles,e.data.phase)
      ? {id:String(e.seq),role:'start'}:null,
    start:(_ctx,{event})=>{
      const {phase,model,effort}=event.data
      const text=[titles[phase]+(phase==='stopped'&&event.data.uncertain?'（执行结果未确认）':''),clock.format(event.time),model,effort].join(' · ')
      return {kind:'context',seq:event.seq,time:event.time,source:{kind:'shaco-codex'},
        producer:{role:'relay',label:'Codex'},form:'notice',content:[{type:'text',text}]}
    },
    update:c=>c.state,
    buildViewNode:c=>c.state?{key:c.key,kind:c.kind,id:c.id,target:'trajectory',anchorSeq:c.state.seq,
      location:c.start.location,data:{kind:'node',node:c.state}}:null,
  })
}

