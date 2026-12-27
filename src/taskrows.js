// Build a stable pre-order view from the session list, without reading transcripts.
function fairyTaskRows(active, byId, statuses) {
  const get = id => id && byId && Object.hasOwn(byId, id) ? byId[id] : undefined
  const side = s => s.origin === 'side' || (s.origin === 'subagent' && s.displayTitle?.startsWith('Side: '))
  if (!get(active) || side(get(active))) return []

  let root = active
  const visited = new Set()
  while (get(root).origin === 'subagent') {
    visited.add(root)
    const parent = get(root).parentId
    if (!get(parent) || visited.has(parent)) {
      root = active
      break
    }
    if (side(get(parent))) return []
    root = parent
  }

  const children = new Map()
  for (const [id, s] of Object.entries(byId)) {
    if (s?.origin !== 'subagent' || !s.parentId || side(s)) continue
    if (!children.has(s.parentId)) children.set(s.parentId, [])
    children.get(s.parentId).push(id)
  }

  visited.clear()
  const rows = [], stack = [{id:root, parentId:null, depth:0}]
  while (stack.length) {
    const {id, parentId, depth} = stack.pop()
    if (visited.has(id)) continue
    visited.add(id)
    const s = get(id), live = statuses?.get(id)
    // Follow the original graph for stopped agents. Missing run information stays idle.
    const status = live?.pendingInteraction ? 'waiting'
      : (live?.running ?? s.running) ? 'running'
      : live?.completionFailed ? 'failed'
      : live?.completionUnread || (children.has(root) && s.running===false) ? 'done' : 'idle'
    const title = s.title?.trim() || s.displayTitle?.trim() || (depth ? '子代理' : '主代理')
    rows.push({id, parentId, title, status, depth})
    const branch = children.get(id) || []
    for (let i = branch.length - 1; i >= 0; i--) {
      stack.push({id:branch[i], parentId:id, depth:depth + 1})
    }
  }
  return rows
}
