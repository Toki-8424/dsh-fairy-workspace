"""Pass a node_modules folder containing React 18 and React DOM 18."""
from pathlib import Path
import sys,subprocess,tempfile,os,shutil
root=Path(__file__).resolve().parents[1]
modules=Path(sys.argv[1]).resolve()
chrome=os.environ.get('CHROME') or shutil.which('chromium') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
html='''<!doctype html><html><meta charset=utf-8><body><div id="test"></div><output></output><script>
const out=document.querySelector('output');window.onerror=(m,s,l)=>out.textContent=m+' @'+l;window.__ModuleLoader__={load(m){window.plugin=m.factory(k=>k==='react'?React:ReactDOM)}};window.fetch=async()=>new Response('{}');
</script>'''+''.join('<script src="'+file.as_uri()+'"></script>' for file in [modules/'react/umd/react.production.min.js',modules/'react-dom/umd/react-dom.production.min.js',root/'client.js'])+'''<script>
const h=React.createElement,q=s=>document.querySelector(s),wait=()=>new Promise(done=>setTimeout(done,80)),check=(ok,msg)=>{if(!ok)throw Error(msg)};
async function test(){
 const clean=[],slots={},source=value=>{
   const listeners=new Set();return {getSnapshot:()=>value,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},set(next){value=next;listeners.forEach(fn=>fn())}}
 };
 const live=source(new Map([['a',{running:true}],['b',{pendingInteraction:{kind:'approval'}}]]));
 const services={workspaces:{list:source({items:[{workspaceId:'x',title:'网站',sessionIds:['a']},{workspaceId:'y',title:'笔记',sessionIds:['b']}],archivedSessionIds:[]})},
   sessions:{list:source({byId:{a:{id:'a',title:'审核',retainedBy:{mainView:1}},b:{id:'b',title:'整理'}}})},'uiSession.sessionStatus':live,uiWorkspace:{}};
 localStorage.setItem('eva.openSessions.v1',JSON.stringify(['a','b']));
 document.body.insertAdjacentHTML('afterbegin','<header><div data-conversation-header-leading></div></header><aside data-sidebar-scrollport></aside>');
  let opened,kind,pane;
  const native=!!services['uiSession:sessionStatus'];
  services.sessions.subagentAddress=id=>({child:id});services.uiWorkspace.openSession=t=>opened=t;
  const ctx={get:k=>services[k],effect(fn){clean.push(fn())},slots:{inject(k,f){f()},register(spec,C){slots[spec.id??spec.key]=C}}};
  if(native){
    ctx.inject=(keys,f)=>f(ctx);
    services.sidebarRightTabs={register(def){kind=def.kind;return ()=>kind=null}};
    pane=ReactDOM.createRoot(document.body.appendChild(document.createElement('div')));
    services.sidebarRight={openTab(k){check(k===kind,'kind');pane.render(h(slots[k],{useTabInfo:()=>({tab:{visible:true}})}))}};
  }
  const current='''+repr(__import__('json').loads((root/'package.json').read_text())['version'])+''',version='9.1.2',digest='f'.repeat(64),path='/test/'+digest+'/dsh-fairy-workspace-'+version+'.tgz';
  let downloads=0,installs=0,checks=0,offline=false;
  window.fetch=async(url,opt)=>{
    if(url.endsWith('release-download')){downloads++;check(JSON.parse(opt.body).digest===digest&&opt.headers['x-fairy-action']==='download','download');return Response.json({version,digest,path})}
    if(url.includes('/release')){checks++;if(offline)throw Error();return Response.json({current,available:native||checks>1,version,digest,notes:'Test <img>'})}
    return Response.json({});
  };
  ctx.remote={pluginManager:{async installBundle(spec,opt){check(spec==='file:'+path&&opt.enabled&&opt.requestId,'install');installs++;return {ok:true,value:{application:native?'applied':'failed',bundle:'dsh-fairy-workspace',version}}}}};
  plugin.apply(ctx);
 const view=ReactDOM.createRoot(q('#test'));view.render(h('div',null,h(slots['fairy-workspace-tabs']),h(slots['fairy-workspace-skin']),h(slots['fairy-workspace-brandname']),h(slots['fairy-workspace-settings'],{})));await wait();
 check(document.querySelectorAll('.evt-group').length===2 && q('.evt-tab[data-state=waiting]') && q('.evt-tab[data-state=running]'),'workspace bridge');
  q('.fwt-trigger').click();await wait();
  check(q('.fwt-eye .evn-eye')&&q('.fwt-graph .evn-companion')&&Boolean(q('.fwt-drawer'))!==native,'solo graph');
  const sessions=services.sessions.list, original=sessions.getSnapshot().byId;
  sessions.set({byId:{...original,c:{id:'c',origin:'subagent',parentId:'a',title:'检查布局'}}});
  live.set(new Map([['a',{running:true}],['c',{running:true}]]));await wait();
  check(q('.fwt-link')&&q('.fwt-card[data-id=c][data-state=running]'),'child');
  check(q('.fwt-grid .fwt-branch')&&q('.fwt-summary').textContent.includes('运行中 01'),'parallel');
  q('.fwt-view').click();await wait();check(!q('.fwt-grid')&&q('.fwt-view'),'tree');
  q('.fwt-view').click();await wait();check(q('.fwt-grid'),'network');
  q('.fwt-card[data-id=c]').click();check(opened.child==='c','navigation');
  q('.fwt-toggle').click();await wait();check(!q('.fwt-card[data-id=c]'),'fold');
  q('.fwt-toggle').click();live.set(new Map([['c',{completionFailed:true}]]));await wait();
  check(q('.fwt-eye.evn-standby')&&!q('.fwt-card,.fwt-count,.fwt-summary'),'failed child no longer active');
  live.set(new Map([['c',{completionUnread:true}]]));await wait();
  check(!q('.fwt-canvas,.fwt-count,.evn-stream-on')&&q('.evn-standby .evn-greeting'),'completed child returns to standby');
  const history=Object.fromEntries(Array.from({length:17},(_,i)=>['h'+i,{id:'h'+i,parentId:'a',origin:'subagent',running:false}]));
  sessions.set({byId:{...original,...history}});live.set(new Map([['a',{running:true}]]));await wait();
  check(q('.evn-solo .evn-eye')&&q('.evn-stream-on')&&!q('.fwt-canvas,.fwt-count,.fwt-summary'),'solo with history');
  live.set(new Map([['h0',{pendingInteraction:{kind:'approval'}}]]));await wait();
  check(q('.fwt-card[data-state=waiting]')&&q('.fwt-group').textContent.includes('16 已完成'),'pending child remains visible');
  live.set(new Map());await wait();check(!q('.fwt-canvas,.fwt-count,.fwt-summary,.evn-stream-on')&&q('.evn-standby .evn-eye'),'idle with history');
  sessions.set({byId:{a:{id:'a'},b:{id:'b',retainedBy:{mainView:1}}}});await wait();check(!q('.fwt-card')&&q('.fwt-eye'),'switch');
  if(native){pane.render(h(slots[kind],{useTabInfo:()=>({tab:{visible:false}})}));await wait();pane.unmount()}
  else q('.fwt-head button').click();await wait();check(!q('.fwt-graph'),'closed');
  q('.fwt-trigger').dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));await wait();check(q('.fwt-drawer .fwt-eye'),'reopen');
  sessions.set({byId:original});live.set(new Map([['a',{pendingInteraction:{kind:'question'}}]]));await wait();
 check(q('.evt-tab[data-state=waiting] [aria-current=true]')&&!q('.evt-tab[data-state=running]'),'session status transition');
 check(q('.fw-start-mark')&&!q('video'),'media fallback');
 check(q('.fz3-brandname b').textContent==='Fairy','default');[...document.querySelectorAll('button')].find(b=>b.textContent==='外观').click();await wait();
 const inputs=document.querySelectorAll('.fw-pair input'),set=(i,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inputs[i],v);inputs[i].dispatchEvent(new Event('input',{bubbles:true}))};
 set(0,'Orbit <b>');set(1,'小林');await wait();q('.fw-profile button').click();await wait();check(q('.fz3-brandname b').textContent==='Orbit <b>'&&!q('.fz3-brandname b b'),'safe label');check(JSON.parse(localStorage.getItem('fairy-workspace.display.v1')).owner==='小林','owner');
 q('.fw-profile input[type=checkbox]').click();await wait();check(!JSON.parse(localStorage.getItem('fairy-workspace.display.v1')).quota,'quota');q('[data-skin=blue]').click();await wait();check(document.documentElement.dataset.evaPalette==='blue','palette');q('.fw-profile .fz3-set-linkbtn').click();await wait();check(q('.fz3-brandname b').textContent==='Fairy','reset');
  q('.fz3-boot-skip')?.click();await new Promise(done=>setTimeout(done,800));q('.fz3-skip2')?.click();await wait();
  check(checks===1&&!!q('.fw-update')===native,'automatic check '+checks+' '+q('.fz3-layer').dataset.phase);
  offline=true;q('.fw-check button').click();await wait();check(q('.fw-check').textContent.includes('检查失败'),'offline');
  offline=false;q('.fw-check button').click();await wait();check(q('.fw-name-line .fw-update'),'badge');
  q('.fw-update').click();await wait();check(q('dialog[open] .fw-notes')&&!q('.fw-notes img'),'notes');
  check(q('.fw-release .fw-agent textarea').value.includes('SHA-256'),'agent instructions');
  q('.fw-release footer button:not(.fw-install)').click();await wait();check(!downloads&&!q('.fw-release'),'cancel');
  q('.fw-update').click();await wait();q('.fw-install').click();await wait();check(downloads===1&&installs===1&&!!q('.fw-update')!==native,'one install');
  if(!native)check(q('.fw-release').textContent.includes('核对版本'),'install failure');
  view.unmount();clean.reverse().forEach(fn=>fn?.());check(!kind&&!q('style[data-plugin],.evf-stars,.fwt-graph,.fwt-trigger')&&!document.documentElement.style.getPropertyValue('--fw-name'),'dispose');out.textContent='PASS'
}test().catch(e=>out.textContent=e.stack)</script>'''
for key in ['uiSession:sessionStatus','uiSession.sessionStatus']:
 with tempfile.TemporaryDirectory() as temp:
  f=Path(temp)/'test.html';f.write_text(html.replace('uiSession.sessionStatus',key))
  print(key)
  r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+temp+'/chrome','--virtual-time-budget=5000','--dump-dom',f.as_uri()],capture_output=True,text=True,timeout=25,check=True)
  result=r.stdout.split('<output>')[1].split('</output>')[0];print(result);assert result=='PASS'
