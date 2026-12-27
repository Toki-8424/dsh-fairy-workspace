"""Run with python3 tests/tabs-test.py /path/to/node_modules (React 18)."""
import os, shutil, subprocess, sys, tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
modules = Path(sys.argv[1] if len(sys.argv)>1 else os.environ.get('REACT_MODULES', 'node_modules')).resolve()
chrome = os.environ.get('CHROME') or shutil.which('chromium') or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
assets = [modules/'react/umd/react.production.min.js',modules/'react-dom/umd/react-dom.production.min.js',root/'src/tabs.js']
html = '<!doctype html><html class="eva-fusion" data-eva-palette="onyx"><meta charset=utf-8>'
html += ''.join(f'<link rel="stylesheet" href="{(root/"src"/(s+".css")).as_uri()}">' for s in ['tabs','layout','stars','palette'])
html += '<body style="background:#0b0b0c;margin:0"><div class="evw-top"></div><output hidden></output>'
html += ''.join(f'<script src="{file.as_uri()}"></script>' for file in assets)
html += '''<script>
const h=React.createElement,q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],tick=()=>new Promise(ok=>setTimeout(ok,50)),check=(x,m)=>{if(!x) throw Error(m)};
const view=ReactDOM.createRoot(q('.evw-top')),out=q('output');
const workspaces=['图书馆网站','读书笔记','活动策划','数据分析','帮助中心'].map((title,i)=>({workspaceId:String(i),title}));
let items=[['检查网站无障碍体验',0,'running'],['整理阅读清单',1,'running'],['首页设计规范',0,'idle'],['发布活动日历',2,'waiting'],['同步书单',1,'waiting'],['借阅记录',3,'done'],['社区交流',2,'idle']].map(([title,j,status],i)=>({title,id:String(i),wid:String(j),workspace:workspaces[j].title,status}));
let ids=['0','1','2','3'],opened,started;
async function render(){view.render(h(EvaTabs,{workspaces,items,ids,active:ids[0],open:id=>opened=id,start:wid=>started=wid,setIds:next=>ids=next}));await tick()}
async function click(s){q(s).click();await tick()}
async function test(){
 await render();check(all('.evt-group').length===3 && all('.evt-group')[0].querySelectorAll('.evt-tab').length===2,'workspace grouping');
 const style=getComputedStyle(q('.evt-open'),'::after');
 check(!q('.evt-strip .evt-status') && style.backgroundImage.includes('gradient'),'no spinner');
 check(matchMedia('(prefers-reduced-motion: reduce)').matches?style.animationName==='none':style.animationDuration==='3.84s','motion');
 await click('.evt-label');check(q('.evt-label').dataset.state==='running'&&all('.evt-tab').length===2,'fold');await click('.evt-label');
 await click('.evt-all');check(all('.evt-filter').length===4 && all('.evt-heading').length===5 && all('.evt-result').length===2,'all');
  const rect=q('.evt-picker').getBoundingClientRect();check(rect.width>0 && rect.left>=0 && rect.right<=innerWidth && rect.bottom<=innerHeight,'screen bounds');
  const bar=q('.evt-filters').getBoundingClientRect();
  for(const b of all('.evt-filter')){
    const r=b.getBoundingClientRect(),text=document.createRange();text.selectNodeContents(b.firstChild);
    const t=text.getBoundingClientRect();check(r.height>=40 && !b.title,'full filter button');
    for(const x of [r.left+2,(t.left+t.right)/2,r.right-2])for(const y of [r.top+2,t.top+1,(t.top+t.bottom)/2,t.bottom-1,r.bottom-2])check(document.elementFromPoint(x,y)===b,'filter hit');
  }
  for(let x=bar.left+1;x<bar.right;x+=3)check(document.elementFromPoint(x,bar.top+18).matches('.evt-filter'),'filter gap');
 await click('[data-scope=opened]');check(all('.evt-heading').length===3 && all('.evt-result').length===6,'opened workspaces');
 if (location.hash==='#preview')return;
 await click('[data-scope=running]');check(all('.evt-heading').length===2 && all('.evt-result').length===2,'active');
 await click('[data-scope=waiting]');check(all('.evt-heading').length===2 && all('.evt-result').length===2,'waiting');
 items=items.map(x=>({...x,status:'idle'}));await render();check(all('.evt-filter').length===2 && q('[data-scope=all]').ariaPressed==='true','hide empty status');
 const input=q('.evt-picker input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'借阅');input.dispatchEvent(new Event('input',{bubbles:true}));await tick();check(all('.evt-result').length===1,'search');
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await tick();check(opened==='5'&&!q('.evt-picker'),'open');
 ids=['1'];await render();await click('.evt-all');check(q('.evt-picker'),'single tab picker');
 q('.evt-picker input').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();check(!q('.evt-picker'),'escape');
 ids=[];items=[];await render();await click('.evt-all');await click('.evt-heading');await click('.evt-create');check(started==='0'&&!q('.evt-picker'),'empty workspace');view.unmount();out.textContent='PASS';
}test().catch(e=>out.textContent=e.stack);
</script>'''
with tempfile.TemporaryDirectory() as temp:
    page = Path(temp)/'tabs.html'
    page.write_text(html)
    common = [chrome,'--headless','--disable-gpu','--disable-background-networking','--no-first-run','--user-data-dir='+temp+'/chrome','--virtual-time-budget=3600']
    for options in [['--window-size=1250,660'],['--window-size=360,390','--force-prefers-reduced-motion']]:
        result = subprocess.run(common+options+['--dump-dom',page.as_uri()],check=True,capture_output=True,text=True,timeout=30)
        message = result.stdout.split('<output hidden="">')[1].split('</output>')[0]
        print(options,message)
        assert message=='PASS'
    if os.environ.get('TABS_PREVIEW'):
        subprocess.run(common+['--window-size=1250,660','--screenshot='+str(Path(os.environ['TABS_PREVIEW']).resolve()),page.as_uri()+'#preview'],check=True,capture_output=True,timeout=30)
