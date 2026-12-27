// Count only this conversation and its descendants, including when Tasks is unmounted.
function evaWorkerCount(active,main,rows,statuses){
  if(!active)return 0
  let count=Number(main)
  for(const id in rows){
    const s=rows[id]
    if(s.origin!=='subagent')continue
    const state=statuses.get(s.id)
    if(!(state?.running??s.running)||state?.pendingInteraction)continue
    let parent=s.parentId
    if(parent!==active){
      const seen=new Set([s.id])
      while(parent&&parent!==active&&!seen.has(parent)&&rows[parent]?.origin==='subagent'){
        seen.add(parent);parent=rows[parent].parentId
      }
    }
    if(parent===active)count++
  }
  return count
}
let evaWorkers=0, evaRefreshField=null
function evaSetWorkers(n){evaWorkers=n;evaRefreshField?.()}
function evaFusion(){
  const root=document.documentElement
  root.classList.add('eva-fusion')
  const canvas=document.createElement('canvas'), motion=matchMedia('(prefers-reduced-motion: reduce)')
  canvas.width=canvas.height=0
  canvas.className='evf-stars';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas)
  const ctx=canvas.getContext('2d'), atlas=document.createElement('canvas')
  const words=['[01] READ','await map()','run.task','state.next','[02] RUN','event.emit','[ok] true','flow / 03','return 1','> sync()','scope.id','node[4]','dispatch','log.next','0x4D 2F','task.queue','[05] ACK','> verify','async {}','agent.map','result.ok']
  atlas.width=atlas.height=0
  function prepareGlyphs(){
    if(atlas.width)return
    atlas.width=144;atlas.height=words.length*26
    const ink=atlas.getContext('2d');ink.font='16px Menlo, monospace';ink.fillStyle='#8ad4ff'
    words.forEach((word,i)=>ink.fillText(word,1,i*26+18))
  }
  function freeField(){
    if(canvas.width)canvas.width=canvas.height=0
    if(atlas.width)atlas.width=atlas.height=0
  }
  let timer=0,layout=0,prev=0,clock=0,bar,panel,header,badge,w,h,mid,live=false,disposed=false
  const resize=new ResizeObserver(schedule)
  function schedule(){if(!disposed&&!layout&&!document.hidden)layout=requestAnimationFrame(sync)}
  function visibility(){
    if(document.hidden){cancelAnimationFrame(layout);sync()}
    else schedule()
  }
  function sync(){
    layout=0
    clearTimeout(timer);live=false
    if(!evaWorkers||document.hidden){
      observer.disconnect();resize.disconnect();bar=header=panel=null
      badge?.remove();root.classList.remove('evf-working')
      if(document.hidden||motion.matches)freeField()
      else if(canvas.width)timer=setTimeout(freeField,1050)
      return
    }
    observer.observe(document.body,{childList:true,subtree:true})
    const next=document.querySelector('.evt-bar'),head=document.querySelector('header > [data-conversation-header-leading]')?.parentElement
    const visible=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.right>0&&r.left<innerWidth&&e.checkVisibility?.()!==false}
    const tasks=[...document.querySelectorAll('.fwt-graph')].find(visible) || [...document.querySelectorAll('[data-sidebar-surface="tasks"]')].find(visible)
    if(bar!==next||panel!==tasks||header!==head){
      resize.disconnect();bar=next;panel=tasks;header=head
      for(const el of [bar,panel,header])if(el)resize.observe(el)
    }
    const rect=(header||bar)?.getBoundingClientRect(),edge=tasks?.getBoundingClientRect()
    const open=edge&&edge.left>100&&edge.left<innerWidth-90
    const working=!!(evaWorkers&&rect?.width>0&&rect.right>0)
    const show=working&&!open&&bar&&rect.width>405
    if(show){
      if(!badge){badge=document.createElement('span');badge.className='evf-live';badge.setAttribute('role','status')}
      const label=evaWorkers>1?'并行中 '+evaWorkers:'执行中'
      if(badge.textContent!==label)badge.textContent=label
      if(bar.parentNode!==badge.parentNode)bar.after(badge)
    }else if(badge?.isConnected)badge.remove()
    root.classList.toggle('evf-working',working)
    if(!working||!ctx||!innerHeight)return freeField()
    const anchor=open?edge.left:Math.min(innerWidth,rect?.right||innerWidth)-Math.min(115,(rect?.width||0)*.14)
    const left=Math.max(0,Math.round(anchor-Math.min(202,(rect?.width||0)*.32)))
    mid=anchor-left;w=Math.max(1,Math.min(innerWidth-left,Math.round(mid+Math.max(330,edge?.width||0))));h=innerHeight
    const scale=Math.min(1.25,devicePixelRatio||1,Math.sqrt(900000/(w*h)),4096/w,4096/h)
    canvas.style.left=left+'px';canvas.style.width=w+'px';canvas.style.height=h+'px'
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx?.setTransform(scale,0,0,scale,0,0)
    }
    prepareGlyphs();live=true;prev=performance.now();paint()
  }
  const ease=(x,y)=>Math.max(0,Math.min(1,x/Math.max(80,mid*.9),y/135,(h-y)/100))
  function paint(){
    if(!live||document.hidden)return
    const now=performance.now();clock+=Math.min(now-prev,120)/1000;prev=now
    ctx.clearRect(0,0,w,h)
    ctx.lineWidth=.7;ctx.strokeStyle='#75cfff';ctx.fillStyle='#94eaff'
    for(let j=0;j<23;j++){
      const lane=(j-11)/11,offset=mid+lane*mid*.7+20
      ctx.globalAlpha=.035;ctx.beginPath();ctx.moveTo(offset,0);ctx.bezierCurveTo(offset+104+lane*34,h*.3,offset-105,h*.65,offset+16,h);ctx.stroke()
      const t=(clock*(.027+.006*(j%4))+j*.618)%1,x=offset+Math.sin(t*6.28)*42,y=h*t
      ctx.globalAlpha=ease(x,y)*.58;ctx.beginPath();ctx.arc(x,y,1.25,0,6.29);ctx.fill()
    }
    for(let j=0;j<Math.ceil(w/43);j++){
      const step=j%2?19:23,n=Math.ceil(h/step)+1
      for(let i=0;i<n;i++){
        const y=(i*step+clock*(8+j%4*3)+j*79)%(n*step),x=10+j*43+Math.sin(6*y/h+j*.24)*Math.min(56,mid*.35)
        const alpha=ease(x,y)*(.045+.135*((i*17+j*11)%23)/22)*(j%2?1:.64)
        if(!alpha)continue
        ctx.globalAlpha=alpha;ctx.drawImage(atlas,0,((i*13+j*5)%words.length)*26,144,26,x,y,j%2?72:61,13)
      }
    }
    ctx.globalAlpha=1
    if(!motion.matches)timer=setTimeout(paint,55)
  }
  const seats='.evt-bar,.fwt-graph,[data-sidebar-surface="tasks"],[data-conversation-header-leading]'
  const observer=new MutationObserver(records=>{
    if(layout)return
    if((panel&&!panel.isConnected)||(bar&&!bar.isConnected)||(header&&!header.isConnected))return schedule()
    for(const record of records)for(const n of record.addedNodes){
      if(n.nodeType===1&&(n.matches(seats)||(n.firstElementChild&&n.querySelector(seats))))return schedule()
    }
  })
  evaRefreshField=schedule;window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',schedule);sync()
  let release
  try{release=evaRecords()}catch(err){console.warn('Fairy Workspace records',err)}
  return ()=>{
    disposed=true;live=false;evaRefreshField=null;observer.disconnect();resize.disconnect();clearTimeout(timer);cancelAnimationFrame(layout)
    window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',schedule);freeField()
    badge?.remove();canvas.remove();root.classList.remove('eva-fusion','evf-working');release?.()
  }
}
