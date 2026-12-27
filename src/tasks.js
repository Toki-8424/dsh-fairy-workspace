// The active conversation owns the data. Hidden sidebar tabs do not render graphs.
const fairyTaskKind='fairy-workspace-tasks'
const fairyTaskListeners=new Set()
let fairyTaskSnapshot=null, fairySidebar=null
function publishFairyTasks(state){
  fairyTaskSnapshot=state
  for(const fn of fairyTaskListeners)fn()
}
function subscribeFairyTasks(fn){fairyTaskListeners.add(fn);return ()=>fairyTaskListeners.delete(fn)}
function FairyTaskContent(){
  const state=React.useSyncExternalStore(subscribeFairyTasks,()=>fairyTaskSnapshot)
  const rows=React.useMemo(()=>state?.active?fairyTaskRows(state.active,state.byId,state.statuses):[],[state])
  if(!rows.length)return h('div',{className:'fwt-empty'},'打开对话后，在这里查看任务进度')
  const open=id=>{
    const target=id===state.active?id:state.sessionApi?.subagentAddress?.(id)??id
    state.nav.openSession(target)
  }
  // Historical sessions stay in DSH. Only active collaboration opens the graph.
  const collaborating=rows.some(row=>row.depth>0&&(row.status==='running'||row.status==='waiting'))
  return h('div',{className:'fwt-body'},h(FairyTaskGraph,{key:state.active,rows:collaborating?rows:rows.slice(0,1),active:state.active,open}))
}
function FairyTaskTab({useTabInfo}){
  const {tab}=useTabInfo()
  return tab.visible===false?null:h(FairyTaskContent)
}
function installFairyTasks(ctx){
  if(!ctx.inject)return
  ctx.inject(['sidebarRightTabs','sidebarRight'],scope=>{
    const tabs=scope.get('sidebarRightTabs'),side=scope.get('sidebarRight')
    if(!tabs?.register||!side?.openTab)return
    scope.effect(()=>{
      const unregister=tabs.register({id:fairyTaskKind,kind:fairyTaskKind,title:()=>'Fairy · 任务管理',priority:'extension',keepMounted:false})
      const leave=ctx.slots.inject('sidebar.right.pane.tab',()=>{
        ctx.slots.register({name:'sidebar.right.pane.tab',key:fairyTaskKind},FairyTaskTab)
        fairySidebar=side
      })
      return ()=>{if(fairySidebar===side)fairySidebar=null;if(typeof leave==='function')leave();unregister?.()}
    })
  })
}
function FairyTaskButton({active,byId,statuses,nav,sessionApi}){
  const [drawer,setDrawer]=useState(false)
  const trigger=useRef(null)
  useLayoutEffect(()=>{publishFairyTasks({active,byId,statuses,nav,sessionApi})},[active,byId,statuses,nav,sessionApi])
  useLayoutEffect(()=>()=>publishFairyTasks(null),[])
  const close=()=>{setDrawer(false);trigger.current?.focus({preventScroll:true})}
  function show(event){
    if(drawer)return close()
    if(fairySidebar && !event.shiftKey){
      try{
        if(!fairySidebar.mounted || fairySidebar.mounted.getSnapshot()){
          fairySidebar.openTab(fairyTaskKind);return
        }
      }catch{}
    }
    setDrawer(true)
  }
  return h(React.Fragment,null,h('button',{type:'button',className:'fwt-trigger',ref:trigger,title:'打开 Fairy 任务管理 · Shift 点击使用浮窗','aria-label':'Fairy 任务管理',onClick:show},
    h('svg',{viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true},h('path',{d:'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17'})),h('span',null,'任务管理')),
    drawer&&createPortal(h('section',{className:'fwt-drawer',role:'dialog','aria-label':'Fairy 任务管理',onKeyDown:e=>{if(e.key==='Escape'){e.stopPropagation();close()}}},
      h('div',{className:'fwt-head'},'Fairy · 任务管理',h('button',{type:'button',autoFocus:true,'aria-label':'关闭任务管理',onClick:close},'×')),h(FairyTaskContent)),document.body))
}
