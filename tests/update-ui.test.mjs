import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const source=readFileSync(new URL('../src/updates.js',import.meta.url),'utf8')
test('copy text uses fixed release URLs and never interpolates release notes or malformed versions',()=>{
  const instructions=runInNewContext(source+'\nupdateInstructions')
  for(const version of [undefined,'1.2.3;echo unsafe','1.2.3\nunsafe','latest']){
    const {prompt,cli}=instructions({available:true,version,notes:'unsafe',url:'unsafe'})
    assert.equal(cli,'');assert.match(prompt,/releases\/latest/);assert.doesNotMatch(prompt,/unsafe/)
  }
})
test('a failed version check still offers the Agent fallback',async()=>{
  const api=runInNewContext(source+'\nstartUpdates({});({check:updater.check,state:()=>updateState})',{
    FAIRY_VERSION:'1.3.4',AbortSignal,fetch:async()=>{throw Error('offline')},setTimeout(){},clearTimeout(){}
  })
  await api.check(true);assert.equal(api.state().failed,true);assert.equal(api.state().busy,false)
})
const info={current:'1.3.1',version:'1.3.3',digest:'a'.repeat(64),available:true}
const staged={...info,path:`/tmp/${info.digest}/dsh-fairy-workspace-${info.version}.tgz`}
function setup(download,progress){
  const polls=new Set(),calls=[]
  const pluginManager={installBundle:async path=>{calls.push(path);return {ok:false}}}
  const ui=runInNewContext(source+`\nconst stop=startUpdates({remote:{pluginManager}});({stop,state:()=>updateState,run:()=>updater.install(updateState.info)})`,{
    FAIRY_VERSION:info.current,PKG:'dsh-fairy-workspace',pluginManager,AbortController,AbortSignal,crypto,
    localStorage:{getItem:k=>k.endsWith('.checked')?JSON.stringify({time:Date.now(),info}):'off'},
    setTimeout(fn,delay){assert.equal(delay,500);polls.add(fn);return fn},clearTimeout:fn=>polls.delete(fn),
    fetch:(url,opts)=>url.endsWith('/release-progress')?progress(opts):download(opts)
  })
  return {...ui,calls,polls,poll(){const [fn]=polls;polls.delete(fn);return fn()}}
}
test('single-flight progress, retry count, stale response and failed verification',async()=>{
  const post=Promise.withResolvers(),late=Promise.withResolvers()
  let n=0
  const ui=setup(()=>post.promise,()=>++n===1?Response.json({...info,received:1,total:4,attempt:3}):late.promise)
  const done=ui.run();await ui.poll();assert.match(ui.state().message,/2\/3.*25%/)
  const pending=ui.poll();assert.equal(ui.polls.size,0)
  post.resolve(Response.json({error:'checksum'},{status:500}));await done
  late.resolve(Response.json({...info,received:3,total:4,attempt:4}));await pending
  assert.match(ui.state().message,/校验失败/);assert.equal(ui.polls.size,0);assert.equal(ui.calls.length,0)
})
test('distinct download failures never invoke installation',async()=>{
  for(const [error,label] of Object.entries({timeout:'超时',network:'网络连接失败',storage:'写入权限',changed:'版本已变化',download:'下载失败'})){
    const ui=setup(()=>Response.json({error},{status:500}));await ui.run()
    assert.ok(ui.state().message.includes(label));assert.equal(ui.calls.length,0);assert.equal(ui.polls.size,0)
  }
})
test('disposal cancels polling and prevents installation',async()=>{
  const ui=setup(()=>Response.json(staged));const done=ui.run();ui.stop();await done
  assert.equal(ui.calls.length,0);assert.equal(ui.polls.size,0)
})
test('installer failures are separate from download failures',async()=>{
  const ui=setup(()=>Response.json(staged));await ui.run()
  assert.deepEqual(ui.calls,['file:'+staged.path]);assert.match(ui.state().message,/插件页核对版本/)
})
