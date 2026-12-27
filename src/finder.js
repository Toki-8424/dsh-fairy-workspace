function evfIcon(kind) {
  const path = {
    search: 'M17 17l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    down: 'm5 9 7 7 7-7', done: 'm4 12 5 5L20 6',
    idle: 'M12 6v6l5 3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    enter: 'M21 5v9H3m6-6-6 6 6 6'
  }[kind]
  return h('svg', { className: 'evf-icon evf-' + kind, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
    strokeLinejoin: 'round', 'aria-hidden': true },
    path ? h('path', { d: path }) : kind === 'waiting' ? [
      h('circle', { key: 'dot', cx: 12, cy: 12, r: 10, fill: 'currentColor' }),
      h('path', { key: 'bang', d: 'M12 5v9m0 4v.1', stroke: '#27202a', strokeWidth: 2.6 })
    ] : [h('circle', { key: 'ring', cx: 12, cy: 12, r: 8, opacity: .3 }),
      h('path', { key: 'arc', d: 'M4 12a8 8 0 0 1 16 0' })])
}

function evfSplitHeight(value, available) {
  return Math.round(Math.max(64, Math.min(value, available - 88)))
}

// DSH's parent wheel listener forwards events outside its tree to the tree.
// Keep native momentum inside the upper list and route its fixed header there too.
function evfUpperWheel(event, list) {
  if (event.defaultPrevented || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY)) return
  event.stopPropagation()
  if (list.contains(event.target) || !event.cancelable) return
  event.preventDefault()
  const unit = event.deltaMode===1 ? 16 : event.deltaMode===2 ? list.clientHeight : 1
  list.scrollTop += event.deltaY * unit
}

function EvaSplit({panel, custom, resize}) {
  const bar = React.useRef(null), drag = React.useRef(null)
  const [available, measure] = React.useState(0)
  const [actual, setActual] = React.useState(64)
  React.useLayoutEffect(() => {
    const el = bar.current.parentElement, seat = el.parentElement, port = seat.parentElement
    const read = () => {
      const nav = port.querySelector(':scope > nav')
      measure(Math.max(152, port.clientHeight - (nav?.offsetHeight || 0) - (seat.offsetHeight - el.offsetHeight)))
      setActual(el.offsetHeight)
    }
    const observer = new ResizeObserver(read)
    for (const node of [el, port, port.querySelector(':scope > nav')]) if (node) observer.observe(node)
    const list = el.querySelector('.evf-groups')
    const wheel = event => evfUpperWheel(event,list)
    seat.addEventListener('wheel',wheel,{passive:false})
    read()
    return () => {
      seat.removeEventListener('wheel',wheel)
      observer.disconnect()
    }
  },[panel])
  React.useLayoutEffect(() => {
    const el = bar.current.parentElement
    if (custom === null) el.style.removeProperty('height')
    else el.style.height = evfSplitHeight(custom,available)+'px'
  },[custom,available,panel])
  const change = value => resize(evfSplitHeight(value,available))
  function finish(e, cancel) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (cancel) resize(d.previous)
    bar.current.removeAttribute('data-moving')
  }
  return h('div',{ref:bar,className:'evf-split',role:'separator',tabIndex:0,
    title:'上下拖动调整高度 · 双击恢复自动布局', 'aria-label':'调整任务分组和工作区高度',
    'aria-orientation':'horizontal','aria-valuemin':64,'aria-valuemax':Math.max(64,available-88),
    'aria-valuenow':actual,'aria-valuetext':'上方分组 '+actual+' 像素',
    onPointerDown:e=>{
      if (!e.isPrimary || e.button!==0) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.setAttribute('data-moving','')
      drag.current={id:e.pointerId,y:e.clientY,height:panel.current.offsetHeight,previous:custom}
    },
    onPointerMove:e=>{
      const d=drag.current
      if (d && d.id===e.pointerId) change(d.height+e.clientY-d.y)
    },
    onPointerUp:e=>finish(e,false), onPointerCancel:e=>finish(e,true), onLostPointerCapture:e=>finish(e,false),
    onDoubleClick:()=>resize(null),
    onKeyDown:e=>{
      const step=e.shiftKey?32:8
      const sizes={ArrowUp:actual-step,ArrowDown:actual+step,Home:64,End:available-88}
      if (!Object.hasOwn(sizes,e.key) && e.key!=='Enter') return
      e.preventDefault();e.stopPropagation()
      if(e.key==='Enter') resize(null); else change(sizes[e.key])
    }})
}

function EvaRecent({ items, active, open, search }) {
  const panel = React.useRef(null), keyName = 'eva.sidebar.split.v1'
  const [custom,resize] = React.useState(()=>{
    try { const n=Number(localStorage.getItem(keyName)); if(Number.isFinite(n)&&n>=64) return n } catch {}
    return null
  })
  React.useEffect(()=>{
    const timer=setTimeout(()=>{
      try { if(custom===null) localStorage.removeItem(keyName); else localStorage.setItem(keyName,String(custom)) } catch {}
    },120)
    return ()=>clearTimeout(timer)
  },[custom])
  const [folded, setFolded] = React.useState({})
  function group(key, name, list) {
    if (!list.length) return null
    return h('section', { className: 'evf-group', 'data-recent': key==='recent' ? '' : undefined },
      h('button', { type: 'button', className: 'evf-heading', 'aria-expanded': !folded[key],
        onClick: () => setFolded(prev => ({ ...prev, [key]: !prev[key] })) },
        name, h('span', null, key !== 'recent' ? list.length : null), evfIcon('down')),
      !folded[key] && h('div', { className: 'evf-rows' }, list.map(item =>
        h('button', { key: item.id, className: 'evf-row', type: 'button',
          'aria-current': item.id === active ? 'true' : undefined,
          title: [item.title, item.workspace].filter(Boolean).join(' · '), onClick: () => open(item.id) },
          evfIcon(item.status), h('span', null, item.title || '新会话'), h('small', null, item.workspace)))))
  }
  return h('div', { ref:panel, className: 'evf-recent', 'data-sized':custom!==null?'':undefined },
    h('button', { className: 'evf-trigger', type: 'button', onClick: () => search(), 'aria-haspopup': 'dialog' },
      evfIcon('search'), '搜索所有会话', h('span', null, 'Cmd K')),
    h('div', { className: 'evf-groups' },
      group('waiting', '等我回复', items.filter(x => x.status === 'waiting')),
      group('running', '执行中', items.filter(x => x.status === 'running')),
      group('recent', '最近访问', items.filter(x => x.status !== 'running' && x.status !== 'waiting').slice(0,20))),
    h(EvaSplit,{panel,custom,resize}))
}

function evfTime(time) {
  if (!time) return ''
  const now = new Date(), date = new Date(time)
  const minutes = Math.floor((now - date) / 60000)
  if (minutes < 60) return minutes < 1 ? '刚刚' : minutes + ' 分钟前'
  const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const days = (day(now) - day(date)) / 86400000
  if (!days) return Math.floor(minutes / 60) + ' 小时前'
  if (days === 1) return '昨天'
  if (days < 7) return '周' + '日一二三四五六'[date.getDay()]
  return (now.getFullYear() === date.getFullYear() ? '' : date.getFullYear() + ' 年 ') +
    (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日'
}

function EvaFinder({ items, active, open, ids, mode, close }) {
  const modal = React.useRef(null), input = React.useRef(null), results = React.useRef(null)
  const [scope, setScope] = React.useState(mode)
  const [query, setQuery] = React.useState('')
  const [cursor, setCursor] = React.useState(0)
  const [limit, setLimit] = React.useState(60)
  const current = items.find(x => x.id === active)
  const opened = new Set(ids)
  const term = query.trim().toLowerCase()
  const matches = items.filter(item => {
    if (scope === 'live' && !['running','waiting'].includes(item.status)) return false
    if (scope === 'opened' && !opened.has(item.id)) return false
    if (scope === 'current' && (!current || current.wid !== item.wid)) return false
    return !term || [item.title || '新会话', item.workspace || ''].some(text => text.toLowerCase().includes(term))
  })
  const selected = Math.min(matches.length - 1, cursor)
  function highlight(text) {
    if (!term || !text) return text
    const at = text.toLowerCase().indexOf(term)
    return at < 0 ? text : h(React.Fragment, null, text.slice(0, at),
      h('mark', null, text.slice(at, at + term.length)), text.slice(at + term.length))
  }
  function choose(item) {
    close()
    open(item.id)
  }
  React.useLayoutEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    input.current.focus()
    return () => dialog.close()
  }, [])
  React.useLayoutEffect(() => { setScope(mode) }, [mode])
  React.useLayoutEffect(() => {
    setCursor(0)
    setLimit(60)
    results.current.scrollTop = 0
  }, [scope, query])
  React.useLayoutEffect(() => {
    if (selected >= 0) results.current.children[selected]?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  function keyboard(e) {
    e.stopPropagation()
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (matches.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      setCursor((selected + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length)
      input.current.focus()
    } else if (e.key === 'Enter' && e.target === input.current) {
      e.preventDefault()
      if (matches[selected]) choose(matches[selected])
    }
  }
  return h('dialog', { className: 'evf-dialog', ref: modal, 'aria-label': '快速切换', onKeyDown: keyboard,
    onCancel: e => { e.preventDefault(); close() }, onClick: e => {
      e.stopPropagation()
      if (e.target === modal.current) close()
    } },
    h('div', { className: 'evf-bar' }, evfIcon('search'),
      h('input', { ref: input, placeholder: '搜索所有会话', 'aria-label': '搜索会话或工作区',
        role: 'combobox', 'aria-expanded': true, 'aria-controls': 'evf-options',
        'aria-activedescendant': selected >= 0 ? 'evf-option-' + selected : undefined,
        value: query, onChange: e => setQuery(e.target.value) }),
      h('button', { type: 'button', 'aria-label': '关闭', onClick: () => close() }, 'esc')),
    h('div', { className: 'evf-scopes' },
      [['all', '所有工作区'], ['current', '当前工作区'], ['opened', '已打开'], ['live', '活跃']].map(([key, label]) =>
        h('button', { key, type: 'button', disabled: key === 'current' && !current,
          'aria-pressed': key === scope, onClick: () => { setScope(key); input.current.focus() } }, label)),
      h('span', { role: 'status' }, matches.length + ' 个结果')),
    h('div', { className: 'evf-results', ref: results, id: 'evf-options', role: 'listbox', 'aria-label': '会话',
      onScroll: e => {
        const el = e.currentTarget
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 150 && limit < matches.length)
          setLimit(Math.max(limit, selected + 1) + 60)
      } },
      matches.length ? matches.slice(0, Math.max(limit, selected + 1)).map((item, i) =>
        h('button', { type: 'button', className: 'evf-option', key: item.id, role: 'option', tabIndex: -1,
          id: 'evf-option-' + i, 'aria-selected': i === selected, 'aria-setsize': matches.length, 'aria-posinset': i + 1,
          onClick: () => choose(item) }, evfIcon(item.status),
          h('span', null, h('strong', null, highlight(item.title || '新会话')), h('small', null, highlight(item.workspace))),
          h('span', { className: 'evf-meta evf-' + item.status }, item.status === 'running' ? '执行中' :
            item.status === 'waiting' ? '等我回复' : evfTime(item.time)), evfIcon('enter')))
        : h('div', { className: 'evf-empty' }, term ? '没有匹配的会话' : '暂无会话')),
    h('div', { className: 'evf-foot' }, h('span', null, '↑ ↓　选择'), evfIcon('enter'), '切换会话',
      h('span', null, 'Cmd K　 快速切换')))
}
