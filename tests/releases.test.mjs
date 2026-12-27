import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname,basename} from 'node:path'
import {releaseInfo,releaseService} from '../lib/releases.js'
import {macProxy} from '../lib/transport.js'
const digest=createHash('sha256').update('abc').digest('hex')
const name='dsh-fairy-workspace-1.3.10.tgz'
const asset={name,size:3,digest:'sha256:'+digest,state:'uploaded',browser_download_url:'https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.10/'+name}
const data={tag_name:'v1.3.10',draft:false,prerelease:false,assets:[asset]}
test('macOS static proxies respect enable flags',()=>{
  const text='  HTTPSEnable : 1\n  HTTPSProxy : 127.0.0.1\n  HTTPSPort : 7897\n'
  assert.equal(macProxy(text),'http://127.0.0.1:7897')
  assert.equal(macProxy(text.replace('Enable : 1','Enable : 0')),undefined)
})
test('timeout and network retries are bounded and clear progress',async()=>{
  let calls=0;const delays=[]
  const s=releaseService(async url=>{
    if(url!==asset.browser_download_url)return Response.json(data)
    assert.equal(s.progress().attempt,++calls)
    throw calls===4?new DOMException('timeout','TimeoutError'):Error('offline')
  },undefined,'1.3.1',ms=>delays.push(ms))
  await assert.rejects(s.stage('1.3.10',digest),{kind:'timeout'})
  assert.deepEqual(delays,[500,1000,2000]);assert.deepEqual(s.progress(),{})
})
test('progress tracks received bytes and a corrupted package is never retried',async()=>{
  const s=releaseService(async url=>url!==asset.browser_download_url?Response.json(data):{ok:true,body:(async function*(){
    yield Buffer.from('a');assert.deepEqual(s.progress(),{digest,attempt:1,total:3,received:1});yield Buffer.from('bd')
  })()},undefined,'1.3.1',()=>assert.fail('unexpected retry'))
  await assert.rejects(s.stage('1.3.10',digest),{kind:'checksum'});assert.deepEqual(s.progress(),{})
})
test('only newer numeric stable releases',()=>{
  assert.equal(releaseInfo(data,'1.3.9').available,true)
  for(const v of ['1.3.10','1.4.0','2.0.0'])assert.equal(releaseInfo(data,v).available,false)
  for(const patch of [{draft:true},{prerelease:true},{tag_name:'v1.4.0-beta'},{assets:[]}])assert.throws(()=>releaseInfo({...data,...patch},'1.3.9'))
  for(const patch of [{browser_download_url:'https://example.org'},{size:1e9},{digest:null},{state:'new'}])assert.throws(()=>releaseInfo({...data,assets:[{...asset,...patch}]},'1.3.9'))
})
test('cache and merge concurrent checks for one day',async t=>{
  let requests=0,now=100
  t.mock.method(Date,'now',()=>now)
  const s=releaseService(async()=>{requests++;return Response.json(data)},undefined,'1.3.9')
  await Promise.all([s.check(),s.check()]);now+=86399999;await s.check();assert.equal(requests,1)
  now++;await s.check();assert.equal(requests,2)
})
test('reject stale requests and tampered downloads before staging',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'fairy-update-'))
  t.after(async()=>{assert.equal(dirname(dir),tmpdir());assert.match(basename(dir),/^fairy-update-\w+$/);await rm(dir,{recursive:true})})
  let body='bad',downloads=0
  const s=releaseService(async url=>url===asset.browser_download_url?(downloads++,new Response(body)):Response.json(data),dir,'1.3.9')
  await assert.rejects(s.stage('1.3.11',digest));assert.equal(downloads,0)
  const download=()=>s.stage('1.3.10',digest)
  await assert.rejects(download(),/checksum/);body='abcd';await assert.rejects(download(),/oversize/)
  body='abc';const [result]=await Promise.all([download(),download()]);assert.equal(downloads,3)
  assert.equal(await readFile(result.path,'utf8'),'abc')
})
