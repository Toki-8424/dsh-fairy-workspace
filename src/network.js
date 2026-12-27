// Enhance only Better Sidebar's graph. The tree, viewport, job controls and cards remain native.
function evaJobCount(label) {
  return Number(label.match(/(\d+)\s*(?:运行中|running\b)/i)?.[1] || 0)
}
function evaLinkTargets(nodes, paths) {
  // Native paths and cards share unscaled coordinates, even while the viewport is panned.
  const ends = new Map(nodes.map(n => [`${Math.round(parseFloat(n.style.left)+parseFloat(n.style.width)/2)}:${Math.round(parseFloat(n.style.top))}`,n]))
  return paths.map(p=>{
    const m=p.getAttribute('d')?.match(/L\s+([-+.\de]+)\s+([-+.\de]+)\s*$/i)
    return m && ends.get(`${Math.round(+m[1])}:${Math.round(+m[2])}`)
  })
}
function evaNetwork(canvas) {
  const panel=canvas.parentElement, host=panel.parentElement
  const eye=makeEvaHero()
  panel.classList.add('evn-panel'); canvas.classList.add('evn-canvas'); panel.prepend(eye)
  const space=evnSpace(panel,canvas,eye),releaseFit=evnResponsive(canvas)
  const flows=new Map(), svgNS='http://www.w3.org/2000/svg'
  let active=false, previous=new Map(), root, frame=0, signal=0, last='', priorDone=0
  function remove(id) {
    const flow=flows.get(id)
    if (!flow) return
    clearTimeout(flow.timeout); flow.path.remove(); flows.delete(id)
  }
  function pulse(id,svg,d,back) {
    let flow=flows.get(id)
    if (!flow || flow.back!==back || flow.path.parentNode!==svg) {
      remove(id)
      const path=document.createElementNS(svgNS,'path')
      path.setAttribute('class','evn-flow'+(back?' evn-back':'')); path.setAttribute('pathLength','100')
      path.setAttribute('d',d); svg.appendChild(path)
      flow={path,back,timeout:back?setTimeout(()=>remove(id),930):0}; flows.set(id,flow)
    } else if(flow.path.getAttribute('d')!==d) flow.path.setAttribute('d',d)
  }
  function sync() {
    frame=0
    if(!active || !canvas.isConnected) return
    const cards=[...canvas.querySelectorAll('[data-graph-node]')]
    const nextRoot=cards.find(c=>c.dataset.depth==='0')?.dataset.graphNode
    if(root!==nextRoot){for(const id of flows.keys())remove(id);previous.clear();root=nextRoot;signal=0;last=''}
    const counts={running:0,children:0,waiting:0,errors:0,done:0,jobs:evaJobCount(host.querySelector('[class*="_jobsDrawerCount"]')?.textContent || '')}
    const next=new Map(), completedGroups=new Set()
    let index=0
    for(const card of cards){
      const id=card.dataset.graphNode, bar=card.querySelector('[data-card-bar]')
      const state=bar?.dataset.cardBar || 'unknown'
      const folded=card.className.includes('_nodeFold')
      if(card.className.includes('_nodeWorkflow'))continue
      card.toggleAttribute('data-evn-violet',id!==root && !folded && index++%2===1)
      if(folded){
        const tally=card.getAttribute('aria-label')||''
        const done=Number(tally.match(/✓\s*(\d+)\s*(?:已完成|completed)/i)?.[1]||0)
        counts.done+=done
        if(done)completedGroups.add(id)
        counts.errors+=Number(tally.match(/(?:出错|Error)\s*(\d+)/i)?.[1]||0)
        counts.waiting+=Number(tally.match(/(\d+)\s*待命|Idle\s*(\d+)/i)?.slice(1).find(Boolean)||0)
        continue
      }
      if(state==='running'){ counts.running++; if(id!==root)counts.children++ }
      if(state==='error')counts.errors++
      if(state==='idle')counts.waiting++
      if(state==='done')counts.done++
      if(id!==root && previous.get(id)?.state==='running' && state==='done')signal++
      next.set(id,{state,d:previous.get(id)?.d})
    }
    const svg=canvas.querySelector('[class*="_canvasInner"] > svg[class*="_edges"]')
    const paths=svg?[...svg.querySelectorAll(':scope > path:not(.evn-flow)')]:[]
    const seen=new Set()
    const targets=evaLinkTargets(cards,paths)
    targets.forEach((card,i)=>{
      const path=paths[i],id=card?.dataset.graphNode,item=next.get(id)
      const running=item?.state==='running'
      path.dataset.evnEdge=running?(card.hasAttribute('data-evn-violet')?'violet':'blue'):'quiet'
      if(!item)return
      item.d=path.getAttribute('d');seen.add(id)
      if(running)pulse(id,svg,item.d,false)
      else if(item.state==='done' && (previous.get(id)?.state==='running'||flows.get(id)?.back))pulse(id,svg,item.d,true)
      else remove(id)
    })
    // An aggregate can confirm an increase but cannot identify a particular child.
    const gone=[...previous].filter(([id,v])=>id!==root&&v.state==='running'&&!next.has(id))
    if(svg && root && completedGroups.size && gone.length && counts.done-priorDone===gone.length &&
      [...next].every(([id,v])=>previous.get(id)?.state===v.state)){
      const groupIndex=targets.findIndex(c=>completedGroups.has(c?.dataset.graphNode))
      if(completedGroups.size===1 && groupIndex>=0)pulse('evn:aggregate',svg,paths[groupIndex].getAttribute('d'),true)
      signal++
    }
    priorDone=counts.done
    for(const [id,flow] of flows)if(!seen.has(id)&&!flow.back)remove(id)
    previous=next
    const total=Number(host.querySelector('[class*="_jobsDrawerCount"]')?.textContent.match(/\d+/)?.[0]||0)
    const alone=!!root&&next.get(root)?.state==='running'&&!counts.children&&!cards.some(c=>c.className.includes('_nodeWorkflow'))
    panel.classList.toggle('evn-solo',alone)
    const signature=JSON.stringify([counts,signal,total,cards.length,completedGroups.size])
    if(signature!==last){eye.refresh({...counts,signal});space.update(counts,total);last=signature}
  }
  function schedule(){if(active&&!frame)frame=requestAnimationFrame(sync)}
  const mo=new MutationObserver(records=>{
    if(records.some(r=>!eye.contains(r.target)&&!r.target.classList?.contains('evn-flow') && (r.type!=='characterData'||r.target.parentElement?.closest('[class*="_jobsDrawerCount"]'))))schedule()
  })
  let visible=false
  function visibility(){
    active=visible&&!document.hidden
    panel.classList.toggle('evn-paused',!active)
    mo.disconnect()
    if(active){mo.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-card-bar','data-running','d','data-graph-node']});schedule()}
  }
  const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;visibility()})
  io.observe(panel);document.addEventListener('visibilitychange',visibility);visibility()
  return ()=>{
    active=false;cancelAnimationFrame(frame);io.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',visibility)
    for(const id of flows.keys())remove(id)
    releaseFit();space.dispose();eye.remove();panel.classList.remove('evn-panel','evn-paused','evn-solo');canvas.classList.remove('evn-canvas')
    canvas.querySelectorAll('[data-evn-edge]').forEach(p=>delete p.dataset.evnEdge)
    canvas.querySelectorAll('[data-evn-violet]').forEach(c=>delete c.dataset.evnViolet)
  }
}
const evnListeners=new Set()
let evnWorking=false
function evnSessionState(id,running){
  evnWorking=!!id&&running===true
  for(const update of evnListeners)update(evnWorking)
}
function evaStandby(notice){
  const hero=makeEvaHero(),sky=hero.querySelector('.evn-sky')
  hero.querySelector('.evn-head').remove()
  sky.querySelector('.evn-dust').setAttribute('viewBox','0 0 480 740')
  sky.querySelectorAll('.evn-dust circle').forEach(dot=>dot.setAttribute('cy',Number(dot.getAttribute('cy'))*740/214))
  sky.querySelectorAll('.evn-feed,.evn-tag').forEach(n=>n.remove())
  sky.querySelector('.evn-scope path').setAttribute('d','M-140 0H-65')
  const english=notice.textContent.trim()==='No subagents'
  const greeting=document.createElement('div')
  greeting.className='evn-greeting'
  greeting.lang=english?'en':'zh'
  greeting.innerHTML='<strong></strong><span></span>'
  greeting.firstChild.textContent=standbyText(english)
  greeting.lastChild.textContent=english?'Take your time. We can start whenever you’re ready.':'慢慢来，等你准备好了，我们一起开始。'
  hero.append(greeting);notice.classList.add('evn-standby');notice.append(hero)
  let visible=false
  const stream=evnStream(notice)
  const update=working=>{
    notice.classList.toggle('evn-solo',working)
    greeting.setAttribute('aria-hidden',String(working))
    stream.update({running:working?1:0})
  }
  evnListeners.add(update);update(evnWorking)
  const pause=()=>{const paused=!visible||document.hidden;hero.classList.toggle('evn-rest',paused);notice.classList.toggle('evn-paused',paused)}
  const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;pause()})
  io.observe(notice);document.addEventListener('visibilitychange',pause);pause()
  return ()=>{evnListeners.delete(update);stream.dispose();io.disconnect();document.removeEventListener('visibilitychange',pause);hero.remove();notice.classList.remove('evn-standby','evn-paused','evn-solo')}
}
function installEvaNetwork() {
  const selector='[class*="_graphView"] > [role="group"]:is([aria-label="工作流图"],[aria-label="Workflow graph"])'
  const empty='[data-sidebar-surface="tasks"] > [data-kind="empty"][class*="_noticePage"]'
  const match=selector+','+empty+', [data-graph-controls]',mounted=new Map(),idle=new Map()
  function scan(){
    for(const [notice,dispose] of idle)if(!notice.isConnected||!notice.matches(empty)||!notice.querySelector('.evn-hero')){dispose();idle.delete(notice)}
    for(const notice of document.querySelectorAll(empty))if(!idle.has(notice)&&['暂无子代理','No subagents'].includes(notice.textContent.trim()))idle.set(notice,evaStandby(notice))
    for(const [canvas,dispose] of mounted)if(!canvas.isConnected||!canvas.matches(selector)){dispose();mounted.delete(canvas)}
    for(const canvas of document.querySelectorAll(selector))if(!mounted.has(canvas)&&canvas.querySelector('[data-graph-controls]'))mounted.set(canvas,evaNetwork(canvas))
  }
  const observer=new MutationObserver(records=>{
    if([...mounted.keys(),...idle.keys()].some(c=>!c.isConnected)||records.some(r=>idle.has(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(match)||n.querySelector(match)))))scan()
  })
  observer.observe(document.body,{subtree:true,childList:true});scan()
  return ()=>{observer.disconnect();for(const dispose of [...mounted.values(),...idle.values()])dispose();mounted.clear();idle.clear()}
}
