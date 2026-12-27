import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, writeFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { HOME } from './storage.js'
import { githubRequest } from './transport.js'
import { setTimeout as pause } from 'node:timers/promises'

const repo='Toki-8424/dsh-fairy-workspace'
const latest=`https://api.github.com/repos/${repo}/releases/latest`
const installed=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version
const stable=/^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/
const hash=data=>createHash('sha256').update(data).digest('hex')
export function releaseInfo(data,current=installed){
  const version=data?.tag_name?.slice(1)
  if(!stable.test(current)||!stable.test(version)||data.tag_name!=='v'+version||data.draft!==false||data.prerelease!==false)throw Error('invalid release')
  const parts=current.split('.').map(Number)
  const delta=version.split('.').map((v,i)=>Number(v)-parts[i]).find(n=>n!==0)
  if(!(delta>0))return {current,available:false}
  const filename=`dsh-fairy-workspace-${version}.tgz`
  const url=`https://github.com/${repo}/releases/download/v${version}/${filename}`
  const asset=data.assets?.find(a=>a.name===filename&&a.state==='uploaded'&&a.browser_download_url===url)
  if(!asset||!/^sha256:[a-f0-9]{64}$/.test(asset.digest)||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>64*1024*1024)throw Error('missing verified package')
  return {current,version,available:true,notes:String(data.body||'').slice(0,12000),filename,url,digest:asset.digest.slice(7),size:asset.size}
}

function networkError(e){
  return e.kind||(/timeout/i.test(e.name+' '+e.cause?.code)?'timeout':'network')
}
export function releaseService(request=githubRequest,dir=join(HOME,'updates'),current=installed,wait=pause){
  let progress=null
  let cached,checked=0,pending
  const downloads=new Map()
  async function check(force=false){
    if(pending)return pending
    if(cached&&Date.now()-checked<(force?30000:86400000))return cached
    pending=(async()=>{
      const res=await request(latest,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{accept:'application/vnd.github+json','user-agent':'dsh-fairy-workspace'}})
      if(!res.ok)throw Error('github unavailable')
      cached=releaseInfo(await res.json(),current);checked=Date.now()
      return cached
    })().finally(()=>{pending=null})
    return pending
  }
  async function stage(version,digest){
    const info=await check().catch(e=>{throw Object.assign(e,{kind:networkError(e)})})
    if(!info.available||info.version!==version||info.digest!==digest)throw Object.assign(Error('release changed'),{kind:'changed'})
    const key=version+digest
    if(downloads.has(key))return downloads.get(key)
    const download=(async()=>{
      let bytes
      for(let attempt=1;attempt<=4;attempt++){
        const status=progress={digest,received:0,total:info.size,attempt}
        const signal=AbortSignal.timeout(50000)
        try{
          const res=await request(info.url,{signal})
          if(!res.ok)throw Object.assign(Error('download failed'),{kind:'download',permanent:res.status<500})
          const chunks=[]
          for await(const chunk of res.body){
            if((status.received+=chunk.length)>info.size)throw Object.assign(Error('oversize'),{kind:'checksum'})
            chunks.push(chunk)
          }
          bytes=Buffer.concat(chunks)
          if(bytes.length!==info.size||hash(bytes)!==info.digest)throw Object.assign(Error('checksum mismatch'),{kind:'checksum'})
          break
        }catch(e){
          const kind=signal.aborted?'timeout':networkError(e)
          if(kind==='checksum'||e.permanent||attempt===4)throw Object.assign(e,{kind})
          await wait(500*2**(attempt-1))
        }
      }
      // The saved profile may reference this local tarball on future restarts.
      const folder=join(dir,info.digest),path=join(folder,info.filename)
      await mkdir(folder,{recursive:true,mode:0o700})
      const temp=path+'.'+randomUUID()
      try{
        await writeFile(temp,bytes,{flag:'wx',mode:0o600})
        await rename(temp,path)
      }finally{await unlink(temp).catch(()=>{})}
      return {path,version:info.version,digest:info.digest}
    })().finally(()=>{downloads.delete(key);if(progress?.digest===digest)progress=null})
    downloads.set(key,download)
    return download
  }
  return {check,stage,progress:()=>progress||{}}
}
