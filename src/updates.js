const updateKey='fairy-workspace.updates', releasePage='https://github.com/Toki-8424/dsh-fairy-workspace/releases/'
const updateListeners=new Set()
let updateState={auto:true}, updater
function subscribeUpdates(fn){updateListeners.add(fn);return ()=>updateListeners.delete(fn)}
function startUpdates(ctx){
  let timer,disposed=false,stopProgress
  function publish(patch){
    if(disposed)return
    updateState={...updateState,...patch}
    for(const notify of updateListeners)notify()
  }
  function schedule(delay){
    clearTimeout(timer)
    if(!disposed&&updateState.auto)timer=setTimeout(()=>check(false),delay)
  }
  async function check(manual){
    if(disposed||updateState.busy||updateState.done)return
    clearTimeout(timer)
    publish({busy:true,message:'正在检查更新…'})
    try{
      const response=await fetch('/fairy-workspace/release'+(manual?'?manual=1':''),{cache:'no-store',signal:AbortSignal.timeout(20000)})
      const info=await response.json()
      if(!response.ok||info.current!==FAIRY_VERSION||typeof info.available!=='boolean')throw Error()
      publish({busy:false,info,message:info.available?'':'已是最新版本'})
      if(!disposed)try{localStorage.setItem(updateKey+'.checked',JSON.stringify({time:Date.now(),info}))}catch{}
      schedule(86400000)
    }catch{
      publish({busy:false,message:'检查失败，请确认网络连接后重试。'})
      schedule(3600000)
    }
  }
  function watchProgress(digest){
    const controller=new AbortController()
    const {signal}=controller
    let next=setTimeout(poll,500)
    async function poll(){
      try{
        const response=await fetch('/fairy-workspace/release-progress',{cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])})
        if(!response.ok)return
        const p=await response.json()
        if(signal.aborted||p.digest!==digest||!Number.isSafeInteger(p.total)||p.total<=0||!Number.isSafeInteger(p.received)||p.received<0||p.received>p.total)return
        const retry=p.attempt>1&&p.attempt<=4?'第 '+(p.attempt-1)+'/3 次重试 · ':''
        const percent=Math.floor(100*p.received/p.total)
        const message=retry+(percent===100?'下载 100%，正在校验…':'正在下载 '+percent+'%')
        if(message!==updateState.message)publish({message})
      }catch{}finally{
        if(!signal.aborted)next=setTimeout(poll,500)
      }
    }
    return ()=>{clearTimeout(next);controller.abort()}
  }
  async function install(info){
    if(disposed||updateState.busy||updateState.done||!info?.available||info!==updateState.info)return
    let installing=false
    publish({busy:true,message:'正在下载 0%'})
    try{
      const manager=ctx.remote?.pluginManager
      if(!manager?.installBundle){publish({message:'请从 GitHub 下载并手动安装。'});return}
      const {version,digest}=info
      stopProgress=watchProgress(digest)
      const response=await fetch('/fairy-workspace/release-download',{method:'POST',headers:{'content-type':'application/json','x-fairy-action':'download'},body:JSON.stringify({version,digest}),signal:AbortSignal.timeout(240000)})
      const result=await response.json()
      stopProgress()
      if(!response.ok)throw Error(result?.error||'download')
      if(result.version!==version||result.digest!==digest||typeof result.path!=='string'||!result.path.replaceAll('\\','/').endsWith('/'+digest+'/dsh-fairy-workspace-'+version+'.tgz'))throw Error('checksum')
      if(disposed)return
      installing=true
      publish({message:'校验通过，DSH 正在安装…'})
      const requestId=crypto.randomUUID()
      let reply=await manager.installBundle('file:'+result.path,{enabled:true,requestId})
      if(!reply?.ok&&manager.waitForInstall)reply=await manager.waitForInstall(requestId)
      const value=reply?.ok&&reply.value
      if(!value||value.error||value.bundle!==PKG||value.version!==version||!['applied','restart-required'].includes(value.application))throw Error()
      publish({done:true,message:value.application==='applied'?'已更新到 v'+version:'安装完成，保存工作后请重启 DSH。'})
      clearTimeout(timer)
    }catch(err){
      const errors={
        timeout:'下载超时，请检查网络或系统代理后重试。',
        network:'网络连接失败，请检查网络或系统代理后重试。',
        checksum:'安装包校验失败，请重新检查更新。',
        storage:'无法保存安装包，请检查磁盘空间和写入权限。',
        changed:'发布版本已变化，请重新检查更新。',
        download:'下载失败，请稍后重试或从 GitHub 下载。'
      }
      const code=err?.name==='TimeoutError'?'timeout':err?.name==='TypeError'?'network':err?.message
      publish({message:installing?'无法确认安装成功，请到 DSH 插件页核对版本。':'未安装。'+(Object.hasOwn(errors,code)?errors[code]:errors.download)})
    }finally{stopProgress?.();stopProgress=null;publish({busy:false});if(!updateState.done)schedule(86400000)}
  }
  function toggle(auto){
    try{localStorage.setItem(updateKey,auto?'on':'off')}catch{}
    publish({auto});schedule(0)
  }
  updater={check,install,toggle}
  let auto=true,cache
  try{auto=localStorage.getItem(updateKey)!=='off';cache=JSON.parse(localStorage.getItem(updateKey+'.checked'))}catch{}
  const age=Date.now()-cache?.time
  const fresh=cache?.info?.current===FAIRY_VERSION&&age>=0&&age<86400000
  publish({auto,busy:false,done:false,info:fresh?cache.info:null,message:''})
  schedule(fresh?86400000-age:0)
  return ()=>{disposed=true;clearTimeout(timer);stopProgress?.()}
}
function UpdateEntry({settings=false}){
  const state=React.useSyncExternalStore(subscribeUpdates,()=>updateState)
  const {info,auto,message,busy,done}=state
  const [open,setOpen]=useState(false), dialog=useRef(null)
  useLayoutEffect(()=>{if(open)dialog.current?.showModal()},[open])
  const available=info?.available&&!done
  const button=(label,onClick,disabled=false,className='')=>h('button',{type:'button',className,disabled,onClick:e=>{e.stopPropagation();onClick()}},label)
  const entry=settings?h('div',{className:'fw-check'},h('strong',null,'Fairy v'+FAIRY_VERSION),
    h('label',null,h('input',{type:'checkbox',checked:auto,onChange:e=>updater.toggle(e.target.checked)}),' 每天检查 GitHub 更新'),
    button('检查更新',()=>updater.check(true),busy||done),available&&button('查看 v'+info.version,()=>setOpen(true)),
    message&&h('span',{role:'status'},message),message&&!busy&&!done&&h('a',{href:releasePage+'latest',target:'_blank',rel:'noopener noreferrer'},'GitHub 发行页 ↗')):available&&button('↑ 可更新',()=>setOpen(true),false,'fw-update')
  if(!open)return entry||null
  const notes=String(info?.notes||'').split(/\n## 安装或升级/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|^#+ /gm,'').trim()
  const modal=h('dialog',{ref:dialog,className:'fw-release','aria-label':'Fairy 更新',onClose:()=>setOpen(false)},
    h('small',null,'FAIRY  /  v'+FAIRY_VERSION),h('h2',null,done?'更新状态':available?'发现新版本 v'+info.version:'检查更新'),
    available&&h('div',{className:'fw-notes'},notes||'请查看 GitHub 发行说明。'),
    available&&h('p',null,'确认后下载并校验安装包，更新当前配置的所有会话。个人设置保留，请先保存工作。'),
    message&&h('p',{role:'status'},message),
    h('footer',null,h('a',{href:releasePage+'latest',target:'_blank',rel:'noopener noreferrer'},'GitHub 发行页 ↗'),
      button(available&&!busy?'稍后':'关闭',()=>{dialog.current.close();setOpen(false)}),available&&button('立即更新',()=>updater.install(info),busy,'fw-install')))
  return h(React.Fragment,null,entry,createPortal?createPortal(modal,document.body):modal)
}
