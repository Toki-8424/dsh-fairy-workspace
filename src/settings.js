
    const FZ3_FAULT = {

      threads: { pulses: 4, gapMin: 30, gapMax: 42, fadeMin: 34, fadeMax: 76 },
      blocks: { gapMin: 56, gapMax: 104, fadeMin: 48, fadeMax: 96 },
    }

    const FZ3_GLITCH_MAX_MS = 900
    const fz3Random = (min, max) => min + Math.random() * (max - min)

    const fz3Scheduler = (() => {
      const tasks = new Map()
      return {
        schedule(name, callback, delay) {
          const previous = tasks.get(name)
          if (previous) clearTimeout(previous.timer)
          const entry = { timer: 0 }
          entry.timer = setTimeout(() => {
            if (tasks.get(name) !== entry) return
            tasks.delete(name)
            callback()
          }, Math.max(0, Number(delay) || 0))
          tasks.set(name, entry)
          return entry.timer
        },
        cancel(name) {
          const entry = tasks.get(name)
          if (!entry) return
          clearTimeout(entry.timer)
          tasks.delete(name)
        },
        has: (name) => tasks.has(name),
        cancelAll() {
          for (const name of [...tasks.keys()]) this.cancel(name)
        },
      }
    })()

    const fz3EyeRuntime = (() => {
      const glitchVars = ['--fz3-g-x', '--fz3-g-skew', '--fz3-g-bright', '--fz3-g-contrast',
        '--fz3-g-s1-x', '--fz3-g-s2-x', '--fz3-g-s3-x', '--fz3-g-s4-x', '--fz3-g-s5-x']
      const flickerVars = ['--fz3-flicker-ms', '--fz3-flicker-1', '--fz3-flicker-mid', '--fz3-flicker-2']

      const FZ3_TICK_MS = 1000 / 15
      const FZ3_ORBIT_MS = 6400
      const FZ3_ORBIT_STEPS = 96

      const FZ3_BREATH_MS = 1400
      const FZ3_BREATH_LAYERS = [
        ['#sclera', 0.985, 0.91, 0],
        ['#iris-outer', 1, 0.9, 45],
        ['#iris-blue', 1, 0.87, 90],
        ['#pupil', 1, 0.85, 180],

        ['#highlight', 1, 0.87, 90],
      ]
      const FZ3_GAZE_EASE_MS = 920
      const SVG_NS = 'http://www.w3.org/2000/svg'
      let root = null
      let bands = []
      let glitchToken = 0
      let flickerToken = 0
      let transitionToken = 0
      let lastMode = Math.random() < 0.5 ? 'threads' : 'blocks'
      let appliedState = null
      let state = 'normal'
      let suspended = false
      let bound = false

      let svg = null
      let corners = null

      let layers = []
      let lidShape = null
      let lidEdge = null

      let healAt = 0
      let anatomies = []
      let lidClipId = ''

      let lidClipCss = ''
      let lidKey = ''
      let drift = null
      let ticker = 0
      let clockBase = 0
      let clockElapsed = 0
      let lastDeg = -1
      let gaze = null
      let gazeAt = { x: 0, y: 0, r: 0 }

      const elementUnit = () => ((root && root.clientWidth) || 200) / 162

      const applyLidClip = () => {
        const want = state === 'thinking' && lidClipId ? lidClipId : ''
        for (let i = 0; i < anatomies.length; i += 1) anatomies[i].style.clipPath = want
      }

      const cache = (el) => {
        root = el

        bands = Array.from(root.querySelectorAll('.fz3-gband'))

        const host = root.querySelector('.fz3-eye-svg')
        svg = host ? host.querySelector('svg') : null
        corners = null
        layers = []
        lidShape = null
        lidEdge = null
        anatomies = []
        lidClipId = ''
        lidClipCss = ''
        lidKey = ''
        drift = null
        if (svg) {
          corners = svg.querySelector('#corners')
          const fairy = svg.querySelector('#fairy')
          if (fairy && !svg.querySelector('#fz3-drift')) {
            drift = document.createElementNS(SVG_NS, 'g')
            drift.setAttribute('id', 'fz3-drift')
            svg.insertBefore(drift, fairy)
            drift.appendChild(fairy)
          }
          for (let i = 0; i < FZ3_BREATH_LAYERS.length; i += 1) {
            const spec = FZ3_BREATH_LAYERS[i]
            const node = svg.querySelector(spec[0])
            if (node) layers.push({ node, from: spec[1], to: spec[2], lead: spec[3], last: -1 })
          }

          const clipNode = svg.querySelector('#fz3-lid-clip') || svg.querySelector('#fz3-lid-clip-main')
          if (clipNode) {
            clipNode.id = 'fz3-lid-clip-main'
            lidClipId = 'url(#fz3-lid-clip-main)'
            lidClipCss = 'url("#fz3-lid-clip-main")'
          }
          lidShape = svg.querySelector('#fz3-lid-clip-main path')

          const edgeNode = svg.querySelector('#fz3-lid-edge')
          if (edgeNode) {
            edgeNode.id = 'fz3-lid-edge-main'
            lidEdge = edgeNode
          }

          anatomies = Array.from(root.querySelectorAll('.fz3-anatomy'))
          applyLidClip()
          writeDrift()
        }
      }

      const clockNow = () => clockElapsed + ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - clockBase)

      const gazeEase = (p) => {
        if (p <= 0) return 0
        if (p >= 1) return 1
        let t = p
        for (let i = 0; i < 4; i += 1) {
          const mt = 1 - t
          const x = 3 * mt * mt * t * 0.34 + 3 * mt * t * t * 0.2 + t * t * t
          const dx = 3 * mt * mt * 0.34 + 6 * mt * t * (-0.14) + 3 * t * t * 0.8
          if (Math.abs(dx) < 1e-6) break
          t = Math.min(1, Math.max(0, t - (x - p) / dx))
        }
        const mt = 1 - t
        return 3 * mt * t * t + t * t * t
      }

      const breathEase = (p) => {
        if (p <= 0) return 0
        if (p >= 1) return 1
        let t = p
        for (let i = 0; i < 4; i += 1) {
          const mt = 1 - t
          const x = 3 * mt * mt * t * 0.72 + 3 * mt * t * t * 0.28 + t * t * t
          const dx = 3 * mt * mt * 0.72 + 6 * mt * t * -0.44 + 3 * t * t * 0.72
          if (Math.abs(dx) < 1e-6) break
          t = Math.min(1, Math.max(0, t - (x - p) / dx))
        }
        const mt = 1 - t
        return 3 * mt * t * t + t * t * t
      }

      const breathPhase = (phase) => {
        const q = phase - Math.floor(phase)
        return breathEase(q <= 0.5 ? q * 2 : 2 - q * 2)
      }

      const writeDrift = () => {
        if (!drift) return
        drift.setAttribute('transform',
          'translate(' + gazeAt.x.toFixed(3) + ' ' + gazeAt.y.toFixed(3) + ') rotate(' + gazeAt.r.toFixed(3) + ' 80 80)')
      }

      const stepGaze = (now) => {
        if (!gaze) return
        const span = gaze.dur > 0 ? (now - gaze.start) / gaze.dur : 1
        const k = gazeEase(span)
        gazeAt = {
          x: gaze.fx + (gaze.tx - gaze.fx) * k,
          y: gaze.fy + (gaze.ty - gaze.fy) * k,
          r: gaze.fr + (gaze.tr - gaze.fr) * k,
        }
        writeDrift()
        if (span >= 1) {
          gazeAt = { x: gaze.tx, y: gaze.ty, r: gaze.tr }
          gaze = null
        }
      }

      const stepLid = (phase) => {
        if (!lidShape) return
        if (state !== 'thinking') {
          if (lidKey) {
            lidShape.removeAttribute('transform')
            if (lidEdge) lidEdge.removeAttribute('transform')
            lidKey = ''
          }
          return
        }
        const progress = breathPhase(phase)
        const ty = Math.round((14.5 + progress) * 1000) / 1000
        const sy = Math.round((0.55 + 0.45 * progress) * 1000) / 1000
        const key = ty + ':' + sy
        if (key === lidKey) return
        lidKey = key
        const xform = 'translate(0 ' + ty + ') translate(80 60) scale(1 ' + sy + ') translate(-80 -60)'
        lidShape.setAttribute('transform', xform)

        if (lidEdge) lidEdge.setAttribute('transform', xform)
      }

      const tick = () => {
        if (!root) return

        if (typeof document !== 'undefined' && document.hidden) return

        if (!lidShape || !lidShape.isConnected) {
          const t0 = clockNow()
          if (t0 - healAt > 400) {
            healAt = t0
            cache(root)
            if (!root) return
          }
        }

        if (state === 'thinking' && lidClipCss) {
          for (let i = 0; i < anatomies.length; i += 1) {
            if (anatomies[i].style.clipPath !== lidClipCss) {
              applyLidClip()
              break
            }
          }
        }
        const now = clockNow()
        const phase = (now % FZ3_BREATH_MS) / FZ3_BREATH_MS
        if (corners) {
          const step = Math.floor((now % FZ3_ORBIT_MS) / (FZ3_ORBIT_MS / FZ3_ORBIT_STEPS))
          const deg = Math.round(step * (360 / FZ3_ORBIT_STEPS) * 1000) / 1000
          if (deg !== lastDeg) {
            corners.setAttribute('transform', 'rotate(' + deg + ' 80 80)')
            lastDeg = deg
          }
        }
        for (let i = 0; i < layers.length; i += 1) {
          const layer = layers[i]
          const progress = breathPhase(phase + layer.lead / FZ3_BREATH_MS)
          const scale = Math.round((layer.from + (layer.to - layer.from) * progress) * 10000) / 10000
          if (scale === layer.last) continue
          layer.node.setAttribute('transform', 'translate(80 80) scale(' + scale + ') translate(-80 -80)')
          layer.last = scale
        }
        stepLid(phase)
        stepGaze(now)
      }

      const startTicker = () => {
        if (ticker || typeof window === 'undefined') return
        clockBase = typeof performance !== 'undefined' ? performance.now() : Date.now()
        ticker = window.setInterval(tick, FZ3_TICK_MS)
        tick()
      }

      const stopTicker = () => {
        if (!ticker) return
        window.clearInterval(ticker)
        ticker = 0
        clockElapsed += (typeof performance !== 'undefined' ? performance.now() : Date.now()) - clockBase
      }

      const clearGlitch = () => {
        if (!root) return
        fz3Scheduler.cancel('glitch-watch')
        root.removeAttribute('data-glitch')
        root.removeAttribute('data-transition-glitch')
        for (const name of glitchVars) root.style.removeProperty(name)
      }

      const armGlitchWatchdog = () => {

        fz3Scheduler.cancel('glitch-watch')
        fz3Scheduler.schedule('glitch-watch', () => {
          if (!root) return
          clearGlitch()
          if (!suspended && state === 'normal') scheduleGlitch()
        }, FZ3_GLITCH_MAX_MS)
      }

      const setPulse = (mode, strong) => {
        if (!root) return
        const unit = elementUnit()
        const style = root.style
        armGlitchWatchdog()

        style.setProperty('--fz3-g-x', (fz3Random(strong ? -1.6 : -0.9, strong ? 1.6 : 0.9) * unit).toFixed(2) + 'px')
        style.setProperty('--fz3-g-skew', fz3Random(strong ? -0.32 : -0.24, strong ? 0.32 : 0.24).toFixed(2) + 'deg')
        style.setProperty('--fz3-g-bright', fz3Random(strong ? 1.06 : 1.02, strong ? 1.18 : 1.14).toFixed(2))
        style.setProperty('--fz3-g-contrast', fz3Random(strong ? 1.08 : 1.02, strong ? 1.22 : 1.16).toFixed(2))
        if (mode === 'blocks') {
          const polarity = Math.random() < 0.5 ? -1 : 1
          const strength = fz3Random(strong ? 4.2 : 1.4, strong ? 6.8 : 3) * unit
          for (let i = 1; i <= 5; i += 1) {
            const direction = i % 2 === 0 ? polarity : -polarity
            const offset = direction * (strength + fz3Random(-0.35, 0.35))
            style.setProperty('--fz3-g-s' + i + '-x', offset.toFixed(2) + 'px')
          }
        }
        root.setAttribute('data-glitch', mode)
      }

      const layoutBlocks = () => {
        const weights = []
        let total = 0
        for (let i = 0; i < 5; i += 1) {
          const weight = fz3Random(0.9, 1.1)
          weights.push(weight)
          total += weight
        }
        let y = 12
        for (let i = 0; i < 5; i += 1) {
          const band = bands[i]
          if (!band) continue
          const height = i === 4 ? 148 - y : 136 * weights[i] / total
          const top = (y + 1) / 162 * 100
          const bottom = 100 - (y + height + 1) / 162 * 100
          band.style.clipPath = 'inset(' + top.toFixed(3) + '% 0 ' + bottom.toFixed(3) + '% 0)'
          y += height
        }
      }

      const stopFlicker = () => {
        flickerToken += 1
        fz3Scheduler.cancel('flicker')
        if (!root) return
        root.removeAttribute('data-flicker')
        for (const name of flickerVars) root.style.removeProperty(name)
      }

      const flickerOnce = () => {
        if (!root) return
        const duration = fz3Random(155, 255)
        root.style.setProperty('--fz3-flicker-ms', duration.toFixed(0) + 'ms')
        root.style.setProperty('--fz3-flicker-1', fz3Random(0.026, 0.048).toFixed(3))
        root.style.setProperty('--fz3-flicker-mid', fz3Random(0.006, 0.016).toFixed(3))
        root.style.setProperty('--fz3-flicker-2', fz3Random(0.018, 0.040).toFixed(3))
        root.setAttribute('data-flicker', '1')
        fz3Scheduler.schedule('flicker', () => {
          if (!root) return
          root.removeAttribute('data-flicker')
          scheduleFlicker()
        }, duration)
      }

      const scheduleFlicker = () => {
        if (!root || suspended || state !== 'normal' || fz3Scheduler.has('flicker')) return
        const token = flickerToken
        fz3Scheduler.schedule('flicker', () => {
          if (!root || suspended || state !== 'normal' || token !== flickerToken) return
          flickerOnce()
        }, fz3Random(1750, 3600))
      }

      const stopGaze = () => {
        fz3Scheduler.cancel('glance')
        fz3Scheduler.cancel('glance-back')
        fz3Scheduler.cancel('glance-next')
        gaze = null
        gazeAt = { x: 0, y: 0, r: 0 }
        writeDrift()
      }

      const scheduleGaze = () => {
        if (!root || suspended || state === 'thinking' || fz3Scheduler.has('glance')) return
        fz3Scheduler.schedule('glance', () => {
          if (!root || suspended || state === 'thinking') return
          const angle = fz3Random(0, Math.PI * 2)
          const radius = fz3Random(0.9, 2.6)
          gaze = {
            fx: gazeAt.x, fy: gazeAt.y, fr: gazeAt.r,
            tx: Math.cos(angle) * radius,
            ty: Math.sin(angle) * radius * 0.75,
            tr: fz3Random(-0.45, 0.45),
            start: clockNow(),
            dur: FZ3_GAZE_EASE_MS,
          }
          fz3Scheduler.schedule('glance-back', () => {
            if (!root || suspended) return
            gaze = {
              fx: gazeAt.x, fy: gazeAt.y, fr: gazeAt.r,
              tx: 0, ty: 0, tr: 0,
              start: clockNow(),
              dur: FZ3_GAZE_EASE_MS,
            }
            fz3Scheduler.schedule('glance-next', () => {
              if (!root || suspended) return
              scheduleGaze()
            }, FZ3_GAZE_EASE_MS + 60)
          }, fz3Random(1300, 2400))
        }, fz3Random(4600, 8800))
      }

      const stopGlitch = () => {
        glitchToken += 1
        transitionToken += 1
        fz3Scheduler.cancel('glitch')
        fz3Scheduler.cancel('transition')
        clearGlitch()
        stopFlicker()
      }

      const scheduleGlitch = () => {

        if (!root || suspended || fz3Scheduler.has('glitch')) return
        const token = glitchToken
        fz3Scheduler.schedule('glitch', () => {
          if (!root || suspended || token !== glitchToken) return
          const mode = lastMode === 'threads' ? 'blocks' : 'threads'
          lastMode = mode
          if (mode === 'blocks') layoutBlocks()
          const pulseCount = mode === 'threads' ? FZ3_FAULT.threads.pulses : 2 * (1 + Math.floor(Math.random() * 2))
          let index = 0
          const pulse = () => {
            if (!root || suspended || token !== glitchToken) return
            setPulse(mode, false)
            index += 1
            if (index < pulseCount) {
              fz3Scheduler.schedule('glitch', pulse, fz3Random(FZ3_FAULT[mode].gapMin, FZ3_FAULT[mode].gapMax))
            } else {
              fz3Scheduler.schedule('glitch', () => {
                if (!root || token !== glitchToken) return
                clearGlitch()
                scheduleGlitch()
              }, fz3Random(FZ3_FAULT[mode].fadeMin, FZ3_FAULT[mode].fadeMax))
            }
          }
          pulse()
        }, fz3Random(2300, 4600))
      }

      const playStateTransition = () => {
        if (!root || suspended) return
        stopGlitch()
        const token = ++transitionToken

        root.setAttribute('data-transition-glitch', '')
        const burst = (pulseCount, blockCount, clearAtEnd, done) => {
          let index = 0
          const pulse = () => {
            if (!root || token !== transitionToken) return
            if (index < blockCount) {
              if (index === 0) layoutBlocks()
              setPulse('blocks', true)
            } else {
              setPulse('threads', true)
            }
            index += 1
            if (index < pulseCount) {
              fz3Scheduler.schedule('transition', pulse, 40)
            } else {
              fz3Scheduler.schedule('transition', () => {
                if (!root || token !== transitionToken) return
                if (clearAtEnd) clearGlitch()
                done()
              }, 28)
            }
          }
          pulse()
        }

        burst(2, 0, false, () => {
          if (!root || token !== transitionToken) return
          burst(6, 2, true, () => {
            if (!root || token !== transitionToken) return
            scheduleGlitch()
            scheduleFlicker()
          })
        })
      }

      const normalizeState = (next) => (next === 'thinking' || next === 'working' ? 'thinking' : next === 'comforting' ? 'comforting' : 'normal')

      const setState = (next) => {
        if (!root) return
        const normalized = normalizeState(next)
        if (appliedState === normalized && state === normalized) {
          if (!suspended) scheduleGlitch()
          return
        }
        const changed = appliedState !== null && appliedState !== normalized
        state = normalized
        appliedState = normalized

        if (normalized === 'thinking') {
          root.setAttribute('data-lid', 'thinking')
          applyLidClip()
          stopGaze()
        } else {
          root.removeAttribute('data-lid')
          applyLidClip()
          if (lidShape && lidKey) {
            lidShape.removeAttribute('transform')
            if (lidEdge) lidEdge.removeAttribute('transform')
            lidKey = ''
          }
          scheduleGaze()
        }
        if (suspended) return
        if (changed) {
          playStateTransition()
        } else {
          scheduleGlitch()
          scheduleFlicker()
        }
      }

      const suspend = () => {
        if (suspended || !root) return
        suspended = true
        stopTicker()
        stopGaze()
        stopGlitch()
        stopFlicker()
        root.setAttribute('data-fz3-suspended', '')
      }
      const resume = () => {
        if (!suspended || !root) return
        suspended = false
        root.removeAttribute('data-fz3-suspended')
        startTicker()
        scheduleGlitch()
        scheduleFlicker()
        scheduleGaze()
      }
      const onVisibility = () => {
        if (!root) return
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') suspend()
        else resume()
      }
      const onPageHide = () => suspend()
      const onPageShow = () => resume()

      const mount = (el) => {
        unmount()
        if (!el || typeof document === 'undefined') return
        bound = true
        cache(el)
        suspended = false
        appliedState = null
        state = 'normal'
        document.addEventListener('visibilitychange', onVisibility)
        window.addEventListener('pagehide', onPageHide)
        window.addEventListener('pageshow', onPageShow)
        startTicker()
        scheduleGlitch()
        scheduleFlicker()
        scheduleGaze()
      }

      const unmount = () => {
        stopTicker()
        stopGaze()
        stopGlitch()
        stopFlicker()
        if (root) root.removeAttribute('data-fz3-suspended')
        if (bound) {
          document.removeEventListener('visibilitychange', onVisibility)
          window.removeEventListener('pagehide', onPageHide)
          window.removeEventListener('pageshow', onPageShow)
        }
        bound = false
        root = null
        bands = []
        svg = null
        corners = null
        layers = []
        lidShape = null
        lidEdge = null
        anatomies = []
        lidClipId = ''
        lidKey = ''
        drift = null
        appliedState = null
        suspended = false
      }

      return { mount, unmount, setState, suspend, resume }
    })()

    const BOOT_FLAG = '__fz3BootPlayed'
    let bootPlayed = (() => { try { return Boolean(window[BOOT_FLAG]) } catch (e) { return false } })()
    const markBootPlayed = (v) => {
      bootPlayed = v
      try { window[BOOT_FLAG] = v } catch (e) {}
    }

    const CoreGlyph = React.memo(function CoreGlyph({ mood }) {
      const eyeRef = useRef(null)
      useEffect(() => {
        if (!eyeRef.current) return undefined
        fz3EyeRuntime.mount(eyeRef.current)
        return () => fz3EyeRuntime.unmount()
      }, [])
      useEffect(() => {
        if (!eyeRef.current) return
        fz3EyeRuntime.setState(mood)
      }, [mood])
      return h(
        'div',
        { className: 'fz3-eye', ref: eyeRef },
        h('span', { className: 'fz3-eye-halo', 'aria-hidden': 'true' }),
        h('span', { className: 'fz3-eye-pulse', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: FAIRY_PULSE_SVG } }),
        h('div', {
          className: 'fz3-eye-svg',
          'aria-hidden': 'true',
          dangerouslySetInnerHTML: { __html: eyeSvg('core') },
        }),
        h(
          'span',
          { className: 'fz3-glitch', 'aria-hidden': 'true' },
          [0, 1, 2, 3, 4].map((index) => h(
            'span',
            { key: index, className: 'fz3-gband', 'data-slice': String(index + 1) },
            h('span', { dangerouslySetInnerHTML: { __html: eyeSvg('glitch-' + index) } }),
          )),
        ),
        h('span', { className: 'fz3-eye-flicker', 'aria-hidden': 'true' }),
      )
    })

    function EvaSettings(props) {
      const voiceState = useVoice()
      const [engine, setEngine] = useState(null)
      const [engineBusy, setEngineBusy] = useState('')

      const aliveRef = useRef(true)
      const engineTimer = useRef([])
      const pingAbort = useRef(null)
      useEffect(() => {
        aliveRef.current = true
        return () => {
          aliveRef.current = false
          if (pingAbort.current) {
            try {
              pingAbort.current.abort()
            } catch (e) {}
          }
          for (const timer of engineTimer.current) clearTimeout(timer)
          engineTimer.current = []
        }
      }, [])

      const [eyeHidden, setEyeHidden] = useState(() => readBool(EYE_KEY, true))
      const toggleEye = () => {
        const next = !eyeHidden
        setEyeHidden(next)
        writeStored(EYE_KEY, next)
        try { window.dispatchEvent(new Event('fz3:eye-pref')) } catch (e) {}
      }

      const [bootEnabled, setBootEnabled] = useState(() => readBool(BOOT_ENABLED_KEY, true))
      const toggleBoot = () => {
        const next = !bootEnabled
        setBootEnabled(next)
        writeStored(BOOT_ENABLED_KEY, next)
        if (next) { try { localStorage.removeItem(BOOT_DATE_KEY) } catch (e) {} }
      }

      const [previewLine, setPreviewLine] = useState('')
      const [settingsTab, setSettingsTab] = useState('voice')

      const ping = useCallback(() => {
        if (pingAbort.current) {
          try {
            pingAbort.current.abort()
          } catch (e) {}
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        pingAbort.current = controller
        fetch('/fairy-workspace/health', { cache: 'no-store', signal: controller ? controller.signal : undefined })
          .then((res) => res.json())
          .then((data) => {
            if (aliveRef.current) setEngine(data)
          })
          .catch(() => {
            if (aliveRef.current && (!controller || !controller.signal.aborted)) setEngine({ ok: false, engine: false })
          })
      }, [])
      useEffect(() => {
        ping()
        let timer = null
        const start = () => {
          if (!timer) timer = setInterval(ping, 5000)
        }
        const stop = () => {
          if (timer) {
            clearInterval(timer)
            timer = null
          }
        }

        const onVis = () => {
          if (document.visibilityState === 'hidden') stop()
          else {
            ping()
            start()
          }
        }
        document.addEventListener('visibilitychange', onVis)
        start()
        return () => {
          stop()
          document.removeEventListener('visibilitychange', onVis)
        }
      }, [ping])
      const [voiceHome, setVoiceHome] = useState('')
      const [voiceInfo, setVoiceInfo] = useState(null)
      const [voiceHomeBusy, setVoiceHomeBusy] = useState('')
      const loadVoiceHome = useCallback(() => {
        fetch('/fairy-workspace/voice-home', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data) return
            setVoiceInfo(data)
            setVoiceHome(data.home || '')
          })
          .catch(() => {})
      }, [])
      useEffect(() => {
        loadVoiceHome()
      }, [loadVoiceHome])

      useEffect(() => {
        if (voiceInfo) return
        const home = (engine && engine.engineHome) || ''
        if (home && !voiceHome) setVoiceHome(home)
      }, [engine, voiceInfo, voiceHome])
      const saveVoiceHome = useCallback(
        (home) => {
          setVoiceHomeBusy('save')
          fetch('/fairy-workspace/voice-home', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ home: String(home ?? '') }),
          })
            .then((r) => {
              if (r.status === 404) {
                return { ok: false, reason: '宿主还在跑旧版本，重启 DSH 之后这里才能保存' }
              }
              return r.json().catch(() => null)
            })
            .then((data) => {
              if (data) setVoiceInfo(data)
              setVoiceHome((data && data.home) || '')
              ping()
            })
            .catch(() => {})
            .then(() => setVoiceHomeBusy(''))
        },
        [ping],
      )
      const controlEngine = useCallback(
        (action) => {
          if (!aliveRef.current) return
          setEngineBusy(action)
          fetch('/fairy-workspace/engine?action=' + action, { method: action === 'status' ? 'GET' : 'POST', cache: 'no-store' })
            .catch(() => {})
            .then(() => {
              if (!aliveRef.current) return
              ping()

              engineTimer.current.push(
                setTimeout(ping, 1500),
                setTimeout(ping, 4000),
                setTimeout(() => {
                  if (aliveRef.current) setEngineBusy('')
                }, 600),
              )
            })
        },
        [ping],
      )
      const busy = voiceState.busy || voiceState.speaking
      const ready = !!(engine && engine.ok && engine.engine)
      const enginePhase = (engine && engine.engineState) || (ready ? 'ready' : 'dead')
      const engineHome = (engine && engine.engineHome) || ''
      const engineText = busy
        ? '正在合成…'
        : voiceState.speaking
          ? '正在播放…'
          : enginePhase === 'ready'
            ? '已就绪 · GPT-SoVITS'
            : enginePhase === 'loading'
              ? '模型加载中，请稍候…'
              : enginePhase === 'error'
                ? '引擎报错：' + String((engine && engine.engineError) || '未知错误').slice(0, 80)
                : engineHome
                  ? '未运行 · 已找到引擎目录'
                  : '未运行：没找到语音引擎'
      const setVoice = (enabled) => {
        patchVoice({ enabled: enabled })
        writeStored(VOICE_KEY, enabled)
        if (!enabled) stopSpeech()
      }
    const previewMedia = useLocalMedia(settingsTab === 'voice')
      const playGreet = () => {
        stopSpeech()
        const pick = nextGreeting()
        setPreviewLine(pick.text)
        const url = greetingUrl(previewMedia, pick)
        if (!url) {
          if (ready) speakText(pick.text, { force: true })
          return
        }
        const audio = new Audio(url)
        preview = audio
        audio.onended = () => {
          if (preview === audio) preview = null
        }
        audio.play().catch(() => { if (preview === audio) preview = null })
      }
      const testVoice = () => { speakText('测试中。我的声音听起来还满意吗？不满意也请忍着，本系统就这一副嗓子。', { force: true }) }

      const homeSourceLabel =
        voiceInfo && voiceInfo.ok
          ? voiceInfo.source === 'settings'
            ? '设置项'
            : voiceInfo.source === 'env'
              ? '环境变量'
              : voiceInfo.source === 'portable'
                ? '便携包自带'
                : voiceInfo.source === 'legacy'
                  ? '旧变量 FAIRY_TTS_DIR'
                  : ''
          : ''
      const homeHint = voiceInfo
        ? voiceInfo.ok
          ? voiceHome && voiceInfo.home && voiceHome !== voiceInfo.home
            ? '未保存 · 当前生效：' + voiceInfo.home + (homeSourceLabel ? '（' + homeSourceLabel + '）' : '')
            : '来源：' + (homeSourceLabel || '自动检测')
          : voiceInfo.reason || ''
        : ''
      const engineDot = 'fz3-set-dot' + (ready ? ' is-on' : enginePhase === 'loading' ? ' is-wait' : ' is-off')
      const tabBtn = (id, label) => h(
        'button',
        {
          type: 'button',
          className: 'fz3-set-tab' + (settingsTab === id ? ' is-active' : ''),
          role: 'tab',
          'aria-selected': settingsTab === id,
          onClick: () => setSettingsTab(id),
        },
        label,
      )
      return h(
        'div',
        { className: 'fz3-set' },
        h(
          'div',
          { className: 'fz3-set-head' },
          h('span', { className: 'fz3-set-eye', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: eyeSvg('settings') } }),
          h(
            'div',
            null,
            h('div', { className: 'fz3-set-name' }, h(AssistantLabel),' · Ⅲ型'),
            h('div', { className: 'fz3-set-sub' }, 'H.D.D 空洞深潜系统 · 皮肤与语音'),
          ),
        ),
        h(
          'div',
          { className: 'fz3-set-tabs', role: 'tablist', 'aria-label': 'Fairy 设置分类' },
          tabBtn('voice', '语音'),
          tabBtn('appearance', '外观'),
        ),
        settingsTab === 'voice'
          ? h(
            'div',
            { className: 'fz3-set-card' },
            h(
              'div',
              { className: 'fz3-set-card-head' },
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'fz3-set-card-title' },
                  h('span', { className: engineDot }),
                  '语音引擎',
                ),
                h('div', { className: 'fz3-set-card-status' }, engineText),
              ),
              h(
                'div',
                { className: 'fz3-set-engine-controls' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'fz3-set-btn',
                    onClick: () => controlEngine(ready ? 'stop' : 'start'),
                    disabled: ready ? engineBusy === 'stop' : engineBusy === 'start',
                  },
                  ready
                    ? engineBusy === 'stop' ? '停止中…' : '停止引擎'
                    : engineBusy === 'start' ? '启动中…' : '启动引擎',
                ),
                h('button', { type: 'button', className: 'fz3-set-linkbtn', onClick: ping }, '刷新'),
              ),
            ),
            h(
              'div',
              { className: 'fz3-set-field' },
              h(
                'div',
                { className: 'fz3-set-path' },
                h('input', {
                  type: 'text',
                  className: 'fz3-set-input',
                  value: voiceHome,
                  spellCheck: false,
                  placeholder: '例如 D:\\Fairy\\tts 或 /opt/fairy-tts',
                  onChange: (event) => setVoiceHome(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') saveVoiceHome(voiceHome)
                  },
                }),
                h(
                  'button',
                  { type: 'button', className: 'fz3-set-btn', onClick: () => saveVoiceHome(voiceHome), disabled: voiceHomeBusy === 'save' },
                  voiceHomeBusy === 'save' ? '保存中…' : '保存',
                ),
                h('button', { type: 'button', className: 'fz3-set-linkbtn', onClick: loadVoiceHome }, '检测'),
                h('button', { type: 'button', className: 'fz3-set-linkbtn', onClick: () => saveVoiceHome('') }, '清除'),
              ),
              homeHint ? h('div', { className: 'fz3-set-desc is-hint' }, homeHint) : null,
            ),
            h(
              'div',
              { className: 'fz3-set-pair' },
              h(
                'div',
                { className: 'fz3-set-pane' },
                h(
                  'div',
                  { className: 'fz3-set-pane-head' },
                  h('div', { className: 'fz3-set-label' }, '自动朗读回复'),
                  h('button', {
                    type: 'button',
                    className: 'fz3-set-switch',
                    'data-on': voiceState.enabled ? '1' : '0',
                    'aria-pressed': !!voiceState.enabled,
                    onClick: () => setVoice(!voiceState.enabled),
                  }),
                ),
                h('div', { className: 'fz3-set-desc' }, '助手回答完成后用 本地语音念出来'),
              ),
              h(
                'div',
                { className: 'fz3-set-pane' },
                h(
                  'div',
                  { className: 'fz3-set-pane-head' },
                  h('div', { className: 'fz3-set-label' }, '试听'),
                  h(
                    'div',
                    { className: 'fz3-set-actions' },
                    h('button', { type: 'button', className: 'fz3-set-btn', onClick: playGreet, title: '随机试听本时段的 5 条问候之一' }, '试听问候'),
                    busy
                      ? h('button', { type: 'button', className: 'fz3-set-btn is-ghost', onClick: stopSpeech }, '停止')
                      : h('button', { type: 'button', className: 'fz3-set-btn', onClick: testVoice }, '测试语音'),
                  ),
                ),
                h('div', { className: 'fz3-set-desc' }, '问候音与本地 TTS 各测一次'),
              ),
            ),
            previewLine ? h('div', { className: 'fz3-set-desc is-hint' }, '问候预览：' + previewLine) : null,
          )
          : h(
            'div',
            { className: 'fz3-set-card' },
            h(ProfilePanel),
            h(EvaPalette),
            h(UpdateEntry,{settings:true}),
            h(
              'div',
              { className: 'fz3-set-card-head' },
              h('div', { className: 'fz3-set-card-title' }, '眼徽与开场动画'),
            ),
            h(
              'div',
              { className: 'fz3-set-pair' },
              h(
                'div',
                { className: 'fz3-set-pane' },
                h(
                  'div',
                  { className: 'fz3-set-pane-head' },
                  h('div', { className: 'fz3-set-label' }, '显示聊天区悬浮眼徽'),
                  h('button', {
                    type: 'button',
                    className: 'fz3-set-switch',
                    'data-on': eyeHidden ? '0' : '1',
                    'aria-pressed': !eyeHidden,
                    onClick: toggleEye,
                  }),
                ),
                h('div', { className: 'fz3-set-desc' }, '默认关闭。开启后可按住右键拖动，不影响右侧任务管理中的眼徽。'),
              ),
              h(
                'div',
                { className: 'fz3-set-pane' },
                h(
                  'div',
                  { className: 'fz3-set-pane-head' },
                  h('div', { className: 'fz3-set-label' }, '开场动画'),
                  h('button', {
                    type: 'button',
                    className: 'fz3-set-switch',
                    'data-on': bootEnabled ? '1' : '0',
                    'aria-pressed': bootEnabled,
                    onClick: toggleBoot,
                  }),
                ),
                h('div', { className: 'fz3-set-desc' }, bootEnabled ? '每天首次打开 DSH 播放一次；关闭再开启会重置当天记录' : '关闭后不再播放 H.D.D 开机动画'),

                h(
                  'div',
                  { className: 'fz3-set-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'fz3-set-btn',
                      title: '收起设置并重放 H.D.D 开机动画和问候',
                      onClick: () => {
                        const replay = () => { try { window.dispatchEvent(new Event('fz3:replay-boot')) } catch (e) {} }

                        try {
                          if (props && typeof props.close === 'function') {
                            props.close()
                            setTimeout(replay, 120)
                            return
                          }
                        } catch (e) {}
                        replay()
                      },
                    },
                    '重播开场动画',
                  ),
                ),
              ),
            ),
          ),
        h('div', { className: 'fz3-set-note' }, 'Fairy 皮肤 · 待机随机眨眼与花屏、思考态眼睑呼吸；左下角随当前模型显示 Magpie 剩余额度和重置时间。眼标只做状态指示：按住右键可以拖到任意位置，左键不作用。'),
      )
    }
    function BrandMark() {
      return h(
        'span',
        { className: 'fz3-brandmark', 'aria-hidden': 'true' },
        h('span', {
          className: 'fz3-brandmark-eye',
          'aria-hidden': 'true',
          dangerouslySetInnerHTML: { __html: eyeSvg('brandmark') },
        }),
      )
    }

    function HeroBrandMark(props) {
      const size = props && typeof props.size === 'number' ? props.size : 34
      const extra = props && props.className ? ' ' + props.className : ''

      useEffect(() => {
        try { window.dispatchEvent(new Event('fz3:hero-mount')) } catch (e) {}
        return () => {
          try { window.dispatchEvent(new Event('fz3:hero-unmount')) } catch (e) {}
        }
      }, [])
      return h(
        'span',
        {
          className: 'fz3-hero-brand' + extra,
          style: { width: size + 'px', height: size + 'px', display: 'inline-flex' },
          'aria-hidden': 'true',
        },
        h('span', {
          className: 'fz3-hero-brand-eye',
          'aria-hidden': 'true',
          dangerouslySetInnerHTML: { __html: eyeSvg('hero') },
        }),
      )
    }

    function BrandName() {
      return h(
        'span',
        { className: 'fz3-brandname' },
        h('b', null, h(AssistantLabel)),
        h('i', null, 'Ⅲ · H.D.D'),
      )
    }

    function BootStage({ onDone }) {
      const media = useLocalMedia()
      const videoRef = useRef(null)
      const [out, setOut] = useState(false)
      const [soundBlocked, setSoundBlocked] = useState(false)
      const doneRef = useRef(false)
      const doneTimer = useRef(null)

      const finish = useCallback(() => {
        if (doneRef.current) return
        doneRef.current = true
        setOut(true)
        doneTimer.current = setTimeout(onDone, 640)
      }, [onDone])

      useEffect(() => () => {
        if (doneTimer.current) clearTimeout(doneTimer.current)
      }, [])

      useEffect(() => {
        const video = videoRef.current
        if (!media || doneRef.current) return
        if (!video) {
          const timer = setTimeout(finish, 1300)
          return () => clearTimeout(timer)
        }
        let disposed = false
        video.volume = 0.9
        video.muted = false
        const unlockSound = () => {
          if (disposed) return
          video.muted = false
          video.volume = 0.9
          setSoundBlocked(false)

          const retry = video.play()
          if (retry && retry.catch) retry.catch(() => {})
        }
        const playing = video.play()
        if (playing && playing.catch) {
          playing.catch(() => {
            if (disposed) return
            video.muted = true
            setSoundBlocked(true)
            const mutedPlay = video.play()
            if (mutedPlay && mutedPlay.catch) mutedPlay.catch(() => {})
          })
        }
        document.addEventListener('pointerdown', unlockSound, true)
        document.addEventListener('keydown', unlockSound, true)
        const failsafe = setTimeout(finish, 18_000)
        return () => {
          disposed = true
          video.pause()
          clearTimeout(failsafe)
          document.removeEventListener('pointerdown', unlockSound, true)
          document.removeEventListener('keydown', unlockSound, true)
        }
      }, [finish, media])

      return h(
        'div',
        { className: 'fz3-boot' + (out ? ' is-out' : '') },
        media?.poster ? h('div', { className: 'fz3-boot-fill', 'aria-hidden': 'true', style: { background: 'url(/fairy-workspace/assets/poster.jpg) center/cover no-repeat' } }) : null,
        media?.boot ? h('video', {
          ref: videoRef,
          src: '/fairy-workspace/assets/boot-opt.mp4',
          poster: media.poster ? '/fairy-workspace/assets/poster.jpg' : undefined,
          playsInline: true,
          preload: 'auto',
          onEnded: finish,
          onError: finish,
        }) : h('div', { className: 'fw-start-mark', 'aria-hidden':true, dangerouslySetInnerHTML:{ __html:eyeSvg('start') } }),
        h('button', {
          type: 'button',
          className: 'fz3-skip2 fz3-boot-skip',
          title: '跳过开场动画',
          onClick: finish,
        }, 'SKIP ▸'),
        soundBlocked ? h('div', { className: 'fz3-boot-sound' }, t('boot.sound')) : null
      )
    }

    function VoiceAction(props) {
      const ref = useRef(null)
      const state = useVoice()
      const messageId = props && props.messageId
      const mode = state.busy ? 'busy' : state.speaking ? 'play' : 'idle'

      useEffect(() => {
        autoRead(ref.current, messageId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      const onClick = useCallback(() => {
        if (state.busy || state.speaking) {
          stopSpeech()
          return
        }
        speakText(readAssistantText(ref.current), { force: true })
      }, [state.busy, state.speaking])

      return h(
        'button',
        {
          ref,
          type: 'button',
          className: 'fz3-voice',
          'data-state': mode,
          title: mode === 'busy' ? identity.name+' 正在组织声带…' : '让 '+identity.name+' 念出来',
          'aria-label': identity.name+' 朗读',
          onClick,
        },
        h(
          'svg',
          { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
          h('path', { d: 'M4 9.5v5a1 1 0 0 0 1 1h2.6l3.6 3.1a1 1 0 0 0 1.7-.8V6.2a1 1 0 0 0-1.7-.8L7.6 8.5H5a1 1 0 0 0-1 1Z' }),
          h('path', { d: 'M16 8.6a4.6 4.6 0 0 1 0 6.8' }),
          h('path', { d: 'M18.8 6a8 8 0 0 1 0 12' }),
        ),
      )
    }

    const Atmos = React.memo(function Atmos() {
      return h(
        'div',
        { className: 'fz3-atmos', 'aria-hidden': 'true' },
        h('div', { className: 'fz3-atmos-glow' }),
        h('div', { className: 'fz3-atmos-flash' }),
        h('div', { className: 'fz3-atmos-frame' }),
        h('div', { className: 'fz3-rim' }),
        h('div', { className: 'fz3-bay' }),
      )
    })

    function greetLine() {
      return currentGreeting().text
    }
