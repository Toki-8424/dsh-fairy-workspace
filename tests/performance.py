"""Compare canvas allocation and observer work in an isolated Chromium fixture.

python3 tests/performance.py [--baseline PATH] [--chrome PATH]
PATH points to a legacy checkout containing fusion/ and network/ or a release
checkout containing src/. This measures logical RGBA canvas bytes, NOT RSS.
"""
import argparse
import html
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SCENE = '''<!doctype html><meta charset="utf-8"><style>
body{margin:0}.evt-bar,header{width:648px;margin-left:245px;height:48px}
.evf-stars{position:fixed;pointer-events:none}.evn-panel{position:fixed;top:75px;right:0;width:387px;height:725px;isolation:isolate}
</style><div><div class="evt-bar"></div></div><header><div data-conversation-header-leading></div></header>
<main></main><aside data-sidebar-surface="tasks" class="evn-panel"></aside><output></output><script>
const $=s=>document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const result={};const canvases=[];let checks=0,frames=0;
const make=document.createElement.bind(document);
document.createElement=(tag,...args)=>{const el=make(tag,...args);if(tag==='canvas')canvases.push(el);return el};
const matches=Element.prototype.matches;Element.prototype.matches=function(sel){if(sel.includes('tool-call'))checks++;return matches.call(this,sel)};
const clear=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){frames++;return clear.apply(this,args)};
const allocated=()=>canvases.reduce((bytes,c)=>bytes+c.width*c.height*4,0);
// Headless virtual time may coalesce animation frames. Use the same clock for both versions.
window.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),10);window.cancelAnimationFrame=clearTimeout;
let hidden=false;Object.defineProperty(document,'hidden',{get:()=>hidden});
function setHidden(value){hidden=value;document.dispatchEvent(new Event('visibilitychange'))}
const panel=$('aside'),main=$('main');
for(let i=0;i<120;i++)main.insertAdjacentHTML('beforeend',`<div data-chat-flow-kind="tool-call" data-chat-turn="${Math.floor(i/4)}"><div data-slot="conversation.chat.node"><div data-inspect-scope data-tool="read" data-state="ok"><button>view</button></div></div></div>`);
main.insertAdjacentHTML('beforeend','<div data-chat-flow-kind="assistant-step" data-chat-turn="30"><div data-slot="conversation.chat.node"><div class="msg_markdown">Begin</div></div></div>');
const text=$('.msg_markdown');
async function run(){
 result.dpr=devicePixelRatio;const stop=evaFusion(),stream=evnStream(panel);await wait(160);result.initial=allocated();
 assert(document.querySelectorAll('.evr-toggle').length===30,'groups');$('.evr-toggle').click();assert(!main.querySelector('[data-slot]').hidden,'unfold');
 evaSetWorkers(3);stream.update({running:3});await wait(230);result.active=allocated();result.sizes=canvases.map(c=>[c.width,c.height]);
 assert($('.evf-working')&&$('.evn-stream-on')&&frames>1,'active');
 assert(canvases.every(c=>c.width&&c.height&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)),'empty texture');
 checks=0;for(let i=0;i<30;i++){text.textContent='token '+i;await wait(20)}result.tokenChecks=checks;
 setHidden(true);await wait(100);let pause=frames;await wait(300);result.hiddenFrames=frames-pause;result.hidden=allocated();assert(result.hiddenFrames===0,'background redraw');
 setHidden(false);await wait(220);assert(frames>pause&&allocated()===result.active,'resume');
 evaSetWorkers(0);stream.update({});await wait(2400);result.idle=allocated();
 assert(!$('.evf-working')&&!$('.evn-stream-on'),'idle class');
 for(let i=0;i<4;i++){stream.update({running:1});evaSetWorkers(1);await wait(40);stream.update({});evaSetWorkers(0);await wait(30)}
 stream.dispose();stop();await wait(100);result.disposed=allocated();assert(!$('.evf-stars,.evr-toggle,.evn-stream,[data-evr-folded]'),'unmount');
 $('output').textContent=JSON.stringify(result)
}
'''


def benchmark(chrome, directory):
    chunks = []
    for name in ('records', 'stars', 'stream'):
        source = directory / 'src' / (name + '.js')
        if not source.exists():
            source = directory / ('network' if name == 'stream' else 'fusion') / (name + '.js')
        chunks.append(source.read_text(encoding='utf-8'))
    with tempfile.TemporaryDirectory() as temp:
        page = Path(temp) / 'case.html'
        page.write_text(SCENE + '\n'.join(chunks) + "\nrun().catch(e=>$('output').textContent=e.stack)</script>",encoding='utf-8')
        proc = subprocess.run([chrome, '--headless', '--no-first-run', '--disable-background-networking',
                               '--disable-gpu', '--user-data-dir='+temp+'/profile', '--window-size=1280,800',
                               '--force-device-scale-factor=2','--virtual-time-budget=7000','--dump-dom', page.as_uri()],
                              timeout=45, capture_output=True, text=True, check=True)
        output = html.unescape(re.search(r'<output>(.*?)</output>',proc.stdout,re.S)[1])
        if not output.startswith('{'):
            raise RuntimeError(output or 'Fixture did not finish')
        return json.loads(output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline',type=Path)
    parser.add_argument('--chrome',default=shutil.which('chromium') or shutil.which('google-chrome') or
                        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    args = parser.parse_args()
    current = benchmark(args.chrome, ROOT)
    print('optimized',current)
    assert current['initial']==current['idle']==current['hidden']==current['disposed']==0
    assert current['tokenChecks']==0
    if args.baseline:
        previous = benchmark(args.chrome,args.baseline)
        print('baseline',previous)
        assert current['active'] < previous['active'] and current['tokenChecks'] < previous['tokenChecks']
        print('Active RGBA bytes saved: %.1f%%' % ((1-current['active']/previous['active'])*100))
