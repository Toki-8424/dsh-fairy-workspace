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
 plugin.apply({get:k=>services[k],effect(fn){clean.push(fn())},slots:{inject(k,f){f()},register(spec,C){slots[spec.id]=C}}});
 const view=ReactDOM.createRoot(q('#test'));view.render(h('div',null,h(slots['fairy-workspace-tabs']),h(slots['fairy-workspace-skin']),h(slots['fairy-workspace-brandname']),h(slots['fairy-workspace-settings'],{})));await wait();
 check(document.querySelectorAll('.evt-group').length===2 && q('.evt-tab[data-state=waiting]') && q('.evt-tab[data-state=running]'),'workspace bridge');
 live.set(new Map([['a',{pendingInteraction:{kind:'question'}}]]));await wait();
 check(q('.evt-tab[data-state=waiting] [aria-current=true]')&&!q('.evt-tab[data-state=running]'),'session status transition');
 check(q('.fw-start-mark')&&!q('video'),'media fallback');
 check(q('.fz3-brandname b').textContent==='Fairy','default');[...document.querySelectorAll('button')].find(b=>b.textContent==='外观').click();await wait();
 const inputs=document.querySelectorAll('.fw-pair input'),set=(i,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inputs[i],v);inputs[i].dispatchEvent(new Event('input',{bubbles:true}))};
 set(0,'Orbit <b>');set(1,'小林');await wait();q('.fw-profile button').click();await wait();check(q('.fz3-brandname b').textContent==='Orbit <b>'&&!q('.fz3-brandname b b'),'safe label');check(JSON.parse(localStorage.getItem('fairy-workspace.display.v1')).owner==='小林','owner');
 q('.fw-profile input[type=checkbox]').click();await wait();check(!JSON.parse(localStorage.getItem('fairy-workspace.display.v1')).quota,'quota');q('[data-skin=blue]').click();await wait();check(document.documentElement.dataset.evaPalette==='blue','palette');q('.fw-profile .fz3-set-linkbtn').click();await wait();check(q('.fz3-brandname b').textContent==='Fairy','reset');
 view.unmount();clean.reverse().forEach(fn=>fn?.());check(!q('style[data-plugin],.evf-stars')&&!document.documentElement.style.getPropertyValue('--fw-name'),'dispose');out.textContent='PASS'
}test().catch(e=>out.textContent=e.stack)</script>'''
for key in ['uiSession:sessionStatus','uiSession.sessionStatus']:
 with tempfile.TemporaryDirectory() as temp:
  f=Path(temp)/'test.html';f.write_text(html.replace('uiSession.sessionStatus',key))
  print(key)
  r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+temp+'/chrome','--virtual-time-budget=3200','--dump-dom',f.as_uri()],capture_output=True,text=True,timeout=25,check=True)
  result=r.stdout.split('<output>')[1].split('</output>')[0];print(result);assert result=='PASS'
