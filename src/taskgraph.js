// The animated layers own their DOM. React owns the tree and its controls.
function FairyTaskGraph({rows,active,open}) {
  const profile=useIdentity(), panel=React.useRef(null), eye=React.useRef(null), layers=React.useRef(null)
  const [folded,setFolded]=React.useState(new Set())
  const main=rows[0], solo=rows.length<2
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
  function node(row,index){
    const {id,title,status}=row, children=branches.get(id), closed=folded.has(id)
    const state=({running:'运行中',waiting:'待确认',done:'已完成',idle:'空闲',failed:'异常'})[status] || '空闲'
    const label=row===main?'主代理':'子代理 '+String(index+1).padStart(2,'0')
    return h('li',{key:id,className:'fwt-node','data-state':status},
      row!==main && h('svg',{className:'fwt-wire','aria-hidden':true,width:20,height:42},
        h('path',{className:'fwt-link',d:'M1 0V22Q1 33 12 33H20'}),
        status==='running' && h('path',{className:'fwt-flow',pathLength:100,d:'M1 0V22Q1 33 12 33H20'})),
      h('div',{className:'fwt-row'},
        h('button',{type:'button',className:'fwt-card','data-state':status,'data-id':id,title,onClick:()=>open(id)},
          h('span',{className:'fwt-meta'},label,h('span',null,state)),
          h('strong',null,title || label)),
        children && h('button',{type:'button',className:'fwt-toggle','aria-expanded':!closed,
          'aria-label':(closed?'展开':'折叠')+(title || label)+'的子代理',onClick:()=>toggle(id)},
          h('span',{'aria-hidden':true},closed?'＋':'−'),children.length)),
      children && !closed && h('ul',null,children.map(node)))
  }
  return h('div',{ref:panel,className:'fwt-graph evn-panel'},
    h('div',{ref:eye,className:'fwt-eye'+(solo?' evn-standby':'')}),
    !solo && h('ul',{key:main.id,className:'fwt-tree','aria-label':'代理任务网络'},node(main,0)))
}
