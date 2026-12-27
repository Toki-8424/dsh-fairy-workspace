function evaWorkspaceModel(ws, sessions, statuses, visits = {}) {
  const rows = sessions.byId, archived = new Set(ws.archivedSessionIds)
  let current = Object.values(rows).find(r => r.retainedBy?.mainView > 0)
  const child = r => r?.origin === 'side' || r?.origin === 'subagent'
  const seen = new Set()
  while (child(current) && rows[current.parentId] && !seen.has(current.id)) {
    seen.add(current.id)
    current = rows[current.parentId]
  }
  const owners = new Map()
  for (const w of ws.items) for (const id of w.sessionIds) owners.set(id,w)
  const items = []
  for (const r of Object.values(rows)) {
    if (child(r) || archived.has(r.id) || (r.blank && r !== current)) continue
    const owner = owners.get(r.id), state = statuses.get(r.id)
    const waiting = ['approval','question','plan-review'].includes(state?.pendingInteraction?.kind)
    const status = waiting ? 'waiting' : (state?.running ?? r.running) ? 'running'
      : state?.completionUnread && !state.completionFailed ? 'done' : 'idle'
    items.push({id:r.id, title:r.blank ? '新会话' : r.title?.trim() || '未命名会话',
      wid:owner?.workspaceId ?? '', workspace:owner?.title?.trim() || owner?.path?.split('/').filter(Boolean).pop() || '未分组',
      time:Math.max(r.updatedAt || 0, visits[r.id] || 0), status})
  }
  return {active:current?.id, items:items.sort((a,b) => b.time-a.time)}
}
function evaRememberTab(ids, active) {
  return !active || ids.includes(active) ? ids : [...ids,active]
}
