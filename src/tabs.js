function EvaTabs({items, active, open, start, workspaces, ids, setIds, reveal}) {
  const [browse, setBrowse] = React.useState(null);
  const [drop, setDrop] = React.useState(null);
  const storageKey = 'eva.workspace.tabs.v1';
  const colors = ['#def544','#95bfff','#d5afff','#76e3c8','#ffbf83','#f99ec6'];
  const names = ['青柠','天蓝','淡紫','薄荷','杏橙','粉红'];
  const [prefs, save] = React.useState(() => {
    try { return new Map(JSON.parse(localStorage.getItem(storageKey))); }
    catch { return new Map(); }
  });
  const [menu, show] = React.useState(null);
  const strip = React.useRef(null), popup = React.useRef(null), dragging = React.useRef(null);
  const byId = new Map(items.map(item => [item.id, item]));
  const grouped = new Map();
  for (const id of new Set(ids)) {
    const item = byId.get(id);
    if (!item) continue;
    if (!grouped.has(item.wid)) grouped.set(item.wid, []);
    grouped.get(item.wid).push(item);
  }
  const pref = wid => prefs.get(wid) || {};
  const pinned = wid => !!pref(wid).pinned;
  const order = [...grouped.keys()].sort((a,b) => Number(pinned(b)) - Number(pinned(a)));
  const flatten = list => list.flatMap(wid => grouped.get(wid).map(item => item.id));
  const current = byId.get(active);
  function change(wid, patch) {
    save(old => new Map(old).set(wid, {...old.get(wid), ...patch}));
  }
  React.useEffect(() => {
    let next = prefs;
    for (const wid of order) {
      if (colors.includes(next.get(wid)?.color)) continue;
      if (next === prefs) next = new Map(prefs);
      const used = order.map(key => next.get(key)?.color);
      const color = colors.find(c => !used.includes(c)) || colors[next.size % colors.length];
      next.set(wid, {...next.get(wid), color});
    }
    if (next !== prefs) save(next);
    try { localStorage.setItem(storageKey, JSON.stringify([...next])); } catch {}
  }, [prefs, JSON.stringify(order)]);
  React.useLayoutEffect(() => {
    if (current && pref(current.wid).folded) change(current.wid, {folded:false});
  }, [active, current?.wid, reveal]);
  React.useLayoutEffect(() => {
    const el = strip.current;
    const reveal = () => {
      const button = el.querySelector('[aria-current=true]');
      if (!button) return;
      const rect = button.getBoundingClientRect(), view = el.getBoundingClientRect();
      if (rect.left < view.left) el.scrollLeft += rect.left - view.left;
      else if (rect.right > view.right) el.scrollLeft += rect.right - view.right;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, JSON.stringify(order), prefs, reveal]);
  React.useEffect(() => {
    const el = strip.current;
    function wheel(e) {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const before = el.scrollLeft;
      el.scrollLeft += e.deltaY * (e.deltaMode ? 24 : 1);
      if (el.scrollLeft !== before) e.preventDefault();
    }
    el.addEventListener('wheel', wheel, {passive:false});
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const selected = menu && grouped.get(menu.wid);
  React.useLayoutEffect(() => {
    const box = popup.current;
    if (!menu || !box) return;
    box.showPopover?.();
    box.style.left = Math.max(4, Math.min(menu.x, innerWidth - box.offsetWidth - 4)) + 'px';
    box.style.top = Math.max(4, Math.min(menu.y, innerHeight - box.offsetHeight - 4)) + 'px';
    box.querySelector('button')?.focus();
    const outside = e => { if (!box.contains(e.target)) show(null); };
    const dismiss = () => show(null);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [menu, !!selected]);
  function close(removing) {
    const all = flatten(order), left = all.filter(id => !removing.includes(id));
    setIds([...left, ...ids.filter(id => !byId.has(id))]);
    if (!removing.includes(active)) return;
    if (!left.length) return start(current.wid);
    open(all.slice(all.indexOf(active)+1).find(id => left.includes(id)) ?? left.at(-1));
  }
  function move(wid, index) {
    if (!grouped.has(order[index]) || pinned(order[index]) !== pinned(wid)) return;
    const next = order.filter(key => key !== wid);
    next.splice(index, 0, wid);
    setIds([...flatten(next), ...ids.filter(id => !byId.has(id))]);
  }
  const button = (cls, label, action, extra, ...children) => h('button', {
    type:'button', className:'evt-'+cls, title:label, 'aria-label':label, onClick:action, ...extra
  }, ...children);
  const arrow = h('span', {className:'evt-chevron', 'aria-hidden':true});
  const status = {waiting:'等待确认', running:'正在活跃', done:'已完成', idle:'空闲'};
  function group(wid, index) {
    const list = grouped.get(wid), name = list[0].workspace || '工作区';
    const {folded, color, pinned:pin} = pref(wid);
    function context(e) {
      e.preventDefault(); e.stopPropagation();
      const anchor = e.currentTarget.closest('.evt-group').querySelector('.evt-label');
      const pos = anchor.getBoundingClientRect();
      show({wid, anchor, x:e.clientX || pos.left, y:e.clientY || pos.bottom});
    }
    function reorder(e) {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) return context(e);
      if (!e.altKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault(); move(wid, index + (e.key === 'ArrowLeft' ? -1 : 1));
    }
    return h('div', {className:'evt-group', key:wid, role:'group', 'aria-label':name,
      'data-drop':drop===wid ? (order.indexOf(dragging.current)<index ? 'after' : 'before') : undefined,
      onDragLeave:e=>{ if (!e.currentTarget.contains(e.relatedTarget)) setDrop(null); },
      style:{'--evt-color':color || colors[index % colors.length]}, onContextMenu:context,
      onDragOver:e => {
        if (dragging.current == null || pinned(wid) !== pinned(dragging.current)) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        setDrop(wid===dragging.current ? null : wid);
        const rect = strip.current.getBoundingClientRect();
        strip.current.scrollLeft += e.clientX < rect.left+30 ? -16 : e.clientX > rect.right-30 ? 16 : 0;
      },
      onDrop:e => {
        if (!grouped.has(dragging.current)) return;
        e.preventDefault(); e.stopPropagation(); move(dragging.current, index); dragging.current = null; setDrop(null);
      }
    }, button('label', name+' · '+list.length+' 个标签，点击'+(folded?'展开':'折叠')+'，右键设置，拖动或 Alt + 左右键移动',
      () => change(wid,{folded:!folded}), {
        'aria-expanded':!folded, 'aria-current':folded && current?.wid === wid || undefined,
        'data-state':folded ? (list.some(i=>i.status==='waiting') ? 'waiting' : list.some(i=>i.status==='running') ? 'running' : undefined) : undefined,
        draggable:true, onKeyDown:reorder,
        onDragStart:e => {
          dragging.current = wid;
          e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-eva-group',wid);
          e.dataTransfer.setDragImage(e.currentTarget.parentElement, 18, 20);
        }, onDragEnd:() => { dragging.current = null; setDrop(null); }
      }, pin && h('span',{'aria-label':'已固定'},'◆'), h('span',{className:'evt-text'},name), folded && list.length, arrow),
    !folded && list.map((item,i) => {
      const title = item.title || '新会话', isCurrent = active === item.id;
      return h('div',{key:item.id, className:'evt-tab'+(isCurrent?' evt-active':''),'data-state':item.status},
        button('open',title+' · '+status[item.status],() => open(item.id),{
          'aria-current':isCurrent || undefined,
          onKeyDown:e => { if (e.key === 'Delete') { e.preventDefault(); close([item.id]); } }
        }, h('span',{className:'evt-text'},title)),
        button('close','关闭 '+title,() => close([item.id]),{},'×'));
    }));
  }
  function settings() {
    const {wid,anchor} = menu, index = order.indexOf(wid);
    function finish(fn) { show(null); anchor.focus({preventScroll:true}); fn(); }
    const action = (text, fn, disabled=false) => button('action',text,() => finish(fn),{disabled},text);
    return h('div',{ref:popup, className:'evt-menu', popover:'manual', role:'group', 'aria-label':'工作区标签设置',
      onKeyDown:e => { if (e.key === 'Escape') { e.stopPropagation(); finish(() => {}); } }
    },h('div',{className:'evt-colors'},colors.map((color,i) => button('swatch',names[i],
      () => finish(() => change(wid,{color})),{key:color, style:{background:color},'aria-pressed':pref(wid).color===color},pref(wid).color===color?'✓':''))),
      action('在此工作区新建会话',() => start(wid)),
      action(pinned(wid)?'取消固定':'固定到左侧',() => change(wid,{pinned:!pinned(wid)})),
      ...[-1,1].map(d => h(React.Fragment,{key:d},action(d<0?'整组左移':'整组右移',() => move(wid,index+d),
        !grouped.has(order[index+d]) || pinned(order[index+d])!==pinned(wid)))),
      action('关闭整组（'+selected.length+'）',() => close(selected.map(item => item.id))));
  }
  const count = flatten(order).length;
  return h('nav',{className:'evt-bar','aria-label':'会话标签'},
    h('div',{className:'evt-strip',ref:strip},order.map(group)),
    button('plus','新建会话',() => start(current?.wid),{},'+'),
    button('all','全部工作区，已打开 '+count+' 个标签',e => setBrowse(browse ? null : e.currentTarget),
      {'aria-expanded':!!browse,'aria-haspopup':'dialog'},'全部 ',count,arrow),
    browse && h(EvaTabPicker,{anchor:browse,items,active,current,open,start,workspaces,grouped,order,
      colors,pref,status,button,arrow,dismiss:()=>setBrowse(null)}),
    selected && settings());
}

// Only build the full workspace tree while the picker is open. The strip tracks open tabs only.
function EvaTabPicker({anchor,items,active,current,open,start,workspaces=[],grouped,order,
  colors,pref,status,button,arrow,dismiss}) {
  const ref = React.useRef(null);
  const [scope, setScope] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [folds, setFolds] = React.useState(new Map());
  const term = query.trim().toLowerCase();
  const groups = React.useMemo(() => {
    const map = new Map();
    function add(wid, name) {
      if (!map.has(wid)) map.set(wid, {wid,name,rows:[]});
      return map.get(wid);
    }
    for (const w of workspaces) add(w.workspaceId, w.title?.trim() || w.path?.split(/[\\/]/).filter(Boolean).pop() || '未分组');
    for (const item of items) add(item.wid, item.workspace).rows.push(item);
    return map;
  },[workspaces,items]);
  const filters = [['all','所有工作区'],['opened','当前工作区']];
  for (const key of ['running','waiting']) {
    const count = items.filter(item => item.status === key).length;
    if (count) filters.push([key,status[key],count]);
  }
  const mode = filters.some(([k])=>k===scope) ? scope : 'all';
  React.useEffect(()=>{ if (mode !== scope) setScope(mode); },[mode,scope]);
  React.useLayoutEffect(()=>{
    const box = ref.current;
    box.showPopover?.();
    const position = () => {
      const r = anchor.getBoundingClientRect();
      const top = Math.max(4, r.bottom + 8);
      box.style.top = top+'px';
      box.style.maxHeight = `calc(100dvh - ${top+8}px)`;
      box.style.left = Math.max(4,Math.min(r.right,innerWidth-4)-box.offsetWidth)+'px';
    };
    position();
    box.querySelector('input').focus({preventScroll:true});
    const outside = e => {if (!box.contains(e.target) && !anchor.contains(e.target)) dismiss();};
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('focusin',outside,true);
    window.addEventListener('resize',position);
    const resize = new ResizeObserver(position);
    resize.observe(anchor.closest('.evt-bar'));
    return () => {
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('focusin',outside,true);
      window.removeEventListener('resize',position);
      resize.disconnect();
    };
  },[anchor]);
  React.useLayoutEffect(()=>{ref.current.querySelector('.evt-list').scrollTop=0;},[mode,term]);
  function keyboard(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault(); e.stopPropagation(); dismiss(); anchor.focus(); return;
    }
    const input = e.target.tagName==='INPUT';
    if (e.key==='Enter' && input) {
      e.preventDefault(); ref.current.querySelector('.evt-result, .evt-create')?.click(); return;
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const rows = [...ref.current.querySelectorAll('.evt-list button')];
    const direction = e.key==='ArrowDown'?1:-1;
    const index = rows.indexOf(e.target);
    rows[index<0 ? (direction>0?0:rows.length-1) : (index+direction+rows.length)%rows.length]?.focus();
  }
  const listing = mode==='opened' ? order.map(wid=>groups.get(wid)) : [...groups.values()];
  let total = 0;
  const sections = listing.map(({wid,name,rows},i) => {
    const matches = name.toLowerCase().includes(term);
    const filtered = rows.filter(r=>(mode==='all'||mode==='opened'||r.status===mode) &&
      (matches || r.title.toLowerCase().includes(term)));
    if (!filtered.length && (!matches || mode!=='all')) return null;
    total += filtered.length;
    const key = JSON.stringify([mode,wid]);
    const expanded = folds.get(key) ?? (!!term || mode!=='all' || wid===current?.wid);
    const opened = grouped.get(wid)?.length;
    const count = opened && !term && (mode==='all' || mode==='opened')
      ? '已打开 '+opened : filtered.length;
    return h('div',{className:'evt-section',key:wid,style:{'--evt-color':pref(wid).color || colors[i%colors.length]}},
      button('heading',name,()=>setFolds(old=>new Map(old).set(key,!expanded)),{'aria-expanded':expanded},
        arrow,h('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'var(--evt-color)',strokeWidth:1.7,'aria-hidden':true},
          h('path',{d:'M2 5h7l3 3h10v12H2z'})),h('span',{className:'evt-text'},name),h('small',null,count)),
      expanded && !rows.length && button('create','新建会话',()=>{dismiss();start(wid);},{},'+ 新建会话'),
      expanded && filtered.map(item=>button('result',item.title+' · '+status[item.status],()=>{dismiss();open(item.id);},
        {key:item.id,'aria-current':item.id===active||undefined},
        h('span',{className:'evt-status evt-'+item.status,'aria-hidden':true},item.status==='waiting'?'!':item.status==='done'?'✓':null),
        h('span',{className:'evt-text'},item.title),h('small',null,item.id===active?'当前':status[item.status]))));
  }).filter(Boolean);
  return h('div',{ref,className:'evt-picker',role:'dialog','aria-label':'工作区和对话',popover:'manual',onKeyDown:keyboard},
    h('input',{placeholder:'搜索工作区或对话','aria-label':'搜索工作区或对话',value:query,
      onChange:e=>{setQuery(e.target.value);setFolds(new Map());}}),
    h('div',{className:'evt-filters'},filters.map(([k,title,n])=>button('filter',title,()=>setScope(k),
      {key:k,title:undefined,'data-scope':k,'aria-pressed':mode===k},title,n && h('small',null,n)))),
    h('div',{className:'evt-list'},sections.length ? sections : h('div',{className:'evt-empty'},term?'没有匹配的对话':'暂无工作区')),
    h('div',{className:'evt-summary'},sections.length+' 个工作区 · '+total+' 个对话',h('span',null,'↑ ↓ 选择　↵ 打开')));
}
