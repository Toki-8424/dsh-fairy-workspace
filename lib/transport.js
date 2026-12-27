import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'

const windows=process.platform==='win32'
const binary=name=>windows?join(process.env.SystemRoot||'C:\\Windows','System32',name+'.exe'):'/usr/bin/'+name
const run=async(name,args)=>(await promisify(execFile)(binary(name),args,{timeout:2000,windowsHide:true})).stdout
export function macProxy(text){
  const values=Object.fromEntries([...text.matchAll(/^\s*(\w+) : (\S+)\s*$/gm)].map(m=>[m[1],m[2]]))
  for(const [key,scheme] of [['HTTPS','http'],['SOCKS','socks5h']]){
    if(values[key+'Enable']==='1')return `${scheme}://${values[key+'Proxy']}:${values[key+'Port']}`
  }
}
async function systemProxy(){
  try{
    let value=process.env.https_proxy||process.env.HTTPS_PROXY||process.env.all_proxy||process.env.ALL_PROXY
    if(!value && process.platform==='darwin')value=macProxy((await promisify(execFile)('/usr/sbin/scutil',['--proxy'],{timeout:2000})).stdout)
    if(!value && windows){
      const key='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
      const query=name=>run('reg',['query',key,'/v',name])
      if(/REG_DWORD\s+0x1\s*$/i.test(await query('ProxyEnable'))){
        const server=(await query('ProxyServer')).match(/REG_SZ\s+([^\r\n]+)/i)?.[1].trim()
        const host=server?.includes('=')?server.match(/(?:^|;)\s*https=([^;]+)/i)?.[1]:server
        if(host)value='http://'+host
      }
    }
    if(value && /^(https?|socks5h?):\/\/[\w.\[\]:-]+\/?$/i.test(value))return new URL(value).href
  }catch{} // No readable static proxy. Keep the native transport.
}

// Only used for the fixed public GitHub endpoints. Never forward session headers.
export async function githubRequest(url,options){
  const proxy=await systemProxy()
  if(!proxy)return fetch(url,options)
  const args=['-q','--silent','--fail','--http1.1','--proto','=https','--proto-redir','=https','--connect-timeout','10','--proxy',proxy]
  if(options.redirect!=='error')args.push('--location','--max-redirs','5')
  const child=spawn(binary('curl'),[...args,url],{windowsHide:true,signal:options.signal,stdio:['ignore','pipe','ignore']})
  const exit=new Promise(resolve=>{
    child.once('error',()=>resolve(-1))
    child.once('close',code=>resolve(code))
  })
  async function* stream(){
    try{
      yield* child.stdout
      const code=await exit
      if(code!==0)throw Object.assign(Error('GitHub request failed'),{kind:code===28?'timeout':code===22?'download':'network'})
    }finally{if(child.exitCode===null)child.kill()}
  }
  return {ok:true,body:stream(),async json(){
    const parts=[];let size=0
    for await(const chunk of this.body){if((size+=chunk.length)>4194304)throw Error('metadata too large');parts.push(chunk)}
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  }}
}
