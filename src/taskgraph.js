// The animated layers own their DOM. React owns the tree and its controls.
function FairyTaskGraph({rows,active,open}) {
  const profile=useIdentity(), panel=React.useRef(null), eye=React.useRef(null), layers=React.useRef(null)
  const [folded,setFolded]=React.useState(new Set())
  const solo=rows.length<2
  // Match the original task view for inactive ordinary agents in a graph.
  const main=rows[0]
  const [expanded,setExpanded]=React.useState(new Set())
  const [preview,setPreview]=React.useState('')
  React.useEffect(()=>{
    if(solo)return
    const refresh=()=>{
      const flows=[...document.querySelectorAll('[data-chat-flow]')].filter(f=>f.getClientRects().length&&!f.closest('[inert],[aria-hidden=true],.fwt-graph'))
      const replies=flows.length===1?flows[0].querySelectorAll('[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"]) [class*="_markdown"]'):[]
      const last=replies[replies.length-1]
      setPreview(last?.getClientRects().length?last.textContent.trim().slice(0,160):'')
    }
    refresh();const timer=setInterval(refresh,1200)
    return ()=>clearInterval(timer)
  },[solo,active])
  React.useLayoutEffect(()=>{
    const root=panel.current, hero=makeEvaHero(), stream=evnStream(root)
    const greeting=document.createElement('div')
    greeting.className='evn-greeting'
    greeting.innerHTML='<strong></strong><span>慢慢来，等你准备好了，我们一起开始。</span>'
    hero.append(greeting)
    eye.current.append(hero)
    const caption=evnCompanion(hero,false)
    layers.current={hero,stream,caption,greeting}
    let visible=true
    const pause=()=>root.classList.toggle('evn-paused',!visible || document.hidden)
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause()})
    observer.observe(root)
    document.addEventListener('visibilitychange',pause)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',pause)
      stream.dispose();caption.dispose();hero.remove()
    }
  },[])
  React.useLayoutEffect(()=>{
    const {hero,stream,caption,greeting}=layers.current
    const count=status=>rows.filter(row=>row.status===status).length
    const running=count('running'), waiting=count('waiting'), errors=count('failed'), done=count('done')
    const children=running-Number(main?.status==='running')
    panel.current.classList.toggle('evn-solo',solo && !!running)
    if(solo && hero.classList.contains('evn-folded'))hero.querySelector('button').click()
    hero.querySelector('em').textContent=profile.name
    greeting.firstChild.textContent=standbyText(false)
    hero.refresh({running,children,waiting,errors,done,signal:done})
    if(hero.dataset.mode==='wait')hero.querySelector('[role=status]').textContent='待确认 '+waiting
    caption.graph(main?.id || active,main?.status || 'idle',children)
    stream.update({running,children})
  },[rows,active,profile,solo])

  const branches=new Map()
  for(const row of rows.slice(1)){
    if(!branches.has(row.parentId))branches.set(row.parentId,[])
    branches.get(row.parentId).push(row)
  }
  function toggle(id){
    setFolded(previous=>{
      const next=new Set(previous)
      if(!next.delete(id))next.add(id)
      return next
    })
  }
  const completed=new Set()
  for(const row of [...rows].reverse())if(row.status==='done'&&(branches.get(row.id)||[]).every(c=>completed.has(c.id)))completed.add(row.id)
  const agents=rows.slice(1),running=agents.filter(r=>r.status==='running').length
  const parallel=!solo&&(!!running||main.status==='running')
  const [tree,setTree]=React.useState(false)
  const grid=!!running&&!tree&&agents.every(r=>r.depth===1)
  const archive=grid&&completed.size>1
  const visibleAgents=archive?agents.filter(r=>!completed.has(r.id)):agents
  function group(parent,members,index){
    const openGroup=expanded.has(parent),first=members[0]
    const change=()=>setExpanded(old=>{const next=new Set(old);if(!next.delete(parent))next.add(parent);return next})
    return h('li',{key:'fold:'+parent,className:'fwt-node'},
      h('button',{className:'fwt-row fwt-group _nodeFold',type:'button','data-graph-node':'group:'+parent,'aria-expanded':openGroup,onClick:change},
        h('span',{className:'_kindBadge'},h('i',null,String(index+1).padStart(2,'0')),' ✓ '+members.length+' 已完成'),
        h('strong',{className:'_cardName'},first.title+(members.length>1?' …':'')),
        h('span',{'data-card-bar':'done'},'☷  '+(openGroup?'收起':'展开'),h('span',null,openGroup?'⌃':'⌄'))),
      openGroup&&h('ul',null,members.map((m,i)=>node(m,i+index))))
  }
  function node(row,index){
    const {id,title,status}=row, children=branches.get(id)||[], closed=folded.has(id)
    const finished=grid?[]:children.filter(c=>completed.has(c.id)),live=grid&&row===main?visibleAgents:children.filter(c=>!completed.has(c.id))
    const state=({running:'运行中',waiting:'待确认',done:'已完成',idle:'空闲',failed:'异常'})[status]
    const root=row===main,label=root?(grid?'主代理 · '+profile.name:'主代理'):grid?'子代理':'子代理 '+String(index+1).padStart(2,'0')
    const side=index%2, last=index===visibleAgents.length-1, single=last&&!side
    const edge=single?'M50 0 V42':index<2?'M100 0 C100 21 50 16 50 42':'M100 0 V72 Q100 91 93 91'
    const bar=({failed:'error',waiting:'idle'})[status]||status
    return h('li',{key:id,className:'fwt-node','data-state':status},
      grid&&!root?h('svg',{className:'fwt-branch',viewBox:'0 0 100 140',preserveAspectRatio:'none','aria-hidden':true},
        !side&&!single&&index+2<visibleAgents.length&&h('path',{className:'fwt-spine',d:'M100 0 V140'}),
        h('path',{className:'fwt-link',d:edge}),status==='running'&&h('path',{className:'evn-flow',pathLength:100,d:edge})):
      h('svg',{className:'fwt-stem',viewBox:'0 0 48 42','aria-hidden':true},h('path',{className:'fwt-link',d:grid?'M24 0 V42':root?'M1 0 Q1 24 24 41':'M24 0 V41'}),h('circle',{cx:24,cy:41,r:2})),
      h('div',{className:'fwt-row','data-graph-node':id,'data-depth':row.depth,'data-evn-violet':grid&&!root&&side?'':undefined,'aria-current':root||undefined},
        h('button',{type:'button',className:'fwt-card _cardTop','data-state':status,'data-id':id,title,onClick:()=>open(id)},
          h('span',{className:'_kindBadge'},grid&&!root&&h('i',null,String(index+1).padStart(2,'0')+' '),label),h('strong',{className:'_cardName'},title||label),
          root&&!grid&&h('span',{className:'_cardText'},preview||children[0]?.title),
          h('span',{'data-card-bar':bar},h('b',null,'•'),state)),
        live.length>0&&h('button',{type:'button',className:'fwt-toggle','aria-expanded':!closed,
          'aria-label':(closed?'展开':'折叠')+label+'的子代理',onClick:()=>toggle(id)},closed?'＋':'−')),
      children.length>0&&!closed&&h('ul',null,live.map(node),finished.length>0&&group(id,finished,live.length)))
  }
  return h('div',{ref:panel,className:'fwt-graph evn-panel'+(parallel?' fwt-parallel':'')+(grid?' fwt-grid':'')},
    h('div',{ref:eye,className:'fwt-eye'+(solo?' evn-standby':'')},!solo&&h('span',{className:'fwt-count',title:'运行中的子代理'},'›_ ',h('b',null,String(running).padStart(2,'0'))),
      running>0&&agents.every(r=>r.depth===1)&&h('button',{type:'button',className:'fwt-view','aria-label':tree?'切换到任务网络':'切换到树状图',onClick:()=>setTree(!tree)},h('svg',{width:18,height:18,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.4},h('path',{d:'M10 6v4M4 14v-4h12v4'}),...[ [7,2],[1,14],[13,14] ].map(([x,y])=>h('rect',{key:x,x,y,width:6,height:4,rx:1}))))),
    !solo&&h('div',{className:'evn-canvas fwt-canvas'},h('ul',{className:'fwt-tree','aria-label':'代理任务网络'},node(main,0))),
    parallel&&h('button',{type:'button',className:'evn-archive fwt-summary',disabled:!archive&&!tree,onClick:()=>setTree(!tree)},'子代理运行中 '+String(running).padStart(2,'0')+'　/　已完成 '+String(completed.size).padStart(2,'0')+(archive?'　⌄':tree?'　⌃':'')))
}
