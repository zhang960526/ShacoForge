// Resource tabs and header catalogs have independent identities.
const empty = { plan: null, loaded: false, error: '' }

export async function request(sessionId, action, fields, signal) {
  const response = await fetch('api/shaco-plan/' + action, { method: 'POST', signal, credentials: 'same-origin',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...fields, sessionId }) })
  const value = await response.json()
  if (!response.ok) throw Error(value.error ?? '计划读取失败')
  if (action === 'workers') return value
  if (fields.version && value?.version !== fields.version) throw Error('任务身份不匹配')
  if (value && value.sessionId !== sessionId && value.executionSessionId !== sessionId) throw Error('计划会话不匹配')
  return value
}

export function createPlanFeeds() {
  const active = new Map()
  return function bind(sessionId, taskId) {
    const key = JSON.stringify([sessionId,taskId])
    function publish(feed, snapshot) {
      feed.snapshot = { ...snapshot, editing: feed.editors > 0 }
      for (const listener of feed.listeners) listener()
    }
    async function poll(feed) {
      const revision = feed.revision
      try {
        const plan = await request(sessionId, taskId ? 'snapshot' : 'catalog', taskId ? {version:taskId} : {}, feed.controller.signal)
        if (active.get(key) === feed && revision === feed.revision) publish(feed, { plan, loaded: true, error: '' })
      } catch (e) {
        if (!feed.controller.signal.aborted) publish(feed, { ...feed.snapshot, error: e.message })
      }
      if (!feed.controller.signal.aborted) {
        feed.timer = setTimeout(() => poll(feed), feed.snapshot.plan?.phase === 'FINISHED' ? 4000 : 1200)
      }
    }
    async function change(action, fields) {
      const feed = active.get(key)
      const plan = await request(sessionId, action, fields)
      if (feed && active.get(key) === feed) {
        feed.revision++
        publish(feed, { plan, loaded: true, error: '' })
      }
    }
    return {
      async readNotices(ids) {
        for (let i=0;i<ids.length;i+=512) await change('read-notices',{ids:ids.slice(i,i+512)})
      },
      trackEditor() {
        const feed = active.get(key)
        if (!feed) return
        feed.editors++
        publish(feed,feed.snapshot)
        return () => { feed.editors--; publish(feed,feed.snapshot) }
      },
      subscribePlan(listener) {
        let feed = active.get(key)
        if (!feed) {
          feed = { snapshot: empty, editors: 0, listeners: new Set(), revision: 0, controller: new AbortController() }
          active.set(key, feed)
          void poll(feed)
        }
        feed.listeners.add(listener)
        return () => {
          feed.listeners.delete(listener)
          if (feed.listeners.size) return
          clearTimeout(feed.timer)
          feed.controller.abort()
          active.delete(key)
        }
      },
      getPlan: () => active.get(key)?.snapshot ?? empty,
      saveStep: (version, stepId, original, fields) => change('save-step', {version, stepId, original, fields}),
      executePlan: (version, draftRevision) => change('execute', {version, draftRevision}),
      controlPlan: (action, version, controlRevision) => change(action, {version, controlRevision}),
    }
  }
}
