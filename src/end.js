    function BillDock() {
      const dockRef = useRef(null)
      const [seat, setSeat] = useState(null)

      useEffect(() => {
        if (!createPortal) return undefined
        const root = document.documentElement
        let el = null
        let timer = null
        let tries = 0
        let alive = true
        let observer = null
        const findAnchor = () => {
          const area = document.querySelector('[class*="_settingsArea"]')
          const row = area && area.querySelector('[class*="_triggerRow"]')
          return row && row.parentNode ? row : null
        }
        const attach = () => {
          if (!alive) return false
          if (el && el.isConnected) return true
          const row = findAnchor()
          if (!row) return false
          if (!el) {
            el = document.createElement('div')
            el.className = 'fz3-bill-seat'
            el.setAttribute('data-fz3-bill-seat', '')
          }
          row.parentNode.insertBefore(el, row)
          root.style.removeProperty('--fz3-bill-bottom')
          root.style.removeProperty('--fz3-bill-reserve')
          setSeat(el)
          return true
        }
        const tick = () => {
          timer = null
          if (attach()) return
          if (!alive || tries >= 20) return
          tries += 1
          timer = setTimeout(tick, 300)
        }
        tick()
        try {
          observer = new MutationObserver(() => {
            if (!alive || (el && el.isConnected)) return
            if (timer) return
            timer = setTimeout(() => {
              timer = null
              if (!alive || attach()) return
              if (el) {
                try { el.remove() } catch (e) {}
                el = null
              }
              setSeat(null)
            }, 300)
          })
          observer.observe(document.body, { childList: true, subtree: true })
        } catch (e) {}
        return () => {
          alive = false
          if (timer) clearTimeout(timer)
          if (observer) observer.disconnect()
          if (el) {
            try { el.remove() } catch (e) {}
          }
          root.style.removeProperty('--fz3-bill-bottom')
          root.style.removeProperty('--fz3-bill-reserve')
        }
      }, [])

      useEffect(() => {

        if (seat) return undefined
        const root = document.documentElement
        let tries = 0
        let timer = null
        let resizeTimer = null
        let observer = null

        const apply = () => {
          const dock = dockRef.current
          const foot = document.querySelector('[class*="_footArea"]')
          if (!dock || !foot) return false
          const fr = foot.getBoundingClientRect()

          if (fr.height <= 0 || fr.width < 200) {
            root.style.removeProperty('--fz3-bill-reserve')
            return false
          }
          root.style.setProperty('--fz3-bill-bottom', Math.max(8, Math.round(window.innerHeight - fr.top)) + 'px')
          const h = Math.round(dock.offsetHeight)
          if (h > 0) root.style.setProperty('--fz3-bill-reserve', h + 14 + 'px')
          return true
        }
        const onResize = () => {
          if (resizeTimer) return
          resizeTimer = setTimeout(() => {
            resizeTimer = null
            try { apply() } catch (e) {}
          }, 120)
        }
        const attach = () => {
          const foot = document.querySelector('[class*="_footArea"]')
          if (foot && typeof ResizeObserver === 'function') {
            observer = new ResizeObserver(() => {
              try { apply() } catch (e) {}
            })
            try {
              observer.observe(foot)
              if (dockRef.current) observer.observe(dockRef.current)
            } catch (e) {}
          }
          window.addEventListener('resize', onResize)
        }
        const tick = () => {
          let ok = false
          try { ok = apply() } catch (e) {}
          if (ok || tries >= 20) return attach()
          tries += 1
          timer = setTimeout(tick, 300)
          return undefined
        }
        tick()
        return () => {
          if (timer) clearTimeout(timer)
          if (resizeTimer) clearTimeout(resizeTimer)
          if (observer) observer.disconnect()
          window.removeEventListener('resize', onResize)
          root.style.removeProperty('--fz3-bill-bottom')
          root.style.removeProperty('--fz3-bill-reserve')
        }
      }, [seat])

      const bill = h('div', {ref:dockRef, className:'fz3-bill'}, h(EvaQuota))

      return seat && createPortal ? createPortal(bill, seat) : bill
    }

    function FairySkin() {

      const [phase, setPhase] = useState(() => {
        if (bootPlayed) return 'dock'
        const enabled = readBool(BOOT_ENABLED_KEY, true)
        if (enabled && readStored(BOOT_DATE_KEY, '') !== fz3DayStamp()) return 'boot'
        return 'greet'
      })

      useEffect(() => {
        const data = document.documentElement.dataset
        const previous = data.fz3Phase
        data.fz3Phase = phase
        return () => {
          if (data.fz3Phase !== phase) return
          if (previous == null) delete data.fz3Phase
          else data.fz3Phase = previous
        }
      }, [phase])

      useEffect(() => {
        const replay = () => {
          try { localStorage.removeItem(BOOT_DATE_KEY) } catch (e) {}
          markBootPlayed(false)
          setPhase('boot')
        }
        window.addEventListener('fz3:replay-boot', replay)
        return () => window.removeEventListener('fz3:replay-boot', replay)
      }, [])

      useEffect(() => {
        if (phase === 'boot') writeStored(BOOT_DATE_KEY, fz3DayStamp())
      }, [phase])

      useEffect(() => {
        if (phase !== 'dock') return undefined
        let timer = null
        let tries = 0
        let ro = null
        let sidebar = null
        const apply = () => {
          const layer = document.querySelector('.fz3-layer')
          if (!layer) return false
          if (!sidebar || !sidebar.isConnected) sidebar = document.querySelector('[class*="_sidebarCol"]')
          if (!sidebar) return false
          const w = sidebar.getBoundingClientRect().width

          const collapsed = w > 0 ? w < 200 : window.innerWidth < 900
          layer.dataset.sidebar = collapsed ? 'collapsed' : 'expanded'
          if (!ro && typeof ResizeObserver === 'function') {
            ro = new ResizeObserver(() => {
              try { apply() } catch (e) {}
            })
            try { ro.observe(sidebar) } catch (e) {}
          }
          return true
        }
        const tick = () => {
          let ok = false
          try { ok = apply() } catch (e) {}
          if (ok || tries >= 20) return
          tries += 1
          timer = setTimeout(tick, 300)
        }
        tick()
        window.addEventListener('resize', apply)
        return () => {
          if (timer) clearTimeout(timer)
          if (ro) ro.disconnect()
          window.removeEventListener('resize', apply)
        }
      }, [phase])
      const aliveRef = useRef(true)
      useEffect(() => {
        aliveRef.current = true
        return () => {
          aliveRef.current = false
        }
      }, [])

      const [mood, setMood] = useState(() => {
        try { return window.__fz3mood || 'idle' } catch (e) { return 'idle' }
      })

      const [celebrate, setCelebrate] = useState(false)
      const celebrateTimer = useRef(null)
      useEffect(() => {
        if (mood !== 'done') return undefined
        setCelebrate(true)
        if (celebrateTimer.current) clearTimeout(celebrateTimer.current)
        celebrateTimer.current = setTimeout(() => {
          celebrateTimer.current = null
          setCelebrate(false)
        }, 1100)
        return undefined
      }, [mood])
      useEffect(() => () => {
        if (celebrateTimer.current) {
          clearTimeout(celebrateTimer.current)
          celebrateTimer.current = null
        }
      }, [])

      const [eyeHidden, setEyeHidden] = useState(() => readBool(EYE_KEY, true))

      const [surfaceAway, setSurfaceAway] = useState(false)
      useEffect(() => {
        let timer = 0
        let last = 0
        const visible = (el) => !!(el && el.getClientRects && el.getClientRects().length > 0)
        const measure = () => {
          const dialogs = document.querySelectorAll('[role="dialog"]')
          for (let i = 0; i < dialogs.length; i += 1) {
            if (visible(dialogs[i])) {
              setSurfaceAway(true)
              return
            }
          }
          setSurfaceAway(!visible(document.querySelector('.an3WzG_root')))
        }
        const schedule = () => {
          if (timer) return
          const wait = Math.max(0, 140 - (Date.now() - last))
          timer = setTimeout(() => {
            timer = 0
            last = Date.now()
            measure()
          }, wait)
        }
        measure()
        const observer = new MutationObserver((records) => {
          for (let i = 0; i < records.length; i += 1) {
            const target = records[i].target
            if (target && target.closest && target.closest('.fz3-layer')) continue
            schedule()
            return
          }
        })
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'aria-hidden'] })
        window.addEventListener('resize', schedule)
        return () => {
          observer.disconnect()
          if (timer) clearTimeout(timer)
          window.removeEventListener('resize', schedule)
        }
      }, [])
      const [dragging, setDragging] = useState(false)
      const [customPos, setCustomPos] = useState(() => {
        const saved = readStored(POS_KEY, null)
        return saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) ? saved : null
      })

      const [settled, setSettled] = useState(false)
      useEffect(() => {
        const t = setTimeout(() => setSettled(true), 700)
        return () => clearTimeout(t)
      }, [])

      const [resetTick, setResetTick] = useState(0)
      const dragRef = useRef(null)
      const coreRef = useRef(null)

      const ctxGuardRef = useRef(0)

      const lastRightTapRef = useRef(0)

      const regionRef = useRef(null)

      const measureRegion = () => {
        const vw = window.innerWidth
        const vh = window.innerHeight
        try {
          const sidebar = document.querySelector('[class*="_sidebarCol"]')
          const sr = sidebar ? sidebar.getBoundingClientRect() : null
          const left = sr && sr.width > 0 && sr.right < vw * 0.6 ? Math.round(sr.right) : 0
          let top = 0

          const headers = document.querySelectorAll('header,[class*="_header"]')

          let bestTop = null
          let bestBottom = null
          for (const hr of headers) {
            const r = hr.getBoundingClientRect()
            if (!(r.height > 0 && r.height < 120)) continue
            if (!(r.top > -6 && r.top <= 12 && r.bottom >= 8 && r.bottom <= vh * 0.18)) continue

            const fullWidthBar = r.left <= 6 && r.width > vw * 0.85
            if (!(r.width > vw * 0.3 && (r.left > left - 8 || fullWidthBar))) continue
            if (bestTop === null || r.top < bestTop) {
              bestTop = r.top
              bestBottom = r.bottom
            }
          }
          if (bestBottom !== null) top = Math.round(Math.min(Math.max(bestBottom, 0), vh * 0.2))
          return { left, top, right: vw, bottom: vh }
        } catch (err) {
          return { left: 0, top: 0, right: vw, bottom: vh }
        }
      }
      const regionBounds = () => {
        const vw = window.innerWidth
        const vh = window.innerHeight
        const r = regionRef.current
        if (r && r.right - r.left > 200 && r.bottom - r.top > 200) {
          return {
            left: Math.max(0, Math.min(r.left, vw - 240)),
            top: Math.max(0, Math.min(r.top, vh - 240)),
            right: Math.min(vw, Math.max(r.right, 240)),
            bottom: Math.min(vh, Math.max(r.bottom, 240)),
          }
        }
        return { left: 0, top: 0, right: vw, bottom: vh }
      }

      const clampPos = useCallback((x, y) => {
        const root = document.documentElement
        const size = parseFloat(getComputedStyle(root).getPropertyValue('--fz3-dock-size')) || 128
        const half = size / 2 + 4
        const reg = regionBounds()
        const minX = reg.left + half
        const maxX = Math.max(minX, reg.right - half)
        const minY = reg.top + half
        const maxY = Math.max(minY, reg.bottom - half)
        return {
          x: Math.round(Math.min(Math.max(Number(x) || 0, minX), maxX)),
          y: Math.round(Math.min(Math.max(Number(y) || 0, minY), maxY)),
        }
      }, [])

      const layerVars = useRef(null)
      const setLayerVar = useCallback((name, value) => {
        const layer = document.querySelector('.fz3-layer')
        const el = layer || document.documentElement
        const cache = layerVars.current && layerVars.current.el === el ? layerVars.current.vals : (layerVars.current = { el, vals: {} }).vals
        if (cache[name] === value) return
        cache[name] = value
        el.style.setProperty(name, value)
      }, [])
      const applyPos = useCallback((p) => {
        setLayerVar('--fz3-dock-x', p.x + 'px')
        setLayerVar('--fz3-dock-y', p.y + 'px')
      }, [setLayerVar])

      useEffect(() => {

        let tries = 0
        let timer = null
        let target = null
        let observer = null
        let resizeTimer = null
        const run = () => {
          const row = target || document.querySelector('[class*="_brandIdentity"]') || document.querySelector('[class*="_logoRow"]')
          if (!row) return false
          const r = row.getBoundingClientRect()
          if (r.width <= 0 || r.height <= 0) return false
          const toggle = document.querySelector('[data-sidebar-toggle="true"]')
          const host = row.parentElement || row
          const hostRight = host.getBoundingClientRect().right
          const rightEdge = toggle ? toggle.getBoundingClientRect().left : hostRight
          const brandW = Math.max(170, Math.min(262, rightEdge - r.left - 8))
          setLayerVar('--fz3-brand-w', Math.round(brandW) + 'px')
          setLayerVar('--fz3-brand-top', Math.round(r.top - 12) + 'px')
          setLayerVar('--fz3-brand-left', Math.round(r.left) + 'px')
          setLayerVar('--fz3-brand-h', Math.round(Math.max(34, r.height + 10)) + 'px')
          if (!target) {
            target = row
            if (timer) {
              clearInterval(timer)
              timer = null
            }
            if (typeof ResizeObserver === 'function') {
              observer = new ResizeObserver(() => {
                try { run() } catch (e) {}
              })
              try { observer.observe(row) } catch (e) {}
            }
            window.addEventListener('resize', onResize)
          }
          return true
        }
        function onResize() {
          if (resizeTimer) return
          resizeTimer = setTimeout(() => {
            resizeTimer = null
            try { run() } catch (e) {}
          }, 260)
        }
        timer = setInterval(() => {
          tries += 1
          try {
            if (run() || tries > 14) {
              clearInterval(timer)
              timer = null
            }
          } catch (e) {
            clearInterval(timer)
            timer = null
          }
        }, 500)
        return () => {
          if (timer) clearInterval(timer)
          if (resizeTimer) clearTimeout(resizeTimer)
          if (observer) observer.disconnect()
          window.removeEventListener('resize', onResize)
        }
      }, [setLayerVar])
      useEffect(() => {

        if (phase !== 'dock') return undefined

        if (customPos) {
          applyPos(clampPos(customPos.x, customPos.y))
          return undefined
        }
        if (eyeHidden) return undefined

        let tries = 0
        let retryTimer = null
        let resizeTimer = null
        let cached = null
        let ro = null
        const NARROW = '[data-chat-flow],[data-conversation-scroll],[class*="_conversation"],[class*="_chatBody"],[class*="_threadBody"],[class*="_centerCol"],[class*="_scrollBody"],[class*="_mainCol"],main'
        const fits = (r, vw) => r.width >= 420 && r.height >= 300 && r.left >= 260 && r.left <= vw * 0.5 && r.width <= vw * 0.9

        const guessLeft = (vw) => {
          if (cached && cached.isConnected) {
            const r = cached.getBoundingClientRect()
            if (fits(r, vw)) return Math.round(r.left)
            cached = null
          }
          let nodes
          try { nodes = document.querySelectorAll(NARROW) } catch (e) { return 0 }

          const limit = Math.min(nodes.length, 24)
          for (let i = 0; i < limit; i += 1) {
            const r = nodes[i].getBoundingClientRect()
            if (!fits(r, vw)) continue
            cached = nodes[i]
            return Math.round(r.left)
          }
          return 0
        }
        const watchAnchors = () => {
          if (ro || typeof ResizeObserver !== 'function') return
          let sidebar = null
          let header = null
          try { sidebar = document.querySelector('[class*="_sidebarCol"]') } catch (e) {}
          try { header = document.querySelector('header,[class*="_header"]') } catch (e) {}
          const els = []
          if (sidebar) els.push(sidebar)
          if (header) els.push(header)
          if (!els.length) return
          ro = new ResizeObserver(() => {
            if (resizeTimer) return
            resizeTimer = setTimeout(() => { resizeTimer = null; try { measureOnce() } catch (e) {} }, 260)
          })
          for (let i = 0; i < els.length; i += 1) {
            try { ro.observe(els[i]) } catch (e) {}
          }
        }
        const measureOnce = () => {
          const root = document.documentElement
          let region = null
          try { region = measureRegion() } catch (e) { region = null }
          if (!region) region = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
          if (!region.left) {
            const left = guessLeft(window.innerWidth)
            if (left) region.left = left
          }

          if (!region.left) {
            let sidebarMounted = false
            try { sidebarMounted = !!document.querySelector('[class*="_sidebarCol"]') } catch (e) {}
            if (!sidebarMounted) return false
          }
          regionRef.current = region
          if (customPos) {
            const c = clampPos(customPos.x, customPos.y)
            setLayerVar('--fz3-dock-x', c.x + 'px')
            setLayerVar('--fz3-dock-y', c.y + 'px')
          } else {
            const size = parseFloat(getComputedStyle(root).getPropertyValue('--fz3-dock-size')) || 128
            const half = size / 2 + 4
            const vw = window.innerWidth
            const vh = window.innerHeight

            const safe = regionBounds()
            const leftEdge = Math.max(0, Math.min(region.left, vw - 240))
            let cx = Math.round(leftEdge + half + 10)
            let cy = Math.round(safe.top + (safe.bottom - safe.top) * 0.5)
            cx = Math.min(Math.max(cx, leftEdge + half), Math.max(leftEdge + half, vw - half))
            cy = Math.min(Math.max(cy, safe.top + half), Math.max(safe.top + half, safe.bottom - half))
            cx = Math.min(Math.max(cx, half), Math.max(half, vw - half))
            cy = Math.min(Math.max(cy, half), Math.max(half, vh - half))
            setLayerVar('--fz3-dock-x', cx + 'px')
            setLayerVar('--fz3-dock-y', cy + 'px')
          }

          setSettled(true)
          watchAnchors()
          return true
        }

        watchAnchors()
        const DELAYS = [0, 240]
        const kick = () => {
          tries += 1
          let ok = false
          try { ok = measureOnce() } catch (e) { ok = false }
          if (ok || tries >= DELAYS.length) return
          if (retryTimer) return
          retryTimer = setTimeout(() => {
            retryTimer = null
            kick()
          }, DELAYS[tries])
        }
        kick()

        const onResize = () => {
          if (resizeTimer) return
          resizeTimer = setTimeout(() => {
            resizeTimer = null
            try { measureOnce() } catch (e) {}
          }, 260)
        }
        window.addEventListener('resize', onResize)
        return () => {
          if (retryTimer) clearTimeout(retryTimer)
          if (resizeTimer) clearTimeout(resizeTimer)
          if (ro) ro.disconnect()
          window.removeEventListener('resize', onResize)
        }
      }, [phase, customPos, eyeHidden, resetTick, applyPos, clampPos, setLayerVar])

      useEffect(() => {
        if (!customPos) return undefined
        const onResize = () => applyPos(clampPos(customPos.x, customPos.y))
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [customPos, applyPos, clampPos])

      useEffect(() => {
        const syncEye = () => setEyeHidden(readBool(EYE_KEY, true))
        const onReset = () => {
          try { localStorage.removeItem(POS_KEY) } catch {}
          setCustomPos(null)
          setDragging(false)
          setResetTick((n) => n + 1)
        }
        window.addEventListener('fz3:eye-pref', syncEye)
        window.addEventListener('fz3:dock-reset', onReset)
        window.addEventListener('storage', syncEye)
        return () => {
          window.removeEventListener('fz3:eye-pref', syncEye)
          window.removeEventListener('fz3:dock-reset', onReset)
          window.removeEventListener('storage', syncEye)
        }
      }, [])

      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const rewrite = () => {
          const group = document.querySelector('[class*="_headline"] [class*="_titleGroup"]')
          if (!group) return false
          const headline = group.querySelector('span')
          const badge = group.querySelector('[class*="_previewBadge"]')
          const zh = CJK_RE.test((headline && headline.textContent) || '') || CJK_RE.test((badge && badge.textContent) || '')
          const copy = zh ? HERO_COPY.zh : HERO_COPY.en
          if (headline && headline.textContent !== copy.headline) headline.textContent = copy.headline
          if (badge && badge.textContent !== copy.badge) badge.textContent = copy.badge
          return true
        }
        let group = null
        let observer = null
        let pending = null
        const timers = []
        const attach = () => {
          if (group && !group.isConnected) {
            group = null
            if (observer) {
              try { observer.disconnect() } catch (e) {}
              observer = null
            }
          }
          if (!group) {
            group = document.querySelector('[class*="_headline"] [class*="_titleGroup"]')
            if (!group) return false
          }
          try { rewrite() } catch (e) {}
          if (!observer) {
            observer = new MutationObserver(() => {
              if (pending) return
              pending = setTimeout(() => {
                pending = null
                try { attach() } catch (e) {}
              }, 80)
            })
            try {
              observer.observe(group, { childList: true, subtree: true, characterData: true })
            } catch (e) {
              observer = null
            }
          }
          return true
        }
        const later = (ms) => {
          timers.push(setTimeout(() => {
            try { attach() } catch (e) {}
          }, ms))
        }
        const onHero = () => {
          try { attach() } catch (e) {}
          later(120)
          later(420)
          later(900)
        }
        const onLeave = () => {
          group = null
          if (observer) {
            try { observer.disconnect() } catch (e) {}
            observer = null
          }
        }
        attach()
        later(200)
        later(700)
        window.addEventListener('fz3:hero-mount', onHero)
        window.addEventListener('fz3:hero-unmount', onLeave)
        return () => {
          window.removeEventListener('fz3:hero-mount', onHero)
          window.removeEventListener('fz3:hero-unmount', onLeave)
          if (pending) clearTimeout(pending)
          for (let i = 0; i < timers.length; i += 1) clearTimeout(timers[i])
          if (observer) {
            try { observer.disconnect() } catch (e) {}
          }
        }
      }, [])

      useEffect(() => {
        let alive = true
        let timer = null
        let inFlight = false
        const tick = () => {

          if (inFlight) return
          inFlight = true
          fetch('/fairy-workspace/mood', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (!alive || !d || typeof d.mood !== 'string') return
              // running 以宿主权威快照为准：宿主说没在跑，就不接受 thinking/working
              //（宿主如果没这个字段，保持旧行为）
              if (d.running === false && (d.mood === 'thinking' || d.mood === 'working')) return
              try { window.__fz3mood = d.mood } catch (e) {}
              setMood(d.mood)
            })
            .catch(() => {})
            .then(() => {
              inFlight = false
            })
        }
        const start = () => {
          if (!timer) timer = setInterval(tick, 900)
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
            tick()
            start()
          }
        }
        document.addEventListener('visibilitychange', onVis)
        tick()
        start()
        return () => {
          alive = false
          stop()
          document.removeEventListener('visibilitychange', onVis)
        }
      }, [])
      const [needTap, setNeedTap] = useState(false)
      const [engine, setEngine] = useState(null)
      const greetAudio = useRef(null)
      const voiceState = useVoice()

      const toGreet = useCallback(() => {
        stopSpeech()
        markBootPlayed(true)
        setPhase('greet')
      }, [])

      const toDock = useCallback(() => {
        markBootPlayed(true)
        setPhase('dock')
        setNeedTap(false)
        autoArmAt = Date.now() + 2600
      }, [])

      const SNAP_EDGE = 64
      const snapPos = (pos, half) => {
        const reg = regionBounds()
        const m = half + 6
        let x = pos.x
        let y = pos.y
        if (x - reg.left - m <= SNAP_EDGE) x = reg.left + m
        else if (reg.right - m - x <= SNAP_EDGE) x = reg.right - m
        if (y - reg.top - m <= SNAP_EDGE) y = reg.top + m
        else if (reg.bottom - m - y <= SNAP_EDGE) y = reg.bottom - m
        return { x: Math.round(x), y: Math.round(y) }
      }

      const ourStackZ = () => {
        try {
          const layer = document.querySelector('.fz3-layer')
          let el = layer ? layer.parentElement : null
          while (el) {
            const cs = getComputedStyle(el)
            const z = parseInt(cs.zIndex, 10)
            if (!Number.isNaN(z) && cs.position !== 'static') return z
            el = el.parentElement
          }
        } catch (err) {}
        return 0
      }
      const foreignZAt = (x, y) => {
        let best = 0
        try {
          const stack = document.elementsFromPoint(x, y)
          for (const el of stack) {
            if (!el || (el.closest && el.closest('.fz3-layer'))) continue
            let node = el
            let z = 0
            while (node) {
              const cs = getComputedStyle(node)
              const val = parseInt(cs.zIndex, 10)
              if (!Number.isNaN(val) && cs.position !== 'static') {
                z = val
                break
              }
              node = node.parentElement
            }
            if (z > best) best = z
          }
        } catch (err) {
          return 0
        }
        return best
      }
      const occludedAt = (x, y) => foreignZAt(x, y) > ourStackZ()
      const avoidOcclusion = (pos, half) => {
        const m = half + 6
        const reg = regionBounds()
        if (!occludedAt(pos.x, pos.y)) return pos
        const xDir = pos.x === reg.left + m ? 1 : pos.x === reg.right - m ? -1 : 0
        const yDir = pos.y === reg.top + m ? 1 : pos.y === reg.bottom - m ? -1 : 0
        for (const step of [72, 144, 216, 288, 360]) {
          const cands = []
          if (yDir) cands.push({ x: pos.x, y: pos.y + yDir * step })
          if (xDir) cands.push({ x: pos.x + xDir * step, y: pos.y })
          for (const cand of cands) {
            if (cand.x < reg.left + m || cand.x > reg.right - m || cand.y < reg.top + m || cand.y > reg.bottom - m) continue
            if (!occludedAt(cand.x, cand.y)) return { x: Math.round(cand.x), y: Math.round(cand.y) }
          }
        }
        return pos
      }
      const onCoreDown = (e) => {
        if (phase !== 'dock') return

        if (e.button !== 2) return
        ctxGuardRef.current = Date.now()

        if (Date.now() - lastRightTapRef.current < 420) {
          lastRightTapRef.current = 0
          try { window.dispatchEvent(new Event('fz3:dock-reset')) } catch (err) {}
          return
        }

        regionRef.current = measureRegion()
        const el = e.currentTarget
        const r = el.getBoundingClientRect()

        el.style.transition = 'none'
        dragRef.current = {
          id: e.pointerId,
          dx: e.clientX - (r.left + r.width / 2),
          dy: e.clientY - (r.top + r.height / 2),
          sx: e.clientX,
          sy: e.clientY,
          startX: r.left + r.width / 2,
          startY: r.top + r.height / 2,
          half: r.width / 2 + 4,
          cur: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
          moved: false,
          frame: 0,
          el,
        }
        try { el.setPointerCapture(e.pointerId) } catch (err) {}

        try {
          const atmos = document.querySelector('.fz3-atmos')
          if (atmos) {
            atmos.style.mixBlendMode = 'normal'
            drag.atmos = atmos
          }
        } catch (err) {}
        const drag = dragRef.current
        drag.move = (ev) => onCoreMove(ev)
        drag.up = (ev) => onCoreUp(ev)
        drag.cancel = (ev) => onCoreCancel(ev)
        window.addEventListener('pointermove', drag.move, true)
        window.addEventListener('pointerup', drag.up, true)
        window.addEventListener('pointercancel', drag.cancel, true)
      }

      useEffect(() => {
        const onCtx = (ev) => {
          if (dragRef.current || Date.now() - ctxGuardRef.current < 800) {
            ev.preventDefault()
            ev.stopPropagation()
          }
        }
        window.addEventListener('contextmenu', onCtx, true)
        return () => window.removeEventListener('contextmenu', onCtx, true)
      }, [])
      const detachDrag = (drag) => {
        if (drag.move) window.removeEventListener('pointermove', drag.move, true)
        if (drag.up) window.removeEventListener('pointerup', drag.up, true)
        if (drag.cancel) window.removeEventListener('pointercancel', drag.cancel, true)
        if (drag.atmos) drag.atmos.style.mixBlendMode = ''
      }
      const paintDrag = (drag) => {
        drag.frame = 0
        const el = drag.el
        if (!el) return
        const dx = Math.round(drag.cur.x - drag.startX)
        const dy = Math.round(drag.cur.y - drag.startY)
        el.style.transform = 'translate(-50%,-50%) translate3d(' + dx + 'px,' + dy + 'px,0)'
      }
      const onCoreMove = (e) => {
        const drag = dragRef.current
        if (!drag || drag.id !== e.pointerId) return
        if (!drag.moved) {
          if (Math.abs(e.clientX - drag.sx) < 4 && Math.abs(e.clientY - drag.sy) < 4) return
          drag.moved = true
          setDragging(true)
        }
        const half = drag.half
        const reg = regionBounds()
        const cx = Math.round(Math.min(Math.max(e.clientX - drag.dx, reg.left + half), reg.right - half))
        const cy = Math.round(Math.min(Math.max(e.clientY - drag.dy, reg.top + half), reg.bottom - half))
        drag.cur = { x: cx, y: cy }
        if (!drag.frame) drag.frame = window.requestAnimationFrame(() => paintDrag(drag))
      }
      const finishDrag = (drag) => {
        ctxGuardRef.current = Date.now()
        const el = drag.el
        if (drag.frame) {
          window.cancelAnimationFrame(drag.frame)
          drag.frame = 0
        }
        if (!drag.moved) {
          if (el) {
            el.style.transform = ''
            el.style.transition = ''
          }

          lastRightTapRef.current = Date.now()
          return
        }

        const target = avoidOcclusion(snapPos(drag.cur, drag.half), drag.half)
        const offX = Math.round(drag.cur.x - target.x)
        const offY = Math.round(drag.cur.y - target.y)
        applyPos(target)
        setCustomPos(target)
        writeStored(POS_KEY, target)
        if (!el) return
        el.style.transform = 'translate(-50%,-50%) translate3d(' + offX + 'px,' + offY + 'px,0)'
        const cleanup = () => {
          if (!el) return
          el.style.transform = ''
          el.style.transition = ''
        }
        try {
          const anim = el.animate(
            [
              { transform: 'translate(-50%,-50%) translate3d(' + offX + 'px,' + offY + 'px,0)' },
              { transform: 'translate(-50%,-50%) translate3d(0px,0px,0)' },
            ],
            { duration: 170, easing: 'cubic-bezier(.2,.9,.25,1)' },
          )
          anim.onfinish = cleanup
          anim.oncancel = cleanup
        } catch (err) {
          cleanup()
        }
      }
      const onCoreUp = (e) => {
        const drag = dragRef.current
        if (!drag || drag.id !== e.pointerId) return
        dragRef.current = null
        detachDrag(drag)
        setDragging(false)
        finishDrag(drag)
      }

      const onCoreCancel = (e) => {
        const drag = dragRef.current
        if (!drag || drag.id !== e.pointerId) return
        dragRef.current = null
        detachDrag(drag)
        setDragging(false)
        finishDrag(drag)
      }

      const greetingMedia = useLocalMedia(phase === 'greet')
      useEffect(() => {
        if (phase !== 'greet' || !greetingMedia) return undefined
        const url = greetingUrl(greetingMedia, currentGreeting())
        if (!url) {
          const timer = setTimeout(toDock, 3200)
          return () => clearTimeout(timer)
        }
        let alive = true
        let timer = null
        const lock = setTimeout(() => {
          if (alive) toDock()
        }, 13_000)
        const audio = new Audio(url)
        greetAudio.current = audio
        audio.volume = 0.95
        audio.onended = () => {
          if (!alive) return
          clearTimeout(lock)
          timer = setTimeout(() => {
            if (alive) toDock()
          }, 1900)
        }
        audio.play().then(
          () => {
            if (alive) setNeedTap(false)
          },
          () => {
            if (alive && !audio.error) setNeedTap(true)
            else if (alive) timer = setTimeout(toDock, 3200)
          },
        )
        return () => {
          alive = false
          clearTimeout(lock)
          if (timer) clearTimeout(timer)
          try {
            audio.onended = null
            audio.pause()
          } catch {}
          greetAudio.current = null
        }
      }, [phase, toDock, greetingMedia])

      const retryVoice = useCallback(() => {
        const audio = greetAudio.current
        if (!audio) return
        audio.play().then(
          () => setNeedTap(false),
          () => {},
        )
      }, [])

      const busy = voiceState.busy || voiceState.speaking

      return h(
        'div',
        { className: 'fz3-layer', 'data-phase': phase, 'data-mood': mood, 'data-celebrate': celebrate ? '1' : '0', 'data-dragging': dragging ? '1' : '0', 'data-settled': settled ? '1' : '0', 'data-surface': surfaceAway ? 'away' : 'workspace' },
        h(
          'div',
          { className: 'fz3-screen', onClick: needTap ? retryVoice : undefined },
          h('div', { className: 'fz3-bg' }),
          h('div', { className: 'fz3-hero' }),
          phase === 'boot' ? h(BootStage, { onDone: toGreet }) : null,
          phase !== 'boot' && needTap
            ? h('div', { className: 'fz3-copy-sub fz3-tap', style: { position: 'absolute', left: 0, right: 0, bottom: 'clamp(12px,5vh,44px)', textAlign: 'center' } }, t('greet.tap'))
            : null,
          phase === 'greet' ? h('button', { type: 'button', className: 'fz3-skip2', onClick: toDock }, 'SKIP ▸') : null,
        ),

        phase === 'dock'
          ? h(
              'div',
              { className: 'fz3-sb-brand' },
              h('span', { className: 'fz3-sb-logo', 'aria-hidden':true, dangerouslySetInnerHTML: { __html: eyeSvg('sbbrand') } }),
              h(
                'span',
                { className: 'fz3-sb-text' },
                h('span',{className:'fw-name-line'},h('b', null, h(AssistantLabel)),h(UpdateEntry)),
                h('i', null, 'Ⅲ型总序式集成泛用人工智能'),
              ),
            )
          : null,

        phase !== 'boot' && (phase !== 'dock' || !eyeHidden)
          ? h(
              'div',
              {
                ref: coreRef,
                className: 'fz3-core',
                'data-phase': phase,
                onPointerDown: onCoreDown,

                onContextMenu: (e) => e.preventDefault(),

              },
              h(CoreGlyph, { phase, mood }),
            )
          : null,

        phase === 'dock' ? h(BillDock) : null,

        phase !== 'boot'
          ? h(
              'div',
              { className: 'fz3-copy' },
              h('div', { className: 'fz3-copy-kicker' }, h(AssistantLabel), ' · ', t('greet.kicker')),
              h('div', { className: 'fz3-copy-title-zh' }, '空 洞 深 潜 系 统'),
              h('div', { className: 'fz3-copy-title-wrap' }, h('div', { className: 'fz3-copy-title', 'data-text': 'HOLLOW DEEP DIVE SYSTEM' }, 'HOLLOW DEEP DIVE SYSTEM')),
              h(
                'div',
                { className: 'fz3-copy-lines' },
                h('span', null, greetLine()),
              ),
              h('div', { className: 'fz3-copy-sub' }, t('greet.sub')),
            )
          : null,

      )
    }

    return {
      inject: ['slots', 'locale', 'theme', 'remote'],
      apply(ctx) {
        const guard = (label, fn) => {
          try {
            return fn()
          } catch (cause) {
            try {
              console.warn('[fairy-workspace] ' + label, cause)
            } catch {}
            return undefined
          }
        }

        guard('locale', () => {
          const locale = ctx.get && ctx.get('locale')
          if (!locale || typeof locale.register !== 'function') return
          locale.register(NS, 'zh-CN', ZH)
          locale.register(NS, 'en-US', EN)
          tr = locale.bind(NS)
        })

        guard('styles', () => {
          if (typeof document === 'undefined') return
          const tagId = PKG + '/fairy-workspace.css'
          const existing = document.querySelector('style[data-plugin-css=' + JSON.stringify(tagId) + ']')
          if (existing) {

            if (existing.textContent !== CSS) existing.textContent = CSS
            return
          }
          const tag = document.createElement('style')
          tag.dataset.plugin = PKG
          tag.dataset.pluginCss = tagId
          tag.textContent = CSS
          document.head.appendChild(tag)
          if (ctx && typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
              try { tag.remove() } catch {}
            })
          }
        })

        guard('tokens', () => {
          const theme = ctx.get && ctx.get('theme')
          if (!theme || typeof theme.overrideTokens !== 'function') return
          const dispose = theme.overrideTokens(PKG, TOKENS)

          if (typeof dispose === 'function' && ctx && typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
              try { dispose() } catch {}
            })
          }
        })

        guard('display', () => ctx.effect(installProfile))
        guard('updates', () => ctx.effect(()=>startUpdates(ctx)))
        guard('eva-palette', () => ctx.effect(installEvaPalette))
        guard('eva-network', () => ctx.effect(installEvaNetwork))
        guard('eva-fusion', () => ctx.effect(evaFusion))
        guard('theme-watch', () => {

          if (typeof document === 'undefined') return
          const root = document.documentElement
          const previousTheme = root.dataset.fz3Theme
          const apply = () => {
            if (root.dataset.fz3Theme !== 'dark') root.dataset.fz3Theme = 'dark'
          }
          apply()
          let timer = null
          const soon = () => {
            if (timer) return
            timer = setTimeout(() => {
              timer = null
              apply()
            }, 260)
          }
          const observer = new MutationObserver(soon)
          observer.observe(root, { attributes: true, attributeFilter: ['style', 'class', 'data-theme', 'data-color-scheme', 'data-fz3-theme'] })
          if (ctx && typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
              if (timer) clearTimeout(timer)
              observer.disconnect()
              if (previousTheme == null) delete root.dataset.fz3Theme
              else root.dataset.fz3Theme = previousTheme
            })
          }
        })

        const mount = (key, spec, component) => {
          guard('inject:' + key, () => {
            ctx.slots.inject(key, () => {
              guard('register:' + key, () => {
                ctx.slots.register({ name: key, ...spec }, component)
              })
            })
          })
        }

        guard('task-panel',()=>installFairyTasks(ctx))
        mount('conversation.input.left', {id:'fairy-workspace-selection', order:41}, props => typeof props.useProjection === 'function' ? h(EvaSelection, props) : null)
        mount('sidebar.brand.mark', { id: 'fairy-workspace-brandmark', priority: 100 }, BrandMark)

        mount('sidebar.brand.name', { id: 'fairy-workspace-brandname', priority: 100 }, BrandName)
        mount('conversation.hero.brand.mark', { id: 'fairy-workspace-hero-brand', priority: 0 }, HeroBrandMark)
        mount('shell.overlay', {id:'fairy-workspace-tabs',order:26}, () => h(EvaWorkspaceEntry,{host:ctx}))
        mount('shell.overlay', { id: 'fairy-workspace-skin', order: 24 }, FairySkin)
        mount('shell.overlay', { id: 'fairy-workspace-atmos', order: 12 }, Atmos)
            mount('conversation.chat.assistant-actions', { id: 'fairy-workspace-voice', order: 20, label: '朗读' }, VoiceAction)
        mount('settings.section', { id: 'fairy-workspace-settings', order: 40, label: 'Fairy' }, EvaSettings)
      },
    }
  },
})
