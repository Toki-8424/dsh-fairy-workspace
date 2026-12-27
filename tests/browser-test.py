from pathlib import Path
import os, shutil
chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
import tempfile, subprocess
src=Path(__file__).resolve().parents[1]/'src'
eye=(src/'start.js').read_text().split('const FAIRY_EYE_SVG = `')[1].split('`')[0]
css='\n'.join((src/f).read_text() for f in ['hero.css','network.css','space.css','identity.css'])
js='\n'.join((src/f).read_text() for f in ['identity.js','hero.js','stream.js','space.js','fit.js','network.js'])
html='''<!DOCTYPE html><meta charset=utf-8><style>body{margin:0}*{box-sizing:border-box}.x_graphView{width:469px;height:723px}.x_canvasInner,[data-graph-node]{position:absolute;top:0;left:0}.x_edges{position:absolute}.x_canvasInner{transform-origin:0 0}[data-graph-node]{display:flex;flex-direction:column;border:1px solid}.x_cardTop{flex:1}'''+css+'''</style><main><div class=x_graphView><div role=group aria-label=工作流图><div class=x_canvasInner><svg class=x_edges width=480 height=750></svg></div><div data-graph-controls><button>树</button><button aria-pressed=false>折</button><button>−</button><span class=x_controlZoomLevel></span><button>+</button><button>适应</button></div></div></div><section class=x_jobsDrawer><button class=x_jobsDrawerBar aria-expanded=false><span class=x_jobsDrawerCount>2 个后台任务</span></button></section></main><output></output><script>window.onerror=(m,s,l)=>document.querySelector('output').textContent+=m+' @'+l+' ' </script><script>'''+ 'const FAIRY_EYE_SVG=`'+eye+'`\n'+js+'''
const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],panel=q('.x_graphView'),canvas=q('[role=group]'),inner=q('.x_canvasInner');let called=[]
all('[data-graph-controls] button').forEach((b,i)=>b.onclick=()=>called.push(i));q('.x_jobsDrawerBar').onclick=e=>e.currentTarget.setAttribute('aria-expanded','true')
for(let i=0;i<6;i++){
 inner.insertAdjacentHTML('beforeend',`<div data-depth="${i?1:0}" data-graph-node="c${i}" style="left:0px;top:${i*100}px;width:190px"><div class=x_cardTop><div class=x_kindBadge>${i?'子代理':'主代理'}</div><div class=x_cardName>示例任务 ${i}</div></div><div data-card-bar=running>运行中</div></div>`)
 if(i)q('.x_edges').insertAdjacentHTML('beforeend',`<path d="M 95 90 L 95 ${i*100}"/>`)
}
let io;window.IntersectionObserver=class{constructor(cb){io=cb}observe(){io([{isIntersecting:true}])}disconnect(){}}
let tick;window.requestAnimationFrame=fn=>setTimeout(fn,16);window.cancelAnimationFrame=clearTimeout
const destroy=evaNetwork(canvas),assert=(v,m)=>{if(!v)throw Error(m)}
setTimeout(()=>{
 assert(q('.evn-stream-on')&&all('.evn-flow').length===5,'flow')
 assert(all('[data-graph-node]').every(n=>n.getBoundingClientRect().right<=469&&n.getBoundingClientRect().bottom<=723),'bounds')
 q('.evn-jobs').click();assert(q('.x_jobsDrawer').offsetHeight&&q('.x_jobsDrawerBar').getAttribute('aria-expanded')==='true','jobs');q('.evn-jobs').click();assert(!q('.x_jobsDrawer').offsetHeight,'close '+panel.className+' '+getComputedStyle(q('.x_jobsDrawer')).display+' '+panel.nextElementSibling?.className+' '+q('.x_jobsDrawer').parentElement.tagName+' '+document.styleSheets[0].cssRules.length)
 q('.evn-tree').click();q('.evn-more').click();all('.evn-option').forEach(b=>b.click());assert(called.join()==='0,2,3,4','native controls');
 all('[data-card-bar]').forEach(n=>n.dataset.cardBar='done');panel.style.width='310px'
},250)
setTimeout(()=>{
 assert(!q('.evn-stream-on')&&all('.evn-back').length===5,'return');q('.evn-archive').click();assert(called.at(-1)===1,'fold');assert(all('[data-graph-node]').every(n=>n.getBoundingClientRect().right<=310),'narrow');
},500)
setTimeout(()=>{q('[data-card-bar]').dataset.cardBar='running'},1500)
setTimeout(()=>{
 assert(panel.classList.contains('evn-solo')&&getComputedStyle(canvas).visibility==='hidden'&&q('.evn-stream-on'),'solo with history')
 const r=q('.evn-eye').getBoundingClientRect();assert(Math.abs(r.y+r.height/2-361.5)<1,'center')
 all('[data-card-bar]')[1].dataset.cardBar='running'
},1700)
setTimeout(()=>{assert(!panel.classList.contains('evn-solo')&&getComputedStyle(canvas).visibility==='visible','child joined');all('[data-card-bar]').forEach(n=>n.dataset.cardBar='idle')},1900)
setTimeout(()=>{assert(!q('.evn-flow'),'cleanup');assert(!q('.evn-stream-on'),'idle');destroy();assert(!q('.evn-stream,.evn-hero,.evn-menu,.evn-archive,.evn-stem,.evn-flat'),'dispose');if(!q('output').textContent)q('output').textContent='PASS'},2600)
</script>'''
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'test.html';p.write_text(html)
 r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+tmp+'/profile','--virtual-time-budget=3000','--dump-dom',p.as_uri()],capture_output=True,text=True,check=True,timeout=25)
 result=r.stdout.split('<output>')[1].split('</output>')[0];print(result);assert result=='PASS'
