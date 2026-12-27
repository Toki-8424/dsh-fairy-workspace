"""Headless Chrome regression for both shapes of the tasks sidebar."""
from pathlib import Path
import os, shutil, subprocess, tempfile

chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
src = Path(__file__).resolve().parents[1] / 'src'
eye = (src/'start.js').read_text().split('const FAIRY_EYE_SVG = `')[1].split('`')[0]
css = '\n'.join((src/(name+'.css')).read_text() for name in ['hero','network','space','identity'])
js = '\n'.join((src/(name+'.js')).read_text() for name in ['identity','hero','stream','space','fit','network'])
html = '''<!doctype html><meta charset=utf-8><style>body{margin:0;background:#090b12}main{display:flex;flex-direction:column;width:320px;height:600px}'''+css+'''</style>
<main data-sidebar-surface="tasks"><div class="x_noticePage" data-kind="empty">暂无子代理</div></main><output></output>
<script>window.onerror=m=>document.querySelector('output').textContent=m</script>
<script>const FAIRY_EYE_SVG=`'''+eye+'`\n'+js+'''
const q=s=>document.querySelector(s),check=(v,m)=>{if(!v)throw Error(m)},stop=installEvaNetwork()
const line=q('.evn-companion'),body=()=>line.textContent
Math.random=()=>0
updateProfile({name:'Orbit',owner:'小林',companionStyle:'gentle'})
evnSessionState('A',true,'running','one')
const first=body()
check(first.includes('Orbit')&&first.includes('小林')&&line.offsetWidth,'solo')
check(line.getBoundingClientRect().top>q('.evn-eye').getBoundingClientRect().bottom,'below eye')
evnSessionState('A',false,'waiting','one');check(body().includes('等你确认'),'pending')
evnSessionState('B',true,'running','other');check(first!==body(),'another task')
evnSessionState('A',true,'running','one');check(first===body(),'resume')
evnSessionState('A',true,'running','two');check(first!==body(),'new turn')
storeProfile({name:'<b>#@'});check(body().includes('<b>#@')&&!line.querySelector('b'),'safe rename')
storeProfile({companion:false});check(!line.offsetWidth,'disabled')
storeProfile({name:'Orbit',companion:true,companionStyle:'playful'});check(body().includes('小脑袋'),'style')
check(readProfile().companionStyle==='playful','saved')
if(matchMedia('(prefers-reduced-motion:reduce)').matches)check(!line.getAnimations({subtree:true}).length,'reduced motion')
evnSessionState('A',false,'failed');check(body().includes('问题'),'failed')
evnSessionState('A',false,'done');check(body().includes('已完成'),'done')
evnSessionState('A',false,'idle');check(line.hidden&&q('.evn-greeting').offsetWidth,'standby')
stop();check(!profileListeners.size&&!evnListeners.size&&!evnTasks.size,'cleanup')
const panel=q('main');panel.className='evn-panel';panel.textContent='';const hero=makeEvaHero();panel.append(hero)
const caption=evnCompanion(hero,false),tag=q('.evn-tag'),words=q('.evn-companion')
caption.graph('root','running',2);check(words.textContent.includes('协调')&&!tag.offsetWidth,'parallel')
panel.classList.add('evn-solo');caption.graph('root','running',0);check(words.offsetWidth&&words.textContent.includes('Orbit'),'solo with history')
storeProfile({companion:false});panel.classList.remove('evn-solo');check(tag.offsetWidth&&!words.offsetWidth,'original tag')
caption.dispose();check(!profileListeners.size&&!evnListeners.size,'graph cleanup');q('output').textContent='PASS'
</script>'''
with tempfile.TemporaryDirectory() as tmp:
    file = Path(tmp)/'companion.html'
    file.write_text(html)
    for flags in [[],['--force-prefers-reduced-motion']]:
        result = subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+tmp+'/chrome','--virtual-time-budget=350','--dump-dom',*flags,file.as_uri()],check=True,capture_output=True,text=True,timeout=25)
        output = result.stdout.split('<output>')[1].split('</output>')[0]
        print(flags,output)
        assert output=='PASS'
