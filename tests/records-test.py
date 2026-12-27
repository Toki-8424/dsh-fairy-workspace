from pathlib import Path
import os, shutil
chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
import tempfile,subprocess
p=Path(__file__).resolve().parents[1]/'src'
css=(p/'records.css').read_text();assert '`' not in css and '${' not in css
html='<style>'+css+'</style><main data-chat-flow><div data-chat-flow-kind="assistant-step"><div data-slot="conversation.chat.node"><div class="a_markdown">text</div></div></div><div data-step-process data-chat-group-key="a"><div data-step-process-content data-chat-flow></div></div></main><output></output><script>'+(p/'records.js').read_text()+'''
const content=document.querySelector('[data-step-process-content]'),out=document.querySelector('output'),assert=(x,m)=>{if(!x)throw Error(m)}
const add=(state='ok',turn=1,name='read')=>{const r=document.createElement('div');r.dataset.chatFlowKind='tool-call';r.dataset.chatTurn=turn;r.innerHTML=`<div data-slot="conversation.chat.node"><div data-inspect-scope data-state="${state}" data-tool="${name}"><button>detail</button></div></div>`;content.append(r);return r}
let frames=0;window.requestAnimationFrame=f=>setTimeout(()=>{frames++;f()},4);window.cancelAnimationFrame=clearTimeout
const sleep=()=>new Promise(r=>setTimeout(r,50));const run=async()=>{
let a=add(),b=add(),c=add('running'),d=add('error'),e=add(),f=add('ok',2),g=add('ok',2,'bash');const before=content.innerHTML,dispose=evaRecords();let btn=a.querySelector('.evr-toggle');assert(btn&&btn.textContent.includes('02'),'count');assert(b.offsetHeight===0&&c.offsetHeight>0&&d.offsetHeight>0&&e.offsetHeight>0&&f.offsetHeight>0&&g.offsetHeight>0,'visibility');const signature=()=>getComputedStyle(document.querySelector('[data-chat-flow-kind]'),'::before').content;assert(signature().includes('Fairy'),'signature');document.documentElement.style.setProperty('--fw-name','"自定义"');assert(signature().includes('自定义'),'custom signature');let original=b.querySelector('button'),clicked=false;original.onclick=()=>clicked=true;btn.click();original.click();assert(clicked&&original.offsetHeight>0,'native');btn.click();b.firstChild.dispatchEvent(new Event('beforematch'));assert(original.offsetHeight>0,'beforematch');btn.click();c.firstChild.firstChild.dataset.state='ok';await sleep();assert(btn.textContent.includes('03')&&c.offsetHeight===0,'stream');c.firstChild.firstChild.dataset.state='running';await sleep();assert(c.offsetHeight>0,'running');assert(frames<10,'loop');dispose();assert(before===content.innerHTML,'clean');const stop=evaRecords();a.remove();await sleep();assert(!b.firstChild.hidden,'removed');stop();out.textContent='PASS'};run().catch(e=>out.textContent=e.message)
</script>'''
with tempfile.TemporaryDirectory() as t:
 f=Path(t)/'test.html';f.write_text(html)
 r=subprocess.run([chrome,'--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+t+'/profile','--virtual-time-budget=1800','--dump-dom',f.as_uri()],capture_output=True,text=True,check=True,timeout=25)
 result=r.stdout.split('<output>')[1].split('</output>')[0];print(result);assert result=='PASS'
