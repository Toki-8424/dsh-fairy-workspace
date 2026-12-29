function runningPhrase(previous,seconds){
  const {name,owner,companion,companionStyle}=identity
  const basic=name+' 正在思考中'
  if(!companion||seconds<15)return basic
  const hi=owner?owner+'，':''
  const simple=[basic,name+' 正在处理中',name+' 正在处理你的请求']
  const gentle=[hi+'我在呢。',hi+'交给我吧。',hi+'你可以先忙自己的事。']
  if(seconds>=60)gentle.push(hi+'歇歇眼睛吧，我还在。',hi+'喝口水，伸个懒腰吧。')
  const playful=[hi+'让我转转脑筋。',name+' 的小齿轮转起来了。',hi+'给小脑袋一点时间。']
  const choices=({simple,gentle,playful,mixed:[...simple,...gentle,...playful]})[companionStyle].filter(t=>t!==previous)
  return choices[Math.floor(Math.random()*choices.length)]
}

function installRunningEye(){
  const selector='[data-chat-running]', rows=new Map()
  let serial=0
  function detach(row){
    const state=rows.get(row)
    if(state){rows.delete(row);state.observer.disconnect();state.badge.remove()}
  }
  function attach(row){
    if(rows.has(row)||!row.isConnected)return
    const badge=document.createElement('span'),eye=document.createElement('span')
    const label=document.createElement('span'),time=document.createElement('span')
    badge.className='fw-running';badge.setAttribute('aria-hidden','true')
    eye.className='fw-running-eye';label.className='fw-running-label';time.className='fw-running-time'
    const uid='fw-run-'+(++serial)+'-'
    eye.innerHTML=FAIRY_EYE_SVG.replace(/id="([^"]+)"/g,'id="'+uid+'$1"').replace(/url\(#/g,'url(#'+uid)
    badge.append(eye,label,time)
    let bucket=-1
    function refresh(reset=false){
      // Read the primary shimmer copy only. Keep the native live region and clock intact.
      const shimmer=row.querySelector('[data-shimmer]'),content=shimmer?.parentElement
      const text=shimmer?.firstElementChild?.textContent||''
      const match=/^深度求索中(?:，用时 ((?:(\d+)小时)?(?:(\d+)分)?(\d+)秒) ···)?$/.exec(text)
      if(row.hasAttribute('data-holding')||!match||content.parentElement!==row||!shimmer.previousElementSibling){
        badge.remove();bucket=-1;return
      }
      const seconds=3600*Number(match[2]||0)+60*Number(match[3]||0)+Number(match[4]||0)
      const next=Math.floor(seconds/15)
      if(reset||next!==bucket){
        bucket=next
        label.textContent=runningPhrase(label.textContent,seconds)
        label.title=label.textContent
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)label.animate([{opacity:.75},{opacity:1}],{duration:280})
      }
      const duration=match[1]||''
      if(time.textContent!==duration)time.textContent=duration
      if(badge.parentElement!==content)content.append(badge)
    }
    const observer=new MutationObserver(()=>refresh())
    rows.set(row,{observer,badge,refresh})
    observer.observe(row,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-holding','data-shimmer']})
    refresh()
  }
  function scan(node){
    if(node.nodeType!==1)return
    if(node.matches(selector))attach(node)
    else if(node.childElementCount)node.querySelectorAll(selector).forEach(attach)
  }
  const watch=new MutationObserver(records=>{
    for(const row of rows.keys())if(!row.isConnected)detach(row)
    for(const record of records)record.addedNodes.forEach(scan)
  })
  const update=()=>rows.forEach(state=>state.refresh(true))
  profileListeners.add(update)
  watch.observe(document.body,{childList:true,subtree:true})
  document.querySelectorAll(selector).forEach(attach)
  return ()=>{watch.disconnect();profileListeners.delete(update);for(const row of rows.keys())detach(row)}
}
