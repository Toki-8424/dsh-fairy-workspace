// Keep the host's node seats, disclosure buttons and file actions in place.
function evaRecords() {
  const selector = '[data-chat-flow-kind="tool-call"][data-chat-turn]'
  const reply = '[data-chat-flow-kind="assistant-step"][data-chat-turn]:not([data-chat-group-part="reasoning"])'
  const target = selector+','+reply
  const labels = new Map(Object.entries({
    read:['读取文件','Read files'],read_image:['读取图片','Read images'],
    grep:['搜索文件内容','Search files'],glob:['查找文件','Find files'],
    cordis_inspect:['查询运行时','Inspect runtime'],send_message:['发送消息','Send messages'],
    web_search:['搜索网页','Search web'],web_fetch:['读取网页','Read pages'],
    bash:['运行命令','Run commands'],edit:['编辑文件','Edit files'],write:['写入文件','Write files'],
    apply_patch:['应用补丁','Apply patches']
  }))
  const groups = new Map(), dirty = new Set(), owner = new WeakMap()
  let frame = 0, prune = false
  function show(slot) {
    if (slot.hasAttribute('data-evr-folded')) {
      if (slot.getAttribute('hidden') === 'until-found') slot.removeAttribute('hidden')
      slot.removeAttribute('data-evr-folded')
    }
  }
  function render(g, open) {
    g.open = open
    if (g.button.getAttribute('aria-expanded') !== String(open)) g.button.setAttribute('aria-expanded',String(open))
    for (const slot of g.slots) {
      if (open) show(slot)
      else if (!slot.hasAttribute('hidden')) {
        slot.setAttribute('data-evr-folded','')
        slot.setAttribute('hidden','until-found')
      }
    }
  }
  function clear(g) {
    g.button.remove()
    for (const slot of g.slots) {
      if (owner.get(slot) === g) { show(slot); owner.delete(slot) }
    }
  }
  function scan(parent) {
    const signed = new Set()
    const old = groups.get(parent) || new Map(), next = new Map()
    let run
    const runs = []
    for (const row of parent.children) {
      if (row.matches(reply)) {
        const turn = row.dataset.chatTurn
        const visible = !row.hidden && !row.hasAttribute('data-turn-process-hidden') && row.querySelector('[class*="_markdown"]')
        row.toggleAttribute('data-evr-continuation',!!(visible && signed.has(turn)))
        if (visible) signed.add(turn)
      }
      if (!row.matches(selector) || row.hidden || row.hasAttribute('data-turn-process-hidden')) {
        // Empty assistant shells occur between consecutive tool-only steps.
        if (!row.matches('[data-chat-flow-kind="assistant-step"]:is(:empty,:has(> [data-slot="conversation.chat.node"]:empty))')) run = null
        continue
      }
      const slot = row.querySelector(':scope > [data-slot="conversation.chat.node"]')
      const tool = slot?.querySelector('[data-inspect-scope][data-tool][data-state="ok"]')
      const name = tool?.dataset.tool
      if (!labels.has(name) || (slot.hidden && !owner.has(slot)) || slot.querySelector('[data-subcalls],[role="alert"],[data-state]:is([data-state="running"],[data-state="error"],[data-state="preparing"])')) {
        run = null; continue
      }
      const turn = row.dataset.chatTurn
      if (!run || run.name !== name || run.turn !== turn) {
        run = {name,turn,first:row,slots:[]}; runs.push(run)
      }
      run.slots.push(slot)
    }
    for (const {name,turn,first,slots} of runs) {
      if (slots.length < 2) continue
      let g = old.get(first)
      if (!g || g.name !== name || g.turn !== turn) {
        const button = document.createElement('button')
        button.type = 'button'; button.className = 'evr-toggle'
        g = {button,name,turn,slots:[],open:false}
        button.addEventListener('click',() => render(g,!g.open))
      }
      if (g.slots.length !== slots.length || slots.some((s,i)=>s!==g.slots[i])) {
        const members = new Set(slots)
        for (const s of g.slots) if (!members.has(s) && owner.get(s) === g) { show(s); owner.delete(s) }
        g.slots = slots
        for (const s of slots) owner.set(s,g)
        const title = labels.get(name)[/^en/i.test(document.documentElement.lang) ? 1 : 0]
        g.button.textContent = title + '  ' + String(slots.length).padStart(2,'0')
      }
      if (g.button.parentNode !== first) first.prepend(g.button)
      render(g,g.open || slots.some(s=>s.contains(document.activeElement)))
      next.set(first,g)
    }
    for (const [row,g] of old) if (next.get(row)!==g) clear(g)
    if (next.size) groups.set(parent,next); else groups.delete(parent)
  }
  function flush() {
    frame = 0
    if(prune)for (const [parent,items] of groups) if (!parent.isConnected) {
      for (const g of items.values()) clear(g)
      groups.delete(parent)
    }
    prune=false
    for (const p of dirty) if (p?.isConnected) scan(p)
    dirty.clear()
  }
  function reveal(e) {
    const g = owner.get(e.target.closest?.('[data-evr-folded]'))
    if (g) render(g,true)
  }
  function collect(element){
    if (element.matches(target)) dirty.add(element.parentElement)
    if (element.firstElementChild) for (const n of element.querySelectorAll(target)) dirty.add(n.parentElement)
  }
  const observer = new MutationObserver(records=>{
    for (const r of records) {
      if(r.target.classList.contains('evr-toggle'))continue
      // Text-only token updates inside an existing message cannot change grouping.
      if(r.type==='childList'&&r.addedNodes.length<=1&&r.removedNodes.length<=1&&
         r.addedNodes[0]?.nodeType!==1&&r.removedNodes[0]?.nodeType!==1&&
         !r.target.matches('[data-chat-flow-kind],[data-slot="conversation.chat.node"]'))continue
      const row = r.target.closest(target)
      if(row?.matches(reply)&&r.target.closest('[class*="_markdown"]'))continue
      if (row) dirty.add(row.parentElement)
      if (groups.has(r.target)) dirty.add(r.target)
      for (const node of r.addedNodes) if (node.nodeType===1&&!row) collect(node)
      for (const n of r.removedNodes) if (n.nodeType===1) {
        if (n.matches(reply)) dirty.add(r.target)
        if (!row && groups.size && (groups.has(n)||n.firstElementChild)) prune = true
      }
    }
    if (!frame && (dirty.size || prune)) frame=requestAnimationFrame(flush)
  })
  function visibility(){
    observer.disconnect();cancelAnimationFrame(frame);frame=0;dirty.clear()
    if(document.hidden)return
    prune=true
    for(const parent of groups.keys())dirty.add(parent)
    collect(document.body);flush()
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-tool','data-state','data-chat-turn','data-turn-process-hidden','data-chat-flow-kind','data-chat-group-part','data-subcalls','role']})
  }
  visibility()
  document.addEventListener('beforematch',reveal,true)
  document.addEventListener('visibilitychange',visibility)
  return ()=>{
    observer.disconnect();cancelAnimationFrame(frame);document.removeEventListener('beforematch',reveal,true)
    document.removeEventListener('visibilitychange',visibility)
    for (const items of groups.values()) for (const g of items.values()) clear(g)
    groups.clear();dirty.clear()
    for (const row of document.querySelectorAll('[data-evr-continuation]')) row.removeAttribute('data-evr-continuation')
  }
}
