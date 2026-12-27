import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { readModelQuota } from '../lib/quota.js'
import { apply } from '../index.js'

const provider='example-cloud', model='Novel-3.0'
const account = pin=>({provider,pin,on:true,models:[model],user:'hidden@example.invalid'})
const quota = (pin,extra={})=>({provider,pin,user:'private',readAt:new Date().toISOString(),windows:[
  {name:'Monthly',used:23.14,amount:23.14,limit:100}, {name:'Daily',remaining:40},
  {name:'Ignored',used:99,aside:true}, {name:'Expired',used:10,resetsAt:new Date(0).toISOString()}
],...extra})
async function setup(t, rows, quotas, code=200) {
  const dir=await mkdtemp(join(tmpdir(),'fairy-quota-'))
  const paths=[]
  const server=createServer((req,res)=>{
    paths.push(req.url)
    res.writeHead(code,{'content-type':'application/json'})
    res.end(JSON.stringify({data:req.url.includes('accounts')?rows:quotas}))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const addr='127.0.0.1:'+server.address().port
  await writeFile(join(dir,'gateway.json'),JSON.stringify({addr}))
  const before={...process.env}
  process.env.FAIRY_MAGPIE_DIR=dir
  delete process.env.FAIRY_MAGPIE_PORT
  t.after(async()=>{
    if(server.listening)server.close()
    for(const key of ['FAIRY_MAGPIE_DIR','FAIRY_MAGPIE_PORT']) {
      if(before[key]===undefined) delete process.env[key]; else process.env[key]=before[key]
    }
    assert.ok(dir.startsWith(join(tmpdir(),'fairy-quota-')))
    await rm(dir,{recursive:true,force:true})
  })
  return {server,paths,dir}
}

test('model-specific plugin route uses local custom port and strips identities',async t=>{
  const {paths}=await setup(t,[account('secret-a'),{...account('secret-b'),on:false},{...account('secret-c'),models:['other']}],['secret-a','secret-b','secret-c'].map(id=>quota(id)))
  const routes={}
  apply({effect:f=>f(),webServer:{register:({path,handler})=>{routes[path]=handler}}})
  const path='/fairy-workspace/eva-quota'
  let result
  await routes[path]({method:'GET',url:path+'?provider=example-cloud&model=novel-3.0'},{writeHead:code=>assert.equal(code,200),end:s=>{result=JSON.parse(s)}})
  assert.equal(result.total,1)
  assert.deepEqual(result.cards[0].windows.map(w=>[w.label,w.remaining]),[['每月',76.9],['每天',40]])
  assert.doesNotMatch(JSON.stringify(result),/secret|example.invalid|private|user|pin/)
  assert.deepEqual(paths.sort(),['/v1/magpie/accounts?models=1','/v1/magpie/quotas?kept=1'])
})

test('pin and provider matching, independent balances and shared in-flight requests',async t=>{
  const {paths}=await setup(t,['a','b','c','d'].map(account),[quota('a'),quota('b',{windows:[],balance:{amount:2.45,currency:'USD'}}),quota('c',{provider:'different'}),quota('d',{readAt:new Date(0).toISOString()})])
  const [matched,other]=await Promise.all([readModelQuota(provider,model),readModelQuota(provider,'other')])
  assert.equal(other,null)
  assert.equal(paths.length,2)
  assert.equal(matched.total,4)
  assert.equal(matched.cards.length,2)
  assert.deepEqual(matched.cards[1].balance,{value:2.45,unit:'USD'})
  assert.equal(await readModelQuota('auto',model),null)
  assert.equal(await readModelQuota(provider,'x?bad'),null)
})

test('gateway access denial never falls through to file, offline cache respects span restrictions',async t=>{
  const {server,dir}=await setup(t,[],[],403)
  const snap={quota:quota('foo'),spans:[{models:[model]},{notModels:[model]}]}
  const save=data=>writeFile(join(dir,'quotas.json'),JSON.stringify(data))
  await save({snap})
  assert.equal(await readModelQuota(provider,model),null)
  await new Promise(resolve=>server.close(resolve))
  const fallback=await readModelQuota(provider,model)
  assert.equal(fallback.source,'cache')
  assert.deepEqual(fallback.cards[0].windows.map(w=>w.label),['每月'])
  await save({snap,other:snap})
  assert.equal(await readModelQuota(provider,model),null)
})

test('client accepts provider/model routes including nested models, rejects group and bare ID',async()=>{
  const src=await readFile(new URL('../src/quota-ui.js',import.meta.url),'utf8')
  const route=runInNewContext(src+'\nevaProjectionRoute')
  assert.equal(route({provider:'Magpie',model:'example-cloud/Novel-3.0'}),'example-cloud/Novel-3.0')
  assert.equal(route({modelId:'magpie/other-a/vendor/model:beta'}),'other-a/vendor/model:beta')
  for(const model of ['auto/foo','group/bar','unqualified',''])assert.equal(route({provider:'magpie',model}),'')
  assert.equal(route({provider:'other',model:'example-cloud/Novel-3.0'}),'')
  assert.equal(route({provider:{id:'example-cloud'},model:{id:'Novel-3.0'}}),'example-cloud/Novel-3.0')
  const visible=runInNewContext(src+'\nevaLabelRoute')
  assert.equal(visible('选择模型，当前 GPT-6.3 Astra · ChatGPT，推理等级 Default'),'codex/gpt-6.3-astra')
  assert.equal(visible('选择模型，当前 GLM-5.3 Flash · ZCode，推理等级 Default'),'zcode/glm-5.3-flash')
  assert.equal(visible('Select model, current Novel 3 · Example Cloud, reasoning Default'),'example-cloud/novel-3')
  assert.equal(visible('选择模型，当前 Magpie · auto/work，推理等级 Default'),'')
})
