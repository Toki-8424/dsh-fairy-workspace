import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,writeFile,rm,mkdtemp,symlink,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname,basename} from 'node:path'
import {Readable,Writable} from 'node:stream'

const tmp = await mkdtemp(join(tmpdir(),'fairy-host-'))
const media = join(tmp,'media')
Object.assign(process.env,{HOME:tmp,USERPROFILE:tmp,DSH_HOME:tmp,FAIRY_WORKSPACE_MEDIA_DIR:media,FAIRY_CACHE_DIR:join(tmp,'cache')})
delete process.env.FAIRY_VOICE_HOME
delete process.env.FAIRY_TTS_DIR
const {apply,name,createMoodTracker} = await import('../index.js')
const routes = new Map(), dispose = []
apply({effect(fn){dispose.push(fn())},webServer:{register(r){routes.set(r.path,r);return ()=>routes.delete(r.path)}}})
after(async()=>{
  for (const fn of dispose.reverse()) fn()
  assert.equal(routes.size,0)
  assert.equal(dirname(tmp),tmpdir())
  assert.match(basename(tmp),/^fairy-host-\w+$/)
  await rm(tmp,{recursive:true,force:true})
})
async function call(path,method='GET',input,headers={'content-type':'application/json'},remoteAddress) {
  const url = '/fairy-workspace/'+path
  const route = routes.get(url.split(/[?]/)[0]) || routes.get('/fairy-workspace/'+path.split('/')[0])
  const req = Object.assign(Readable.from(input ? [Buffer.from(JSON.stringify(input))] : []),{method,url,headers})
  if(remoteAddress)req.socket={remoteAddress}
  let data='',status,response
  const res = new Writable({write(buf,_,cb){data+=buf.toString();cb()}})
  res.writeHead = (code,h={})=>{status=code;response=h}
  await route.handler(req,res)
  return {status,headers:response,data:response['content-type']?.includes('json') ? JSON.parse(data) : data}
}
test('isolated registration and no startup writes',async()=>{
  assert.equal(name,'fairy-workspace')
  assert.deepEqual([...routes.keys()].sort(),['assets','audio','engine','eva-quota','health','media','mood','release','release-download','release-progress','tts','voice-home'].map(k=>'/fairy-workspace/'+k))
  assert.deepEqual((await call('release-progress')).data,{})
  assert.equal((await call('release-download')).status,405)
  assert.equal((await call('release-download','POST',{})).status,403)
  assert.equal((await call('release-download','POST',{}, {'sec-fetch-site':'cross-site','x-fairy-action':'download'})).status,403)
  assert.deepEqual(await readdir(tmp),[])
})
test('only desktop loopback may omit origin metadata, and still needs JSON and action',async()=>{
  const post=(extra={},ip='127.0.0.1')=>call('release-download','POST',{}, {host:'127.0.0.1:56310','x-fairy-action':'download','content-type':'text/plain',...extra},ip)
  // Invalid content type stops before any external request, after the origin check.
  assert.equal((await post()).status,400)
  assert.equal((await post({'sec-fetch-site':'same-origin'})).status,400)
  for(const h of [{origin:'https://other.invalid'},{'sec-fetch-site':'same-site'},{'sec-fetch-site':'cross-site'},{host:'other.invalid:56310'},{'x-fairy-action':''}])assert.equal((await post(h)).status,403)
  assert.equal((await post({},'192.0.2.1')).status,403)
})
test('fresh unique quota windows only, without account data',async()=>{
  const file = join(tmp,'.config','magpie','quotas.json')
  await mkdir(dirname(file),{recursive:true})
  const empty = {codex:null,zcode:null}
  assert.equal((await call('eva-quota','POST')).status,405)
  assert.deepEqual((await call('eva-quota')).data,empty)
  const reset=Date.now()+3600000, resetsAt=new Date(reset).toISOString(), at=new Date().toISOString()
  const c={at,quota:{provider:'codex',plan:'prolite',user:'private',windows:[{name:'7 days',used:10,resetsAt}]}}
  const z={at,quota:{provider:'zcode',plan:'GLM Coding Lite',windows:[{name:'Weekly',used:71.83,amount:7183,limit:10000,resetsAt},{name:'5 hours',used:3.55,amount:71,limit:2000,resetsAt}]}}
  const read = async obj=>{await writeFile(file,JSON.stringify(obj));return (await call('eva-quota')).data}
  assert.deepEqual(await read({c,z}),{codex:{plan:'Codex Pro Lite',windows:[{label:'7 天',remaining:90,count:null,limit:null,reset}]},zcode:{plan:'GLM Coding Lite',windows:[{label:'5 小时',remaining:96.5,count:1929,limit:2000,reset},{label:'每周',remaining:28.2,count:2817,limit:10000,reset}]}})
  assert.deepEqual(await read({c,c2:c,z,z2:z}),empty)
  c.quota.readAt=new Date(0).toISOString();z.quota.until=new Date(0).toISOString()
  assert.deepEqual(await read({c,z}),empty)
  await writeFile(file,'{');assert.deepEqual((await call('eva-quota')).data,empty)
})
test('optional media, streaming, validators, symlinks and range boundaries',async()=>{
  assert.deepEqual((await call('media')).data,{boot:false,poster:false,greetings:[]})
  await mkdir(join(media,'voice'),{recursive:true})
  await writeFile(join(media,'voice','欢迎.wav'),'wav')
  await writeFile(join(media,'boot-opt.mp4'),'0123456789')
  if (process.platform!=='win32') await symlink(join(media,'boot-opt.mp4'),join(media,'voice','link.wav'))
  assert.deepEqual((await call('media')).data,{boot:true,poster:false,greetings:['欢迎.wav']})
  assert.equal((await call('assets/voice/欢迎.wav')).data,'wav')
  for (const p of ['voice/link.wav','voice/%2e%2e%2fboot-opt.mp4','%xx','voice/a.txt']) assert.equal((await call('assets/'+p)).status,404)
  const video='assets/boot-opt.mp4'
  const head=await call(video,'HEAD');assert.equal(head.headers['content-length'],10);assert.equal(head.data,'')
  assert.equal((await call(video,'GET',null,{'if-none-match':head.headers.etag})).status,304)
  assert.equal((await call(video,'GET',null,{range:'bytes=-2'})).data,'89')
  assert.equal((await call(video,'GET',null,{range:'bytes=1-3'})).data,'123')
  assert.equal((await call(video,'GET',null,{range:'bytes=18-'})).status,416)
})
test('event fallback, authoritative registry and private session ids',t=>{
  let now=100000
  t.mock.method(Date,'now',()=>now)
  const handlers={};const ctx={on:(k,f)=>handlers[k]=f}
  const mood=createMoodTracker(ctx)
  handlers['agent/status']({agent:{id:'secret'},status:'running'})
  assert.equal(mood().mood,'thinking');now+=3000;assert.equal(mood().mood,'working')
  assert.ok(!JSON.stringify(mood()).includes('secret'))
  ctx.agents={list:()=>[]};now+=500;assert.equal(mood().mood,'done');now+=3000;assert.equal(mood().mood,'idle')
})
test('voice opt-in, POST controls, deduplicated synthesis and cache',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    if (url.endsWith('/health')) return Response.json({ready:true})
    calls++
    const {text,out} = JSON.parse(opts.body)
    assert.equal(text,'test');await writeFile(out,'wave');return Response.json({seconds:1})
  })
  assert.equal((await call('voice-home')).data.home,'')
  assert.equal((await call('voice-home','POST',{home:tmp})).status,400)
  assert.equal((await call('voice-home','POST',{home:''},{'content-type':'text/plain'})).status,400)
  assert.equal((await call('voice-home','POST',{home:''},{'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await call('engine?action=start')).status,405)
  assert.equal((await call('tts','POST',{text:''})).status,400)
  const post=()=>call('tts','POST',{text:'**test**'})
  const [a,b] = await Promise.all([post(),post()])
  assert.ok(a.data.ok);assert.equal(a.data.url,b.data.url)
  assert.equal((await post()).data.cached,true);assert.equal(calls,1)
  assert.equal((await call(a.data.url.slice('/fairy-workspace/'.length))).data,'wave')
  assert.equal((await call('engine?action=stop','POST')).data.stopped,false)
})
