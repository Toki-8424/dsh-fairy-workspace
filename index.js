// Adapted from SkyWingDN (c) 2026. SPDX-License-Identifier: LicenseRef-MITNC-1.0
import { readQuota, readModelQuota } from './lib/quota.js'
import { media, serve } from './lib/storage.js'
import { createVoice } from './lib/voice.js'
import { releaseService } from './lib/releases.js'

export const name = 'fairy-workspace'
export const inject = ['webServer']

export function createMoodTracker(ctx) {
  const active = new Map()
  function mark(id,running) {
    if (!id) return
    if (!running) { active.delete(id); return }
    const now = Date.now()
    if (now-active.get(id)<1000) return
    active.delete(id)
    active.set(id,now)
    if (active.size>256) active.delete(active.keys().next().value)
  }
  ctx.on?.('api-session/status',mark)
  ctx.on?.('agent/status',p=>mark(p?.agent?.id,p?.status==='running'))
  ctx.on?.('agent/disposed',p=>mark(p?.agent?.id,false))
  ctx.on?.('session/disposed',s=>mark(s?.id,false))
  ctx.on?.('agent/assistant-stream',p=>mark(p?.agent?.id,true))
  ctx.on?.('session/event',(session,event)=>{
    if (/^(turn\/end|session\/end-seed)$/.test(event?.type)) mark(session?.id,false)
    else if (/^(turn\/start|step\/(start|end)|assistant\/(attempt|message)|request\/(header|context)|tool\/(call|result|ptc-dispatch|ptc-dispatch-start)|system\/message|compaction\/(start|summary)|approval\/(asked|decided))$/.test(event?.type)) mark(session?.id,true)
  })
  let since = 0, doneAt = 0, checked = 0, value
  return function snapshot() {
    const now = Date.now()
    if (value && now-checked<300) return value
    checked = now
    for (const [id,last] of active) if (now-last>600000) active.delete(id)
    let running = active.size>0
    try {
      const agents = (ctx.get?.('agents') ?? ctx.agents)?.list()
      if (Array.isArray(agents)) running = agents.some(a=>typeof a?.status==='string'
        ? a.status==='running' : !!a?.phase?.kind && !['idle','maintenance'].includes(a.phase.kind))
    } catch {}
    if (running && !since) since = now
    if (!running && since) { doneAt = now; since = 0 }
    const elapsed = running ? now-since : 0
    const mood = running ? (elapsed>2500?'working':'thinking') : (doneAt && now-doneAt<2400?'done':'idle')
    return value = {mood,running,elapsed,doneAt}
  }
}

function json(res,status,value) {
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'})
  res.end(JSON.stringify(value))
}
async function body(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers?.['content-type'])) throw new SyntaxError('expected JSON')
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length>65536) throw new SyntaxError('body too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
export function apply(ctx) {
  if (!ctx.webServer) return
  const voice = createVoice()
  const mood = createMoodTracker(ctx)
  ctx.effect(()=>()=>{ voice.stop() })
  function register(key,methods,handle,kind='exact') {
    const path = '/fairy-workspace/'+key
    ctx.effect(()=>ctx.webServer.register({kind,path,async handler(req,res) {
      if (!methods.includes(req.method)) return json(res,405,{error:'method not allowed'})
      if (req.method==='POST' && req.headers?.['sec-fetch-site']==='cross-site') return json(res,403,{error:'forbidden'})
      try {
        if (kind==='prefix') return await serve(req,res,path,key==='audio')
        let status = 200
        const result = await handle(req,code=>{status=code})
        json(res,status,result)
      } catch (err) {
        if (!res.headersSent) json(res,err instanceof SyntaxError ? 400 : key==='tts' ? 502 : 500,{ok:false,error:'请求失败'})
      }
    }}))
  }
  const get = ['GET']
  const releases=releaseService()
  register('release',get,req=>releases.check(new URL(req.url,'http://localhost').searchParams.get('manual')==='1'))
  register('release-progress',get,()=>releases.progress())
  register('release-download',['POST'],async (req,status)=>{
    // Desktop checks dsh-app://app, then strips Origin and Sec-Fetch-Site.
    // Only accept that header shape on the authenticated loopback route.
    const site=req.headers['sec-fetch-site']
    const desktop=site===undefined && req.headers.origin===undefined &&
      ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress) &&
      /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(req.headers.host||'')
    if(req.headers['x-fairy-action']!=='download'||(site!=='same-origin'&&!desktop)){
      status(403);return {error:'forbidden'}
    }
    const {version,digest}=await body(req)
    try{return await releases.stage(version,digest)}catch(e){
      status(502)
      return {error:['timeout','network','checksum','changed','download'].includes(e.kind)?e.kind:'storage'}
    }
  })
  register('assets',['GET','HEAD'],null,'prefix')
  register('audio',['GET','HEAD'],null,'prefix')
  register('media',get,media)
  register('mood',get,mood)
  register('health',get,voice.check)
  register('eva-quota',get,req=>{
    const params = new URL(req.url,'http://localhost').searchParams
    if (!params.size) return readQuota() // 1.1 clients during a hot upgrade
    return readModelQuota(params.get('provider'),params.get('model'))
  })
  register('voice-home',['GET','POST'],async (req,status)=>{
    if (req.method==='GET') return voice.home()
    const input = await body(req)
    if (!input) throw new SyntaxError()
    const info = voice.home(input)
    if (!input.probe && !info.ok) status(400)
    return info
  })
  register('engine',['GET','POST'],(req,status)=>{
    const action = new URL(req.url,'http://localhost').searchParams.get('action') || 'status'
    if (action!=='status' && (req.method!=='POST' || !['start','stop'].includes(action))) {
      status(405)
      return {ok:false,error:'POST required'}
    }
    return voice.engine(action)
  })
  register('tts',['POST'],async (req,status)=>{
    const result = await voice.speak((await body(req))?.text)
    if (!result.ok) status(400)
    return result
  })
}
