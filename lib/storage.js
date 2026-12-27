import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lstat, readdir } from 'node:fs/promises'
import { createReadStream, existsSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'

export const HOME = resolve(process.env.DSH_HOME || join(homedir(), '.dsh'), 'fairy-workspace')
export const CACHE = resolve(process.env.FAIRY_CACHE_DIR || join(HOME, 'cache'))
const ASSETS = fileURLToPath(new URL('../assets/',import.meta.url))
const localMedia = join(HOME, 'media')
// Keep existing user libraries isolated, including intentionally empty libraries.
const MEDIA = resolve(process.env.FAIRY_WORKSPACE_MEDIA_DIR ||
  (existsSync(localMedia) ? localMedia : join(ASSETS,'media')))
const greeting = /^[^/\\:\x00-\x1f.][^/\\:\x00-\x1f]*\.(wav|mp3|ogg)$/i
const types = { '.mp4':'video/mp4', '.wav':'audio/wav', '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml' }

async function regular(path) {
  const info = await lstat(path).catch(()=>null)
  return info?.isFile() && info.size ? info : null
}
async function voiceDir() {
  const path = join(MEDIA,'voice')
  return (await lstat(path).catch(()=>null))?.isDirectory() ? path : null
}
export async function media() {
  const dir = await voiceDir()
  const entries = dir ? await readdir(dir,{withFileTypes:true}).catch(()=>[]) : []
  return {
    boot: Boolean(await regular(join(MEDIA,'boot-opt.mp4'))),
    poster: Boolean(await regular(join(MEDIA,'poster.jpg'))),
    greetings: entries.filter(e=>e.isFile() && greeting.test(e.name)).map(e=>e.name).sort(),
  }
}
async function locate(path,audio) {
  if (audio) return /^[a-f0-9]{40}\.wav$/.test(path) ? join(CACHE,path) : null
  if (path==='boot-opt.mp4' || path==='poster.jpg') return join(MEDIA,path)
  if (path.startsWith('voice/') && greeting.test(path.slice(6)) && await voiceDir()) return join(MEDIA,path)
  if (/^(?:anton\/)?[\w.-]+\.(?:woff2|webp|jpg|png|svg)$/.test(path)) return join(ASSETS,path)
}
export async function serve(req,res,prefix,audio) {
  let path
  try { path = decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(prefix.length)) } catch {}
  const file = path?.startsWith('/') && await locate(path.slice(1),audio)
  const info = file && await regular(file)
  if (!info) { res.writeHead(404); return res.end() }
  const {size,mtimeMs} = info
  const etag = `"${size}-${mtimeMs}"`
  const headers = {
    'content-type':types[extname(file).toLowerCase()], 'x-content-type-options':'nosniff',
    'accept-ranges':'bytes', 'last-modified':info.mtime.toUTCString(), etag,
    'cache-control':audio ? 'private, no-store' : 'private, max-age=0, must-revalidate',
  }
  const h = req.headers || {}
  const fresh = date=>Date.parse(date) >= Math.floor(mtimeMs/1000)*1000
  if (h['if-none-match'] ? h['if-none-match'].split(',').some(t=>['*',etag].includes(t.trim().replace(/^W\//,''))) : fresh(h['if-modified-since'])) {
    res.writeHead(304,headers); return res.end()
  }
  let start = 0, end = size-1, status = 200
  const condition = h['if-range']
  if (h.range && req.method==='GET' && (!condition || condition===etag || fresh(condition))) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(h.range)
    if (match && (match[1] || match[2])) {
      start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]))
      if (match[1] && match[2]) end = Math.min(end,Number(match[2]))
      if (start>end) { res.writeHead(416,{'content-range':`bytes */${size}`}); return res.end() }
      status = 206
      headers['content-range'] = `bytes ${start}-${end}/${size}`
    }
  }
  res.writeHead(status,{...headers,'content-length':end-start+1})
  if (req.method==='HEAD') return res.end()
  await pipeline(createReadStream(file,{start,end}),res).catch(()=>res.destroy())
}
