from pathlib import Path
import os, shutil
chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
import tempfile,subprocess
p=Path(__file__).resolve().parents[1]/'src'
styles='\n'.join((p/f).read_text() for f in ['network.css','space.css','shell.css','records.css','stars.css','palette.css'])
page='''<!doctype html><html class="eva-fusion" data-fz3-theme="dark"><meta charset=utf-8><style>'''+styles+'''</style><body><div data-composer-card></div><div data-sidebar-surface="tasks"><div class="evn-panel"><div class="evn-canvas"><div data-graph-node data-depth="0"></div></div></div></div><output></output><script>'''+(p/'palette.js').read_text()+'''
const assert=(ok,m)=>{if(!ok)throw Error(m)},root=document.documentElement,q=s=>document.querySelector(s),bg=s=>getComputedStyle(q(s)).backgroundImage,colors=()=>['html','[data-composer-card]','[data-graph-node]'].map(bg)
function h(tag,attrs,...children){const el=document.createElement(tag);for(const [key,v] of Object.entries(attrs||{})){if(key==='onClick')el.onclick=v;else el.setAttribute(key==='className'?'class':key,v)}el.append(...children);return el}
let off;function useState(v){return [v,()=>{}]}function useEffect(fn){off=fn()}
try{
let stop=installEvaPalette();document.body.append(EvaPalette());const black=colors();assert(evaPalette==='onyx'&&black[0].includes('8, 8, 9')&&black[1].includes('26, 26, 28')&&black[2].includes('21, 28, 34'),JSON.stringify(black));q('[data-skin=blue]').click();const blue=colors();assert(blue.every((v,i)=>v!==black[i]),'blue');stop();assert(!root.hasAttribute('data-eva-palette'),'cleanup');stop=installEvaPalette();assert(evaPalette==='blue','persist');q('[data-skin=onyx]').click();assert(colors().every((v,i)=>v===black[i]),'black restore');stop();stop=installEvaPalette();assert(evaPalette==='onyx','black persist');window.dispatchEvent(new StorageEvent('storage',{key:evaPaletteKey,newValue:'blue'}));assert(evaPalette==='blue','other window');off();stop();q('output').textContent='PASS'
}catch(e){q('output').textContent=e.message}</script>'''
with tempfile.TemporaryDirectory() as t:
 f=Path(t)/'test.html';f.write_text(page)
 r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+t+'/profile','--dump-dom',f.as_uri()],check=True,text=True,capture_output=True,timeout=25);out=r.stdout.split('<output>')[1].split('</output>')[0];print(out);assert out=='PASS'
