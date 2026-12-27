from pathlib import Path
import os, shutil
chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
import subprocess,tempfile
src=Path(__file__).resolve().parents[1]/'src'
eye=(src/'start.js').read_text().split('const FAIRY_EYE_SVG = `')[1].split('`')[0]
css='\n'.join((src/f).read_text() for f in ['hero.css','network.css','space.css','identity.css'])
js='\n'.join((src/f).read_text() for f in ['identity.js','hero.js','stream.js','space.js','fit.js','network.js'])
html='''<!doctype html><meta charset=utf-8><style>body{margin:0}main{display:flex;flex-direction:column;height:100vh}.U62vHa_noticePage{flex:1}'''+css+'''</style><main data-sidebar-surface="tasks"><div class="U62vHa_noticePage" data-kind="empty">暂无子代理</div></main><aside class="U62vHa_noticePage" data-kind="empty">暂无子代理</aside><output></output><script>window.onerror=m=>document.querySelector('output').textContent+=m</script><script>const FAIRY_EYE_SVG=`'''+eye+'`\n'+js+'''
const stop=installEvaNetwork(),main=document.querySelector('main'),n=main.firstChild,out=document.querySelector('output'),assert=(x,m)=>{if(!x)throw Error(m)}
n.style.whiteSpace='pre-wrap';n.style.textAlign='center'
setTimeout(()=>{
 const g=document.querySelector('.evn-greeting'),r=g.getBoundingClientRect();assert(r.bottom<=innerHeight&&r.right<=innerWidth,'bounds');assert(document.querySelectorAll('.evn-eye').length===1&&!document.querySelector('.evn-stream-on'),'scope');
 const ring=n.querySelector('.evn-scope'),eyeSvg=n.querySelector('.evn-eye svg'),anatomy=n.querySelector('[id$="-eye-anatomy"]')
 for(const t of [0,4000,5117,5270]){
  for(const a of n.getAnimations({subtree:true})){a.pause();a.currentTime=t}
  const c=new DOMPoint(0,0).matrixTransform(ring.getScreenCTM()),p=new DOMPoint(80,80).matrixTransform(eyeSvg.getScreenCTM()),b=new DOMPoint(80,80).matrixTransform(anatomy.getScreenCTM())
  assert(Math.max(Math.hypot(p.x-c.x,p.y-c.y),Math.hypot(b.x-c.x,b.y-c.y))<.5,JSON.stringify([t,c.x,c.y,p.x,p.y,b.x,b.y]))
 }
  assert(g.querySelector('strong').textContent==='我在。','default greeting')
  updateProfile({owner:'测试'});assert(g.querySelector('strong').textContent==='测试，我在。','personal greeting');updateProfile({})
 evnSessionState('A',true);assert(n.querySelector('.evn-stream-on')&&g.getAttribute('aria-hidden')==='true','work')
 const pupil=n.querySelector('[id$="-pupil"]'),gaze=pupil.getAnimations().find(a=>a.animationName==='evn-look');assert(gaze,'animation');gaze.pause()
 for(const [ms,sign] of [[1100,-1],[4000,1]]){gaze.currentTime=ms;assert(new DOMMatrix(getComputedStyle(pupil).transform).e*sign>11,'gaze')}
 evnSessionState('B',false);assert(!n.querySelector('.evn-stream-on')&&!n.classList.contains('evn-solo'),'switch')
 evnSessionState('A',true)
 main.innerHTML='<div data-kind="error" class="U62vHa_noticePage">失败</div>'
  setTimeout(()=>{assert(!n.querySelector('.evn-eye')&&!main.querySelector('.evn-eye'),'cleanup');main.innerHTML='<div class="U62vHa_noticePage" data-kind="empty">No subagents</div>';setTimeout(()=>{assert(main.querySelector('.evn-stream-on'),'resume');evnSessionState('A',false);assert(main.querySelector('.evn-greeting strong').textContent==='I’m here.','english');stop();assert(main.textContent==='No subagents'&&!evnListeners.size,'restore');if(!out.textContent)out.textContent='PASS'},30)},30)
},80)</script>'''
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'idle.html'
 for w,h in [(382,640),(300,350),(469,725)]:
  p.write_text(html.replace('height:100vh',f'width:{w}px;height:{h}px').replace('r.bottom<=innerHeight&&r.right<=innerWidth',f'r.bottom<={h}&&r.right<={w}'))
  args=[chrome,'--headless','--no-first-run','--disable-background-networking','--disable-gpu','--user-data-dir='+tmp+'/profile','--force-device-scale-factor=2',f'--window-size={w},{h}','--virtual-time-budget=600']
  result=subprocess.run(args+['--dump-dom',p.as_uri()],capture_output=True,text=True,check=True,timeout=25)
  assert '<output>PASS</output>' in result.stdout,result.stdout.split('<output>')[1][:100]
  print('PASS',w,h)
