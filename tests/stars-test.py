from pathlib import Path
import os, shutil
chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
import subprocess,tempfile
p=Path(__file__).resolve().parents[1]/'src'
html='<!doctype html><meta charset=utf-8><style>'+''.join((p/n).read_text() for n in ['shell.css','records.css','stars.css'])+'''body{margin:0}.evw-top,header{margin-left:245px;width:calc(100% - 245px);height:49px;display:flex}.evt-bar{flex:1}[data-sidebar-surface]{position:fixed;right:0;top:0;width:360px;height:100%}</style><div id=root><div class=evw-top><div class=evt-bar></div></div><header><div data-conversation-header-leading></div></header></div><output></output><script>'''+(p/'records.js').read_text()+(p/'stars.js').read_text()+'''
window.requestAnimationFrame=fn=>setTimeout(fn,4);window.cancelAnimationFrame=clearTimeout
const check=(x,msg)=>{if(!x)throw Error(msg)},q=s=>document.querySelector(s),delay=()=>new Promise(r=>setTimeout(r,150));
async function verify(){
 const rows={b:{id:'b',origin:'subagent',running:true,parentId:'a'},c:{id:'c',origin:'subagent',running:true,parentId:'b'},d:{id:'d',origin:'subagent',running:true,parentId:'e'}},states=new Map()
 check(evaWorkerCount('a',true,rows,states)===3,'nested');states.set('c',{running:false});check(evaWorkerCount('a',false,rows,states)===1,'status');check(!evaWorkerCount('z',false,rows,states),'isolated')
 const stop=evaFusion();evaSetWorkers(3);await delay();const field=q('canvas.evf-stars'),bitmap=()=>field.toDataURL(),x=field.offsetLeft,start=bitmap();check(q('.evf-live')?.textContent==='并行中 3'&&q('.evf-working'),'closed');check(getComputedStyle(field).pointerEvents==='none','input')
 await delay();check((start!==bitmap())!==matchMedia('(prefers-reduced-motion: reduce)').matches,'animation');const panel=document.createElement('div');panel.dataset.sidebarSurface='tasks';document.body.append(panel);await delay();check(!q('.evf-live')&&field.offsetLeft<x&&field.offsetLeft<panel.offsetLeft,'overlap');panel.remove();await delay();check(q('.evf-live')&&field.offsetLeft===x,'restore');evaSetWorkers(0);await delay();check(!q('.evf-live')&&!q('.evf-working'),'idle');stop();check(!q('.evf-stars,.evf-live,.eva-fusion'),'cleanup');q('output').textContent='PASS'}verify().catch(e=>q('output').textContent=e.message)
</script>'''
with tempfile.TemporaryDirectory() as tmp:
 f=Path(tmp)/'test.html';f.write_text(html)
 for mode in [[],['--force-prefers-reduced-motion']]:
  r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+tmp+'/profile','--window-size=1280,800','--virtual-time-budget=1700','--dump-dom',*mode,f.as_uri()],check=True,text=True,capture_output=True,timeout=25);output=r.stdout.split('<output>')[1].split('</output>')[0];print(mode,output);assert output=='PASS'
