// Register once in shell.overlay. Portals occupy their own flex rows and never replace native navigation.
function evaSeats() {
  const [seats, update] = React.useState({})
  useLayoutEffect(() => {
    const top = document.createElement('div'), side = document.createElement('div')
    top.className = 'evw-top'; side.className = 'evw-side'
    let frame = 0, lastTop, lastSide
    function sync() {
      frame = 0
      const head = document.querySelector('header > [data-conversation-header-leading]')?.parentElement
      const port = document.querySelector('[data-sidebar-scrollport]')
      if (head && top.nextSibling !== head) head.before(top)
      if (!head && top.parentNode) top.remove()
      if (port && port.firstElementChild !== side) port.prepend(side)
      if (!port && side.parentNode) side.remove()
      if (lastTop !== head || lastSide !== port) {
        lastTop = head; lastSide = port
        update({top:head && top, side:port && side})
      }
    }
    sync()
    const observer = new MutationObserver(records => {
      if (!frame && (!top.isConnected || !side.isConnected || records.some(r => r.type==='attributes'))) frame = requestAnimationFrame(sync)
    })
    observer.observe(document.body,{childList:true, subtree:true, attributes:true,attributeFilter:['data-sidebar-scrollport']})
    return () => { observer.disconnect(); cancelAnimationFrame(frame); top.remove(); side.remove() }
  },[])
  return seats
}
function evaReadList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) return [...new Set(saved.filter(id => typeof id === 'string'))]
  } catch {}
  return []
}
function EvaWorkspace({services}) {
  const [ws, sessions, statuses, nav, sessionApi] = services
  const useSource = source => React.useSyncExternalStore(
    useCallback(fn => source.subscribe(fn),[source]), () => source.getSnapshot())
  const w = useSource(ws), s = useSource(sessions), t = useSource(statuses)
  const key = 'eva.openSessions.v1'
  const [ids,setIds] = useState(() => evaReadList(key))
  const [mode,setMode] = useState(null)
  const [reveal,requestReveal] = useState(0)
  const [visits,setVisits] = useState(() => {
    try {return Object.fromEntries(JSON.parse(localStorage.getItem(key+'.visits')))} catch {return {}}
  })
  const {active,items} = React.useMemo(() => evaWorkspaceModel(w,s,t,visits),[w,s,t,visits])
  const current=items.find(item=>item.id===active)
  const live=t.get(active)
  const activeStatus=current?.status==='idle' && live?.completionFailed ? 'failed' : current?.status || 'idle'
  const soloRunning=activeStatus==='running'
  const taskId=live?.turnId ?? s.byId[active]?.turnId ?? null
  const workers=React.useMemo(()=>evaWorkerCount(active,soloRunning,s.byId,t),[active,soloRunning,s,t])
  useLayoutEffect(()=>{
    evaSetWorkers(workers)
    return ()=>evaSetWorkers(0)
  },[workers,active])
  useLayoutEffect(()=>{
    evnSessionState(active,soloRunning,activeStatus,taskId)
  },[active,soloRunning,activeStatus,taskId])
  useLayoutEffect(()=>()=>evnSessionState(null,false,'idle',null),[])
  const {top,side} = evaSeats()
  useLayoutEffect(() => {
    if (!active) return
    setIds(old => evaRememberTab(old,active))
    setVisits(old => Object.fromEntries([[active, Date.now()], ...Object.entries(old).filter(([id]) => id!==active).slice(0,99)]))
  },[active])
  useEffect(() => {
    try { localStorage.setItem(key,JSON.stringify(ids)); localStorage.setItem(key+'.visits',JSON.stringify(Object.entries(visits))) } catch {}
  },[ids,visits])
  useEffect(() => {
    const shortcut = e => {
      if (e.isComposing || e.altKey || e.shiftKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase()!=='k') return
      if (!mode && document.querySelector('dialog[open], [aria-modal="true"]:not([data-shortcut-modal="sidebar"])')) return
      e.preventDefault(); e.stopPropagation()
      if (!e.repeat) setMode(mode ? null : 'all')
    }
    window.addEventListener('keydown',shortcut,true)
    return () => window.removeEventListener('keydown',shortcut,true)
  },[mode])
  const open = id => {nav.openSession(id); requestReveal(n=>n+1); setMode(null)}
  const start = wid => nav.startSession(wid || undefined)
  const props = {items,active,ids:evaRememberTab(ids,active),setIds,open,start,reveal}
  return h(React.Fragment,null,
    top && createPortal(h(React.Fragment,null,h(EvaTabs,{...props,workspaces:w.items}),
      h(FairyTaskButton,{active,byId:s.byId,statuses:t,nav,sessionApi})),top),
    side && createPortal(h(EvaRecent,{...props,search:()=>setMode('all')}),side),
    mode && h(EvaFinder,{...props,mode,close:()=>setMode(null)}))
}
function EvaWorkspaceEntry({host}) {
  const [services,set] = useState(null)
  useEffect(() => {
    let timer
    function connect() {
      const get = name => host.get(name)
      const sources = [get('workspaces')?.list,get('sessions')?.list,get('uiSession:sessionStatus') ?? get('uiSession.sessionStatus'),get('uiWorkspace')]
      if (sources.every(Boolean)) set([...sources,get('sessions')])
      else timer=setTimeout(connect,1500)
    }
    connect()
    return () => clearTimeout(timer)
  },[host])
  return services && createPortal ? h(EvaWorkspace,{services}) : null
}
