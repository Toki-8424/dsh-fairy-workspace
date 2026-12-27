// Adapted from SkyWingDN (c) 2026. SPDX-License-Identifier: LicenseRef-MITNC-1.0
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import { spawn, spawnSync } from 'node:child_process'
import { isAbsolute, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { HOME, CACHE } from './storage.js'

const VOICE_HINT = join(HOME, 'voice-home.txt')
const TTS_PORT = Number(process.env.FAIRY_TTS_PORT || 9800)
const endpoint = 'http://127.0.0.1:' + TTS_PORT
const IS_WIN = process.platform === 'win32'
const TTS_SPEED = 1.04
const MAX_CHARS = 500

function location() {
  let saved
  try { saved = readFileSync(VOICE_HINT,'utf8').trim() } catch {}
  if (saved) return { home: saved, source: 'settings' }
  const { FAIRY_VOICE_HOME, FAIRY_TTS_DIR } = process.env
  if (FAIRY_VOICE_HOME) return { home: resolve(FAIRY_VOICE_HOME), source: 'env' }
  if (FAIRY_TTS_DIR) return { home: resolve(FAIRY_TTS_DIR), source: 'legacy' }
  return { home: '', source: 'none' }
}

function resolvePython(dir) {
  const options = IS_WIN ? ['python/python.exe','py311/python.exe'] : ['.venv/bin/python','python/bin/python3','venv/bin/python']
  return options.map(item=>join(dir,item)).find(existsSync) || ''
}

function inspectVoiceDir(dir) {
  const empty = { ok: false, home: '', source: location().source, reason: '' }
  if (!dir) return { ...empty, reason: '还没有指定语音引擎目录' }
  if (!isAbsolute(dir) || !existsSync(dir)) return { ...empty, home: dir, reason: '目录不存在：' + dir }
  const server = join(dir, 'fairy_server.py')
  if (!existsSync(server)) return { ...empty, home: dir, reason: '目录里没有 fairy_server.py' }
  const python = resolvePython(dir)
  if (!existsSync(python)) return { ...empty, home: dir, reason: '未找到引擎自带的 Python 解释器' }
  if (!existsSync(join(dir, 'GPT-SoVITS'))) return { ...empty, home: dir, reason: '目录里没有 GPT-SoVITS' }
  return {
    ok: true,
    home: dir,
    source: location().source,
    python,
    server,
    models: existsSync(join(dir, 'models')) ? join(dir, 'models') : '',
    reason: '',
  }
}

function killTreeSync(pid) {
  const id = Number(pid)
  if (!id) return false
  try {
    if (IS_WIN) {
      return spawnSync('taskkill', ['/pid', String(id), '/t', '/f'], { stdio: 'ignore', windowsHide: true }).status === 0
    }
    try {
      process.kill(-id, 'SIGTERM')
    } catch {
      process.kill(id, 'SIGTERM')
    }
    return true
  } catch {
    return false
  }
}

/* 宿主被强杀（任务管理器 / 崩溃 / 升级重启）时，Node 的 exit 事件不会触发，
   引擎就会一直留在后台。这里在拉起引擎时再拉一个 detached 的 watchdog：
   watchdog 和宿主之间有一条 IPC 通道，宿主一死通道断开，它立刻 taskkill 引擎。
   watchdog 不依赖宿主继续执行代码，所以强杀场景也能清理干净。

   watchdog 必须是 Node 而不是 python：它只需要 child_process 和 IPC。
   Electron 宿主的 process.execPath 是 Electron 可执行文件，加上
   ELECTRON_RUN_AS_NODE=1 后就是普通 Node；普通 Node 宿主则原样使用。 */
function startEngineWatchdog(child,onClose) {
  const pid = Number(child?.pid)
  if (!pid) return null
  const code = `
const { spawnSync } = require('node:child_process')
const pid = ${pid}
let done = false
function reap() {
  if (done) return
  done = true
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true })
    } else {
      try { process.kill(-pid, 'SIGTERM') } catch { try { process.kill(pid, 'SIGTERM') } catch {} }
    }
  } catch {}
  process.exit(0)
}
process.on('disconnect', reap)
process.on('SIGTERM', reap)
process.on('SIGINT', reap)
setInterval(() => {
  try { process.kill(pid, 0) } catch { process.exit(0) }
}, 2000)
`
  const env = { ...process.env }
  if (process.versions.electron) env.ELECTRON_RUN_AS_NODE = '1'
  try {
    const watchdog = spawn(process.execPath, ['-e', code], {
      detached: true,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      windowsHide: true,
      env,
    })
    watchdog.unref()
    watchdog.on('error', () => onClose(watchdog))
    watchdog.once('exit', () => onClose(watchdog))
    return watchdog
  } catch {
    return null
  }
}

function stopWatchdog(watchdog) {
  if (!watchdog) return
  /* 先断 IPC，让 watchdog 自己走 reap 分支；断不了再直接结束它。 */
  try {
    watchdog.disconnect()
  } catch {
    try {
      watchdog.kill()
    } catch {}
  }
}

function cleanText(raw) {
  return String(raw ?? '')
    .replace(/```[\s\S]*?```/g, '。')
    .replace(/`[^`]*`/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_~#>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHARS)
}

async function state(signal) {
  try {
    const res = await fetch(endpoint+'/health',{ redirect:'error', signal:AbortSignal.any([signal,AbortSignal.timeout(1500)]) })
    if (!res.ok) throw Error()
    const data = await res.json()
    if (typeof data?.ready!=='boolean' && typeof data?.loading!=='boolean') throw Error()
    const ready = !!data.ready, loading = !!data.loading
    return { up:true, ready, loading, state:ready?'ready':loading?'loading':'error', error:String(data.error || '') }
  } catch {
    return { up:false, loading:false, ready:false, state:'dead', error:'' }
  }
}

export function createVoice() {
  let child, startup, health, engineWatchdog, checkedAt = 0
  let controller = new AbortController()
  let queue = Promise.resolve()
  const pending = new Map()
  const status = () => {
    if (!health || Date.now()-checkedAt>1500) {
      health = state(controller.signal)
      checkedAt = Date.now()
    }
    return health
  }
  function stop() {
    controller.abort()
    controller = new AbortController()
    startup = health = undefined
    pending.clear()
    const owned = child
    child = null
    stopWatchdog(engineWatchdog)
    engineWatchdog = null
    return !!owned && killTreeSync(owned.pid)
  }
  function home(body) {
    if (!body) return inspectVoiceDir(location().home)
    if (typeof body.home!=='string') return {ok:false,reason:'请填写语音引擎目录'}
    const path = body.home.trim().replace(/^"+|"+$/g,'')
    const info = inspectVoiceDir(path)
    if (body.probe || (path && !info.ok)) return info
    if (path) {
      mkdirSync(HOME,{recursive:true,mode:0o700})
      writeFileSync(VOICE_HINT,path+'\n',{mode:0o600})
    } else rmSync(VOICE_HINT,{force:true})
    stop()
    return {...home(), saved:!!path, cleared:!path, ok:true}
  }
  async function launch(signal) {
    const current = await state(signal)
    signal.throwIfAborted()
    if (current.up) return
    const info = home()
    if (!info.ok) throw Error(info.reason)
    if (!child) {
      const proc = spawn(info.python,[info.server,'--port',String(TTS_PORT)],{
        detached:true, stdio:'ignore', cwd:info.home, windowsHide:true,
        env:{...process.env,PYTHONIOENCODING:'utf-8'},
      })
      child = proc
      proc.unref()
      engineWatchdog = startEngineWatchdog(proc,watchdog=>{
        if (engineWatchdog===watchdog) engineWatchdog = null
      })
      const release = ()=>{
        if (child===proc) {
          child=null
          stopWatchdog(engineWatchdog)
          engineWatchdog=null
          health=undefined
        }
      }
      proc.once('exit',release)
      proc.once('error',release)
    }
    for (let i=0; i<180 && child; i++) {
      await sleep(1000,undefined,{signal})
      if ((await state(signal)).up) return
    }
    signal.throwIfAborted()
    stop()
    throw Error('语音引擎未能启动，请检查本机引擎目录')
  }
  function start() {
    if (!startup) {
      const task = launch(controller.signal).finally(()=>{
        if (startup===task) startup=health=undefined
      })
      startup = task
    }
    return startup
  }
  async function synthesize(text,file,signal) {
    await mkdir(CACHE,{recursive:true,mode:0o700})
    for (let attempt=0; attempt<2; attempt++) {
      signal.throwIfAborted()
      await start()
      signal.throwIfAborted()
      let res
      try {
        res = await fetch(endpoint+'/tts',{
          method:'POST', redirect:'error', headers:{'content-type':'application/json'},
          body:JSON.stringify({text,out:file,speed:TTS_SPEED}),
          signal:AbortSignal.any([signal,AbortSignal.timeout(240000)]),
        })
      } catch (error) { if (attempt) throw error; continue }
      const data = await res.json().catch(()=>({}))
      if (res.ok) return Number(data.seconds)||0
      if (attempt || res.status<500) throw Error(`tts ${res.status}`)
    }
  }
  async function speak(raw) {
    const text = cleanText(raw)
    if (!text) return {error:'empty text'}
    const key = createHash('sha1').update(text).digest('hex') + '.wav'
    const file = join(CACHE,key)
    const url = '/fairy-workspace/audio/'+key
    const {signal} = controller
    const info = await stat(file).catch(()=>null)
    signal.throwIfAborted()
    let job = pending.get(key)
    if (!job) {
      if (info?.isFile() && info.size) return {ok:true,url,cached:true}
      if (pending.size>=32) throw Error('语音队列已满')
      job = queue.then(()=>synthesize(text,file,signal)).finally(()=>{
        if (pending.get(key)===job) pending.delete(key)
      })
      pending.set(key,job)
      queue = job.catch(()=>{})
    }
    return {ok:true,url,cached:false,seconds:await job}
  }
  async function engine(action) {
    if (action==='start') await start()
    const stopped = action==='stop' ? stop() : undefined
    return {ok:true,stopped,engine:await status(),home:location().home,managed:!!child,watchdog:!!engineWatchdog}
  }
  async function check() {
    const {engine:e,home:dir,managed,watchdog} = await engine()
    return {ok:true,engine:e.up,engineState:e.state,engineError:e.error,engineHome:dir,
      engineManaged:managed,engineWatchdog:watchdog,voiceHome:home(),speed:TTS_SPEED}
  }
  return {stop,home,engine,check,speak}
}
