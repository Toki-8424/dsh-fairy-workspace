// Adapted from SkyWingDN (c) 2026. SPDX-License-Identifier: LicenseRef-MITNC-1.0
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { get } from 'node:http'

const maxAge = 15 * 60_000
const maxBytes = 4 * 1024 * 1024
const directory = () => process.env.FAIRY_MAGPIE_DIR || join(homedir(), '.config', 'magpie')
const norm = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
const safeLabel = value => typeof value === 'string' && /^[\p{L}\p{N} ._+()\-/￥$%]{1,48}$/u.test(value) ? value : ''
async function localJSON(path) {
  const info = await stat(path)
  if (!info.isFile() || info.size > maxBytes) throw Error('invalid snapshot')
  return JSON.parse(await readFile(path, 'utf8'))
}
function period(name) {
  const normalized = norm(name)
  const span = normalized.match(/^(\d+) (minute|hour|day|week|month)s?$/)
  if (span) return span[1]+' '+({minute:'分钟',hour:'小时',day:'天',week:'周',month:'个月'})[span[2]]
  return new Map([['weekly','每周'],['monthly','每月'],['daily','每天'],['hourly','每小时'],['credits','积分'],['total credits','总积分']]).get(normalized) || safeLabel(name) || '额度'
}
function allows(scope, model) {
  if (!scope) return true
  const {models,notModels} = scope
  if (models != null && (!Array.isArray(models) || (models.length && !models.some(m=>norm(m)===model)))) return false
  return notModels == null || (Array.isArray(notModels) && !notModels.some(m=>norm(m)===model))
}
function summary(q, model, now, spans, at) {
  const age = now - Date.parse(q?.readAt ?? at)
  if (!q || q.error || !(age>=-60000 && age<=maxAge) || (q.until!=null && !(Date.parse(q.until)>now))) return null
  const windows = []
  if (Array.isArray(q.windows)) q.windows.forEach((w,i)=>{
    if (!w || w.aside || w.text || spans?.[i]?.aside || !allows(spans?.[i],model) || !allows(w,model)) return
    const reset = w.resetsAt == null ? null : Date.parse(w.resetsAt)
    if (reset !== null && !(reset > now)) return
    const {amount,limit}=w
    const counted = Number.isFinite(amount) && Number.isFinite(limit) && limit>0 && amount>=0
    const used = w.used ?? (Number.isFinite(w.remaining) ? 100-w.remaining : counted ? amount/limit*100 : null)
    if (!Number.isFinite(used) || used<0 || (used>100 && !(counted && amount>=limit))) return
    windows.push({label:period(w.name), remaining:Math.round(Math.max(0,100-used)*10)/10,
      count:counted ? Math.max(0,limit-amount) : null, limit:counted ? limit : null, reset})
  })
  const b = q.balance
  const value = typeof b==='object' ? b?.remaining ?? b?.amount : b
  const balance = Number.isFinite(value) ? {value,unit:safeLabel(b?.currency || b?.unit || q.currency)} : null
  if (!windows.length && !balance) return null
  return {windows,...(balance ? {balance} : {})}
}

// The caller cannot supply a gateway URL. No credentials, redirects or proxy requests.
async function portFor(dir) {
  if (process.env.FAIRY_MAGPIE_PORT) return Number(process.env.FAIRY_MAGPIE_PORT)
  try {
    const {addr} = await localJSON(join(dir,'gateway.json'))
    const match = /^(?:127\.0\.0\.1|localhost|0\.0\.0\.0|\[::\]|):([0-9]{1,5})$/.exec(addr)
    return match ? Number(match[1]) : 3425
  } catch { return 3425 }
}
function load(port,path) {
  return new Promise((resolve,reject)=>{
    const req=get({hostname:'127.0.0.1',port,path,agent:false,signal:AbortSignal.timeout(1800)}, async res=>{
      try {
        if (res.statusCode!==200) { res.destroy(); return resolve(null) }
        let size=0
        const chunks=[]
        for await (const chunk of res) {
          size+=chunk.length
          if (size>maxBytes) throw Error('response too large')
          chunks.push(chunk)
        }
        const body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
        const data=Array.isArray(body) ? body : body?.data
        resolve(Array.isArray(data) ? data : null)
      } catch { resolve(null) }
    })
    req.once('error',reject)
  })
}
const pending=new Map()
async function gateway(port) {
  if (!Number.isInteger(port) || port<1 || port>65535) return null
  if (!pending.has(port)) pending.set(port,Promise.all([
    load(port,'/v1/magpie/accounts?models=1'), load(port,'/v1/magpie/quotas?kept=1')
  ]).finally(()=>pending.delete(port)))
  return pending.get(port)
}
export async function readModelQuota(provider, model, dir=directory()) {
  provider=norm(provider); model=norm(model)
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(provider) || ['auto','group','magpie'].includes(provider) ||
      !/^[\p{L}\p{N}][\p{L}\p{N}._+:/-]{0,191}$/u.test(model)) return null
  try {
    const result=await gateway(await portFor(dir))
    if (!result || !result[0] || !result[1]) return null
    const [accounts,quotas]=result
    const pins=new Set(accounts.filter(a=>a?.on===true && norm(a.provider)===provider && typeof a.pin==='string' && a.pin &&
      Array.isArray(a.models) && a.models.some(m=>norm(m)===model)).map(a=>a.pin))
    const cards=[]
    let index=0
    for (const pin of pins) {
      ++index
      const matches=quotas.filter(q=>q?.pin===pin && norm(q.provider)===provider)
      if (matches.length!==1) continue
      const card=summary(matches[0],model,Date.now())
      if (card) cards.push({index,...card})
    }
    return cards.length ? {source:'gateway',total:pins.size,cards} : null
  } catch (err) {
    // Never bypass explicit denials or a missing model on a reachable gateway.
    if (!['ECONNREFUSED','ETIMEDOUT','ABORT_ERR'].includes(err?.code)) return null
    try {
      const rows=Object.values(await localJSON(join(dir,'quotas.json'))).filter(r=>norm(r?.quota?.provider)===provider)
      const cards=rows.map(r=>summary(r.quota,model,Date.now(),r.spans,r.at)).filter(Boolean)
      return cards.length===1 ? {source:'cache',total:1,cards:[{index:1,...cards[0]}]} : null
    } catch { return null }
  }
}

// Keep the v1.1 response shape only for clients without a selected route.
export async function readQuota(file=join(directory(),'quotas.json')) {
  const legacy={codex:null,zcode:null}
  try {
    const rows=Object.values(await localJSON(file))
    for (const [provider,model,plan,title,labels] of [
      ['codex','gpt-6.3-astra','prolite','Codex Pro Lite',['7 天']],
      ['zcode','glm-5.3-flash','GLM Coding Lite','GLM Coding Lite',['5 小时','每周']]
    ]) {
      const matches=rows.filter(r=>r?.quota?.provider===provider).map(r=>({plan:r.quota.plan,card:summary(r.quota,model,Date.now(),r.spans,r.at)})).filter(r=>r.card)
      if (matches.length!==1 || matches[0].plan!==plan) continue
      const windows=labels.flatMap(label=>{
        const list=matches[0].card.windows.filter(w=>w.label===label && w.reset)
        return list.length===1 ? list : []
      })
      if (windows.length) legacy[provider]={plan:title,windows}
    }
  } catch {}
  return legacy
}
