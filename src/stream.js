function evnStream(panel) {
  const doc = panel.ownerDocument
  const win = doc.defaultView
  const style = doc.createElement('style')
  style.textContent = `
:is(.evn-panel,.evn-standby) > .evn-stream {
  position:absolute; inset:0; z-index:-1; overflow:hidden; pointer-events:none;
  contain:strict; user-select:none; opacity:0; visibility:hidden;
  transition:opacity 2s ease-out, visibility 0s linear 2s;
  --evns-eye:clamp(78px,18%,148px);
  mask-image:linear-gradient(transparent 1%,#000 12%,#000 91%,transparent 100%),
    radial-gradient(ellipse 98px 100px at 50% var(--evns-eye),#0001,#000 100%),
    radial-gradient(ellipse 72px 35px at calc(100% - 62px) var(--evns-eye),#0002,#000),
    radial-gradient(ellipse 115px 28px at 50% 97%,#0001,#000);
  mask-composite:intersect;
}
.evn-solo > .evn-stream.evn-stream-on {--evns-eye:50%;mask-image:linear-gradient(transparent,#000 16%,#000 84%,transparent),radial-gradient(ellipse 133px 129px at 50% 50%,#0000 38%,#000 100%)}
.evn-solo > .evn-stream.evn-stream-on > canvas:last-child {opacity:.91}
.evn-solo > .evn-stream.evn-stream-on > canvas:first-child {opacity:.76}
:is(.evn-panel,.evn-standby) > .evn-stream.evn-stream-on {
  visibility:visible; opacity:1; transition:opacity .6s ease-out;
  animation:evnStreamExpand 1.15s cubic-bezier(.3,.1,.24,1) both;
}
.evn-stream > canvas {
  position:absolute; top:0; left:0; display:block; width:100%; height:200%; max-width:none; max-height:none;
  animation:evnStreamDrift 68s linear infinite paused; opacity:.46; transition:opacity .7s;
}
.evn-stream > canvas:last-child {animation-duration:37s; opacity:.67}
.evn-stream.evn-stream-dense > canvas {opacity:1}
.evn-stream.evn-stream-on > canvas {animation-play-state:running}
.evn-paused > .evn-stream,.evn-paused > .evn-stream > canvas {animation-play-state:paused!important}
@keyframes evnStreamExpand {from{clip-path:circle(0 at 50% var(--evns-eye))}to{clip-path:circle(150% at 50% var(--evns-eye))}}
@keyframes evnStreamDrift {to{transform:translate3d(0,-50%,0)}}
@media(prefers-reduced-motion:reduce){:is(.evn-panel,.evn-standby) > .evn-stream,.evn-stream > canvas {animation:none!important;transition:none!important}}
`
  const layer = doc.createElement('div')
  layer.className = 'evn-stream'
  layer.setAttribute('aria-hidden','true')
  const planes = [doc.createElement('canvas'),doc.createElement('canvas')]
  for (const plane of planes) plane.width=plane.height=0
  layer.append(...planes)
  doc.head.append(style)
  panel.prepend(layer)
  // Decorative glyphs only. Never interpolate host text, commands or logs.
  const glyphs = ['await sync()','task.stream','state.next','> scan()','0xA0 · 01','job.queue','[01] READ','agent.map','verify()','[02] RUN','ctx.emit','node 02','>>> 1001','async ()','[ok] true','return 01','log.next','> init()','run.task','0x4D 2F','process()','[03] ACK','result.ok','> net.io','check()','0.42 ms','[04] WAIT','worker_05','load()','state.id','SYNC // 1','> listen','data.map','route(2)']
  const front = [[-17,34,16,9,.44],[49,10,14,8,.32],[111,19,16,8,.32],[167,7,15,8,.30],[213,22,13,7.6,.33],[272,12,16,9,.27],[329,10,15,8,.36],[381,23,14,7.6,.31],[425,6,16,9,.49]]
  let busy = false, disposed = false, timer = 0, cooldown = 0, size = ''
  function releaseBuffers() {
    win.clearTimeout(timer);win.clearTimeout(cooldown)
    if (!size) return
    size=''
    for (const plane of planes) plane.width=plane.height=0
  }
  function paint() {
    if (disposed) return
    if (doc.hidden || panel.classList.contains('evn-paused')) return releaseBuffers()
    if (!busy) return
    const w = layer.clientWidth, h = layer.clientHeight
    if (!w || !h) return
    const dpr=win.devicePixelRatio || 1
    const key = [w,h,dpr].join(':')
    if (size === key) return
    size = key
    let seed = 792
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    planes.forEach((canvas,near) => {
      // The soft-focus back plane need not use a Retina-sized texture.
      const scale=Math.min(dpr,near?1.6:.9,Math.sqrt((near?1000000:370000)/(w*h)),2048/h,4096/w)
      const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
      canvas.width = width; canvas.height = height*2
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.save()
      ctx.scale(width/w,height/h)
      ctx.font = '8px Menlo, monospace'
      const columns = Math.max(3,Math.round(w/(near?52:58)))
      for (let i=0;i<columns;i++) {
        const [offset,top,step,font,alpha] = near ? front[i%9] : [i*58-16,16+rnd()*18,12,7.5,.24]
        const x = near ? (offset+Math.floor(i/9)*469)*w/(columns*469/9) : i*w/columns-16
        const tint = near ? (x>w/2?'#b5b9ff':'#7bcaff') : (i%2?'#70aaff':'#989aff')
        ctx.font = font+'px Menlo,monospace'
        const phase = rnd()*4, base = Math.floor(rnd()*glyphs.length)
        for (let j=0,y=top%step+font;y<h;j++,y+=step) {
          let line = glyphs[(base+j*7+Math.floor(rnd()*6))%glyphs.length]
          if (rnd()<.17) line=line.slice(0,4)
          ctx.globalAlpha = alpha*(.34+.66*Math.sin(phase+y/61)**2)*(.63+rnd()*.46)
          ctx.fillStyle = tint
          ctx.fillText(line,x,y)
          if (rnd()<.19) { ctx.fillStyle='#b8faff'; ctx.fillRect(x,y-6,2,6) }
        }
      }
      if (near) {
        ctx.globalAlpha=1
        for (const [cx,cy] of [[10,102],[79,184],[444,315],[23,359],[455,475],[209,488],[337,584],[87,652],[399,668]]) {
          const x=cx*w/469, y=cy*h/723
          const g=ctx.createLinearGradient(0,y-88,0,y+5)
          g.addColorStop(0,'#84dfff00');g.addColorStop(.88,'#74ceff70');g.addColorStop(1,'#ffffff00')
          ctx.fillStyle=g;ctx.fillRect(x,y-88,.6,93);ctx.fillStyle='#90dbff';ctx.fillRect(x-.55,y-6,1.6,3)
        }
      }
      ctx.restore()
      if (!near) {
        // Flatten the distant layer once, rather than blur the animation on every frame.
        ctx.filter='blur('+scale+'px)'
        ctx.globalCompositeOperation='copy'
        ctx.drawImage(canvas,0,0,width,height,0,0,width,height)
        ctx.filter='none';ctx.globalCompositeOperation='source-over'
      }
      ctx.drawImage(canvas,0,0,width,height,0,height,width,height)
    })
  }
  const resize = new win.ResizeObserver(() => {
    win.clearTimeout(timer)
    if (busy && !disposed && !doc.hidden) timer=win.setTimeout(paint,140)
  })
  resize.observe(layer)
  const resume = new win.MutationObserver(paint)
  resume.observe(panel,{attributes:true,attributeFilter:['class']})
  doc.addEventListener('visibilitychange',paint)
  return {
    update(counts = {}) {
      if (disposed) return
      const running = Number(counts.running)||0, jobs = Number(counts.jobs)||0, children = Number(counts.children)||0
      const active = running>0 || jobs>0 || children>0
      layer.classList.toggle('evn-stream-dense',active ? Math.max(running,children)+jobs>1 : layer.classList.contains('evn-stream-dense'))
      if (busy === active) return
      busy=active
      win.clearTimeout(cooldown)
      if (active) paint()
      else if (size) cooldown=win.setTimeout(releaseBuffers,2100)
      layer.classList.toggle('evn-stream-on',active)
    },
    dispose() {
      if (disposed) return
      disposed=true; releaseBuffers(); resize.disconnect(); resume.disconnect()
      doc.removeEventListener('visibilitychange',paint)
      layer.remove(); style.remove()
    }
  }
}
