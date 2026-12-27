function EvaTabs({items, active, open, start, search, ids, setIds, reveal}) {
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
  const status = {waiting:'等我回复', running:'执行中', done:'已完成', idle:'空闲'};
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
        draggable:true, onKeyDown:reorder,
        onDragStart:e => {
          dragging.current = wid;
          e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-eva-group',wid);
          e.dataTransfer.setDragImage(e.currentTarget.parentElement, 18, 20);
        }, onDragEnd:() => { dragging.current = null; setDrop(null); }
      }, pin && h('span',{'aria-label':'已固定'},'◆'), h('span',{className:'evt-text'},name), folded && list.length, arrow),
    !folded && list.map((item,i) => {
      const title = item.title || '新会话', isCurrent = active === item.id;
      return h('div',{key:item.id, className:'evt-tab'+(isCurrent?' evt-active':'')},
        button('open',title+' · '+status[item.status],() => open(item.id),{
          'aria-current':isCurrent || undefined,
          onKeyDown:e => { if (e.key === 'Delete') { e.preventDefault(); close([item.id]); } }
        }, h('span',{className:'evt-status evt-'+item.status,'aria-hidden':true},
          item.status==='waiting'?'!':item.status==='done'?'✓':null), h('span',{className:'evt-text'},title)),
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
    count > 1 && button('all','查看全部 '+count+' 个标签',() => search(),{},'全部 ',count,arrow),
    selected && settings());
}
