// Fit the actual card bounds, excluding controls and the header/drawer. Preserve the
// native pan/zoom handlers by composing their relative transforms after a gesture.
function evnFitBox(w,h,bar,boxes){
  if(!boxes.length||w<40||h<bar+30)return null
  const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y))
  const width=Math.max(...boxes.map(b=>b.x+b.w))-x,height=Math.max(...boxes.map(b=>b.y+b.h))-y
  const free=h-bar, k=Math.min(1.27,(w-28)/width,(free-24)/height)
  if(!Number.isFinite(k)||k<=0)return null
  return {x:(w-width*k)/2-x*k,y:(free-height*k)/2-y*k,k}
}
function evnManual(n,origin,fit){
  const ratio=n.k/origin.k
  return {x:n.x+(fit.x-origin.x)*ratio,y:n.y+(fit.y-origin.y)*ratio,k:fit.k*ratio}
}
function evnMoved(p,n,w,h,time){
  return !!p && p.w===w && p.h===h && time<=p.until && (p.zoom ? n.k!==p.start.k : n.k===p.start.k && (n.x!==p.start.x||n.y!==p.start.y))
}
function evnArrange(inner,cards){
  const root=cards.find(c=>c.dataset.depth==='0'),kids=cards.filter(c=>c!==root)
  const flat=!!root&&kids.every(c=>c.dataset.depth==='1'&&!c.className.includes('_nodeWorkflow'))
  const set=(el,key,value)=>{if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value)}
  inner.classList.toggle('evn-flat',flat)
  const edges=[...inner.querySelectorAll('svg[class*="_edges"] > path')]
  if(!flat){for(const p of edges)if(p.style.d)p.style.removeProperty('d');return cards.map(c=>({x:parseFloat(c.style.left),y:parseFloat(c.style.top),w:c.offsetWidth,h:c.offsetHeight}))}
  const boxes=new Map()
  function place(c,x,y,w,h,i){
    for(const [key,v] of Object.entries({nx:x,ny:y,nw:w,nh:h}))set(c,'--'+key,v+'px')
    if(i)set(c,'--seq','"'+String(i).padStart(2,'0')+' "')
    boxes.set(c,{x,y,w,h})
  }
  place(root,63,0,311,108,0)
  const start=boxes.get(root);start.h=root.offsetHeight
  let top=start.h+42
  for(let i=0;i<kids.length;i+=2){
    const pair=kids.slice(i,i+2)
    pair.forEach((c,j)=>place(c,pair.length===1?119:j*238,top,199,78,i+j+1))
    for(const c of pair)boxes.get(c).h=c.offsetHeight
    top+=Math.max(...pair.map(c=>boxes.get(c).h))+24
  }
  evaLinkTargets(cards,edges).forEach((c,i)=>{
    const b=boxes.get(c),p=edges[i];if(!b||c===root)return
    const x=218.5,y=start.h,end=b.x+b.w/2,mid=b.y+b.h/2
    const d=end===x?`M ${x} ${y} V ${b.y}`:b.y===y+42?`M ${x} ${y} C ${x} ${y+20} ${end} ${y+16} ${end} ${b.y}`:`M ${x} ${y} V ${mid-18} Q ${x} ${mid} ${end<x?199:238} ${mid}`
    set(p,'d',`path("${d}")`)
  })
  return cards.map(c=>boxes.get(c))
}
function evnResponsive(canvas){
  const inner=canvas.querySelector('[class*="_canvasInner"]'),controls=canvas.querySelector('[data-graph-controls]')
  if(!inner||!controls)return ()=>{}
  const level=controls.querySelector('[class*="_controlZoomLevel"]')
  let origin,anchor,current,drag,root,pending,queued=0
  const read=()=>{const m=new DOMMatrixReadOnly(inner.style.transform||undefined);return {x:m.e,y:m.f,k:m.a||1}}
  const fitButton=controls.querySelector('button:last-child')
  const caption=fitButton?.title
  if(fitButton)fitButton.title='自适应 · 双击画布也可恢复'
  function render(){
    queued=0
    if(canvas.parentElement?.classList.contains('evn-paused'))return
    const cards=Array.from(inner.querySelectorAll('[data-graph-node]'))
    const id=cards.find(c=>c.dataset.depth==='0')?.dataset.graphNode
    if(root!==id){origin=null;pending=null;root=id}
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const boxes=evnArrange(inner,cards)
    const bar=0
    const fit=evnFitBox(w,h,bar,boxes)
    if(!fit){canvas.removeAttribute('data-evn-fit');return}
    const native=read()
    if(evnMoved(pending,native,w,h,performance.now())){origin=pending.start;anchor=pending.anchor;pending=null}
    current=origin?evnManual(native,origin,anchor):fit
    if(!origin)current.y=Math.min(current.y,26-Math.min(...boxes.map(b=>b.y))*current.k)
    const {k,x,y}=current
    const stem=canvas.querySelector('.evn-stem'),box=boxes[cards.findIndex(c=>c.dataset.depth==='0')]
    if(stem&&box){const cx=x+(box.x+box.w/2)*k,cy=y+box.y*k,d=`M ${w/2} 0 Q ${w/2} ${cy/2} ${cx} ${cy}`;if(stem.querySelector('path').getAttribute('d')!==d){stem.querySelector('path').setAttribute('d',d);stem.querySelector('circle').setAttribute('cx',cx);stem.querySelector('circle').setAttribute('cy',cy)}}
    canvas.style.setProperty('--evn-view',`translate(${x}px,${y}px) scale(${k})`)
    canvas.dataset.evnFit=origin?'manual':'auto'
    if(level&&level.dataset.evnScale!==Math.round(k*100)+'%')level.dataset.evnScale=Math.round(k*100)+'%'
  }
  const schedule=()=>{if(!queued)queued=requestAnimationFrame(render)}
  function manual(e){
    if(origin||!current||e?.deltaY===0)return
    const zoom=e?.type!=='pointermove',now=performance.now()
    if(!pending||pending.until<now||pending.zoom!==zoom)pending={start:read(),anchor:current,w:canvas.clientWidth,h:canvas.clientHeight,zoom}
    pending.until=now+140
  }
  function auto(){pending=null;origin=null;schedule()}
  function down(e){if(e.button===0&&!e.target.closest('[data-graph-node],[data-graph-controls]'))drag=[e.clientX,e.clientY]}
  function move(e){if(drag&&e.buttons===1&&Math.abs(e.clientX-drag[0])+Math.abs(e.clientY-drag[1])>4)manual(e)}
  function up(){drag=null}
  function click(e){const b=e.target.closest('button');if(!b)return;if(b===fitButton)auto();else if(['+','−','-'].includes(b.textContent.trim()))manual()}
  function double(e){if(!e.target.closest('[data-graph-node],[data-graph-controls]'))auto()}
  const handlers=[[canvas,'wheel',manual],[controls,'click',click],[canvas,'dblclick',double],[canvas,'pointerdown',down],[window,'pointermove',move],[window,'pointerup',up],[window,'pointercancel',up]]
  for(const [target,name,fn] of handlers)target.addEventListener(name,fn,{capture:true,passive:true})
  const resize=new ResizeObserver(schedule);[canvas,controls,inner].forEach(n=>resize.observe(n))
  const observer=new MutationObserver(records=>{if(records.some(r=>r.attributeName!=='style'||r.target.localName!=='path'))schedule()})
  observer.observe(inner,{attributes:true,attributeFilter:['style','data-graph-node','d','data-card-bar'],subtree:true,childList:true,characterData:true})
  observer.observe(canvas.parentElement,{attributes:true,attributeFilter:['class']})
  schedule()
  return ()=>{
    resize.disconnect();observer.disconnect();cancelAnimationFrame(queued)
    for(const [target,name,fn] of handlers)target.removeEventListener(name,fn,true)
    if(fitButton)fitButton.title=caption
    canvas.style.removeProperty('--evn-view');delete canvas.dataset.evnFit
    if(level)delete level.dataset.evnScale
    inner.classList.remove('evn-flat');inner.querySelectorAll('svg[class*="_edges"] > path').forEach(p=>p.style.removeProperty('d'))
    inner.querySelectorAll('[data-graph-node]').forEach(c=>['--nx','--ny','--nh','--nw','--seq'].forEach(k=>c.style.removeProperty(k)))
  }
}
