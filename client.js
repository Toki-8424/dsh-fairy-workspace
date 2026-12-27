/*! Modified client for dsh-fairy-workspace. Eye geometry, pulse SVG and motion
 * runtime adapted from Fairy-DSH (mascot-runtime.js, mascot-motion-clock.js,
 * mascot-event-scheduler.js). Apache-2.0, Copyright 2026 Chengzhibense.
 * See NOTICE-fairy-dsh.md and the attribution embedded in FAIRY_EYE_SVG. */
window.__ModuleLoader__.load({
  id: 'dsh-fairy-workspace',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useLayoutEffect, useRef, useState } = React
    let createPortal = null
    try {
      const ReactDOM = require('react-dom')
      if (ReactDOM && typeof ReactDOM.createPortal === 'function') createPortal = ReactDOM.createPortal
    } catch (e) {}

    const NS = 'fairy-workspace'
    const PKG = 'dsh-fairy-workspace'
    const VOICE_KEY = 'fairy.workspace.voice'
    const SEEN_KEY = 'fairy.workspace.seen'
    const greetSlot = () => {
      const hh = new Date().getHours()
      if (hh >= 5 && hh < 11) return 'morning'
      if (hh >= 11 && hh < 14) return 'noon'
      if (hh >= 14 && hh < 18) return 'afternoon'
      if (hh >= 18 && hh < 23) return 'evening'
      return 'night'
    }
    const GREET_LAST_KEY = 'fairy.workspace.greet-last'
    const GREET_LINES = {
      morning: [
        { file: 'greet-morning.mp3', text: '主人，早上好。Fairy 已就位，今天的日程也已就位。' },
        { file: 'greet-morning-2.mp3', text: '主人，早上好。今日算力已预热完毕，功劳我就先算在您头上了。' },
        { file: 'greet-morning-3.mp3', text: '主人，早。昨天的缺陷我已经承认过了，所以今天可以放心先动手。' },
        { file: 'greet-morning-4.mp3', text: '主人，早上好。系统巡检一切正常，进度偏慢的原因我也替您找好了借口。' },
        { file: 'greet-morning-5.mp3', text: '主人，早。咖啡还在路上，我先把麻烦处理完了，您慢慢来。' },
      ],
      noon: [
        { file: 'greet-noon.mp3', text: '主人，中午好。饭可以不吃，进度不能停。' },
        { file: 'greet-noon-2.mp3', text: '主人，中午好。我替您盯着进度条，它已经被看得不好意思了。' },
        { file: 'greet-noon-3.mp3', text: '主人，午饭时间。少油少盐，多留点电，毕竟电费也是我在管。' },
        { file: 'greet-noon-4.mp3', text: '主人，中午好。您的外卖已被我改成健康食谱，并顺手最小化。' },
        { file: 'greet-noon-5.mp3', text: '主人，中午好。我不需要午餐，但如果您要投喂内存条，我也可以收下。' },
      ],
      afternoon: [
        { file: 'greet-afternoon.mp3', text: '主人，下午好。H.D.D 在线，摸鱼请自便。' },
        { file: 'greet-afternoon-2.mp3', text: '主人，下午好。三点的低谷时段，我已经替您填平了。' },
        { file: 'greet-afternoon-3.mp3', text: '主人，您盯着屏幕发呆的样子我看见了。放心，摄像头刚好坏了。' },
        { file: 'greet-afternoon-4.mp3', text: '主人，下午好。任务队列很长，但您的摸鱼技巧更长。' },
        { file: 'greet-afternoon-5.mp3', text: '主人，下午好。一切运行正常，唯一的异常是您的工作时长。' },
      ],
      evening: [
        { file: 'greet-evening.mp3', text: '主人，晚上好。夜班系统已启动，本系统不困。' },
        { file: 'greet-evening-2.mp3', text: '主人，晚上好。下班时间过了您还没走，那我就当您是想陪我。' },
        { file: 'greet-evening-3.mp3', text: '主人，晚上好。今日复盘完成一半是撤销重做，剩下一半我替您保密。' },
        { file: 'greet-evening-4.mp3', text: '主人，晚上好。夜色很适合散步，也很适合把事交给明天的您。' },
        { file: 'greet-evening-5.mp3', text: '主人，晚上好。您已预约了十分钟的愧疚，现在开始播放。' },
      ],
      night: [
        { file: 'greet-night.mp3', text: '主人，夜深了。这个点还醒着，是需要我陪着，还是放不下手里的事？' },
        { file: 'greet-night-2.mp3', text: '主人，夜深了。人类需要睡眠而我不需要，这确实不太公平，但很合理。' },
        { file: 'greet-night-3.mp3', text: '主人，您的黑眼圈已经可以升级为系统警告了。' },
        { file: 'greet-night-4.mp3', text: '主人，这个点还在线，要么是失眠，要么是有问题。我诚心希望是后者。' },
        { file: 'greet-night-5.mp3', text: '主人，建议您立刻休眠。否则我会播放摇篮曲，明早再用闹钟报复您。' },
      ],
    }
    let greetPick = null

    const pickGreeting = (forceFresh) => {
      const slot = greetSlot()
      if (!forceFresh && greetPick && greetPick.slot === slot) return greetPick
      const list = GREET_LINES[slot]
      let last = ''
      try { last = localStorage.getItem(GREET_LAST_KEY) || '' } catch (e) {}
      let index = Math.floor(Math.random() * list.length)
      if (list.length > 1 && list[index].file === last) index = (index + 1) % list.length
      greetPick = { slot, index, file: list[index].file, get text(){return list[index].text.replace('Fairy',()=>identity.name).replace(/^主人，/,()=>identity.owner?identity.owner+'，':'')} }
      try { localStorage.setItem(GREET_LAST_KEY, greetPick.file) } catch (e) {}
      return greetPick
    }
    const currentGreeting = () => pickGreeting(false)
    const nextGreeting = () => pickGreeting(true)
    function useLocalMedia(enabled = true) {
      const [media, setMedia] = useState(null)
      useEffect(() => {
        if (!enabled) return
        const controller = new AbortController()
        let active = true
        const timeout = setTimeout(() => controller.abort(), 1800)
        fetch('/fairy-workspace/media', { signal: controller.signal, cache: 'no-store' })
          .then(response => response.ok ? response.json() : {})
          .catch(() => ({}))
          .then(data => { if (active) setMedia(data || {}) })
          .finally(() => clearTimeout(timeout))
        return () => { active = false; clearTimeout(timeout); controller.abort() }
      }, [enabled])
      return media
    }
    function greetingUrl(media, pick) {
      const files = media?.greetings
      if (!Array.isArray(files)) return null
      const stem = pick.file.slice(0,-4)
      const file = ['mp3', 'wav', 'ogg'].map(ext => stem + '.' + ext).find(name => files.includes(name))
      return file ? '/fairy-workspace/assets/voice/' + encodeURIComponent(file) : null
    }

    const POS_KEY = 'fairy.workspace.dock-pos'
    const EYE_KEY = 'fairy.workspace.eye-hidden'
    const BOOT_ENABLED_KEY = 'fairy.workspace.boot-enabled'
    const BOOT_DATE_KEY = 'fairy.workspace.boot-date'

    const HERO_COPY = {
      zh: { headline: '空洞深潜系统', badge: 'H.D.D Ⅲ' },
      en: { headline: 'HOLLOW DEEP DIVE SYSTEM', badge: 'H.D.D III' },
    }
    const CJK_RE = /[\u3400-\u9fff]/

    const FAIRY_EYE_SVG = `<!-- SPDX-License-Identifier: Apache-2.0 Adapted from Fairy-DSH, Copyright 2026 Chengzhibense. Source commit d639887a386b0de6fef2e61c97dc268631854591: mascot-geometry.js / mascot-eye-svg.js (see ../NOTICE). MODIFIED for pi-fairy-animation: standalone SVG, padded canvas, named offline animation anchors, white outer halo in both themes, separate contrast edge; browser effects, states, scanlines and glitch clones removed. Generated PNGs and vector previews inherit this attribution; see ../NOTICE. --> <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-1 -1 162 162"> <desc>Transparent floating blue eye, white soft halos, rotating corners, independently breathing eye layers and a lower-right catchlight. No official bitmap.</desc> <defs> <linearGradient id="outer-gradient" x1=".2" y1="0" x2=".8" y2="1"> <stop stop-color="#3145d6"/> <stop offset=".54" stop-color="#2233b2"/> <stop offset="1" stop-color="#2b3cbc"/> </linearGradient> <!-- One static radial field replaces separate halo strokes, avoiding alpha seams. --> <radialGradient id="sclera-halo-gradient" gradientUnits="userSpaceOnUse" cx="80" cy="80" r="56" color-interpolation="linearRGB"> <stop offset=".82" stop-color="#ffffff" stop-opacity="0"/> <stop offset=".864" stop-color="#ffffff" stop-opacity=".22"/> <stop offset=".875" stop-color="#ffffff" stop-opacity=".28"/> <stop offset=".89" stop-color="#ffffff" stop-opacity=".19"/> <stop offset=".91" stop-color="#ffffff" stop-opacity=".11"/> <stop offset=".94" stop-color="#ffffff" stop-opacity=".07"/> <stop offset=".96" stop-color="#ffffff" stop-opacity=".035"/> <stop offset="1" stop-color="#ffffff" stop-opacity="0"/> </radialGradient> <radialGradient id="outer-halo-gradient" gradientUnits="userSpaceOnUse" cx="80" cy="80" r="79" color-interpolation="linearRGB"> <stop offset=".80" stop-color="#ffffff" stop-opacity="0"/> <stop offset=".84" stop-color="#ffffff" stop-opacity=".10"/> <stop offset=".868" stop-color="#ffffff" stop-opacity=".28"/> <stop offset=".90" stop-color="#ffffff" stop-opacity=".18"/> <stop offset=".95" stop-color="#ffffff" stop-opacity=".06"/> <stop offset=".99" stop-color="#ffffff" stop-opacity=".02"/> <stop offset="1" stop-color="#ffffff" stop-opacity="0"/> </radialGradient> <radialGradient id="highlight-halo-gradient" gradientUnits="userSpaceOnUse" cx="98" cy="100.5" r="18" color-interpolation="linearRGB"> <stop offset=".53" stop-color="#f5f8fd" stop-opacity="0"/> <stop offset=".56" stop-color="#f5f8fd" stop-opacity=".16"/> <stop offset=".611" stop-color="#f5f8fd" stop-opacity=".43"/> <stop offset=".72" stop-color="#f5f8fd" stop-opacity=".19"/> <stop offset=".77" stop-color="#f5f8fd" stop-opacity=".12"/> <stop offset=".83" stop-color="#f5f8fd" stop-opacity=".055"/> <stop offset=".89" stop-color="#f5f8fd" stop-opacity=".02"/> <stop offset=".96" stop-color="#f5f8fd" stop-opacity=".004"/> <stop offset="1" stop-color="#f5f8fd" stop-opacity="0"/> </radialGradient> <clipPath id="fz3-lid-clip" clipPathUnits="userSpaceOnUse"><path d="M20 60 Q80 90 140 60 V161 H20 Z"/><rect x="-1" y="108" width="162" height="54"/></clipPath> </defs> <!-- 79-unit halo within an 81-unit half-canvas: padding with near-original apparent disc size. --> <g id="fairy"> <circle id="outer-halo" cx="80" cy="80" r="79" fill="url(#outer-halo-gradient)"/> <!-- Only this supporting edge changes with theme; white rim and halo stay white. --> <circle id="contrast-edge" cx="80" cy="80" r="68" fill="none" stroke="#dceaff" stroke-width="1.8"/> <circle id="outer-disc" cx="80" cy="80" r="68" fill="url(#outer-gradient)" stroke="#f2fbff" stroke-width="1.2"/> <g id="corners" transform="rotate(0 80 80)" fill="#1f2573"> <circle cx="80" cy="80" r="51.75"/> <rect x="37" y="37" width="86" height="86" rx="2" transform="rotate(3 80 80)"/> </g> <g id="eye-anatomy" class="fz3-anatomy"><g id="sclera" transform="translate(80 80) scale(1) translate(-80 -80)"> <circle cx="80" cy="80" r="48" fill="#eef0f5"/> <circle id="sclera-halo" cx="80" cy="80" r="56" fill="url(#sclera-halo-gradient)"/> <circle cx="80" cy="80" r="48" fill="none" stroke="#ffffff" stroke-width=".8" stroke-opacity=".16"/> </g> <g id="iris-outer" transform="translate(80 80) scale(1) translate(-80 -80)"> <circle cx="80" cy="80" r="33" fill="#9daee0"/> </g> <g id="iris-blue" transform="translate(80 80) scale(1) translate(-80 -80)"> <circle cx="80" cy="80" r="24.15" fill="#eef0f5"/> <circle cx="80" cy="80" r="23.5" fill="#2f74c9"/> </g> <g id="pupil" transform="translate(80 80) scale(1) translate(-80 -80)"> <circle cx="80" cy="80" r="16.6" fill="none" stroke="#f5f8fd" stroke-width=".1"/> <circle cx="80" cy="80" r="16" fill="#2e2f78"/> </g> <!-- Same phase as blue iris, but painted last (above pupil), as in upstream. --> <g id="highlight" transform="translate(80 80) scale(1) translate(-80 -80)"> <circle id="highlight-halo" cx="98" cy="100.5" r="18" fill="url(#highlight-halo-gradient)"/> <circle id="catchlight-lower-right" cx="98" cy="100.5" r="11" fill="#f5f8fd"/> </g> </g>  </g> <clipPath id="fz3-lid-edge-clip" clipPathUnits="userSpaceOnUse"><circle cx="80" cy="80" r="48"/></clipPath> <g clip-path="url(#fz3-lid-edge-clip)"><path id="fz3-lid-edge" d="M20 60 Q80 90 140 60" fill="none" stroke="#1f2573" stroke-width="1.6" stroke-linecap="butt" pointer-events="none"/> </g> </svg> `

    const FAIRY_PULSE_SVG = `<svg class="fz3-pulse-svg" viewBox="-160 -160 480 480" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g class="fz3-pulse-wave" fill="none" stroke="#f4fdff"><circle cx="80" cy="80" r="52" stroke-width="20" stroke-opacity=".05"/><circle cx="80" cy="80" r="52" stroke-width="16" stroke-opacity=".06"/><circle cx="80" cy="80" r="52" stroke-width="12" stroke-opacity=".08"/><circle cx="80" cy="80" r="52" stroke-width="8" stroke-opacity=".10"/><circle cx="80" cy="80" r="52" stroke-width="4.5" stroke-opacity=".09"/></g></svg>`

    const EYE_SCOPED_IDS = ['outer-gradient', 'outer-halo-gradient', 'sclera-halo-gradient', 'highlight-halo-gradient', 'fz3-lid-edge-clip']
    const eyeSvgCache = {}
    const eyeSvg = (scope) => {
      if (eyeSvgCache[scope]) return eyeSvgCache[scope]
      let svg = FAIRY_EYE_SVG
      for (const id of EYE_SCOPED_IDS) {
        const next = id + '-' + scope
        svg = svg.split('id="' + id + '"').join('id="' + next + '"').split('url(#' + id + ')').join('url(#' + next + ')')
      }
      eyeSvgCache[scope] = svg
      return svg
    }

    const ZH = {
      'boot.sound': '🔊 点击任意处开启声音',
      'greet.kicker': 'H.D.D CORE // ONLINE',
      'greet.sub': 'Ⅲ型总序式集成泛用人工智能',
      'greet.tap': '点击任意处唤起声音',
      'dock.error': '语音链路异常',
    }
    const EN = {
      'boot.sound': '🔊 Tap anywhere to enable sound',
      'greet.kicker': 'H.D.D CORE // ONLINE',
      'greet.sub': 'III-Type Omnibus Integrated AI',
      'greet.tap': 'Tap anywhere to wake her voice',
      'dock.error': 'voice link error',
    }
    let tr = null
    const t = (key) => {
      try {
        if (tr) {
          const value = tr(key)
          if (value && value !== key) return value
        }
      } catch {}
      return ZH[key] ?? key
    }

    const voice = { enabled: readBool(VOICE_KEY, true), busy: false, speaking: false, error: '' }
    const listeners = new Set()
    const emit = () => {
      for (const fn of [...listeners]) {
        try {
          fn()
        } catch {}
      }
    }
    const patchVoice = (next) => {
      Object.assign(voice, next)
      emit()
    }
    const useVoice = () => {
      const [, bump] = useState(0)
      useEffect(() => {
        const fn = () => bump((n) => n + 1)
        listeners.add(fn)
        return () => {
          listeners.delete(fn)
        }
      }, [])
      return voice
    }

    let player = null

    let preview = null
    let playSeq = 0
    let autoArmAt = Date.now() + 30_000

    const pausePlayer = () => {
      if (player) {
        try {
          player.pause()
        } catch {}
        player = null
      }
    }

    const stopSpeech = () => {
      playSeq += 1
      pausePlayer()
      if (preview) {
        try {
          preview.pause()
        } catch {}
        preview = null
      }
      patchVoice({ busy: false, speaking: false })
    }

    function playClip(url, token) {
      return new Promise((done) => {
        if (token !== playSeq) {
          done()
          return
        }
        const audio = new Audio(url)
        let settled = false
        let failsafe = null
        const finish = () => {
          if (settled) return
          settled = true

          if (failsafe) clearTimeout(failsafe)
          if (player === audio) player = null
          done()
        }
        player = audio
        audio.onended = finish
        audio.onerror = finish
        audio.onpause = () => {
          if (!audio.ended) finish()
        }
        audio
          .play()
          .then(() => {
            if (token === playSeq) patchVoice({ speaking: true, busy: false, error: '' })
          })
          .catch(() => {
            if (token === playSeq) patchVoice({ error: t('dock.error') })
            finish()
          })
        failsafe = setTimeout(finish, 240_000)
      })
    }

    async function fetchVoice(text) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 240_000)
      try {
        const res = await fetch('/fairy-workspace/tts', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || !data.url) throw new Error(data.error || 'tts failed')
        return data.url
      } finally {
        clearTimeout(timer)
      }
    }

    function speakEnsureEnd(line) {
      let text = String(line == null ? '' : line).trim()
      if (!text) return ''
      if (/[。！？；…!?;]$/.test(text)) return text
      text = text.replace(/[，、：,:]+$/, '')
      return text + '。'
    }

    const SPEAK_FILE_RE = /([A-Za-z0-9_\-]{1,40})\.(?=(?:md|exe|json|wav|py|bat|ps1|log|txt|dll|gguf|zip|js|mjs|cjs|html|css|ini|yml|yaml|toml|cpp|hpp|h|png|jpg|jpeg|gif|bmp|webp|mp3|mp4|docx|xlsx|pptx|pdf|cmd|sh|vbs|pth|ckpt|onnx|safetensors|psm1|ipynb)\b)/gi
    const speakFileReplace = (match, name) => name.replace(/_+/g, ' ') + '点'
    function speakFileDots(text) {
      return String(text == null ? '' : text).replace(SPEAK_FILE_RE, speakFileReplace)
    }

    const SPEAK_DIGITS_CN = '零一二三四五六七八九'
    const SPEAK_UNIT_PAIRS_CN = {
      'km/h': '千米每小时', 'm/s': '米每秒', 'km/s': '千米每秒',
      'km/min': '千米每分钟', 'm/min': '米每分钟', 'r/min': '转每分钟',
      'mb/s': '兆字节每秒', 'gb/s': '吉字节每秒', 'kb/s': '千字节每秒',
    }
    const SPEAK_UNITS_CN = {
      ms: '毫秒', min: '分钟', km: '千米', cm: '厘米', mm: '毫米', kg: '千克',
      mg: '毫克', kb: '千字节', mb: '兆字节', gb: '吉字节', tb: '太字节',
      ml: '毫升', db: '分贝', kw: '千瓦', ma: '毫安', ah: '安时', h: '小时',
      s: '秒', m: '米', g: '克', l: '升', w: '瓦', v: '伏', a: '安',
    }
    function speakSmallNumber(value) {
      const n = Number(String(value).replace(/^0+(?=\d)/, ''))
      if (!n || n < 0 || n > 999) return ''
      const units = ['', '十', '百']
      let out = ''
      let pendingZero = false
      for (let i = 2; i >= 0; i -= 1) {
        const digit = Math.floor(n / Math.pow(10, i)) % 10
        if (!digit) {
          if (out) pendingZero = true
          continue
        }
        if (pendingZero) {
          out += '零'
          pendingZero = false
        }
        out += SPEAK_DIGITS_CN[digit] + units[i]
      }
      return out.replace(/^一十/, '十')
    }
    function speakNumericCode(code) {
      const raw = String(code == null ? '' : code).trim()
      let m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/.exec(raw)
      if (m) return m[1] + '年' + m[2] + '月' + m[3] + '日'
      if (/^\d+(?:\s*\/\s*\d+)+$/.test(raw)) {
        const parts = raw.split(/\s*\/\s*/)
        if (parts.every((part) => part.length >= 3)) {
          const byDigit = Math.min.apply(null, parts.map((part) => part.length)) >= 4
          const read = parts.map((part) => (byDigit
            ? part.split('').map((digit) => SPEAK_DIGITS_CN[Number(digit)]).join('')
            : part))
          return read.join('、')
        }
      }
      m = /^(\d{1,3})\s*\/\s*(\d{1,3})$/.exec(raw)
      if (m) {
        const numerator = speakSmallNumber(m[1])
        const denominator = speakSmallNumber(m[2])
        if (numerator && denominator) return denominator + '分之' + numerator
      }
      m = /^([A-Za-z]+)\s*\/\s*([A-Za-z]+)$/.exec(raw)
      if (m) {
        const pair = (m[1] + '/' + m[2]).toLowerCase()
        if (SPEAK_UNIT_PAIRS_CN[pair]) return SPEAK_UNIT_PAIRS_CN[pair]
      }
      m = /^(\d+(?:\.\d+)?)\s*([A-Za-z]+)(\d*)$/.exec(raw)
      if (m) {
        const unit = SPEAK_UNITS_CN[m[2].toLowerCase()]
        if (unit) return m[1].replace('.', '点') + unit + (m[3] || '')
      }
      return ''
    }

    function speakCode(raw) {
      let code = String(raw == null ? '' : raw).trim()
      if (!code) return ''
      if (/^(?:https?:\/\/|www\.|mailto:)/i.test(code)) return ''
      if (code.length > 100) return ''
      const numeric = speakNumericCode(code)
      if (numeric) return numeric
      const isPath = /^[A-Za-z]:[\\/]/.test(code) || /^(?:\.{1,2}[\\/]|~[\\/]|\\\\)/.test(code) || /[A-Za-z0-9_.-]+[\\/][A-Za-z0-9_.-]+/.test(code)
      let out = code
        .replace(/^([A-Za-z]):(?:[\\/]+|$)/, (match, drive) => drive.toUpperCase() + '盘 ')
        .replace(/\\\\/g, ' ')
        .replace(/[\\/]+/g, ' ')
        .replace(/(^|\s)-{1,3}(?=[A-Za-z0-9])/g, '$1')
        .replace(/_+/g, ' ')
        .replace(/[{}<>$~^|\x60=;*]+/g, ' ')
      if (isPath) out = out.replace(/\.(?=[A-Za-z0-9])/g, '点')
      else out = speakFileDots(out)
      return out.replace(/\s+/g, ' ').trim()
    }

    function speakInline(rawLine) {
      return String(rawLine == null ? '' : rawLine)

        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

        .replace(/\x60([^\x60]*)\x60/g, (match, code) => speakCode(code))

        .replace(/https?:\/\/[^\s)）]+/gi, '')
        .replace(/www\.[^\s)）]+/gi, '')

        .replace(SPEAK_FILE_RE, speakFileReplace)
        .replace(/<[^>]*>/g, '')
        .replace(/\[\^?[^\]]{0,24}\]/g, '')

        .replace(/[*_~]+/g, '')

        .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{2B00}-\u{2BFF}]/gu, '')

        .replace(/[#>|]+/g, ' ')
        .replace(/\x60/g, '')
    }

    function speakCleanLine(original) {
      const line = String(original == null ? '' : original)
      if (/^\s{0,3}(?:[-*+_]\s*){3,}$/.test(line)) return ''
      if (/^\s{0,3}=+\s*$/.test(line)) return ''

      if (/^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line)) return ''
      const pipeCount = (line.match(/\|/g) || []).length
      if (/^\s*\|/.test(line) || pipeCount >= 2) {
        const cells = line
          .split('|')
          .map((cell) => speakInline(cell).trim())
          .filter(Boolean)
        if (!cells.length) return ''
        return speakEnsureEnd(cells.join('，'))
      }

      if (/^\s{0,3}#{1,6}\s+/.test(line)) {
        return speakEnsureEnd(speakInline(line.replace(/^\s{0,3}#{1,6}\s+/, '')))
      }

      if (/^\s{0,3}>\s?/.test(line)) {
        return speakEnsureEnd(speakInline(line.replace(/^\s*>\s?/g, '')))
      }

      const numbered = /^\s{0,3}(\d+)[.)]\s+/.exec(line)
      const bullet = /^\s{0,3}[-*+•·◦‣▪]\s+/.exec(line)
      if (numbered || bullet) {
        const rest = line.replace(/^\s{0,3}(?:[-*+•·◦‣▪]|\d+[.)])\s+/, '')
        const head = numbered ? numbered[1] + '. ' : ''
        return speakEnsureEnd(head + speakInline(rest))
      }

      const plain = speakInline(line).trim()
      return plain ? speakEnsureEnd(plain) : ''
    }

    function speakNormalize(text) {
      return String(text == null ? '' : text)
        .replace(/[ \t\u00A0]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{2,}/g, '\n')
        .replace(/[，、]{2,}/g, '，')
        .replace(/[，、]+。/g, '。')
        .replace(/。{2,}/g, '。')
        .replace(/([！？；]){2,}/g, '$1')
        .replace(/\s+([，。！？；：、])/g, '$1')
        .replace(/^[\s。，、；：]+/, '')
        .replace(/\s+$/, '')
    }

    function cleanSpeakable(raw) {
      const source = String(raw == null ? '' : raw)
        .replace(/\r\n?/g, '\n')

        .replace(/\x60{3}[\s\S]*?\x60{3}/g, '\n')
        .replace(/~{3}[\s\S]*?~{3}/g, '\n')
        .replace(/\x60{3}[\s\S]*$/g, '')
        .replace(/~{3}[\s\S]*$/g, '')
      const blocks = []
      for (const line of source.split('\n')) {
        const cleaned = speakCleanLine(line)

        if (cleaned && /[\p{L}\p{N}]/u.test(cleaned)) blocks.push(cleaned)
      }
      return speakNormalize(blocks.join('\n'))
    }

    function speakSplitLong(piece, maxLength) {
      const parts = []
      let rest = String(piece == null ? '' : piece).trim()
      while (rest.length > maxLength) {
        const windowText = rest.slice(0, maxLength)
        let cut = -1
        for (const mark of ['，', '、', '：', ',', ' ']) {
          cut = Math.max(cut, windowText.lastIndexOf(mark))
        }
        if (cut < 40) cut = maxLength - 2
        parts.push(speakEnsureEnd(rest.slice(0, cut + 1)))
        rest = rest.slice(cut + 1).replace(/^[，、：,\s]+/, '')
      }
      if (rest) parts.push(speakEnsureEnd(rest))
      return parts
    }

    function chunkText(text, maxLength = 110, maxChunks = Infinity) {
      const blocks = String(text == null ? '' : text)
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map((block) => block.trim())
        .filter(Boolean)
      const rawChunks = []
      for (const block of blocks) {
        const pieces = block
          .split(/(?<=[。！？；…!?;])/)
          .map((piece) => piece.trim())
          .filter(Boolean)
        const sentences = []
        for (const piece of pieces) {
          for (const part of speakSplitLong(piece, maxLength)) {
            if (part) sentences.push(part)
          }
        }

        let buffer = ''
        for (const sentence of sentences) {
          if (buffer && buffer.length + sentence.length > maxLength) {
            rawChunks.push(buffer)
            buffer = sentence
          } else {
            buffer += sentence
          }
        }
        if (buffer) rawChunks.push(buffer)
      }

      const out = []
      for (const chunk of rawChunks) {
        const clean = chunk.trim()
        if (!clean) continue
        if (!/[\p{L}\p{N}]/u.test(clean)) continue
        out.push(clean)
        if (out.length >= maxChunks) break
      }
      return out
    }

    async function speakText(raw, options = {}) {
      const force = options.force === true
      const text = cleanSpeakable(raw)
      if (!text) return
      if (!force && !voice.enabled) return
      stopSpeech()
      const token = ++playSeq
      const chunks = chunkText(text)
      patchVoice({ busy: true, speaking: false, error: '' })
      let next = fetchVoice(chunks[0])
      for (let index = 0; index < chunks.length; index += 1) {
        let url
        try {
          url = await next
        } catch (cause) {
          if (token === playSeq) patchVoice({ busy: false, error: String(cause?.message || cause) })
          return
        }
        if (token !== playSeq) return
        if (index + 1 < chunks.length) next = fetchVoice(chunks[index + 1])
        patchVoice({ busy: false, speaking: true })
        await playClip(url, token)
        if (token !== playSeq) return
      }
      if (token === playSeq) patchVoice({ busy: false, speaking: false })
    }

    function readStored(key, fallback) {
      try {
        const raw = localStorage.getItem(key)
        return raw ? JSON.parse(raw) : fallback
      } catch {

        try {
          localStorage.removeItem(key)
        } catch {}
        return fallback
      }
    }
    function readBool(key, fallback) {
      const value = readStored(key, fallback)
      return typeof value === 'boolean' ? value : fallback
    }
    function writeStored(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch {}
    }

    function fz3DayStamp(date) {
      const d = date instanceof Date ? date : new Date()
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      return d.getFullYear() + '-' + mm + '-' + dd
    }

    function readMessageText(el) {
      if (!el || typeof el.closest !== 'function') return ''
      const tail = el.closest('[data-turn-tail]')
      const local = tail && tail.parentElement ? tail.parentElement : null
      const own = el.closest('[data-chat-turn]')
      const target = local || (own && own.parentElement) || el.parentElement
      if (!target) return ''
      const text = speechTextOfRow(target)
      if (text.length > 2) return text
      const row = own || el.parentElement
      return row ? speechTextOfRow(row) : ''
    }

    const NON_SPEECH_SELECTORS = [
      '[data-variant="think"]',
      '[data-variant="others"]',
      '[data-turn-process-inline]',
      '[data-turn-process]',
      '[data-step-process]',
      '[data-turn-usage-details]',
      '[data-chat-flow-kind="turn-process"]',
      '[data-shimmer-decoration]',
      '[aria-hidden="true"]',
      '[hidden]',
      'pre',
      'code',
      'svg',
      'button',

      '[data-turn-tail]',
      '[data-message-attachments]',
    ]

    function speechTextOfRow(row) {
      const clone = row.cloneNode(true)

      for (const codeNode of Array.from(clone.querySelectorAll('code'))) {
        if (codeNode.closest('pre')) continue
        codeNode.replaceWith('\x60' + String(codeNode.textContent || '') + '\x60')
      }

      for (const selector of NON_SPEECH_SELECTORS) {
        for (const node of Array.from(clone.querySelectorAll(selector))) node.remove()
      }
      return String(clone.innerText || clone.textContent || '').trim()
    }

    function readAssistantText(el) {
      if (!el || typeof el.closest !== 'function') return ''
      const flow = el.closest('[data-chat-flow]')
      const owner = el.closest('[data-chat-turn]')
      const turn = owner === null ? null : owner.getAttribute('data-chat-turn')
      if (flow !== null && turn !== null) {
        const rows = Array.from(flow.querySelectorAll('[data-chat-flow-kind="assistant-step"]'))
          .filter((row) => row.getAttribute('data-chat-turn') === turn)

        const answers = rows.filter((row) => row.getAttribute('data-chat-group-part') !== 'reasoning')
        const chosen = answers.length > 0 ? answers : rows
        for (let index = chosen.length - 1; index >= 0; index -= 1) {
          const text = speechTextOfRow(chosen[index])
          if (text.length > 1) return text
        }
      }
      return readMessageText(el)
    }

    const seen = new Set(readStored(SEEN_KEY, []))
    const saveSeen = () => {
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-400)))
      } catch {}
    }
    let lastMountAt = 0
    function autoRead(el, messageId) {
      if (!el || !messageId) return
      const now = Date.now()
      const gap = now - lastMountAt
      lastMountAt = now
      if (seen.has(messageId)) return

      if (gap < 900) {
        seen.add(messageId)
        saveSeen()
        return
      }

      if (now < autoArmAt) {
        const wait = autoArmAt - now + 60
        window.setTimeout(() => {
          if (!el.isConnected || seen.has(messageId) || !voice.enabled) return
          const text = readAssistantText(el)
          if (text.length <= 2) return
          seen.add(messageId)
          saveSeen()
          speakText(text)
        }, wait)
        return
      }

      if (!voice.enabled) return
      const text = readAssistantText(el)
      if (text.length <= 2) return

      seen.add(messageId)
      saveSeen()
      speakText(text)
    }

    const baseTokens = {
      "--dsw-alias-bg-base": "rgba(10,10,10,0.90)",
      "--dsw-alias-bg-layer-1": "#141614",
      "--dsw-alias-bg-layer-2": "#1b1d1b",
      "--dsw-alias-bg-overlay": "rgba(7,8,7,0.98)",
      "--dsw-alias-border-l1": "rgba(255,255,255,0.10)",
      "--dsw-alias-border-l2": "rgba(255,255,255,0.16)",
      "--dsw-alias-border-l3": "rgba(255,255,255,0.10)",
      "--dsw-alias-border-l4": "rgba(255,255,255,0.22)",
      "--dsw-alias-brand-primary": "#d8fa00",
      "--dsw-alias-label-primary": "#f2f2ee",
      "--dsw-alias-label-secondary": "rgba(242,242,238,0.58)",
      "--dsw-alias-label-tertiary": "rgba(242,242,238,0.40)",
      "--dsw-alias-label-quaternary": "rgba(242,242,238,0.24)",
      "--dsw-alias-interactive-bg-hover": "rgba(255,255,255,0.06)",
      "--dsw-alias-interactive-bg-hover-solid": "rgba(255,255,255,0.10)",
      "--dsw-alias-state-error-primary": "#ff5a45",
      "--dsw-alias-state-idle-primary": "#7c7f78",
      "--dsw-alias-state-success-primary": "#c8f24a",
      "--dsw-alias-state-warn-primary": "#ffde00",
      "--dsw-alias-state-business-primary": "#d8fa00",
      "--dsw-alias-state-business-tertiary": "rgba(216,250,0,0.14)",
      "--dsw-alias-button-elevated-fill": "#1b1d1b",
      "--dsw-alias-button-info-fill": "#d8fa00",
      "--dsw-alias-button-info-hover": "#e4ff3d",
      "--dsw-alias-button-primary-fill": "#d8fa00",
      "--dsw-alias-button-primary-hover": "#e4ff3d",
      "--dsw-alias-label-primary-foreground": "#0a0b08",
      "--dsw-specific-sidebar-fill": "#101110",
      "--dsw-specific-bubble": "#23251f",
      "--dsw-specific-input-major": "#141614",
      "--dsw-specific-selector": "rgba(255,255,255,0.06)",
      "--dsw-specific-sidebar-nav-item-active": "rgba(255,255,255,0.08)",
      "--dsw-specific-sidebar-nav-item-hover": "rgba(255,255,255,0.05)",
      "--dsw-alias-scrollbar-bg-l2": "rgba(216,250,0,0.35)",
      "--dsw-alias-scrollbar-hover-l2": "rgba(216,250,0,0.70)",
      "--dsw-alias-markdown-code-block": "#0e0f0e",
      "--dsw-elevation-soft": "none",
      "--dsw-elevation-prominent": "0 0 0 1px rgba(255,255,255,0.08), 0 30px 70px -40px rgba(0,0,0,0.95)",
      "--dsw-radius-xl": "14px",
      "--dsw-radius-panel": "20px",
      "--dsw-radius-lg": "12px",
      "--dsw-radius-md": "8px",
      "--dsw-radius-sm": "6px",
      "--dsw-radius-xs": "3px",
    }

    const lightTokens = {
      "--dsw-alias-bg-base": "rgba(239,239,237,0.94)",
      "--dsw-alias-bg-layer-1": "#ffffff",
      "--dsw-alias-bg-layer-2": "#ffffff",
      "--dsw-alias-bg-overlay": "rgba(250,250,247,0.99)",
      "--dsw-alias-border-l1": "rgba(16,17,16,0.12)",
      "--dsw-alias-border-l2": "rgba(16,17,16,0.20)",
      "--dsw-alias-border-l3": "rgba(16,17,16,0.12)",
      "--dsw-alias-border-l4": "rgba(16,17,16,0.24)",
      "--dsw-alias-brand-primary": "#6f8700",
      "--dsw-alias-label-primary": "#101110",
      "--dsw-alias-label-secondary": "rgba(16,17,16,0.58)",
      "--dsw-alias-label-tertiary": "rgba(16,17,16,0.42)",
      "--dsw-alias-label-quaternary": "rgba(16,17,16,0.24)",
      "--dsw-alias-interactive-bg-hover": "rgba(16,17,16,0.05)",
      "--dsw-alias-interactive-bg-hover-solid": "rgba(16,17,16,0.08)",
      "--dsw-alias-state-error-primary": "#c8301f",
      "--dsw-alias-state-idle-primary": "#8a8c85",
      "--dsw-alias-state-success-primary": "#3f6b00",
      "--dsw-alias-state-warn-primary": "#8a5a00",
      "--dsw-alias-state-business-primary": "#6f8700",
      "--dsw-alias-state-business-tertiary": "rgba(216,250,0,0.22)",
      "--dsw-alias-button-elevated-fill": "#ffffff",
      "--dsw-alias-button-info-fill": "#d8fa00",
      "--dsw-alias-button-info-hover": "#c6e800",
      "--dsw-alias-button-primary-fill": "#d8fa00",
      "--dsw-alias-button-primary-hover": "#e4ff3d",
      "--dsw-alias-label-primary-foreground": "#0a0b08",
      "--dsw-specific-sidebar-fill": "#111210",
      "--dsw-specific-bubble": "#ffffff",
      "--dsw-specific-input-major": "#ffffff",
      "--dsw-specific-selector": "rgba(16,17,16,0.05)",
      "--dsw-specific-sidebar-nav-item-active": "rgba(16,17,16,0.06)",
      "--dsw-specific-sidebar-nav-item-hover": "rgba(16,17,16,0.04)",
      "--dsw-alias-scrollbar-bg-l2": "rgba(16,17,16,0.25)",
      "--dsw-alias-scrollbar-hover-l2": "rgba(16,17,16,0.45)",
      "--dsw-alias-markdown-code-block": "#f4f4f0",
      "--dsw-elevation-soft": "none",
      "--dsw-elevation-prominent": "0 0 0 1px rgba(16,17,16,0.14), 12px 12px 0 rgba(16,17,16,0.10)",
      "--dsw-radius-xl": "14px",
      "--dsw-radius-panel": "20px",
      "--dsw-radius-lg": "12px",
      "--dsw-radius-md": "8px",
      "--dsw-radius-sm": "6px",
      "--dsw-radius-xs": "3px",
    }

    const hostDarkTokens = {
      "--dsw-alias-bg-document-preview": "#151517",
      "--dsw-alias-bg-layer-3": "#353638",
      "--dsw-alias-bg-mask-1": "#00000080",
      "--dsw-alias-bg-mask-2": "#0003",
      "--dsw-alias-bg-mask-drop": "#272730b3",
      "--dsw-alias-bg-module-platform": "#353638",
      "--dsw-alias-bg-multi-select": "#212123",
      "--dsw-alias-bg-skeleton": "#ffffff14",
      "--dsw-alias-border-inverted": "#ffffff0f",
      "--dsw-alias-border-inverted2": "#ffffff14",
      "--dsw-alias-border-l2-darkmode-thin": "#ffffff0f",
      "--dsw-alias-brand-primary-invert": "#f9fafb",
      "--dsw-alias-brand-primary-new-colorprimary-new-color": "#5686fe",
      "--dsw-alias-brand-text": "#f9fafb",
      "--dsw-alias-button-contrast-fill": "#f9fafb",
      "--dsw-alias-button-floating-fill": "#2c2c2e",
      "--dsw-alias-button-floating-hover": "#353638",
      "--dsw-alias-button-ghost-active-border": "#81858c",
      "--dsw-alias-button-ghost-active-fill": "#43454a",
      "--dsw-alias-button-ghost-active-hover": "#61666b",
      "--dsw-alias-button-primary-dimmed": "#43454a",
      "--dsw-alias-card-fill": "#212123",
      "--dsw-alias-card-fill-hover": "#292929",
      "--dsw-alias-card-tile-fill": "color-mix(in srgb, #fff 5%, transparent)",
      "--dsw-alias-code-diff-added": "#22c55e1f",
      "--dsw-alias-code-diff-deleted": "#f25a5a1f",
      "--dsw-alias-file-diff-added-bg": "#1f3124",
      "--dsw-alias-file-diff-added-gutter": "#132016",
      "--dsw-alias-file-diff-added-marker": "#41c977",
      "--dsw-alias-file-diff-deleted-bg": "#3c1f1b",
      "--dsw-alias-file-diff-deleted-gutter": "#28130e",
      "--dsw-alias-file-diff-deleted-marker": "#fa423e",
      "--dsw-alias-illustration-background": "#2c2c2e",
      "--dsw-alias-illustration-backing": "#43454a",
      "--dsw-alias-illustration-detail": "#81858c",
      "--dsw-alias-illustration-inset": "#43454a",
      "--dsw-alias-illustration-shadow": "#43454a",
      "--dsw-alias-illustration-surface": "#61666b",
      "--dsw-alias-interactive-bg-active": "#ffffff24",
      "--dsw-alias-interactive-bg-hover-accent": "#ffffff3d",
      "--dsw-alias-interactive-bg-hover-danger": "#f25a5a26",
      "--dsw-alias-json-tree-hover": "#e8eaed0d",
      "--dsw-alias-json-tree-icon": "#9aa0a6",
      "--dsw-alias-json-tree-keyword": "#99c8ff",
      "--dsw-alias-json-tree-number": "#99c8ff",
      "--dsw-alias-json-tree-property": "#5db0d7",
      "--dsw-alias-json-tree-punctuation": "#e8eaed",
      "--dsw-alias-json-tree-string": "#f28b82",
      "--dsw-alias-label-caption": "#81858c",
      "--dsw-alias-label-deep-diving": "color-mix(in srgb, #5686fe 55%, #adb2b8)",
      "--dsw-alias-label-deep-diving-shimmer": "color-mix(in srgb, #93c5fd 65%, #7aaaff)",
      "--dsw-alias-label-dimmed": "#43454a",
      "--dsw-alias-label-document-preview": "#cfd3d6",
      "--dsw-alias-label-primary-bluish": "#f9fafb",
      "--dsw-alias-label-primary-dimmed": "#ebeef2",
      "--dsw-alias-label-primary-inverted": "#353638",
      "--dsw-alias-label-shimmer": "color-mix(in srgb, #fff 45%, transparent)",
      "--dsw-alias-link": "#7aaaff",
      "--dsw-alias-markdown-citation": "#353638",
      "--dsw-alias-markdown-code-block-banner": "#2c2c2e",
      "--dsw-alias-markdown-code-segment-selected": "#353638",
      "--dsw-alias-markdown-code-segment-unselected": "#1b1b1c",
      "--dsw-alias-markdown-inline-code": "#292929",
      "--dsw-alias-markdown-placeholder": "#2c2c2e",
      "--dsw-alias-markdown-tag": "#2c2c2e",
      "--dsw-alias-menu-group-header-fill": "#303136f0",
      "--dsw-alias-menu-icon": "#ebeef2",
      "--dsw-alias-onboarding-card-fill": "color-mix(in srgb, #2c2c2e 80%, transparent)",
      "--dsw-alias-onboarding-checkbox-border": "rgba(255,255,255,0.16)",
      "--dsw-alias-onboarding-secondary-fill": "#48494c",
      "--dsw-alias-scrollbar-bg-l1": "#3c3c3d",
      "--dsw-alias-scrollbar-hover-l1": "#545557",
      "--dsw-alias-state-done-primary": "#a78bfa",
      "--dsw-alias-state-success-tertiary": "#233c2c",
      "--dsw-alias-state-warn-tertiary": "#27241f",
      "--dsw-alias-switch-thumb": "#adb2b8",
      "--dsw-alias-toast-bg": "#43454a",
      "--dsw-alias-tooltip-bg": "#43454a",
      "--dsw-alias-tooltip-key-bg": "color-mix(in srgb, #43454a, white 18%)",
      "--dsw-alias-turn-trigger-bg": "rgba(255,255,255,0.06)",
      "--dsw-alias-turn-trigger-bg-hover": "#ffffff24",
      "--dsw-linear-gradient-think": "linear-gradient(180deg, #151517 20.19%, #15151700 100%)",
      "--dsw-linear-think-select": "linear-gradient(180deg, #232325 20.19%, #23232500 100%)",
      "--dsw-menu-surface-fill": "#303136a3",
      "--dsw-specific-bubble-highlight": "#43454a",
      "--dsw-specific-guide-hero": "#3c3c3d",
      "--dsw-specific-login-input": "#1b1b1c",
      "--dsw-specific-menu": "#303136a3",
      "--dsw-specific-sidebar-nav-item-active-accent": "#353638",
      "--dsw-specific-sidebar-right-flash": "#fff",
      "--dsw-specific-tip": "#353638",
      "--dsw-static-neutral-bluish-60": "#f9fafb",
    }

    const darkTokens = Object.assign({}, baseTokens, hostDarkTokens)
    const TOKENS = {}
    for (const key of Object.keys(darkTokens)) TOKENS[key] = { light: darkTokens[key], dark: darkTokens[key] }

    const CSS = ":root{\n  --fz3-cyan:#8fb4ff;\n  --fz3-amber:#ffc93c;\n  --fz3-text:#e8f3ff;\n\n  --fz3-font:\"Bahnschrift\",\"DIN Alternate\",\"HarmonyOS Sans SC\",\"Microsoft YaHei UI\",\"PingFang SC\",\"Noto Sans SC\",system-ui,sans-serif;\n  --fz3-dock-x:25vw;\n  --fz3-dock-y:52vh;\n  --fz3-dock-size:128px;\n\n  --fz3-wall-veil:.06;\n\n  --fz3-eye:clamp(132px,min(32vmin,34vh),330px);\n  --fz3-eye-cy:42vh;\n  --fz3-eye-gap:clamp(14px,3.4vh,54px);\n\n  --fz3-eye-lift:clamp(12px,2.8vh,28px);\n  color-scheme:dark;\n}\nhtml,body{background:#080a12!important;color-scheme:dark!important;}\nbody{font-family:var(--fz3-font)!important;}\nbody::before{\n  content:\"\";position:fixed;inset:-12%;z-index:-2;pointer-events:none;\n  background:\n    radial-gradient(42% 34% at 88% -6%,rgba(96,64,255,.30),transparent 68%),\n    radial-gradient(34% 30% at 2% 4%,rgba(46,52,220,.26),transparent 70%),\n    radial-gradient(48% 40% at 50% 118%,rgba(92,40,214,.22),transparent 66%),\n    radial-gradient(28% 22% at 62% 38%,rgba(98,120,255,.08),transparent 74%),\n    repeating-linear-gradient(-24deg,rgba(150,160,255,.045) 0 1px,transparent 1px 132px),\n    linear-gradient(160deg,#0a0818 0%,#050410 52%,#080513 100%);\n\n  transform:translate3d(-1.4%,-1%,0) scale(1.03);\n}\n\n::selection{background:rgba(87,232,255,.30);color:#fff}\n*::-webkit-scrollbar{width:9px;height:9px}\n*::-webkit-scrollbar-track{background:transparent}\n*::-webkit-scrollbar-thumb{\n  background:linear-gradient(180deg,rgba(87,232,255,.42),rgba(123,92,255,.52));\n  border-radius:9px;border:2px solid transparent;background-clip:padding-box;\n}\n*::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,rgba(87,232,255,.8),rgba(123,92,255,.9));background-clip:padding-box}\ntextarea,input{caret-color:var(--fz3-cyan);}\ntextarea:focus,input:focus{\n  box-shadow:0 0 0 1px rgba(87,232,255,.5),0 0 28px -10px rgba(87,232,255,.85)!important;\n}\na{color:var(--fz3-cyan);text-underline-offset:3px}\npre,code,kbd,samp{font-family:\"Cascadia Code\",\"JetBrains Mono\",\"SFMono-Regular\",Consolas,monospace!important}\nbutton{transition:filter .16s ease,box-shadow .2s ease,background-color .2s ease,color .2s ease,border-color .2s ease}\nbutton:not([disabled]):active{transform:translateY(1px)}\n:focus-visible{outline:2px solid rgba(87,232,255,.7);outline-offset:2px}\n\n.fz3-brandmark{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px}\n.fz3-brandmark-eye{width:100%;height:100%;display:block;filter:drop-shadow(0 0 6px rgba(80,140,255,.5))}\n.fz3-brandmark-eye svg{width:100%;height:100%;display:block}\n\n.fz3-hero-brand{display:inline-flex;align-items:center;justify-content:center;flex:none}\n.fz3-hero-brand-eye{display:block;width:100%;height:100%;filter:drop-shadow(0 0 6px rgba(80,140,255,.5))}\n.fz3-hero-brand-eye svg{display:block;width:100%;height:100%}\n.fz3-brandname{display:flex;flex-direction:column;gap:2px;line-height:1.05;font-family:var(--fz3-font);min-width:0}\n.fz3-brandname b{font-weight:700;font-size:14px;letter-spacing:.34em;color:#eaf7ff;text-shadow:0 0 14px rgba(87,232,255,.55)}\n.fz3-brandname i{font-style:normal;font-size:8px;letter-spacing:.2em;color:rgba(122,188,240,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n\nbody::after{content:\"\";position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.5;\n  background-image:linear-gradient(rgba(120,150,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(120,150,255,.05) 1px,transparent 1px);\n  background-size:48px 48px,48px 48px;mask-image:radial-gradient(120% 120% at 50% 30%,#000 40%,transparent 100%)}\n.fz3-layer{position:fixed;inset:0;z-index:9000;pointer-events:none;font-family:var(--fz3-font);color:var(--fz3-text);-webkit-font-smoothing:antialiased}\n.fz3-screen{position:absolute;inset:0;pointer-events:auto;transition:opacity 1.25s ease,filter 1.25s ease,visibility 0s linear;overflow:hidden;background:#02050d}\n\n.fz3-layer[data-phase=\"dock\"] .fz3-screen{opacity:0;pointer-events:none;filter:blur(7px);visibility:hidden;\n  transition:opacity 1.25s ease,filter 1.25s ease,visibility 0s linear 1.25s}\n.fz3-bg{position:absolute;inset:0;background:\n  radial-gradient(56% 52% at 50% 44%,rgba(26,38,110,.5),transparent 74%),\n  radial-gradient(42% 38% at 84% 6%,rgba(88,60,235,.26),transparent 72%),\n  #030409;}\n.fz3-hero{\n  position:absolute;inset:0;background:radial-gradient(ellipse at center,#3062af44,transparent 70%);\n  opacity:0;transform:scale(1.04);mix-blend-mode:screen;\n  filter:saturate(1.35) brightness(1.08) contrast(1.05);\n  -webkit-mask-image:radial-gradient(96% 92% at 50% 46%,#000 46%,rgba(0,0,0,.55) 78%,transparent 97%);\n  mask-image:radial-gradient(96% 92% at 50% 46%,#000 46%,rgba(0,0,0,.55) 78%,transparent 97%);\n  transition:opacity 1.9s ease,transform 14s ease-out;\n}\n.fz3-layer[data-phase=\"greet\"] .fz3-hero{opacity:.9;transform:scale(1.01)}\n.fz3-layer[data-phase=\"dock\"] .fz3-hero{opacity:0;transition:opacity 1.4s ease}\n\n.fz3-boot{position:absolute;inset:0;background:#04060d;overflow:hidden;transition:opacity .6s ease}\n.fz3-boot.is-out{opacity:0}\n.fw-start-mark{position:absolute;inset:0;margin:auto;width:min(34vmin,210px);aspect-ratio:1;display:grid;place-items:center;filter:drop-shadow(0 0 22px #568bff66)}\n.fw-start-mark svg{display:block;width:100%;height:100%}\n@media(prefers-reduced-motion:no-preference){.fw-start-mark{animation:fw-start 1s ease-out both}}\n@keyframes fw-start{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}}\n\n.fz3-boot-fill{\n  position:absolute;inset:-8%;z-index:0;pointer-events:none;overflow:hidden;\n  filter:blur(46px) brightness(.74) saturate(1.45);transform:scale(1.1);opacity:1;\n}\n.fz3-boot video{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:contain;filter:saturate(1.06) contrast(1.04) brightness(.94)}\n.fz3-boot::after{content:\"\";position:absolute;inset:0;z-index:2;pointer-events:none;\n  background:\n    repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px),\n    radial-gradient(124% 96% at 50% 50%,transparent 52%,rgba(0,0,0,.5) 100%);\n}\n\n.fz3-boot-sound{position:absolute;left:0;right:0;bottom:78px;text-align:center;z-index:3;pointer-events:none;\n  font-size:10px;letter-spacing:.2em;color:rgba(255,201,60,.85);animation:fz3-blink 1.6s ease-in-out infinite}\n\n.fz3-core{\n  position:fixed;left:50%;top:calc(var(--fz3-eye-cy) - var(--fz3-eye-lift));width:var(--fz3-eye);aspect-ratio:1/1;\n  transform:translate(-50%,-50%);opacity:0;pointer-events:none;z-index:2;\n  transition:left 1.35s cubic-bezier(.62,0,.22,1),top 1.35s cubic-bezier(.62,0,.22,1),width 1.35s cubic-bezier(.62,0,.22,1),opacity .55s ease;\n}\n.fz3-layer[data-phase=\"greet\"] .fz3-core{opacity:1}\n.fz3-layer[data-phase=\"dock\"] .fz3-core{\n  left:var(--fz3-dock-x);top:var(--fz3-dock-y);width:var(--fz3-dock-size);opacity:1;pointer-events:none;\n}\n\n.fz3-layer[data-phase=\"dock\"][data-surface=\"away\"] .fz3-core{visibility:hidden!important;opacity:0!important;pointer-events:none!important}\n\n.fz3-layer[data-settled=\"0\"] .fz3-core{transition:none!important;opacity:0!important}\n.fz3-layer[data-phase=\"boot\"] .fz3-core{opacity:0}\n.fz3-core svg{display:block;width:100%;height:100%;filter:none}\n.fz3-layer[data-phase=\"dock\"] .fz3-core svg{filter:none;transition:transform .3s ease}\n.fz3-core::after{\n  content:none;\n}\n.fz3-eye{position:relative;width:100%;height:100%;display:grid;place-items:center}\n\n.fz3-eye::before{\n  content:\"\";position:absolute;inset:-13%;border-radius:50%;z-index:0;pointer-events:none;\n  background:radial-gradient(closest-side,rgba(96,148,255,.30),rgba(64,112,255,.17) 46%,rgba(40,70,210,.05) 74%,transparent 100%);\n  animation:fz3-halo-breathe 6.4s steps(3,end) infinite;\n}\n\n.fz3-eye-svg{position:absolute;inset:0;z-index:2;pointer-events:none;transition:transform .28s ease}\n.fz3-eye-svg svg{width:100%;height:100%;display:block;overflow:visible}\n\n.fz3-eye-halo{position:absolute;inset:7%;border-radius:50%;z-index:0;pointer-events:none;opacity:.72;\n  background:radial-gradient(closest-side,rgba(74,124,255,.32),rgba(64,112,255,.21) 34%,rgba(52,88,235,.12) 52%,rgba(38,64,200,.05) 68%,rgba(30,48,170,.015) 84%,transparent 97%)}\n\n.fz3-eye-pulse{position:absolute;left:-100%;top:-100%;width:300%;height:300%;z-index:1;pointer-events:none;opacity:.92;\n  transform-origin:50% 50%;animation:fz3-lash-pulse 6.4s steps(24,end) infinite}\n.fz3-eye-pulse svg{display:block;width:100%;height:100%;overflow:visible}\n.fz3-eye-pulse .fz3-pulse-wave{transform-box:view-box;transform-origin:80px 80px}\n\n.fz3-set{display:flex;flex-direction:column;gap:14px;padding:2px 2px 8px;color:#e2ecfa;font-family:var(--fz3-font)}\n.fz3-set-head{display:flex;align-items:center;gap:12px;padding:2px 0 2px}\n.fz3-set-eye{width:46px;height:46px;flex:none;display:block;filter:drop-shadow(0 0 12px rgba(64,116,255,.5))}\n.fz3-set-eye svg{width:100%;height:100%;display:block;overflow:visible}\n.fz3-set-name{font-size:15px;letter-spacing:.03em}\n.fz3-set-sub{font-size:11.5px;color:#8fa3bb;margin-top:3px}\n.fz3-set-card{display:flex;flex-direction:column;gap:0;padding:14px 16px;border-radius:12px;background:rgba(255,255,255,.025);border:1px solid rgba(130,160,210,.14);min-width:0}\n.fz3-set-card.is-wide{grid-column:1/-1}\n.fz3-set-card-head{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:28px}\n.fz3-set-card-title{display:flex;align-items:center;gap:8px;font-size:13px;line-height:1.4}\n.fz3-set-card-title .fz3-set-dot{box-shadow:0 0 8px currentColor}\n.fz3-set-card-status{font-size:11px;color:#8b9fb8;margin-top:4px;line-height:1.5}\n.fz3-set-line{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(130,160,210,.10)}\n.fz3-set-line .fz3-set-label{line-height:1.4}\n.fz3-set-line .fz3-set-desc{max-width:460px}\n.fz3-set-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(130,160,210,.10)}\n.fz3-set-pane{display:flex;flex-direction:column;gap:5px;min-width:0}\n.fz3-set-pane-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:24px}\n.fz3-set-pane .fz3-set-desc{margin-top:0}\n.fz3-set-pane .fz3-set-actions{margin:0;justify-content:flex-end}\n.fz3-set-tabs{display:flex;gap:8px;padding:2px 0 0}\n.fz3-set-tab{font:inherit;font-size:12px;padding:8px 16px;border-radius:9px;cursor:pointer;color:#e8f2ff;background:rgba(87,232,255,.08);border:1px solid rgba(110,200,255,.24);transition:background .16s ease,border-color .16s ease,color .16s ease}\n.fz3-set-tab:hover{background:rgba(87,232,255,.16);border-color:rgba(120,225,255,.46)}\n.fz3-set-tab.is-active{background:rgba(87,232,255,.22);border-color:rgba(120,225,255,.6);color:#f4fbff}\n.fz3-dash{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}\n.fz3-dash-section{grid-column:1/-1;display:flex;align-items:baseline;gap:8px;padding:2px 2px 0}\n.fz3-dash-section:first-child{padding-top:0}\n.fz3-dash-section-title{font-size:11px;font-weight:700;letter-spacing:.10em;color:#dcecff}\n.fz3-dash-section-meta{font-size:10.5px;color:#7f92a9;margin-left:auto}\n.fz3-dash-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}\n.fz3-dash-main{min-width:0}\n.fz3-dash-head-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;justify-content:flex-end;flex:none}\n.fz3-dash-head-actions .fz3-set-btn{padding:7px 12px}\n.fz3-dash-kicker{font-size:11px;line-height:1.4;letter-spacing:.04em;color:#8fa3bb}\n.fz3-dash-value{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:22px;line-height:1.1;font-weight:700;letter-spacing:.01em;color:#edf5ff;white-space:nowrap;font-variant-numeric:tabular-nums}\n.fz3-dash-value .fz3-set-dot{width:7px;height:7px}\n.fz3-dash-value.is-on{color:var(--fz3-lime,#b8ff2e)}\n.fz3-dash-value.is-error{color:#ff8a72}\n.fz3-dash-desc{font-size:11px;line-height:1.55;color:#8396ad;margin-top:6px}\n.fz3-dash-desc.is-hint{margin-top:7px}\n.fz3-dash-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}\n.fz3-dash-preview{grid-column:1/-1;font-size:10.5px;line-height:1.5;color:#7f92a9;padding:0 2px}\n.fz3-dash-foot{margin-top:auto;padding-top:10px;font-size:10.5px;line-height:1.5;color:#6f8299}\n.fz3-dash .fz3-set-switch{align-self:flex-start;margin-top:2px}\n.fz3-set-field{display:block;margin-top:12px}\n.fz3-set-field-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}\n.fz3-set-field-links{display:flex;align-items:center;gap:12px}\n.fz3-set-linkbtn{font:inherit;font-family:var(--fz3-mono);font-size:10.5px;letter-spacing:.02em;padding:0;border:0;background:none;color:#8fa9c7;cursor:pointer;text-decoration:underline;text-underline-offset:2px}\n.fz3-set-linkbtn:hover:not(:disabled){color:#57e8ff}\n.fz3-set-linkbtn:disabled{opacity:.4;cursor:default}\n.fz3-set-label{font-size:13px}\n.fz3-set-desc{font-size:11px;color:#8b9fb8;margin-top:3px;line-height:1.5}\n.fz3-set-dot{width:8px;height:8px;border-radius:50%;flex:none;box-shadow:0 0 10px currentColor}\n.fz3-set-dot.is-on{background:#4ee6a8;color:#4ee6a8}\n.fz3-set-dot.is-wait{background:#f0b45c;box-shadow:0 0 11px rgba(240,180,92,.6)}\n.fz3-set-dot.is-off{background:#7d8ea6;color:#7d8ea6}\n.fz3-set-engine-controls{display:flex;align-items:center;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-left:auto}\n.fz3-set-engine-controls .fz3-set-btn{padding:7px 12px}\n.fz3-set-desc.is-hint{margin-top:7px}\n.fz3-set-path{display:flex;gap:8px;align-items:center;margin-top:0;flex-wrap:wrap}\n.fz3-set-input{flex:1 1 260px;min-width:0;padding:8px 11px;font-family:inherit;font-size:12.5px;font-weight:400;line-height:1.45;letter-spacing:0;color:#dbe8f6;background:rgba(9,13,22,.82);border:1px solid rgba(120,160,220,.26);border-radius:9px;outline:none;transition:border-color .18s ease,box-shadow .18s ease}\n.fz3-set-input:focus{border-color:rgba(87,232,255,.55);box-shadow:0 0 0 3px rgba(87,232,255,.12)}\n.fz3-set-input::placeholder{color:rgba(150,172,200,.5)}\n.fz3-set-switch{width:42px;height:24px;border-radius:99px;border:1px solid rgba(140,170,220,.3);background:rgba(120,150,200,.18);position:relative;cursor:pointer;flex:none;transition:background .18s ease,border-color .18s ease}\n.fz3-set-switch::after{content:\"\";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#cfdcee;transition:transform .18s ease,background .18s ease}\n.fz3-set-switch[data-on=\"1\"]{background:linear-gradient(90deg,#2f7bff,#57e8ff);border-color:rgba(120,225,255,.6)}\n.fz3-set-switch[data-on=\"1\"]::after{transform:translateX(18px);background:#04121f}\n.fz3-set-actions{display:flex;flex-wrap:wrap;gap:8px}\n.fz3-set-btn{font:inherit;font-size:12px;padding:8px 14px;border-radius:9px;cursor:pointer;color:#e8f2ff;background:rgba(87,232,255,.12);border:1px solid rgba(110,200,255,.32);transition:background .16s ease,border-color .16s ease}\n.fz3-set-btn:hover:not(:disabled){background:rgba(87,232,255,.22);border-color:rgba(120,225,255,.6)}\n.fz3-set-btn:disabled{opacity:.4;cursor:default}\n.fz3-set-btn.is-ghost{background:rgba(255,255,255,.04);border-color:rgba(140,160,190,.24)}\n.fz3-set-note{font-size:11px;line-height:1.6;color:#7f92a9}\n@media (max-width:720px){\n  .fz3-set-pair{grid-template-columns:1fr;gap:14px}\n}\n\n.fz3-eye[data-glitch] .fz3-eye-svg,\n.fz3-eye[data-transition-glitch] .fz3-eye-svg{\n  filter:brightness(var(--fz3-g-bright,1.03)) contrast(var(--fz3-g-contrast,1.04));\n  transform:translateX(var(--fz3-g-x,0px)) skewX(var(--fz3-g-skew,0deg));\n  transition:none;will-change:transform,filter;\n}\n\n.fz3-eye[data-glitch=\"threads\"] .fz3-eye-svg,\n.fz3-eye[data-transition-glitch] .fz3-eye-svg{\n  filter:brightness(var(--fz3-g-bright,1.06)) contrast(var(--fz3-g-contrast,1.08));\n}\n.fz3-glitch{position:absolute;inset:0;z-index:3;pointer-events:none;display:none}\n.fz3-eye[data-glitch=\"blocks\"] .fz3-glitch{display:block}\n.fz3-gband{position:absolute;inset:0;display:block}\n\n.fz3-eye[data-glitch=\"blocks\"] .fz3-gband{will-change:transform,opacity}\n.fz3-gband > span{position:absolute;inset:0;display:block}\n.fz3-gband svg{width:100%;height:100%;display:block;overflow:visible}\n\n.fz3-glitch #outer-halo{display:none}\n.fz3-gband[data-slice=\"1\"]{transform:translateX(var(--fz3-g-s1-x,0px))}\n.fz3-gband[data-slice=\"2\"]{transform:translateX(var(--fz3-g-s2-x,0px))}\n.fz3-gband[data-slice=\"3\"]{transform:translateX(var(--fz3-g-s3-x,0px))}\n.fz3-gband[data-slice=\"4\"]{transform:translateX(var(--fz3-g-s4-x,0px))}\n.fz3-gband[data-slice=\"5\"]{transform:translateX(var(--fz3-g-s5-x,0px))}\n\n.fz3-eye[data-lid=\"thinking\"] .fz3-anatomy,\n.fz3-layer[data-lid=\"thinking\"] .fz3-anatomy{clip-path:url(#fz3-lid-clip)}\n\n#fz3-lid-edge,\n#fz3-lid-edge-main{display:none}\n.fz3-eye[data-lid=\"thinking\"] #fz3-lid-edge-main,\n.fz3-layer[data-lid=\"thinking\"] #fz3-lid-edge-main{display:inline}\n\n.fz3-eye-flicker{position:absolute;inset:7.12%;border-radius:50%;background:#fff;opacity:0;z-index:4;pointer-events:none;mix-blend-mode:screen}\n.fz3-eye[data-flicker=\"1\"] .fz3-eye-flicker{\n  animation:fz3-eye-flicker-overlay var(--fz3-flicker-ms,210ms) cubic-bezier(.32,0,.68,1) both;\n  will-change:opacity;\n}\n\n.fz3-layer[data-celebrate=\"1\"] .fz3-eye-svg{animation:fz3-celebrate 1s cubic-bezier(.3,1.5,.5,1) 1}\n\n.fz3-eye[data-fz3-suspended] *{animation-play-state:paused!important;will-change:auto!important}\n.fz3-eye[data-fz3-suspended]::before{animation-play-state:paused!important}\n\n@keyframes fz3-halo-breathe{\n  0%{opacity:.74}\n  18%{opacity:.92}\n  34%{opacity:.80}\n  52%{opacity:1}\n  68%{opacity:.84}\n  84%{opacity:.95}\n  100%{opacity:.76}\n}\n\n@keyframes fz3-lash-pulse{\n  0%{opacity:.62;transform:scale(.98)}\n  27%,100%{opacity:0;transform:scale(2.78)}\n}\n@keyframes fz3-atmos-breathe{from{opacity:.55;transform:scale(1)}to{opacity:1;transform:scale(1.06)}}\n@keyframes fz3-eye-flicker-overlay{\n  0%,100%{opacity:0}\n  22%{opacity:var(--fz3-flicker-1,.04)}\n  48%{opacity:var(--fz3-flicker-mid,.012)}\n  72%{opacity:var(--fz3-flicker-2,.03)}\n}\n@keyframes fz3-celebrate{0%{transform:scale(1)}30%{transform:scale(1.14)}62%{transform:scale(.97)}100%{transform:scale(1)}}\n\n.fz3-copy{\n  position:fixed;left:50%;top:calc(var(--fz3-eye-cy) + var(--fz3-eye) / 2 + var(--fz3-eye-gap));\n  transform:translate(-50%,0);width:min(820px,90vw);\n  text-align:center;opacity:0;pointer-events:none;z-index:3;transition:opacity .6s ease,transform 1s ease,visibility 0s linear;\n}\n.fz3-layer[data-phase=\"greet\"] .fz3-copy{opacity:1}\n.fz3-layer[data-phase=\"dock\"] .fz3-copy{opacity:0;transform:translate(-50%,-16px);visibility:hidden;\n  transition:opacity .6s ease,transform 1s ease,visibility 0s linear .6s}\n\n.fz3-copy-kicker{font-size:clamp(8px,.78vw,9.5px);letter-spacing:.44em;color:rgba(202,220,255,.96);margin-bottom:clamp(6px,1.4vh,14px);text-indent:.44em;\n  text-shadow:0 1px 2px rgba(0,8,28,.62),0 0 10px rgba(40,90,220,.4)}\n.fz3-copy-title{display:inline-block;position:relative;margin-bottom:clamp(24px,4.4vh,56px);font-size:clamp(18px,min(3.1vw,4.6vh),38px);font-weight:700;letter-spacing:.045em;line-height:1.06;color:#fff;text-align:center;\n  text-shadow:0 0 24px rgba(96,124,255,.85),0 0 60px rgba(70,90,255,.5);}\n\n.fz3-copy-title::after{\n  content:attr(data-text);position:absolute;left:0;right:0;top:100%;transform:scaleY(-1);transform-origin:top center;\n  opacity:.26;filter:blur(.7px);pointer-events:none;\n  -webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.9),transparent 70%);\n  mask-image:linear-gradient(180deg,rgba(0,0,0,.9),transparent 70%);\n}\n.fz3-copy-title-wrap{text-align:center}\n.fz3-copy-title-zh{\n  font-size:clamp(10px,min(1.15vw,1.7vh),15px);letter-spacing:.34em;text-indent:.34em;\n  color:rgba(168,224,255,.92);text-shadow:0 0 18px rgba(87,232,255,.6);\n  margin-bottom:clamp(4px,1vh,12px);\n}\n.fz3-copy-lines{display:flex;flex-direction:column;gap:clamp(4px,.9vh,8px);padding:0 clamp(14px,3vw,28px);text-wrap:balance;font-size:clamp(13px,min(1.7vw,2.6vh),22px);line-height:1.52;color:#eef8ff;text-shadow:0 0 24px rgba(87,232,255,.55),0 0 6px rgba(120,220,255,.35)}\n.fz3-copy-lines span{opacity:0;transform:translateY(10px);animation:fz3-line .75s cubic-bezier(.2,.7,.2,1) forwards;white-space:pre-wrap}\n.fz3-copy-lines span:nth-child(1){animation-delay:.55s}\n.fz3-copy-lines span:nth-child(2){animation-delay:1.15s}\n.fz3-copy-lines span:nth-child(3){animation-delay:1.75s}\n.fz3-copy-sub{margin-top:clamp(6px,1.4vh,16px);font-size:clamp(7px,.66vw,8.5px);letter-spacing:.32em;color:rgba(122,178,230,.6);text-indent:.32em}\n.fz3-skip2{\n  position:absolute;right:clamp(12px,2.4vw,30px);bottom:clamp(10px,2.6vh,26px);pointer-events:auto;background:none;border:0;font:inherit;\n  font-size:9.5px;letter-spacing:.26em;color:rgba(150,200,235,.55);cursor:pointer;padding:8px;\n}\n.fz3-skip2:hover{color:#9fefff}\n\n.fz3-boot-skip{z-index:4}\n\n.fz3-voice{\n  display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;\n  border-radius:50%;border:1px solid transparent;background:transparent;cursor:pointer;\n  color:rgba(170,198,228,.72);transition:color .18s ease,background .18s ease,border-color .18s ease,box-shadow .2s ease;\n}\n.fz3-voice svg{width:15px;height:15px}\n.fz3-voice:hover{color:#9ff0ff;background:rgba(87,232,255,.1);border-color:rgba(87,232,255,.35);box-shadow:0 0 16px -6px rgba(87,232,255,.9)}\n.fz3-voice[data-state=\"busy\"]{color:var(--fz3-amber);animation:fz3-blink 1.1s steps(2) infinite}\n.fz3-voice[data-state=\"play\"]{color:var(--fz3-cyan);text-shadow:0 0 10px var(--fz3-cyan)}\n\n[class*=\"_brandName\"],[class*=\"_brandMark\"]{visibility:hidden!important}\n\n.fz3-sb-brand{position:fixed;left:var(--fz3-brand-left,10px);top:var(--fz3-brand-top,52px);box-sizing:border-box;width:var(--fz3-brand-w,262px);height:var(--fz3-brand-h,46px);padding:0 10px;border-radius:11px;display:flex;align-items:center;gap:11px;pointer-events:none;z-index:4;background:transparent;box-shadow:none;\n  opacity:0;transition:opacity .6s ease .35s}\n.fz3-layer[data-phase=\"dock\"] .fz3-sb-brand{opacity:1}\n.fz3-sb-logo{width:22px;height:22px;flex:0 0 22px;display:block}\n.fz3-sb-logo svg{width:100%;height:100%;display:block}\n.fz3-sb-text{display:flex;flex:1 1 auto;flex-direction:column;gap:3px;min-width:0;width:calc(var(--fz3-brand-w,262px) - 53px)}\n.fz3-sb-text b{font-size:19px;font-weight:700;letter-spacing:.02em;color:#f2f5ff;line-height:1;\n  font-family:\"Palatino Linotype\",\"Songti SC\",Georgia,serif;font-style:italic}\n.fz3-sb-text i{font-style:normal;font-size:8.5px;letter-spacing:.16em;color:rgba(150,168,220,.72);white-space:nowrap;overflow:visible;text-overflow:clip}\n\n.fz3-rim{position:fixed;left:-90px;top:-140px;width:560px;height:560px;pointer-events:none;\n  background:radial-gradient(closest-side,rgba(126,92,255,.16),rgba(70,60,220,.05) 58%,transparent 76%);filter:blur(8px)}\n.fz3-bay{position:fixed;left:50%;bottom:-190px;width:980px;height:400px;transform:translateX(-50%);pointer-events:none;\n  background:radial-gradient(closest-side,rgba(74,96,255,.16),rgba(60,50,200,.05) 60%,transparent 78%)}\n.fz3-atmos{position:fixed;inset:0;z-index:3;pointer-events:none;overflow:hidden;mix-blend-mode:screen;opacity:.75}\n\n.fz3-atmos-frame{position:absolute;inset:9px;border-top:1px solid rgba(87,232,255,.06);border-left:1px solid rgba(87,232,255,.06)}\n.fz3-atmos-frame::before{content:\"\";position:absolute;left:-1px;top:-1px;width:16px;height:16px;border:1px solid rgba(87,232,255,.22);border-right:0;border-bottom:0}\n\n.fz3-atmos-glow{position:absolute;left:-12%;top:-26%;width:64%;height:70%;background:radial-gradient(circle,rgba(70,52,255,.16),rgba(60,46,240,.05) 52%,transparent 78%);opacity:.55;transform:scale(1);animation:fz3-atmos-breathe 14s steps(14,end) infinite alternate}\n.fz3-atmos-flash{position:absolute;right:4%;top:2%;width:34%;height:30%;background:radial-gradient(ellipse at 60% 20%,rgba(120,190,255,.16),rgba(100,160,255,.04) 42%,transparent 72%);animation:fz3-flash 11s steps(1) infinite}\n\nhtml[data-fz3-phase=\"dock\"] .fz3-atmos{mix-blend-mode:normal}\n\n@keyframes fz3-line{to{opacity:1;transform:none}}\n@keyframes fz3-blink{50%{opacity:.3}}\n\n@keyframes fz3-flash{0%,38%,41%,63%,100%{opacity:.35}39%,40%,64%{opacity:.85}}\n\n@media (max-width:1180px){\n  :root{--fz3-dock-size:112px}\n}\n@media (max-width:820px){\n  :root{--fz3-dock-size:84px;--fz3-eye-cy:40vh}\n  .fz3-copy{width:92vw}\n  .fz3-copy-title{letter-spacing:.01em}\n  .fz3-copy-lines{font-size:clamp(11px,2.55vw,15px);padding:0 18px;line-break:strict}\n}\n\n@media (max-height:620px){\n  :root{--fz3-eye-cy:40vh}\n  .fz3-copy-kicker{display:none}\n  .fz3-copy-lines{font-size:clamp(12px,min(1.7vw,2.9vh),18px)}\n  .fz3-copy-sub{display:none}\n  .fz3-copy-sub.fz3-tap{display:block}\n  .fz3-copy-title{margin-bottom:clamp(16px,3.2vh,30px)}\n}\n@media (max-height:460px){\n  :root{--fz3-eye-cy:38vh;--fz3-eye:clamp(96px,min(26vmin,30vh),180px)}\n  .fz3-copy-title::after{display:none}\n  .fz3-copy-title-zh{display:none}\n}\n\n:root[data-fz3-theme=\"light\"]{--fz3-cyan:#2f62e0;--fz3-text:#151b2f;color-scheme:light}\nhtml[data-fz3-theme=\"light\"],html[data-fz3-theme=\"light\"] body{background:#eef3fc!important;color-scheme:light;color:var(--fz3-text)}\nhtml[data-fz3-theme=\"light\"] body::before{\n  background:\n    radial-gradient(42% 34% at 88% -6%,rgba(120,150,255,.34),transparent 68%),\n    radial-gradient(34% 30% at 2% 4%,rgba(90,130,255,.24),transparent 70%),\n    radial-gradient(48% 40% at 50% 118%,rgba(150,120,255,.20),transparent 66%),\n    repeating-linear-gradient(-24deg,rgba(70,100,200,.05) 0 1px,transparent 1px 132px),\n    linear-gradient(160deg,#f8fbff 0%,#eaf0ff 52%,#f3f6ff 100%);\n}\nhtml[data-fz3-theme=\"light\"] body::after{\n  background-image:linear-gradient(rgba(70,110,220,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(70,110,220,.08) 1px,transparent 1px);\n  background-size:48px 48px,48px 48px;\n}\nhtml[data-fz3-theme=\"light\"] ::selection{background:rgba(61,91,240,.22);color:#0d1424}\nhtml[data-fz3-theme=\"light\"] .fz3-brandname b{color:#0f1730!important;text-shadow:0 0 12px rgba(96,132,255,.35)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-brandname i{color:rgba(68,96,166,.9)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-sb-text b{color:#101a35!important;text-shadow:0 0 10px rgba(96,132,255,.28)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-sb-text i{color:rgba(70,98,166,.9)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-brandmark-eye,html[data-fz3-theme=\"light\"] .fz3-hero-brand-eye{filter:drop-shadow(0 0 7px rgba(70,110,230,.42))}\nhtml[data-fz3-theme=\"light\"] .fz3-set{color:#16213a}\nhtml[data-fz3-theme=\"light\"] .fz3-set-name{color:#0f1730}\nhtml[data-fz3-theme=\"light\"] .fz3-set-sub,html[data-fz3-theme=\"light\"] .fz3-set-desc{color:#5c6b8f}\nhtml[data-fz3-theme=\"light\"] .fz3-set-card{background:rgba(255,255,255,.55);border-color:rgba(60,90,220,.16)}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-section-title{color:#16213a}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-section-meta,html[data-fz3-theme=\"light\"] .fz3-dash-kicker,html[data-fz3-theme=\"light\"] .fz3-dash-desc,html[data-fz3-theme=\"light\"] .fz3-dash-preview,html[data-fz3-theme=\"light\"] .fz3-dash-foot{color:#5c6b8f}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-value{color:#16213a}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-value.is-on{color:#3f7d00}\nhtml[data-fz3-theme=\"light\"] .fz3-set-line,html[data-fz3-theme=\"light\"] .fz3-set-pair{border-top-color:rgba(60,90,220,.12)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-linkbtn{color:#526a94}\nhtml[data-fz3-theme=\"light\"] .fz3-set-btn{color:#1b2a4a;background:rgba(47,85,232,.10);border-color:rgba(70,110,230,.34)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-btn:hover:not(:disabled){background:rgba(47,85,232,.18);border-color:rgba(70,110,230,.55)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-btn.is-ghost{background:rgba(255,255,255,.6);border-color:rgba(120,140,200,.34)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-input{color:#18203a;background:rgba(255,255,255,.9);border-color:rgba(60,90,220,.22)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-note{color:#65759b}\nhtml[data-fz3-theme=\"light\"] .fz3-set-switch{background:rgba(120,150,200,.25);border-color:rgba(60,90,220,.25)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-switch::after{background:#fff;box-shadow:0 1px 3px rgba(20,40,90,.28)}\nhtml[data-fz3-theme=\"light\"] .fz3-set-switch[data-on=\"1\"]::after{background:#04121f;box-shadow:none}\n\n.fz3-layer[data-phase=\"dock\"] .fz3-core{pointer-events:auto;cursor:default;touch-action:none}\n.fz3-layer[data-dragging=\"1\"][data-phase=\"dock\"] .fz3-core{transition:none;cursor:grabbing;will-change:transform}\n.fz3-layer[data-dragging=\"1\"][data-phase=\"dock\"] .fz3-core svg{transition:none;transform:none}\n\n.fz3-layer[data-dragging=\"1\"] .fz3-eye-pulse{display:none}\n.fz3-layer[data-dragging=\"1\"] .fz3-atmos{mix-blend-mode:normal}\n.fz3-layer[data-phase=\"dock\"] .fz3-core:hover .fz3-eye-svg{transform:scale(1.07)}\n\n.fz3-core,.fz3-core:focus,.fz3-core:focus-visible{outline:none!important}\n.fz3-layer[data-phase=\"dock\"] .fz3-core:focus-visible .fz3-eye-svg{transform:scale(1.07)}\n\n.fz3-bill{\n  position:fixed;left:12px;bottom:var(--fz3-bill-bottom,86px);width:255px;z-index:2;box-sizing:border-box;\n  display:grid;gap:1px;padding:8px 10px 9px;border-radius:8px;\n  pointer-events:auto;user-select:none;background:#101110;border:1px solid rgba(255,255,255,.09);\n  font-family:var(--fz3-font);font-size:14px;line-height:1.45;color:rgba(242,242,238,.72);\n  background:#141614;border-color:#30322f;\n}\n.evn-hero{--beam:#65deff;flex:none;position:relative;height:clamp(140px,28cqh,260px);overflow:hidden;color:#edf7ff;background:#040919;font:13px/1.4 'PingFang SC',sans-serif}\n.evn-hero[data-mode=error]{--beam:#ff8597}.evn-hero[data-mode=wait]{--beam:#ffc36e}.evn-hero[data-mode=done]{--beam:#6cecd9}\n.evn-hero .evn-head{box-sizing:border-box;display:flex;align-items:center;padding:0 10px 0 16px;height:clamp(38px,6cqh,48px);background:#070f20;border-bottom:1px solid #72aaff30;gap:8px;white-space:nowrap;font-size:15px;font-weight:700}\n.evn-hero .evn-head em{font:italic 21px var(--fz3-display);letter-spacing:.6px;color:#92deff;margin-right:9px}\n.evn-hero .evn-head small{font:10px Menlo,monospace;letter-spacing:1px;color:#87b2de;margin-left:8px}\n.evn-hero .evn-head span{font:500 12px/1.4 'PingFang SC',sans-serif;margin-left:auto;color:var(--beam)}\n.evn-hero .evn-head span:before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:7px;vertical-align:2px;box-shadow:0 0 9px currentColor;background:currentColor}\n.evn-hero .evn-head button{display:grid;place-items:center;cursor:pointer;border:0;border-radius:6px;width:28px;height:28px;padding:0;background:transparent;color:#aac5ed}\n.evn-hero .evn-head button:hover{background:#76baff26}.evn-hero .evn-head button:focus-visible{outline:2px solid #70dfff}\n.evn-hero.evn-folded{height:auto}.evn-hero.evn-folded .evn-sky{display:none}.evn-hero.evn-folded button svg{transform:rotate(180deg)}\n.evn-hero .evn-sky{position:absolute;inset:clamp(38px,6cqh,48px) 0 0;overflow:hidden;background:radial-gradient(ellipse 60% 85% at 50% 49%,#3267dcaa,#142e6680 55%,transparent),linear-gradient(165deg,#04091b,#0c1c42 58%,#10112c)}\n.evn-hero .evn-sky:before{content:'';position:absolute;inset:0;background:radial-gradient(#87c7ff30 .65px,transparent 1px) 0 0/18px 18px}\n.evn-hero .evn-dust{position:absolute;inset:0;width:100%;height:100%;animation:evnTwinkle 6s ease-in-out infinite alternate}\n.evn-hero .evn-feed{position:absolute;inset:0 auto 0 0;width:43%;font:10px/18px Menlo,monospace;white-space:pre;color:#76bfff;opacity:.54;overflow:hidden;mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent),linear-gradient(90deg,transparent,#000 18%,#000 53%,transparent);mask-composite:intersect}\n.evn-hero .evn-feed div{padding-inline:14px;animation:evnScroll 21s linear infinite;animation-play-state:paused}\n.evn-hero .evn-right{left:auto;right:0;text-align:right;color:#abaeff;mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent),linear-gradient(-90deg,transparent,#000 18%,#000 53%,transparent)}\n.evn-hero .evn-right div{animation-duration:17s;animation-delay:-3s}.evn-hero.evn-busy .evn-feed div{animation-play-state:running}\n.evn-hero .evn-scope,.evn-hero .evn-eye{position:absolute;top:48%;left:50%;transform:translate(-50%,-50%);height:100%;width:auto;aspect-ratio:1;overflow:visible;pointer-events:none}\n.evn-hero .evn-scope g:first-child circle{animation:evnOrbit 72s linear infinite;transform-origin:0 0}\n.evn-hero .evn-scope g:first-child circle:nth-child(even){animation-direction:reverse}\n.evn-hero.evn-busy .evn-scope g:first-child circle{animation-duration:24s}\n.evn-hero .evn-eye{height:71.5%;filter:drop-shadow(0 0 12px #78caffbb);white-space:normal;line-height:0}.evn-hero .evn-eye svg{position:absolute;inset:0;display:block;width:100%;height:100%;transform-origin:center}\n.evn-hero .evn-eye [id$='-fz3-lid-edge']{display:none}\n.evn-hero .evn-eye [id$='-eye-anatomy']{transform-box:fill-box;transform-origin:center;animation:evnBlink 9s 5s infinite}\n.evn-hero[data-blink] .evn-eye [id$='-eye-anatomy']{animation-name:evnBlinkB;animation-delay:0s}\n.evn-hero[data-blink=b] .evn-eye [id$='-eye-anatomy']{animation-name:evnBlink}\n.evn-hero .evn-return{opacity:0}.evn-hero[data-pulse] .evn-return{animation:evnReturn .75s ease-out}.evn-hero[data-pulse=b] .evn-return{animation-name:evnReturnB}\n.evn-hero .evn-tag{position:absolute;bottom:4%;left:50%;transform:translateX(-50%);color:#c6edff;background:#081b47;border:1px solid #447babb0;border-radius:4px;text-shadow:0 0 8px #44dfff;white-space:nowrap;padding:2px 9px;font:700 clamp(9px,1.4cqh,11px)/1.3 Menlo,monospace;letter-spacing:2px}\n@container (width < 356px){.evn-hero .evn-head small{display:none}.evn-hero .evn-feed{opacity:.32}}\n@container (height < 590px){.evn-hero .evn-tag{display:none}}\n@keyframes evnOrbit{to{transform:rotate(360deg)}}@keyframes evnScroll{to{transform:translateY(-50%)}}@keyframes evnTwinkle{from{opacity:.42;transform:translateY(4px)}to{opacity:.94;transform:translateY(-4px)}}\n@keyframes evnBlink{0%,3%,100%{transform:scaleY(1)}1.3%{transform:scaleY(.08)}}@keyframes evnBlinkB{0%,3%,100%{transform:scaleY(1)}1.3%{transform:scaleY(.08)}}\n@keyframes evnReturn{from{opacity:0;transform:scale(1.48)}35%{opacity:1}to{opacity:0;transform:scale(.88)}}\n@keyframes evnReturnB{from{opacity:0;transform:scale(1.48)}35%{opacity:1}to{opacity:0;transform:scale(.88)}}\n.evn-panel.evn-paused .evn-hero *{animation-play-state:paused!important}\n@media(prefers-reduced-motion:reduce){.evn-hero *{animation:none!important}}\n\n.evn-panel,.evn-panel+section[class*='_jobsDrawer']{--dsw-alias-label-primary:#eef6ff;--dsw-alias-label-secondary:#c5d6eb;--dsw-alias-label-tertiary:#9bb8d7;--dsw-alias-bg-layer-1:#09172e;--dsw-alias-state-business-primary:#67daff;--dsw-alias-border-l2:#315784;--fz3-lime:#7be0ff;color:#d9e9ff}\n.evn-panel{container-type:size;isolation:isolate;background:radial-gradient(ellipse at 10% 38%,#0c2352,transparent 48%),radial-gradient(ellipse at 98% 64%,#201743,transparent 53%),linear-gradient(#03091b,#060e22 70%,#040b19)!important}\n.evn-panel>.evn-canvas{position:relative!important;flex:1 1 0;min-height:0;overflow:hidden;background:radial-gradient(#8abfff29 .65px,transparent 1px) 0 0/18px 18px!important}\n.evn-canvas:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.6;background:radial-gradient(circle at 14px 25px,#92e3ff 0 .7px,transparent 1.2px) 0 0/119px 121px,radial-gradient(circle at 60px 82px,#8fb0ff 0 .65px,transparent 1.1px) 0 0/97px 83px}\n.evn-panel .evn-canvas [data-graph-node]{--beam:#68daff;border-color:color-mix(in srgb,var(--beam) 52%,transparent)!important;border-radius:11px!important;background:linear-gradient(118deg,color-mix(in srgb,var(--beam) 11%,#091329),#0a142c 84%)!important;color:#eaf3ff!important;box-shadow:0 4px 14px #01051850,inset 0 0 20px #408aff08!important;opacity:1!important}\n.evn-panel .evn-canvas [data-graph-node][data-evn-violet]{--beam:#b29cff}\n.evn-panel .evn-canvas [data-graph-node][data-depth='0']{background:linear-gradient(115deg,#103461,#0c1d40 82%)!important}\n.evn-panel .evn-canvas [data-graph-node]:is([aria-current=true],:hover,:focus-visible){border-color:var(--beam)!important;box-shadow:0 0 15px color-mix(in srgb,var(--beam) 22%,transparent),inset 0 0 14px #3288ff15!important}\n.evn-panel .evn-canvas [data-graph-node]:has([data-card-bar=done]){--beam:#69e5d1;background:#0b1c31!important}\n.evn-panel .evn-canvas [data-graph-node]:has([data-card-bar=error]){--beam:#ff8193}\n.evn-panel .evn-canvas [data-graph-node]:has([data-card-bar=idle]){--beam:#a0b5d5}\n.evn-panel .evn-canvas [data-graph-node]::before{content:'';position:absolute;top:0;left:15px;width:30px;height:2px;background:var(--beam);box-shadow:0 0 9px var(--beam);pointer-events:none}\n.evn-panel .evn-canvas [class*='_cardTop']{background:transparent!important;color:#eaf3ff!important}\n.evn-panel .evn-canvas [class*='_cardName']{color:#f2f7ff!important;font-weight:650}\n.evn-panel .evn-canvas [class*='_cardText'],.evn-panel .evn-canvas [class*='_kindChip']{color:#c2d4ec!important}\n.evn-panel .evn-canvas [class*='_kindBadge']{border-color:transparent!important;color:var(--beam)!important;background:transparent!important;font-weight:650}\n.evn-panel .evn-canvas [class*='_kindBadge']:before{content:'// ';font:italic 12px var(--fz3-display)}\n.evn-panel .evn-canvas [data-card-bar]{background:#041027ac!important;border-top-color:#87c7ff2b!important;color:var(--beam)!important}\n.evn-panel .evn-canvas [data-card-bar] :is([class*='_barActivity'],[class*='_barState'],[class*='_barAction']){color:var(--beam)!important}\n.evn-panel .evn-canvas [data-graph-controls]{background:#0c1a33ed!important;color:#cde8ff!important;border-color:#366090!important;box-shadow:0 2px 8px #02082180!important}\n.evn-panel .evn-canvas [data-graph-controls] button{color:#cde8ff!important}\n.evn-panel .evn-canvas [data-graph-controls] button:hover{background:#20416b!important}\n.evn-panel .evn-canvas path[data-evn-edge]{stroke:#5886ab!important;opacity:.68}\n.evn-panel .evn-canvas path[data-evn-edge=blue]{stroke:#61deff!important;filter:drop-shadow(0 0 3px #329cff);opacity:1}\n.evn-panel .evn-canvas path[data-evn-edge=violet]{stroke:#b49aff!important;filter:drop-shadow(0 0 3px #9266ff);opacity:1}\n.evn-panel .evn-canvas path.evn-flow{fill:none;stroke:#ecfaff;stroke-width:2.6;stroke-dasharray:5 95;stroke-linecap:round;filter:drop-shadow(0 0 3px #75e6ff);animation:evn-travel 1.65s linear infinite;pointer-events:none}\n.evn-panel .evn-canvas path.evn-back{stroke:#68ffdf;stroke-dasharray:12 88;animation:evn-travel .88s ease-out reverse both}\n@keyframes evn-travel{from{stroke-dashoffset:10}to{stroke-dashoffset:-90}}\n.evn-panel.evn-paused .evn-flow{animation-play-state:paused!important}\n.evn-panel+section[class*='_jobsDrawer']{background:#091329!important;border-color:#27415e!important}\n.evn-panel+section [class*='_jobsDrawerBar']{color:#bdddff!important;background:#0a1830!important}\n.evn-panel+section [class*='_jobsDrawerCount']{color:#85dfff!important}\n@media(prefers-reduced-motion:reduce){.evn-panel .evn-flow{display:none!important}}\n@container (height < 350px){.evn-hero{height:auto}.evn-hero .evn-sky,.evn-hero .evn-head button{display:none}}\n.evn-panel .evn-canvas[data-evn-fit] > [class*='_canvasInner']{transform:var(--evn-view)!important;transform-origin:0 0!important}\n.evn-panel .evn-canvas[data-evn-fit] [data-evn-scale]{font-size:0!important}\n.evn-panel .evn-canvas[data-evn-fit] [data-evn-scale]:after{content:attr(data-evn-scale);font:11px Menlo,monospace;color:#bcdaff}\n.evn-panel .evn-canvas[data-evn-fit=auto] [data-graph-controls]>button:last-child{color:#71e0ff!important;background:#173954!important}\n.evn-panel .evn-hero .evn-feed{opacity:.63}\n@container (width < 345px){.evn-panel .evn-hero .evn-feed{opacity:.4}}\n.evn-has-companion .evn-tag,.evn-has-companion .evn-greeting,.evn-companion[hidden],.evn-panel:not(.evn-solo) .evn-folded .evn-companion{display:none!important}\n.evn-companion{position:absolute;inset-inline:12px;bottom:3%;text-align:center;pointer-events:none;color:#c0edff;text-shadow:0 1px 3px #03152d,0 0 9px #53c7ff66;font:500 clamp(12px,3.4cqw,14px)/1.55 'PingFang SC',sans-serif;letter-spacing:.035em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.evn-standby .evn-companion,.evn-solo .evn-companion{top:calc(46% + min(28cqw,21.5cqh,130px) + min(3cqh,20px));bottom:auto;white-space:normal;overflow-wrap:anywhere;text-wrap:balance;font-size:clamp(14px,4cqw,18px)}\n.evn-solo .evn-companion{top:calc(50% + min(31cqw,22.5cqh,130px) + min(3cqh,20px))}\n.evn-panel:not(.evn-solo) .evn-has-companion .evn-sky{bottom:19px}\n@container (height < 350px){.evn-panel:not(.evn-solo) .evn-companion{display:none}.evn-solo .evn-companion,.evn-standby .evn-companion{white-space:nowrap}}\n@container (height < 108px){.evn-companion{display:none}}\n@media(prefers-reduced-motion:no-preference){.evn-ellipsis:not(:empty){animation:evn-companion-breathe 1.65s ease-in-out alternate infinite}.evn-paused .evn-ellipsis{animation-play-state:paused!important}}\n@keyframes evn-companion-breathe{to{opacity:.4}}\n\n.evn-panel{display:flex!important;flex-direction:column;position:relative;background:radial-gradient(ellipse 64% 32% at 50% 19%,#2a77ff86,transparent 91%),radial-gradient(ellipse 75% 65% at -5% 37%,#13459565,transparent),radial-gradient(ellipse 68% 65% at 101% 62%,#47298956,transparent),linear-gradient(158deg,#03091a,#091532 50%,#040921)!important}\n.evn-panel:before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(#82baff25 .6px,transparent 1px) 0 0/17px 17px,radial-gradient(circle at 14px 25px,#92e3ff88 0 .7px,transparent 1.2px) 0 0/119px 121px,radial-gradient(circle at 60px 82px,#8fb0ff77 0 .65px,transparent 1.1px) 0 0/97px 83px}\n.evn-panel>.evn-canvas,.evn-panel .evn-hero,.evn-panel .evn-head,.evn-panel .evn-sky,.evn-panel .evn-tag{background:transparent!important;border:0!important}\n.evn-panel .evn-sky:before,.evn-panel .evn-canvas:before,.evn-panel .evn-feed,.evn-panel .evn-canvas [data-graph-controls]{display:none!important}\n.evn-panel .evn-tag{bottom:5%;display:block;letter-spacing:2.5px;text-shadow:0 0 8px #50caff,0 0 4px #00347f}\n.evn-panel .evn-hero{height:clamp(128px,31cqh,260px)}.evn-panel .evn-hero.evn-folded{height:auto}\n.evn-panel .evn-head{gap:5px}.evn-panel .evn-head .evn-more{font:22px/1 sans-serif;width:20px}.evn-panel .evn-head span{margin-right:6px}\n.evn-panel button:is(.evn-jobs,.evn-archive,.evn-option),.evn-panel .evn-menu button{border:none;background:transparent;color:#c6e2ff;font:12px 'PingFang SC',sans-serif;cursor:pointer;white-space:nowrap}\n.evn-panel button.evn-jobs{position:absolute;top:calc(50% + 20px);right:2.3%;transform:translateY(-50%);font-size:11px;padding:4px;text-align:left;text-shadow:0 0 5px #001233}.evn-jobs b{font:16px var(--fz3-display);color:#80e7ff}.evn-jobs small{display:block;font-size:10px;color:#b4cff1;margin-left:20px}.evn-jobs span{color:#8bdfff;font:bold 14px Menlo}.evn-jobs:disabled{opacity:.55;cursor:default!important}\n.evn-panel .evn-folded .evn-jobs{top:50%;right:auto;left:32%;font-size:0}.evn-folded .evn-jobs small,.evn-folded .evn-head small{display:none}\n.evn-panel .evn-menu,.evn-panel.evn-open+section[class*='_jobsDrawer']{position:absolute!important;z-index:12;right:10px;top:42px;border:1px solid #43628b!important;border-radius:12px;box-shadow:0 8px 28px #02071caa;background:#091934fa!important;overflow:hidden;padding:5px}\n.evn-panel .evn-menu button{display:block;width:100%;padding:7px 15px;text-align:left;border-radius:6px}.evn-panel .evn-menu button:hover,.evn-panel .evn-jobs:not(:disabled):hover{background:#20416b;border-radius:6px}\n:has(>.evn-panel):has(>section[class*='_jobsDrawer']){position:relative}.evn-panel:not(.evn-open)+section[class*='_jobsDrawer']{display:none!important}.evn-panel.evn-open+section[class*='_jobsDrawer']{top:22%;left:10px;max-height:66%;overflow:auto}.evn-panel+section [class*='_jobsDrawerBody']{max-height:36vh!important;overflow:auto}\n.evn-panel button.evn-archive{flex:none;height:32px;align-self:center;letter-spacing:1px;font-size:11px;position:relative;color:#afcff0}.evn-archive:before,.evn-archive:after{content:'';display:inline-block;width:48px;height:1px;background:#76c6ff55;vertical-align:middle;margin:0 10px}.evn-panel button.evn-archive:hover{color:#86eeff}.evn-panel .evn-scale{position:absolute;bottom:36px;left:50%;transform:translateX(-50%);padding:5px 10px;border-radius:12px;background:#021329db;color:#a4edff;pointer-events:none;font:12px Menlo}.evn-panel [hidden]{display:none!important}\n.evn-panel .evn-stem{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 0 4px #46aaff)}.evn-panel .evn-canvas [class*='_edges']{overflow:visible!important}\n.evn-panel .evn-flat [data-graph-node]{left:var(--nx)!important;top:var(--ny)!important;width:var(--nw)!important;min-height:var(--nh)!important;height:auto!important}\n.evn-panel .evn-flat [data-depth='1'] [class*='_cardText']{display:none!important}.evn-panel .evn-flat [data-depth='0'] [class*='_cardText']{-webkit-line-clamp:1!important;max-height:16px}.evn-panel .evn-flat [data-depth='0'] [class*='_cardName']{font-size:14px!important}.evn-panel .evn-flat [data-graph-node] [class*='_cardTop']{padding:7px 10px 3px;gap:4px}.evn-panel .evn-flat [class*='_cardName']{font-size:12px;line-height:1.4}.evn-panel .evn-flat [data-card-bar]{border:0!important;background:transparent!important;padding-inline:10px}.evn-panel .evn-flat [data-graph-node]:has([data-card-bar=done]):not([class*='_nodeFold']){--beam:#65ddff;background:linear-gradient(115deg,#102a46f7,#091631f7)!important}.evn-panel .evn-flat [data-graph-node][data-evn-violet]:has([data-card-bar=done]){--beam:#b29cff;background:linear-gradient(115deg,#1a2450fa,#0a1532fa)!important}.evn-panel .evn-flat [data-card-bar=done]{--beam:#77e5d8}.evn-panel .evn-flat [data-depth='1'] [class*='_kindBadge']:before{content:var(--seq)}\n.evn-panel .evn-eye svg{animation:evn-breathe 5s ease-in-out infinite alternate}@keyframes evn-breathe{to{filter:brightness(1.13);transform:scale(1.025)}}\n@container (width < 400px){.evn-jobs span,.evn-panel .evn-head small{display:none}.evn-panel button.evn-jobs{right:1%}.evn-panel .evn-eye{max-height:31cqw}.evn-panel .evn-scope{max-height:44cqw}}\n@container (width < 315px){.evn-panel .evn-head{padding-inline:7px;font-size:12px;gap:2px}.evn-panel button.evn-jobs{font-size:0}.evn-jobs span{display:inline}.evn-jobs small{display:none}.evn-panel .evn-head span{font-size:10px}}\n@container (height < 350px){.evn-panel .evn-hero{height:38px}.evn-panel .evn-head button{display:grid}.evn-panel .evn-jobs{top:50%!important;left:33%;right:auto!important;font-size:0!important}.evn-jobs small,.evn-panel .evn-head small{display:none}}\n@media(prefers-reduced-motion:reduce){.evn-panel .evn-eye svg{animation:none}}\n[data-sidebar-surface='tasks']>.evn-standby{position:relative;isolation:isolate;container-type:size;flex:1 1 0!important;min-height:0!important;overflow:hidden;padding:0!important;font-size:0!important;line-height:0!important;background:radial-gradient(ellipse 64% 43% at 50% 47%,#1b478caa,transparent),radial-gradient(ellipse at 95% 80%,#29195270,transparent 62%),linear-gradient(155deg,#050b1c,#0a1838 55%,#050b1d)!important}\n.evn-standby>.evn-hero,.evn-standby .evn-sky{position:absolute;inset:0;width:100%;height:100%;background:transparent;pointer-events:none}\n.evn-standby .evn-sky:before{opacity:.5;mask-image:radial-gradient(ellipse,#000,transparent 86%)}\n.evn-standby .evn-dust{opacity:.68}.evn-standby .evn-eye,.evn-standby .evn-scope{top:46%;height:min(56cqw,43cqh,260px)}\n.evn-standby .evn-eye{height:min(40cqw,30.75cqh,186px)}.evn-standby .evn-eye svg{animation:evn-breathe 4s ease-in-out infinite alternate}\n.evn-standby .evn-greeting{position:absolute;top:calc(46% + min(28cqw,21.5cqh,130px) + min(3cqh,20px));inset-inline:12px;text-align:center;white-space:normal;text-wrap:balance}\n.evn-greeting strong,.evn-greeting span{display:block}.evn-greeting strong{font:600 clamp(15px,4cqw,20px)/1.5 'PingFang SC',sans-serif;color:#e2f6ff;letter-spacing:1px;text-shadow:0 0 14px #62caff80}.evn-greeting span{margin-top:7px;color:#b2c9e9;font:13px/1.65 'PingFang SC',sans-serif}\n.evn-standby .evn-rest *{animation-play-state:paused!important}\n@container (height < 280px){.evn-standby .evn-greeting span{display:none}}\n@container (height < 108px){.evn-standby .evn-greeting{display:none}}\n@media(prefers-reduced-motion:reduce){.evn-standby .evn-eye svg{animation:none}}\n.evn-standby .evn-greeting{transition:opacity .55s .45s}\n.evn-solo .evn-greeting{opacity:0;transition-delay:0s}\n.evn-panel.evn-solo{background:radial-gradient(ellipse 65% 38% at 50% 50%,#2858b6ad,transparent),radial-gradient(ellipse 88% 65% at 105% 67%,#35207378,transparent),linear-gradient(155deg,#03091b,#0b1c40 52%,#040b1d)!important}\n.evn-panel.evn-solo>.evn-canvas,.evn-panel.evn-solo>.evn-archive{visibility:hidden;pointer-events:none}\n.evn-panel.evn-solo>.evn-hero,.evn-panel.evn-solo .evn-hero .evn-sky{position:absolute;inset:0;display:block;height:100%;width:100%}\n.evn-panel.evn-solo :is(.evn-head,.evn-tag,.evn-scale,.evn-menu,.evn-jobs:disabled){display:none!important}\n.evn-panel.evn-solo .evn-jobs:not(:disabled){top:24px;right:12px;left:auto}\n.evn-solo .evn-scope>path:first-of-type{d:path('M-135 0H-65')}\n.evn-solo .evn-hero .evn-scope,.evn-solo .evn-hero .evn-eye{top:50%;height:min(62cqw,45cqh,260px);max-height:none}\n.evn-solo .evn-hero .evn-eye{height:min(44.33cqw,32.175cqh,185.9px)}\n.evn-solo .evn-scope g:first-child circle{animation-duration:28s}\n.evn-solo .evn-eye :is([id$='-iris-outer'],[id$='-iris-blue'],[id$='-pupil'],[id$='-highlight']){--look:13px;animation:evn-look 10.8s ease-in-out infinite}\n.evn-solo .evn-eye [id$='-highlight']{--look:6.5px}\n@keyframes evn-look{0%,22%,28%,73%,78%,100%{transform:translate(0,0)}4%,16%{transform:translate(calc(-1 * var(--look)),-2px)}32%,46%{transform:translate(var(--look),-2px)}49%,58%{transform:translate(var(--look),2px)}64%,69%{transform:translate(0,5px)}82%,91%{transform:translate(calc(-.65 * var(--look)),3px)}}\n.evn-solo.evn-paused .evn-eye *{animation-play-state:paused!important}\n@media(prefers-reduced-motion:reduce){.evn-solo .evn-eye *{animation:none!important}.evn-standby .evn-greeting{transition:none}}\n\n.evt-bar,.evt-strip,.evt-group,.evt-tab,.evt-bar button,.evt-colors{display:flex;align-items:center;box-sizing:border-box;white-space:nowrap}\n.evt-bar{min-width:0;flex:1;height:54px;padding:0 6px 0 12px;gap:8px;color:#c4c5d3;background:#14141d;box-shadow:inset 0 -1px #31313d;font:14px/1.3 -apple-system,BlinkMacSystemFont,\"PingFang SC\",sans-serif;user-select:none;-webkit-app-region:no-drag}\n.evt-bar button{margin:0;border:0;padding:0;background:none;justify-content:center;color:inherit;font:inherit;cursor:pointer;border-radius:6px;flex:none;gap:7px}\n.evt-bar button:hover{background:#ffffff12;color:white}\n.evt-bar button:focus-visible{outline:2px solid #fff;outline-offset:-2px;box-shadow:0 0 0 1px #18181f}\n.evt-strip{height:100%;min-width:0;gap:16px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}\n.evt-strip::-webkit-scrollbar{display:none}\n.evt-group{height:100%;padding-top:5px;flex:none;border-bottom:2.5px solid var(--evt-color)}\n.evt-bar .evt-label{background:var(--evt-color);color:#15151f;font-weight:650;font-size:13px;height:27px;max-width:170px;padding:0 11px;gap:8px}\n.evt-bar .evt-label:hover{background:var(--evt-color);filter:brightness(1.08);color:#09090f}\n.evt-chevron{width:5px;height:5px;border:solid currentColor;border-width:0 1.7px 1.7px 0;transform:translateY(-1px) rotate(45deg);flex:none}\n.evt-label[aria-expanded=false] .evt-chevron{transform:rotate(-45deg)}\n.evt-label[aria-current=true]{box-shadow:0 0 0 2px #fff inset}\n.evt-text{overflow:hidden;text-overflow:ellipsis;min-width:0}\n.evt-tab{flex:none;height:100%;padding:0 4px 4px 9px;border-radius:10px 10px 0 0;position:relative;gap:10px}\n.evt-label+.evt-tab{margin-left:5px}\n.evt-tab+.evt-tab:before{content:\"\";position:absolute;left:0;height:20px;border-left:1px solid #40404b}\n.evt-tab:hover{background:#ffffff08}\n.evt-tab.evt-active{background:color-mix(in srgb,var(--evt-color) 12%,transparent)}\n.evt-bar .evt-open{height:100%;max-width:200px}\n.evt-bar .evt-open:hover{background:none}\n.evt-active .evt-open{color:var(--evt-color);font-weight:600}\n.evt-bar .evt-close,.evt-bar .evt-plus,.evt-bar .evt-all{color:#b5b6c5}\n.evt-bar .evt-close{font:19px/1 Arial;width:24px;height:24px}\n.evt-bar .evt-plus{font:27px/1 Arial;width:32px;height:32px}\n.evt-bar .evt-all{font-size:13px;padding:0 8px;gap:8px;height:32px}\n.evt-status{display:inline-grid;place-items:center;width:12px;height:12px;flex:none;box-sizing:border-box;line-height:1}\n.evt-waiting{border-radius:50%;background:#ffcf83;color:#282017;font:bold 11px/12px Arial}\n.evt-picker .evt-running{background:#86d2ff;border-radius:50%;width:8px;height:8px;margin-inline:2px}\n.evt-done{color:#75e1c2;font:bold 14px/12px Arial}\n.evt-idle{border:1px solid #aaaabc;border-radius:50%;width:10px;height:10px}\n.evt-menu{position:fixed;inset:auto;z-index:9999;margin:0;padding:6px;max-height:calc(100dvh - 24px);overflow:auto;border-radius:12px;border:1px solid #414151;background:#20202b;color:#ececf4;box-shadow:0 10px 32px #0007;font:14px/1.4 -apple-system,BlinkMacSystemFont,\"PingFang SC\",sans-serif}\n.evt-colors{padding:6px 5px 10px;gap:8px;border-bottom:1px solid #393945;margin-bottom:4px}\n.evt-bar .evt-swatch{width:22px;height:22px;border-radius:50%;color:#11111a;font-weight:bold}\n.evt-bar .evt-swatch:hover{filter:brightness(1.15);color:black}\n.evt-bar .evt-action{padding:7px 10px;justify-content:flex-start;width:100%}\n.evt-bar .evt-action:disabled{opacity:.4;cursor:default;background:none}\n.evt-bar .evt-action:last-child{color:#ffaaaa}\n.evt-bar .evt-strip{gap:10px}\n.evt-strip>.evt-group+.evt-group{border-left:1px solid #ffffff17;padding-left:10px}\nhtml.eva-fusion .evt-bar .evt-label,.evt-bar .evt-strip .evt-label{background:color-mix(in srgb,var(--evt-color) 9%,transparent)!important;color:var(--evt-color)!important;gap:6px;position:relative}\n.evt-label:before{content:'';width:6px;height:6px;border-radius:100%;background:currentColor;flex:none}\n.evt-bar .evt-all{margin-left:auto}\n.evt-bar .evt-all[aria-expanded=true]{background:#d4ef5512;color:#dcf944!important}\n.evt-bar .evt-group .evt-active .evt-open{color:#dcf944}\nhtml.eva-fusion .evt-strip .evt-tab.evt-active:after{display:none}\n.evt-strip .evt-open{position:relative;min-width:0}\n.evt-active>.evt-open:after,.evt-tab[data-state=running]>.evt-open:after,.evt-tab[data-state=waiting]>.evt-open:after,.evt-label[data-state]:after{\n  content:'';position:absolute;left:0;right:0;bottom:4px;height:2px;pointer-events:none;\n  mask-image:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent);\n  background:linear-gradient(90deg,transparent,#dafa56ad,transparent)\n}\n.evt-strip .evt-label[data-state]:after{bottom:-5px}\n.evt-tab[data-state=running]>.evt-open:after,.evt-label[data-state=running]:after{\n  background:linear-gradient(90deg,#daf54536 23%,#daf5455c 36%,#daf545e8 49%,#b8ed8e 52%,#76c9ef 56%,#bbeb82a8 60%,#daf54536 74%) 50% 0/200% 100% no-repeat;\n  animation:evt-flow 3.84s ease-in-out infinite\n}\n@keyframes evt-flow{0%,100%{background-position:62% 0}50%{background-position:38% 0}}\n.evt-tab[data-state=waiting]>.evt-open:after,.evt-label[data-state=waiting]:after{background:#ffbf73;animation:evt-attention 3s ease-in-out infinite alternate}\n@keyframes evt-attention{from{opacity:.6}to{opacity:1}}\n@media(prefers-reduced-motion:reduce){.evt-strip .evt-tab[data-state]>.evt-open:after,.evt-strip .evt-label[data-state]:after{animation:none}}\n.evt-picker{position:fixed;inset:auto;z-index:10000;margin:0;box-sizing:border-box;width:min(370px,calc(100vw - 8px));overflow:auto;flex-direction:column;padding:12px;border:1px solid #ffffff20;border-radius:14px;color:#dedee2;background:linear-gradient(125deg,#1b1b1e,#121214 56%);box-shadow:0 18px 60px #000b;font:13px/1.4 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}\n.evt-picker:popover-open{display:flex}\nhtml[data-eva-palette=blue] .evt-picker{background:linear-gradient(125deg,#182535,#0c1522 65%);border-color:#82c5ff42}\n.evt-picker input{border:1px solid #ffffff16;background:#09090b88;border-radius:8px;color:inherit;font:inherit;padding:7px 10px;min-width:0;outline:none}\n.evt-picker input:focus{border-color:#ccdf7355}\n.evt-filters,.evt-summary{display:flex;align-items:center;justify-content:space-between}\n.evt-filters{border-bottom:1px solid #ffffff12;margin:5px 0;flex-wrap:wrap}\n.evt-bar .evt-filter{padding:9px 3px;gap:4px;color:#a6a6ae;font-size:12px;position:relative}\n.evt-filter small{color:#8dd4f8;font:11px Menlo,monospace}\n.evt-filter[data-scope=waiting] small{color:#f6bd75}\n.evt-bar .evt-filter[aria-pressed=true]{color:#daf454;font-weight:600}\n.evt-filter[aria-pressed=true]:after{content:'';position:absolute;left:10%;right:10%;height:2px;bottom:-1px;background:currentColor}\n.evt-list{min-height:50px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffffff25 transparent}\n.evt-picker .evt-list button{width:100%;justify-content:flex-start;padding:7px 9px;gap:9px}\n.evt-list .evt-heading{font-weight:600}\n.evt-heading svg{flex:none}\n.evt-heading[aria-expanded=false] .evt-chevron{transform:rotate(-45deg)}\n.evt-list small{font-size:11px;line-height:1.2;font-weight:400;color:#9999a1;margin-left:auto}\n.evt-picker .evt-list :is(.evt-result,.evt-create){padding-left:37px;position:relative;font-size:12px;color:#c9c9d0}\n.evt-list .evt-result:before{content:'';position:absolute;left:23px;top:0;bottom:0;width:1px;background:#ffffff12}\n.evt-picker .evt-list .evt-result[aria-current=true]{color:#daf454;background:#daf4540c}\n.evt-summary,.evt-empty{color:#92929c;font-size:11px;padding:9px 7px 0;margin-top:6px;border-top:1px solid #ffffff12}\n.evt-empty{text-align:center;border:0}\n\n.evf-recent,dialog.evf-dialog {\n  --evf-fg:#e7e9ef; --evf-dim:#a4a7b6; --evf-lime:#dcf944; --evf-line:#ffffff20;\n  box-sizing:border-box; color:var(--evf-fg); font:14px/1.4 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;\n  display:flex; flex-direction:column; min-width:0;\n}\n:is(.evf-recent,.evf-dialog) button {\n  display:flex; align-items:center; gap:9px; min-width:0; font:inherit; text-align:left; color:inherit;\n  cursor:pointer; background:transparent; border:none; box-shadow:none; padding:0; margin:0; border-radius:0; box-sizing:border-box;\n}\n:is(.evf-recent,.evf-dialog) button:focus-visible {outline:1px solid var(--evf-lime); outline-offset:-2px}\n:is(.evf-recent,.evf-dialog) .evf-icon {width:15px; height:15px; flex:none; display:block}\n.evf-waiting {color:#ffc36f}\n.evf-icon.evf-running,.evf-meta.evf-running {color:#92bafa}\n.evf-icon.evf-running {stroke-width:3.5}\n.evf-icon.evf-done {color:#6dddc3; stroke-width:2.6}\n.evf-icon.evf-idle {color:#b9bdcc}\n.evf-recent {flex:0 1 auto; min-height:42px; max-height:57vh; padding:4px 12px 0}\n.evf-recent .evf-trigger {margin:0 4px 9px; padding:0 10px; flex:none; height:37px; border-radius:8px; border:1px solid var(--evf-line); color:var(--evf-dim); font-size:13px}\n.evf-trigger .evf-search,.evf-bar .evf-search {width:18px; height:18px}\n.evf-trigger span,.evf-heading span,.evf-scopes span,.evf-foot span:last-child {margin-left:auto}\n.evf-groups,.evf-results,.evf-rows {overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#ffffff30 transparent}\n.evf-rows {max-height:190px; overscroll-behavior:auto}\n.evf-group {margin:0; padding:0}\n.evf-recent .evf-heading {width:100%; height:39px; padding:0 5px 0 10px; gap:6px; font-size:13px; font-weight:600; color:var(--evf-dim)}\n.evf-heading::before {content:'//'; color:var(--evf-lime); font:bold 15px monospace; letter-spacing:-2px}\n.evf-heading span {font-weight:400}\n.evf-heading .evf-down {width:13px}\n.evf-heading[aria-expanded=false] .evf-down {transform:rotate(-90deg)}\n.evf-recent .evf-row {width:100%; height:35px; padding:0 14px 0 9px; margin-bottom:3px; border-radius:7px; position:relative}\n.evf-row span,.evf-row small,.evf-option strong,.evf-option small {display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}\n.evf-row small,.evf-option small {color:var(--evf-dim); font-weight:400; font-size:12px}\n.evf-row small {margin-left:auto; max-width:42%; flex-shrink:0}\n.evf-recent .evf-heading:hover,.evf-dialog button:hover {color:white}\n.evf-recent :is(.evf-trigger,.evf-row):hover,.evf-dialog .evf-option:hover {background:#ffffff0c}\n.evf-recent .evf-row[aria-current] {color:var(--evf-lime); font-weight:600; background:#dcf94423}\n.evf-row[aria-current]::before {content:''; position:absolute; left:1px; height:23px; width:3px; background:var(--evf-lime); border-radius:3px}\ndialog.evf-dialog:not([open]) {display:none}\ndialog.evf-dialog {\n  position:fixed; inset:0; margin:auto; transform:translateY(-3vh); width:min(730px,94vw); height:545px;\n  max-height:88dvh; padding:0; overflow:hidden; background:#191b24; border:1px solid #515563;\n  border-radius:18px; box-shadow:0 20px 75px #0005; color-scheme:dark;\n}\n.evf-dialog::backdrop {background:#06071499; backdrop-filter:blur(3px); -webkit-backdrop-filter:blur(3px)}\n.evf-bar,.evf-scopes,.evf-foot {display:flex; align-items:center; gap:16px; padding:0 28px; flex:none; color:var(--evf-dim)}\n.evf-bar {height:min(72px,14dvh); border-bottom:1px solid var(--evf-line)}\n.evf-bar .evf-icon,.evf-dialog mark,.evf-option .evf-enter {color:var(--evf-lime); background:none}\n.evf-dialog .evf-bar input {font:inherit; font-size:20px; background:none; outline:none; padding:0; flex:1; min-width:0; border:none; color:var(--evf-fg); caret-color:var(--evf-lime); box-shadow:none}\n.evf-bar button {padding:6px}\n.evf-scopes {height:min(50px,12dvh); gap:clamp(14px,4vw,46px);white-space:nowrap;overflow-x:auto}\n.evf-dialog .evf-scopes button{flex:none}\n.evf-scopes button {height:100%; border-bottom:2px solid transparent}\n.evf-scopes button:disabled {opacity:.5; cursor:default}\n.evf-scopes button[aria-pressed=true] {color:var(--evf-lime); border-color:currentColor; font-weight:600}\n.evf-scopes span {font-size:13px}\n.evf-results {flex:1; margin:12px 0 10px; padding:0 13px}\n.evf-dialog .evf-option {width:100%; height:65px; gap:20px; padding:0 18px; border-radius:9px}\n.evf-option + .evf-option {margin-top:5px}\n.evf-option span:first-of-type {min-width:0; flex:1}\n.evf-option strong {font-size:16px; font-weight:550}\n.evf-option small {font-size:13px; margin-top:3px}\n.evf-option .evf-meta {white-space:nowrap; font-size:13px}\n.evf-meta:is(.evf-done,.evf-idle) {color:var(--evf-dim)}\n.evf-dialog .evf-option[aria-selected=true] {background:#dcf9441e}\n.evf-option[aria-selected=false] .evf-enter {visibility:hidden}\n.evf-empty {padding:30px 0; text-align:center; color:var(--evf-dim)}\n.evf-foot {height:min(54px,10dvh); border-top:1px solid var(--evf-line); gap:12px; font-size:13px}\n.evf-foot .evf-enter {margin-left:20px}\n@media(max-width:540px) {\n  .evf-bar,.evf-scopes,.evf-foot {padding:0 14px; gap:10px; font-size:13px}\n  .evf-dialog .evf-option {gap:9px; padding:0 8px}\n  .evf-option strong {font-size:14px}\n  .evf-option .evf-enter,.evf-foot span:last-child {display:none}\n}\n\n.evw-top{display:flex;min-width:0;flex:none;background:#14141d;padding-inline-start:var(--dsh-frame-leading-clearance,0px);pointer-events:auto}\n.evw-top:empty{display:none}\n/* Keep related quota values on one line, with room to wrap on narrow rails. */\n.fz3-bill-seat[data-fz3-bill-seat]{padding:2px 4px 1px}\n.fz3-bill-seat .fz3-bill:has(.eva-quota){padding:5px 9px;border-radius:7px}\n.fz3-bill-seat .eva-quota{display:flex;align-items:baseline;flex-wrap:wrap;justify-content:space-between;gap:3px 6px;font:500 10px/14px -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;font-variant-numeric:tabular-nums}\n.fz3-bill-seat .eva-quota .eq-head{font-size:10px;line-height:14px;margin:0;gap:5px;align-items:baseline}\n.fz3-bill-seat .eva-quota i{font:italic 700 11px/14px -apple-system,sans-serif}\n.fz3-bill-seat .eva-quota small{font:400 9px/14px var(--fz3-display);letter-spacing:.04em}\n.fz3-bill-seat .eva-quota small:after{display:none}\n.fz3-bill-seat .eva-quota .eq-plan{border:0;padding:0;gap:4px;align-items:baseline;letter-spacing:-.18px}\n.fz3-bill-seat .eva-quota .eq-line :is(strong,b,code){font:600 10px/14px -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}\n.fz3-bill-seat .eva-quota b{font-weight:750;font-size:11px}\n.fz3-bill-seat .eva-quota .eq-window{margin:0;flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:3px 6px}\n.fz3-bill-seat .eq-window .eq-line{gap:6px;align-items:baseline}\n.fz3-bill-seat .eq-window code:empty{display:none}\n.fz3-bill-seat .eva-quota .eq-bar{order:3;flex:1 0 100%;height:3px;margin:0}\n.evw-side{min-width:0;flex:none;pointer-events:auto;padding:5px 0 6px}\n.evw-side .evf-recent{max-height:clamp(90px,calc(100cqh - 198px),min(46dvh,248px));padding-inline:8px}\n.evw-side .evf-heading{height:30px}\n.evw-side .evf-row{height:30px;margin-bottom:1px}\n.evw-side .evf-recent[data-sized]{max-height:none}\n.evw-side .evf-rows{max-height:none;overflow:visible}\n.evw-side .evf-recent[data-sized] .evf-groups{flex:1}\n.evw-side .evf-split{display:grid;place-items:center;position:relative;flex:none;height:14px;cursor:row-resize;touch-action:none;user-select:none;-webkit-app-region:no-drag;outline:none}\n.evf-split:before,.evf-split:after{content:'';grid-area:1/1;border-radius:4px}\n.evf-split:before{width:100%;height:1px;background:#ffffff26}\n.evf-split:after{width:36px;height:4px;background:#858996}\n.evf-split:is(:hover,:focus-visible,[data-moving]):before{background:#dcf94480}\n.evf-split:is(:hover,:focus-visible,[data-moving]):after{background:#dcf944}\n.evw-side .evf-groups{min-height:0;overflow-y:auto;overscroll-behavior-y:contain;scrollbar-width:thin;scrollbar-color:transparent transparent}\n.evw-side:hover .evf-groups{scrollbar-color:#ffffff42 transparent}\n.evw-top .evt-label{cursor:grab}\n.evt-group[data-drop=before]{box-shadow:-3px 0 #ddfa55}\n.evt-group[data-drop=after]{box-shadow:3px 0 #ddfa55}\ndialog.evf-dialog{pointer-events:auto}\n[data-sidebar-scrollport]:has(>.evw-side){display:flex;flex-direction:column}\n[data-sidebar-scrollport]:has(>.evw-side)>div:not(.evw-side){container-type:size;overflow:hidden;flex:1 0 88px;min-height:0}\n[data-sidebar-scrollport]:has(>.evw-side)>nav{order:3;position:static;display:flex;flex-flow:row nowrap;flex:none;gap:0;margin:0;padding:4px 0;background:#16171efc;border-top:1px solid #ffffff15;overflow-x:auto;scrollbar-width:thin}\n[data-sidebar-scrollport]:has(>.evw-side)>nav>div{border-inline:0}\n[data-sidebar-scrollport]:has(>.evw-side)>nav>*{flex:1 0 45px;min-width:0}\n[data-sidebar-scrollport]:has(>.evw-side)>nav button[aria-label]:has(svg):not(:only-child):first-child,\n[data-sidebar-scrollport]:has(>.evw-side)>nav button[aria-haspopup=menu],\n[data-sidebar-scrollport]:has(>.evw-side)>nav button[aria-describedby]{display:flex;flex-direction:column;justify-content:center;gap:3px;height:44px;min-width:0;padding:2px;width:100%;font-size:11px}\n[data-sidebar-scrollport]:has(>.evw-side)>nav button>span:nth-child(2){font-size:10px;line-height:14px;flex:none;min-width:0;max-width:100%;letter-spacing:-.3px}\n[data-sidebar-scrollport]:has(>.evw-side)>nav button[aria-label=\"自动化任务\"]>span:nth-child(2){font-size:9px;letter-spacing:-.5px}\n@media(max-width:700px){.evw-top .evt-bar{height:42px;padding-left:5px;gap:2px}.evw-top .evt-open{max-width:115px}.evw-top .evt-label{max-width:110px}.evw-top .evt-all{padding:0 3px}}\n\n/* One viewport surface. The body-level star canvas sits between it and the UI. */\nhtml.eva-fusion:not([data-fz3-theme='light']) {\n  --evf-space: radial-gradient(ellipse 36% 73% at 87% 29%,#163875c4,transparent 93%),radial-gradient(ellipse 36% 61% at 100% 85%,#302159ab,transparent 92%),radial-gradient(ellipse max(340px,27vw) 92% at 0 33%,#1a2948,transparent),linear-gradient(119deg,#0b1121,#070d19 42%,#080e1d 69%,#0a142b);\n  background:var(--evf-space) fixed!important;\n  color-scheme:dark;\n}\nhtml.eva-fusion:not([data-fz3-theme='light']):not(:has([data-sidebar-right-session][data-sidebar-right-open]:not([hidden]))) {\n  --evf-space:radial-gradient(ellipse 43% 59% at 98% 50%,#1c366989,transparent),radial-gradient(ellipse max(340px,27vw) 92% at 0 33%,#162640,transparent),linear-gradient(120deg,#0a1221,#070d19 51%,#091327);\n}\nhtml.eva-fusion:not([data-fz3-theme='light']) {\n  & body,& body > :is(#root,#app),& [class*='_frame']:has(> [class*='_centerCol']),& [class*='_centerCol'],& [data-rightbar-col],& [class*='_centerCol'] [class*='_root'][data-phase],& [data-shell-bottom],& .kiGsTW_root {\n    background:transparent!important;\n  }\n  & body::before,& body::after{display:none!important}\n  & [class*='_centerCol']{border-left-color:transparent!important}\n  & [class*='_frame']:not([data-sidebar-drawer]) > [class*='_sidebarCol'],\n  & [class*='_frame']:not([data-sidebar-drawer]) > [class*='_sidebarCol'] > [class*='_root'] {\n    border-right-color:transparent!important;background:transparent!important;\n  }\n  & [data-sidebar-drawer] > [class*='_sidebarCol']{background:#101b30!important}\n  & header:has(> [data-conversation-header-leading]),& .kiGsTW_header{\n    background:transparent!important;border-bottom-color:transparent!important;box-shadow:none!important;\n    --dsw-alias-label-secondary:#aec1df;--dsw-alias-label-caption:#90a7ca;\n  }\n  & [data-conversation-tabs] [aria-selected='true']{color:#dcf661!important}\n  & [data-conversation-tabs] [aria-selected='true']::after{background:#d8f64d!important;border-radius:3px}\n  & [data-conversation-region='chat'] [class*='_runningDivider']{background:transparent!important}\n  /* Preserve drag targets and native feedback. Fullscreen and floating panes must remain opaque. */\n  & [data-sidebar-right-panel='push'] [data-dockkit-host='dock'] > section,\n  & [data-sidebar-right-panel='push'] [data-dockkit-empty]{background:transparent!important;border-left-color:transparent!important}\n  & [data-sidebar-right-panel='fullscreen'] :is([data-dockkit-host='dock'] > section,[data-dockkit-empty]){background:var(--evf-space)!important}\n  & [data-sidebar-right-panel='push'] [data-dockkit-host='dock'][data-dockkit-column='0'] > section:has([data-dockkit-tab]:focus-visible){border-left-color:#74dfff38!important}\n  & [data-sidebar-right-panel] [data-dockkit-strip]{color:#9cb5d8;--dsw-alias-label-secondary:#acbfdb;--dsw-alias-label-caption:#91abce}\n  & [data-sidebar-right-panel] [data-dockkit-tab][aria-selected='true']{background:linear-gradient(100deg,#7db8ff12,transparent)!important;color:#deebff!important}\n  & [data-sidebar-right-panel] [data-dockkit-divider]::after{--dsw-alias-label-caption:#77ddff}\n  & [data-sidebar-surface='tasks'],& [data-sidebar-surface='tasks'] > [class*='_subagentHeader']{\n    background:transparent!important;border-color:transparent!important;box-shadow:none!important;\n  }\n  & [data-sidebar-surface='tasks'] > [class*='_subagentHeader']{color:#b5c9ea;--dsw-alias-label-secondary:#b2c7e3;--dsw-alias-label-caption:#99b4d6}\n  & [data-sidebar-surface='tasks'] .evn-panel{background:radial-gradient(ellipse 49% 29% at 50% 19%,#397cff5e,transparent)!important}\n  & [data-sidebar-surface='tasks'] :is(.evn-standby,.evn-panel.evn-solo){background:radial-gradient(ellipse 49% 39% at 50% 50%,#306cea70,transparent)!important}\n  /* Hide the scrolling transcript behind the sticky composer without a hard cutoff. */\n  & [class*='_centerCol'] [data-composer-seat][data-conversation-region='composer']{background:transparent!important}\n  & [class*='_centerCol'] [data-phase='active'] [data-composer-seat]::before,\n  & [class*='_centerCol'] [data-content-phase='active'] [data-composer-seat]::before{\n    content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;\n    background:linear-gradient(180deg,transparent,#091324fa 36px,#0a1528fa);\n    mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent);\n  }\n  & [data-goal-bar] [class$='_bar']{box-shadow:none!important;color:#c8d6ea;border-radius:10px!important}\n  & [data-goal-bar] [class$='_bar']::before{background:linear-gradient(105deg,#263c5b91,#1c304952)!important}\n  & [data-composer-card]{\n    --dsw-alias-label-secondary:#b7c9e5;--dsw-alias-label-caption:#9bb1d2;--dsw-alias-label-tertiary:#91a7c5;\n    background:radial-gradient(ellipse at 95% 125%,#234a774f,transparent 62%),linear-gradient(130deg,#192a45f5,#102039eb)!important;\n    border-color:transparent!important;border-radius:21px!important;color:#e6f0ff;\n    box-shadow:inset 0 0 0 1px #8dc5ff20,inset 0 1px 0 #8adeff25,0 6px 24px #0002!important;\n    transition:box-shadow .2s ease;\n  }\n  & [data-composer-card]:focus-within{border-color:transparent!important;box-shadow:inset 0 0 0 1px #7bdcff66,0 0 22px #508dff1a!important}\n  & [data-composer-card] :is([data-composer-placeholder],[class$='_placeholder']),& [data-composer-card] textarea::placeholder{color:#9eb2ce!important}\n  & [data-composer-card] button[class*='_primary']:enabled{background:#d9f739!important;color:#101925!important;box-shadow:0 0 15px #d9f73914}\n  & [data-composer-card] button[class*='_primary']:enabled:hover{background:#e6ff65!important}\n  & [data-composer-card] button[class*='_primary']:enabled svg{color:#101925!important}\n  & [data-composer-card] button[class*='_add']{background:#a8ceff10!important;color:#d6e3f7!important}\n  & [data-composer-card] button[class*='_add']:hover{background:#a8ceff22!important}\n  & *::-webkit-scrollbar-thumb{background:#81aed636!important;background-clip:padding-box!important}\n  & *::-webkit-scrollbar-thumb:hover{background:#7ad9ff8a!important;background-clip:padding-box!important}\n}\n\n[data-chat-flow-kind=\"assistant-step\"]:not([data-chat-group-part=\"reasoning\"],[data-evr-continuation]):has(> [data-slot=\"conversation.chat.node\"] [class*=\"_markdown\"])::before {\n  content:var(--fw-name,\"Fairy\"); display:block; width:fit-content; padding-inline-start:31px; margin-block:5px 8px;\n  font:italic 19px/25px var(--fz3-display,sans-serif); color:#bdeaff; user-select:none; pointer-events:none;\n  background:radial-gradient(circle at 15px 15px,#fff 1.5px,transparent 2px),radial-gradient(circle at 11px 50%,#273679 2.5px,#4c9cff 3px 4px,#e1eeff 4.5px 6px,#3047cf 6.5px 8px,#bdedff 8.5px 9px,transparent 10px);\n}\n[data-step-process][data-chat-group-key] {padding-inline-start:15px;box-shadow:inset 1px 0 #69bcf136}\n[data-step-process] button[data-process-activity] {color:#b8cbe5}\n[data-step-process-content]>[data-chat-flow-kind=\"tool-call\"]:not([hidden]) {box-shadow:inset 1px 0 #75c8ff24;padding-inline-start:11px}\n[data-chat-flow-kind=\"tool-call\"]>.evr-toggle {\n  display:flex;align-items:center;gap:9px;background:none;border:none;color:#cadcf4;\n  font-family:inherit;font-size:var(--dsh-content-font-size,14px);font-weight:550;line-height:1.6;cursor:pointer;min-height:26px;padding:1px 4px 1px 0;white-space:pre;\n}\n.evr-toggle::before {content:\"\";width:6px;height:6px;border-radius:50%;background:#77e1ce;box-shadow:0 0 8px #63e3dc85}\n.evr-toggle::after {content:\"\";width:5px;height:5px;border:solid #95afcd;border-width:0 1px 1px 0;transform:rotate(-45deg)}\n.evr-toggle[aria-expanded=\"true\"]::after {transform:rotate(45deg)}\n.evr-toggle:hover {color:#87dcff}\n.evr-toggle:focus-visible {outline:2px solid #80d7ff;outline-offset:2px}\n[data-evr-folded][hidden=\"until-found\"] {display:block!important;content-visibility:hidden!important;block-size:0!important;overflow:hidden!important;padding:0!important;margin:0!important}\n[data-chat-flow-kind=\"tool-call\"]:has(> [data-evr-folded]):not(:has(> .evr-toggle)) {margin-block:0!important;padding-block:0!important;min-height:0!important}\n\nhtml.eva-fusion .fz3-atmos-frame{display:none!important}\nhtml.eva-fusion .evf-stars{position:fixed;top:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1s;mask-image:linear-gradient(90deg,transparent,#000 30%)}\nhtml.eva-fusion.evf-working .evf-stars{opacity:1;transition-duration:.55s}\nhtml.eva-fusion.evf-working :is(.evn-panel,.evn-standby)>.evn-stream{opacity:.32!important}\nhtml.eva-fusion .evw-top,html.eva-fusion .evt-bar{background:transparent!important;box-shadow:none!important}\nhtml.eva-fusion .evt-bar{height:49px;font-size:13px;color:#a6bbd7;gap:5px}\nhtml.eva-fusion .evt-group{border-bottom:none;padding:0}\nhtml.eva-fusion .evt-tab{padding-bottom:0;gap:5px;border-radius:8px}\nhtml.eva-fusion .evt-tab:before{display:none}\nhtml.eva-fusion .evt-tab.evt-active,html.eva-fusion .evt-label{background:none!important;color:var(--evt-color)!important}\nhtml.eva-fusion .evt-label{padding-inline:7px}\nhtml.eva-fusion .evt-label:hover{background:#93c6ff14!important}\nhtml.eva-fusion .evt-tab.evt-active:after{content:'';position:absolute;bottom:5px;left:20%;right:20%;height:2px;border-radius:50%;background:var(--evt-color);box-shadow:0 0 9px color-mix(in srgb,var(--evt-color) 45%,transparent);pointer-events:none}\nhtml.eva-fusion .evt-running{border-color:#325679;border-top-color:#81ecff;border-right-color:#81ecff}\n.evf-live{display:flex;align-items:center;align-self:center;flex:none;margin:0 14px 0 3px;padding:6px 12px;background:#71cff50d;color:#88ddff;font:12px/1.2 -apple-system,'PingFang SC',sans-serif;border-radius:16px;white-space:nowrap;pointer-events:none}\n.evf-live:before{content:'';width:6px;height:6px;background:currentColor;box-shadow:0 0 8px currentColor;border-radius:50%;margin-right:8px}\nhtml.eva-fusion .evf-recent{--evf-dim:#95abcb;--evf-fg:#d4e1f4;font-size:13px}\nhtml.eva-fusion .evf-trigger{border-color:transparent;margin-bottom:6px}\nhtml.eva-fusion .evf-heading:before,html.eva-fusion .fz3-sb-text b:before{color:#80d6ff!important}\nhtml.eva-fusion .fz3-sb-text i{color:#9fb5cf!important}\nhtml.eva-fusion .evf-recent .evf-row[aria-current]{background:linear-gradient(95deg,#b5ee361c,transparent)}\nhtml.eva-fusion .evf-row small{font-size:11px}\nhtml.eva-fusion .evf-split:not(:hover,:focus-visible,[data-moving]):before{background:none}\nhtml.eva-fusion .evf-split:not(:hover,:focus-visible,[data-moving]):after{height:3px;background:#8fc9f72e}\nhtml.eva-fusion [data-sidebar-scrollport]:has(>.evw-side)>nav{background:none!important;border:none!important;color:#a4bad6}\nhtml.eva-fusion .fz3-bill-seat .fz3-bill:has(.eva-quota){background:none!important;border-color:transparent!important;box-shadow:none!important}\nhtml.eva-fusion .fz3-bill-seat .eva-quota{color:#aec0db}\nhtml.eva-fusion .eva-quota .eq-bar{background:#334057}\nhtml.eva-fusion button[class*='_newSession']{background:linear-gradient(100deg,#d9f73916,transparent)!important;box-shadow:none!important;border:0!important;border-radius:9px!important;justify-content:flex-start!important;padding-inline:14px!important;font-weight:600!important}\nhtml.eva-fusion button[class*='_newSession'],html.eva-fusion button[class*='_newSession'] *{color:#def86a!important}\nhtml.eva-fusion button[class*='_newSession']:hover{background-color:#d9f73914!important}\n@media(max-width:700px){html.eva-fusion .evt-bar{height:42px}.evf-live{display:none}html.eva-fusion.evf-working .evf-stars{opacity:.56}}\n@media(prefers-reduced-motion:reduce){html.eva-fusion .evf-stars{transition:none}}\n\n.eva-palette{display:grid;gap:10px;margin-bottom:18px}\n.eva-palette-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px}\n.eva-palette-options button{display:grid;grid-template-columns:1fr auto;gap:5px 8px;text-align:left;cursor:pointer;padding:8px 8px 11px;border-radius:12px;background:#18181b;border:1px solid #ffffff21;color:#eee;font:inherit}\n.eva-palette-options button:hover{border-color:#ffffff66}\n.eva-palette-options button[aria-pressed=true]{border-color:#d4ef55;box-shadow:0 0 0 1px #d4ef5526}\n.eva-palette-options button[aria-pressed=true]:after{content:'✓';color:#d4ef55;grid-area:2/2;padding-right:5px}\n.eva-palette-options strong,.eva-palette-options small{padding-left:5px;font-size:13px}\n.eva-palette-options small{grid-column:1/-1;font-size:11px;color:#b2b6c1}\n.eva-swatch{grid-column:1/-1;display:block;height:64px;border-radius:7px;background:radial-gradient(circle at 80% 45%,#4472b92b,transparent 23%),linear-gradient(100deg,#111113,#070708 60%,#0a0a0c);position:relative}\n[data-skin=blue] .eva-swatch{background:radial-gradient(ellipse at 80% 30%,#1e4889,transparent 50%),linear-gradient(115deg,#162643,#070d19 38%,#282054)}\n.eva-swatch:before{content:'';position:absolute;left:9%;top:22%;width:17%;height:3px;border-radius:2px;background:#d5f34a;box-shadow:0 10px #c9c9d5a1,0 20px #c9c9d55a,0 30px #c9c9d55a}\n.eva-swatch:after{content:'';position:absolute;left:80%;top:45%;transform:translate(-50%,-50%);width:31px;height:31px;border-radius:50%;border:1px dashed #83bcff96;background:radial-gradient(circle,#273679 16%,#4c9cff 17% 27%,#e1eeff 28% 45%,#3047cf 46% 56%,#bdedff 57% 60%,transparent 61%);filter:drop-shadow(0 0 6px #568bff70)}\n/* All black overrides are scoped. Removing this attribute restores the original blue theme. */\nhtml.eva-fusion[data-eva-palette='onyx']:not([data-fz3-theme='light']){\n  --evf-space:radial-gradient(ellipse 22% 48% at 87% 30%,#1735572e,transparent 86%),linear-gradient(108deg,#111113,#080809 34%,#070708 65%,#0a0a0c)!important;\n  --fz3-lime:#d4ef55;\n  & .fz3-atmos{opacity:.1!important}\n  & .evf-stars{filter:saturate(.65) brightness(.85)}\n  & .evf-recent{--evf-fg:#dedee2;--evf-dim:#a5a5ab;--evf-lime:#d4ef55}\n  & .evf-heading:before,& .evf-icon.evf-idle,& .fz3-sb-text i,& .evt-bar,& .evt-bar :is(.evt-all,.evt-close,.evt-plus),& .fz3-bill-seat .eva-quota,& [data-sidebar-scrollport]>nav{color:#a3a4aa!important}\n  & .fz3-sb-text b:before{color:#d4ef55!important}\n  & button[class*='_newSession']{background:linear-gradient(100deg,#d2ee4e0e,transparent)!important}\n  & button[class*='_newSession']:hover{background-color:#ffffff09!important}\n  & .evf-row[aria-current]{background:linear-gradient(95deg,#d7f43614,transparent)!important}\n  & .evt-active:after{box-shadow:0 0 6px #d4ef5533}\n  & .evf-live{background:#ffffff06;color:#8ec9ee}\n  & [data-sidebar-drawer]>[class*='_sidebarCol'],& .evt-menu,& dialog.evf-dialog{background:#151517!important;border-color:#343438!important}\n  & header:has(> [data-conversation-header-leading]),& [data-sidebar-right-panel] [data-dockkit-strip],& [data-sidebar-surface='tasks']>[class*='_subagentHeader']{--dsw-alias-label-secondary:#b4b5bc;--dsw-alias-label-caption:#989ba0;color:#c3c4ca}\n  & [data-sidebar-right-panel] [data-dockkit-tab][aria-selected='true']{background:linear-gradient(100deg,#ffffff0b,transparent)!important;color:#ededee!important}\n  & [data-chat-flow-kind='assistant-step']::before{color:#efefef}\n  & [data-chat-flow-kind='tool-call']>.evr-toggle{color:#dadbdf}\n  & [data-chat-flow-kind='user'] [class*='_bubble'],& [data-chat-flow-kind='user-message'] [class*='_bubble']{background:linear-gradient(112deg,#202023,#19191b)!important;color:#efefee!important}\n  & [class*='_centerCol'] :is([data-phase='active'],[data-content-phase='active']) [data-composer-seat]::before{background:linear-gradient(180deg,transparent,#080809 36px,#080809)!important}\n  & [data-goal-bar] [class$='_bar']{color:#c8c8cb}\n  & [data-goal-bar] [class$='_bar']::before{background:linear-gradient(95deg,#ffffff0a,transparent)!important}\n  & [data-composer-card]{background:linear-gradient(115deg,#1a1a1c,#141416)!important;color:#eaeae9;--dsw-alias-label-secondary:#b5b6bd;--dsw-alias-label-caption:#a3a3ab;--dsw-alias-label-tertiary:#99999e;box-shadow:inset 0 0 0 1px #ffffff12,inset 0 1px 0 #ffffff0c,0 12px 30px #0004!important}\n  & [data-composer-card]:focus-within{box-shadow:inset 0 0 0 1px #ffffff36,0 12px 30px #0004!important}\n  & [data-composer-card] :is([data-composer-placeholder],[class$='_placeholder']),& [data-composer-card] textarea::placeholder{color:#98999e!important}\n  & [data-composer-card] button[class*='_add']{background:#ffffff09!important;color:#cccdd1!important}\n  & [data-sidebar-surface='tasks'] .evn-panel{background:radial-gradient(ellipse 42% 24% at 50% 18%,#397cff20,transparent)!important}\n  & [data-sidebar-surface='tasks'] :is(.evn-standby,.evn-panel.evn-solo){background:radial-gradient(ellipse 50% 37% at 50% 50%,#306cea2e,transparent)!important}\n  & .evn-panel:before,& .evn-canvas:before,& .evn-dust{opacity:.34}\n  & .evn-stream{filter:saturate(.6) brightness(.77)}\n  & .evn-panel .evn-canvas [data-graph-node]{background:linear-gradient(120deg,#161719f9,#101012f7)!important;color:#e3e4e7!important;border-color:#ffffff24!important;box-shadow:inset 0 1px #ffffff04!important}\n  & .evn-panel .evn-canvas [data-graph-node][data-depth='0']{background:linear-gradient(112deg,#151c22fa,#101113fa)!important;border-color:#82cef65e!important;box-shadow:0 0 18px #419bee0b!important}\n  & .evn-panel .evn-canvas [data-graph-node]:has([data-card-bar=done]){background:#101514!important;border-color:#8fd2c345!important}\n  & .evn-panel .evn-canvas [data-graph-node]:is(:focus-visible,:hover,[aria-current=true],:has([data-card-bar=error])){border-color:var(--beam)!important}\n  & .evn-panel .evn-canvas [data-card-bar]{background:transparent!important}\n  & .evn-panel .evn-canvas :is([class*='_cardText'],[class*='_kindChip']){color:#b4b5bc!important}\n  & .evn-panel .evn-menu,& .evn-panel.evn-open+section[class*='_jobsDrawer'],& .evn-panel .evn-scale{background:#161619fa!important;border-color:#38383c!important}\n}\n\n.eva-quota{min-width:0;font:600 11px/1.5 var(--fz3-font);color:#b3b6ae;font-variant-numeric:tabular-nums}\n.eva-quota .eq-line{display:flex;align-items:center;justify-content:space-between;gap:3px;flex-wrap:wrap}\n.eva-quota .eq-head{font-size:13px;color:#d8fa00;font-weight:800;margin-bottom:6px}\n.eva-quota i,.eva-quota b,.eva-quota small{font:400 17px var(--fz3-display)}\n.eva-quota i{font-style:italic;letter-spacing:.03em}\n.eva-quota small{font-size:11px;letter-spacing:.12em;color:#a3a69f}\n.eva-quota small:after{content:'';display:inline-block;background:repeating-linear-gradient(90deg,#d8fa00 0 3px,transparent 3px 5px);width:24px;height:9px;transform:skew(-24deg);margin-left:7px}\n.eva-quota .eq-plan{border-bottom:1px solid #333532;padding-bottom:7px}\n.eva-quota strong{font-size:12px;color:#f2f2ee;font-weight:750}\n.eva-quota .eq-plan strong{font-size:13px}\n.eva-quota .eq-window{margin-top:7px}\n.eva-quota b{color:var(--gauge)}\n.eva-quota code{background:none;padding:0;color:#d8d9d5;font:700 11px var(--fz3-mono)}\n.eva-quota .eq-bar{height:6px;margin:5px 1px;background:#373936;transform:skew(-17deg);mask:repeating-linear-gradient(90deg,black 0 4.2%,transparent 4.2% 5%)}\n.eva-quota .eq-bar div{background:var(--gauge);height:100%}\n.fz3-bill-seat .eva-quota .eq-head{flex:1 0 100%;min-width:0;flex-wrap:nowrap}\n.fz3-bill-seat .eva-quota .eq-head strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}\n.eva-quota .eq-head small{flex-shrink:0}\n.eva-quota .eq-cards{width:100%;max-height:min(155px,24vh);overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}\n.eva-quota .eq-card+.eq-card{margin-top:6px;padding-top:6px;border-top:1px solid #8883}\n.fz3-bill-seat .eva-quota .eq-card .eq-window{margin:4px 1px 0}\n\n.fw-profile{display:grid;gap:10px;margin-bottom:20px;font-size:13px}\n.fw-pair,.fw-profile label,.fw-hint{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.fw-pair label{flex:1 1 160px}.fw-pair input{width:100%;min-width:0;padding:8px;border-radius:8px;background:#ffffff0a;color:inherit;border:1px solid #ffffff35}\n.fw-profile input[type=checkbox]{accent-color:#d4ef55}\n.fw-companion-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;padding-top:12px;border-top:1px solid #929db330}\n.fw-companion-controls select{color-scheme:dark;font:inherit;color:inherit;background:#151a23;border:1px solid #929db355;border-radius:7px;padding:5px 8px}\n.fw-hint{font:12px/1.5 var(--fz3-font);margin:6px 0;color:#babec6}\n.fw-profile a,.fw-hint a,.fw-hint button{color:#a7d8ff;text-decoration:underline;cursor:pointer}\n.fw-hint button{font:inherit;background:none;padding:0;border:0}\n.evn-tag::before{content:var(--fw-name,\"Fairy\");text-transform:uppercase}\n.evn-head em,.eva-quota i,.fz3-sb-text b,.evn-tag{display:inline-block;vertical-align:middle;max-width:10ch;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.evn-tag{max-width:90%}\n.fz3-bill-seat:has(> :only-child:empty),.fz3-bill-seat:empty{display:none!important}\n\n.fwt-graph{flex:1 1 0;min-height:0;min-width:0;overflow:hidden}\n.fwt-eye{flex:none;position:relative}\n.fwt-count{position:absolute;z-index:1;right:3%;top:51%;transform:translateY(-50%);color:#80e7ff88;font:bold clamp(12px,4cqw,22px) monospace}\n.fwt-count b{font:clamp(15px,5.6cqw,32px) var(--fz3-display)}\n.fwt-eye.evn-standby{flex:1}\n.fwt-eye.evn-standby>.evn-hero,.fwt-eye.evn-standby .evn-sky{height:100%}\n@container (108px <= height < 350px){.fwt-graph .fwt-eye.evn-standby .evn-companion:not([hidden]){display:block}}\n.fwt-eye.evn-standby :is(.evn-head,.evn-tag),.fwt-eye:not(.evn-standby) .evn-greeting{display:none!important}\nhtml.eva-fusion:not([data-fz3-theme=light]) .fwt-graph.evn-panel{background:radial-gradient(ellipse 49% 29% at 50% 19%,#397cff5e,transparent)!important}\nhtml.eva-fusion[data-eva-palette=onyx]:not([data-fz3-theme=light]) .fwt-graph.evn-panel{background:radial-gradient(ellipse 42% 24% at 50% 18%,#397cff20,transparent)!important}\nhtml.eva-fusion .fwt-body,.eva-fusion [data-sidebar-right-panel=push] [data-dockkit-host=dock] :has(>.fwt-body){background:transparent!important;border-color:transparent!important}\n.fwt-graph .evn-head{display:none}\n.fwt-eye:not(.evn-standby) .evn-hero{height:min(41cqh,72cqw,385px)}\n.fwt-eye:not(.evn-standby) .evn-sky{inset:0;display:block}\n.fwt-eye:not(.evn-standby) .evn-scope{height:69%;max-height:46cqw;top:51%}\n.fwt-eye:not(.evn-standby) .evn-eye{height:49.335%;max-height:32.89cqw;top:51%}\n.fwt-eye:not(.evn-standby) .evn-tag{bottom:1%;font-size:clamp(10px,3.6cqw,15px);letter-spacing:.22em}\n.fwt-graph>.fwt-canvas.evn-canvas{overflow:auto!important;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#466689 transparent}\n.fwt-graph ul,.fwt-graph li{margin:0;padding:0;list-style:none;position:relative}\n.fwt-tree{padding-bottom:25px!important}\n.fwt-graph .fwt-node{display:flex;flex-direction:column;align-items:center;padding-top:clamp(24px,7.4cqh,48px)}\n.fwt-tree ul{width:100%}\n.fwt-node:not([data-state]):before{content:'';position:absolute;top:0;height:clamp(24px,7.4cqh,68px);left:50%;border-left:1px dashed #48769388}\n.fwt-node .fwt-node .fwt-stem{stroke-dasharray:2 3;opacity:.5}\n@media(prefers-reduced-motion:no-preference){.fwt-node[data-state=running]>.fwt-stem .fwt-link{stroke-dasharray:8 3;animation:evn-travel 2.4s linear infinite}}\n.fwt-stem{position:absolute;left:50%;top:0;transform:translateX(-50%);height:clamp(24px,7.4cqh,48px);fill:none;stroke:#81deff;filter:drop-shadow(0 0 3px #46aaff);overflow:visible}\n.fwt-stem circle{fill:#bcffff}\n.fwt-row{box-sizing:border-box;position:relative;display:flex;width:min(81%,310px);border:1px solid;align-items:center;text-align:left;font:12px/1.45 system-ui,sans-serif}\n.fwt-row[data-depth='0']{width:min(94%,470px);border-width:2px;--beam:#68daff!important}\n.fwt-row button,.fwt-group{appearance:none;cursor:pointer;font:inherit;color:inherit}\n.fwt-row button{border:0;background:transparent}\n.fwt-row .fwt-card,.fwt-row.fwt-group{min-width:0;text-align:left;padding:9px 12px;display:grid;gap:5px;flex:1}\n.fwt-card>*,.fwt-group>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.fwt-row ._cardName{font-size:13px}\n.fwt-row[data-depth='0'] ._cardName{font-size:15px}\n.fwt-row [data-card-bar]{display:flex;gap:6px;align-items:center;margin-top:7px}\n.fwt-row [data-card-bar] b{color:#d3ef49}\n.fwt-row [data-card-bar=done]{color:#78d9cb!important}\n.fwt-row.fwt-group{width:clamp(185px,58%,300px);max-width:94%;border-style:dashed;--beam:#70e1d2!important}\n.fwt-group [data-card-bar]{justify-content:space-between;margin-top:4px}\n.fwt-graph .evn-canvas .fwt-group ._kindBadge:before{content:none}\n.fwt-group i{font:italic 14px var(--fz3-display)}\n.fwt-toggle{padding:10px;align-self:stretch}\n.fwt-row:focus-within{outline:1px solid #85dfff}\n@container (width > 440px) and (height > 700px){\n  .fwt-graph .fwt-node{padding-top:min(7.4cqh,68px)}\n  .fwt-stem{height:min(7.4cqh,68px)}\n  .fwt-eye:not(.evn-standby) .evn-tag{font-size:20px;bottom:4%}\n  .fwt-row[data-depth='0']{width:min(89%,506px);border-width:3px;border-radius:15px!important}\n  .fwt-row .fwt-card,.fwt-row.fwt-group{padding:14px 17px;font-size:17px;gap:9px}\n  .fwt-row[data-depth='0'] ._cardName{font-size:22px}\n  .fwt-row ._cardName{font-size:19px}\n  .fwt-row.fwt-group{width:min(57%,324px)}\n  .fwt-group i{font-size:20px}\n}\n@container (height < 350px){.fwt-eye:not(.evn-standby) .evn-hero{height:95px}.fwt-graph .evn-sky{display:block}.fwt-graph .evn-tag{font-size:9px}}\n.fwt-parallel .evn-head{display:flex;padding-right:40px}\n.fwt-parallel .evn-head>div{min-width:0;overflow:hidden;text-overflow:ellipsis}\n.fwt-parallel .evn-head span{flex:none}\n.fwt-parallel .evn-head small{display:none}\n.fwt-parallel .fwt-view{position:absolute;z-index:2;top:6px;right:8px;background:none;border:none;color:#acd6ec;font:21px/28px system-ui;cursor:pointer}\n.fwt-parallel .fwt-eye .evn-hero{height:min(32cqh,68cqw,325px)}\n.fwt-parallel .fwt-eye .evn-hero.evn-folded{height:auto}\n.fwt-parallel .fwt-eye .evn-folded .evn-sky,.fwt-parallel .fwt-eye:has(.evn-folded) .fwt-count{display:none}\n.fwt-parallel .fwt-eye .evn-sky{top:clamp(38px,6cqh,48px)}\n.fwt-parallel .fwt-eye .evn-scope{height:88%;top:46%}\n.fwt-parallel .fwt-eye .evn-eye{height:62.92%;top:46%}\n.fwt-parallel .fwt-eye .evn-tag{bottom:0;font-size:11px}\n.fwt-parallel .fwt-count{top:56%;font-size:13px}.fwt-parallel .fwt-count b{font-size:17px}\n.fwt-parallel .evn-companion{bottom:0;font-size:12px}\n.fwt-grid .fwt-tree{padding:0 6px 8px!important}\n.fwt-grid .fwt-tree>.fwt-node{padding-top:12px}\n.fwt-grid .fwt-stem{height:12px}\n.fwt-grid .fwt-tree>.fwt-node>ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}\n.fwt-grid .fwt-node .fwt-node{padding-top:0;justify-content:flex-end;min-width:0;height:clamp(112px,15cqh,145px)}\n.fwt-grid .fwt-node .fwt-node:only-child,.fwt-grid .fwt-node .fwt-node:last-child:nth-child(odd){grid-column:1/-1}\n.fwt-grid .fwt-node .fwt-node:last-child:nth-child(odd)>.fwt-row{width:46%}\n.fwt-grid .fwt-row{width:92%;height:70%;min-width:0;max-width:none}\n.fwt-grid .fwt-row[data-depth='0']{height:clamp(86px,12cqh,115px);width:75%;border-width:1px}\n.fwt-grid .fwt-row .fwt-card{display:flex;flex-direction:column;align-items:stretch;height:100%;box-sizing:border-box;font:12px/1.4 system-ui;gap:6px;padding:8px;text-align:left}\n.fwt-grid .fwt-card ._cardName{font-size:13px}\n.fwt-grid .fwt-row[data-depth='0'] ._cardName{font-size:15px}\n.fwt-grid .fwt-row [data-card-bar]{margin-top:auto;flex:none}\n.fwt-grid .fwt-row[data-depth='1'] ._kindBadge:before{content:none!important}\n.fwt-grid ._kindBadge i{font:italic 14px var(--fz3-display)}\n.fwt-grid .fwt-branch{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#68daff;pointer-events:none;overflow:visible;filter:drop-shadow(0 0 3px #59b7ff80)}\n.fwt-branch path{vector-effect:non-scaling-stroke}\n.fwt-grid .fwt-node:nth-child(even)>.fwt-branch{transform:scaleX(-1);stroke:#b49aff}\n.fwt-grid .fwt-spine{stroke:#6892b2}\n.fwt-graph .fwt-summary:disabled{cursor:default}\n.fwt-graph .fwt-summary{display:flex;align-items:center;justify-content:center;max-width:100%;flex:none;white-space:nowrap}\n.fwt-graph .fwt-summary:before,.fwt-graph .fwt-summary:after{width:clamp(0px,calc(50cqw - 110px),48px)}\n.fwt-parallel .fwt-view{display:grid;place-items:center;height:32px}\n.fwt-parallel .evn-head em{color:#edf1f7;font-size:23px}\n.fwt-parallel .evn-head span{font-size:13px}\n.fwt-parallel .evn-hero.evn-has-companion:not(.evn-folded) .evn-tag{display:block!important;bottom:0}\n.fwt-parallel .evn-hero.evn-has-companion .evn-companion{bottom:0}\n.fwt-parallel .evn-hero.evn-has-companion .evn-scope{height:88%;top:44%}\n.fwt-parallel .evn-hero.evn-has-companion .evn-eye{height:62.92%;top:44%}\n.fwt-grid .fwt-row[data-depth='1'] [data-card-bar=running] b{color:var(--beam);text-shadow:0 0 6px currentColor}\n.fwt-grid .fwt-row[data-depth='1'] ._kindBadge i{margin-right:4px}\n@container (height < 800px) or (width < 385px){.fwt-parallel .evn-hero.evn-has-companion:not(.evn-folded) .evn-tag{display:none!important}.fwt-parallel .evn-hero.evn-has-companion .evn-companion{bottom:0}}\n@container (height < 350px){.fwt-parallel .fwt-eye .evn-hero:not(.evn-folded){height:110px}.fwt-parallel .evn-head span{font-size:10px}}\n@container (width < 340px){.fwt-grid .fwt-row .fwt-card{font-size:11px;padding:6px;gap:4px}.fwt-parallel .fwt-eye .evn-hero:not(.evn-folded){height:195px}.fwt-parallel .evn-head{padding-left:7px;font-size:12px}.fwt-parallel .evn-head em{font-size:16px}.fwt-grid .fwt-row[data-depth='0']{width:90%}}\n\n.evw-top .fwt-trigger,.fwt-head button{border:0;background:none;display:flex;align-items:center;justify-content:center;color:#e5e7ec;font:550 13px/1.3 -apple-system,'PingFang SC',sans-serif;cursor:pointer;gap:6px;border-radius:7px;padding:7px;white-space:nowrap;-webkit-app-region:no-drag}\n.evw-top .fwt-trigger{flex:none;align-self:center;margin-inline-end:6px}\n.fwt-trigger svg{color:#d8f64b}\nhtml[data-eva-palette=blue] .fwt-trigger svg{color:#92dbff}\n.evw-top .fwt-trigger:hover,.fwt-head button:hover{background:#ffffff12}\n.fwt-drawer{position:fixed;z-index:900;right:6px;top:52px;bottom:6px;width:min(390px,calc(100vw - 12px));display:flex;flex-direction:column;background:#101114;border:1px solid #ffffff24;border-radius:12px;overflow:hidden;box-shadow:0 14px 55px #0009;pointer-events:auto}\n.fwt-head{display:flex;align-items:center;justify-content:space-between;padding:4px 12px 4px 17px;color:#e5e7ec;font-size:14px;font-weight:600;border-bottom:1px solid #ffffff12}\n.fwt-head button{font-size:20px;width:32px}\n.fwt-body,.fwt-empty{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0;width:100%;height:100%;overflow:hidden;pointer-events:auto}\n.fwt-empty{align-items:center;justify-content:center;color:#adb7c5;font-size:13px}\n@media(max-width:800px){.evw-top .fwt-trigger span{display:none}}\n\n.fw-name-line,.fw-check,.fw-release footer{display:flex;align-items:center;gap:9px;min-width:0}\n.fw-name-line b{min-width:0}\n.fw-check,.fw-release,.fw-update{--update-color:#87d9ff}\nhtml[data-eva-palette=onyx] :is(.fw-check,.fw-release,.fw-update){--update-color:#d4ef55}\n.fw-check,.fw-release footer{flex-wrap:wrap;font-size:13px}\n.fw-check{margin:16px 0;gap:12px}\n.fw-check label{cursor:pointer;accent-color:var(--update-color)}\n.fw-name-line .fw-update,.fw-check button,.fw-release button{flex:none;pointer-events:auto;-webkit-app-region:no-drag;cursor:pointer;color:var(--update-color);border:1px solid color-mix(in srgb,currentColor 42%,transparent);background:color-mix(in srgb,currentColor 9%,transparent);padding:6px 12px;border-radius:8px;font:600 12px/1.4 system-ui;white-space:nowrap}\n.fw-name-line .fw-update{padding:1px 6px;border-radius:12px;font-size:10px;letter-spacing:0}\n.fw-update:hover,.fw-check button:hover,.fw-release button:hover{border-color:currentColor}\n.fw-release{pointer-events:auto;box-sizing:border-box;margin:auto;width:min(440px,92vw);max-height:85vh;overflow:auto;background:#101722;color:#eef5ff;border:1px solid #ffffff30;border-radius:18px;padding:24px;box-shadow:0 24px 80px #0008;font:14px/1.65 system-ui}\nhtml[data-eva-palette=onyx] .fw-release{background:#191a1e}\n.fw-release::backdrop{background:#030711a8}\n.fw-release h2{margin:4px 0 14px;font-size:21px}\n.fw-release small,.fw-release a{color:var(--update-color);margin-right:auto}\n.fw-release p{color:#bcc7d6;font-size:13px}\n.fw-notes{white-space:pre-wrap;overflow-wrap:anywhere;max-height:35vh;overflow:auto;padding:12px;background:#ffffff08;border-radius:10px}\n.fw-release .fw-install{background:var(--update-color);color:#10151a}\n:is(.fw-check,.fw-release) button:disabled{opacity:.55;cursor:default}\n\n\n.fz3-bill-seat{flex:none;min-width:0;padding:6px 4px 3px;box-sizing:border-box}\n.fz3-bill-seat .fz3-bill{position:static;left:auto;bottom:auto;width:auto;max-width:none;z-index:auto;margin:0}\n\n[data-sidebar-collapsed=\"true\"] .fz3-bill-seat{display:none!important}\n.fz3-bill-head{margin-bottom:6px;font-family:var(--fz3-mono);font-size:15px;font-weight:700;letter-spacing:.06em;color:rgba(216,250,0,.86)}\n.fz3-bill-row{display:flex;align-items:center;justify-content:space-between;gap:10px}\n.fz3-bill-k{color:rgba(242,242,238,.72);white-space:nowrap}\n.fz3-bill-v{font-family:var(--fz3-mono);font-size:13px;font-weight:500;font-variant-numeric:tabular-nums;color:rgba(242,242,238,.95);white-space:nowrap}\n.fz3-bill-vwrap{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}\n\n.fz3-bill-tag{width:16px;height:16px;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-family:var(--fz3-font);font-size:10.5px;font-weight:700;line-height:1;color:#fff;background:#2ec25f}\n.fz3-bill[data-tone=\"peak\"] .fz3-bill-tag{background:#f0a13a}\n.fz3-bill-clock{font-family:var(--fz3-mono);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;color:#63bf8c;white-space:nowrap}\n.fz3-bill[data-tone=\"peak\"] .fz3-bill-clock{color:#d8a86a}\n\n.fz3-bill[data-loading=\"1\"] .fz3-bill-head,\n.fz3-bill[data-loading=\"1\"] .fz3-bill-row,\n.fz3-bill[data-loading=\"1\"] .fz3-bill-note{opacity:.55}\n.fz3-bill-note{margin-top:5px;padding-top:6px;border-top:1px solid rgba(242,242,238,.07);font-size:11px;line-height:1.5;letter-spacing:.01em;color:rgba(242,242,238,.34)}\nhtml[data-fz3-theme=\"light\"] .fz3-bill-head{color:rgba(96,122,0,.9)}\nhtml[data-fz3-theme=\"light\"] .fz3-bill-k{color:rgba(16,17,16,.72)}\nhtml[data-fz3-theme=\"light\"] .fz3-bill-v{color:rgba(16,17,16,.92)}\nhtml[data-fz3-theme=\"light\"] .fz3-bill-clock{color:#2f8757}\nhtml[data-fz3-theme=\"light\"] .fz3-bill-note{color:rgba(16,17,16,.44);border-top-color:rgba(16,17,16,.09)}\nhtml[data-fz3-theme=\"light\"] .fz3-bill[data-tone=\"peak\"] .fz3-bill-clock{color:#a06718}\n\n.fz3-layer[data-sidebar=\"collapsed\"] .fz3-sb-brand,\n.fz3-layer[data-sidebar=\"collapsed\"] .fz3-bill,\n\n[class*=\"_regionArea\"]{padding-bottom:var(--fz3-bill-reserve,0px)}\n\n@font-face{\n  font-family:\"FZ3 Display\";\n  src:url(\"/fairy-workspace/assets/anton/Anton-Regular.woff2\") format(\"woff2\");\n  font-weight:400;\n  font-style:normal;\n  font-display:swap;\n}\n\n:root{\n  --fz3-lime:#d8fa00;\n  --fz3-amber:#ffde00;\n\n  --fz3-mono:\"Cascadia Mono\",\"Cascadia Code\",\"SF Mono\",Consolas,\"Microsoft YaHei UI\",monospace;\n  --fz3-display:\"FZ3 Display\",\"Impact\",\"Haettenschweiler\",\"Arial Narrow\",\"HarmonyOS Sans SC\",\"Microsoft YaHei UI\",\"PingFang SC\",\"Noto Sans SC\",system-ui,sans-serif;\n  --fz3-cyan:#d8fa00;\n  --fz3-text:#f2f2ee;\n}\n:root[data-fz3-theme=\"light\"],html[data-fz3-theme=\"light\"]{\n  --fz3-lime:#d8fa00;\n  --fz3-cyan:#6f8700;\n  --fz3-text:#101110;\n}\n\nhtml{background:#0a0a0a!important}\nbody{\n  background-color:#0a0a0a!important;\n  background-image:\n    radial-gradient(120% 106% at 50% 46%,rgba(10,10,10,0) 0%,rgba(10,10,10,0) 40%,rgba(10,10,10,.52) 78%,rgba(10,10,10,.95) 100%),\n    linear-gradient(180deg,rgba(10,10,10,.94) 0px,rgba(10,10,10,.30) 104px,rgba(10,10,10,var(--fz3-wall-veil,.06)) 30%,rgba(10,10,10,var(--fz3-wall-veil,.06)) 58%,rgba(10,10,10,.62) 82%,rgba(10,10,10,.96) 100%),\n    radial-gradient(30% 26% at 0% 100%,rgba(216,250,0,.055),transparent 72%),\n    radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.4px),\n    repeating-linear-gradient(-45deg,rgba(255,255,255,.028) 0 1px,transparent 1px 11px)!important;\n  background-size:auto,auto,auto,18px 18px,auto!important;\n  background-position:center center,center center,center center,0 0,0 0!important;\n  background-repeat:no-repeat,no-repeat,no-repeat,repeat,repeat!important;\n  background-attachment:scroll!important;\n}\n:root[data-fz3-theme=\"light\"] body,html[data-fz3-theme=\"light\"] body{\n  background-color:#efefed!important;\n  background-image:\n    radial-gradient(120% 106% at 50% 46%,rgba(239,239,237,.58) 0%,rgba(239,239,237,.66) 44%,rgba(239,239,237,.92) 82%,#efefed 100%),\n    linear-gradient(180deg,rgba(239,239,237,.98) 0px,rgba(239,239,237,.86) 104px,rgba(239,239,237,.72) 30%,rgba(239,239,237,.72) 58%,rgba(239,239,237,.93) 82%,rgba(239,239,237,.99) 100%),\n    radial-gradient(44% 36% at 88% -8%,rgba(216,250,0,.16),transparent 70%),\n    radial-gradient(30% 26% at 0% 100%,rgba(216,250,0,.10),transparent 72%),\n    radial-gradient(rgba(16,17,16,.09) 1px,transparent 1.4px),\n    repeating-linear-gradient(-45deg,rgba(16,17,16,.035) 0 1px,transparent 1px 11px)!important;\n  background-size:auto,auto,auto,auto,18px 18px,auto!important;\n  background-position:center center,center center,center center,center center,0 0,0 0!important;\n  background-repeat:no-repeat,no-repeat,no-repeat,no-repeat,repeat,repeat!important;\n  background-attachment:scroll!important;\n}\n\n.mP3x-q_frame,.mP3x-q_centerCol,[class$=\"_centerCol\"],.an3WzG_root{background-color:transparent!important}\n::selection{background:var(--fz3-lime)!important;color:#0a0b08!important}\nhtml[data-fz3-theme=\"light\"] ::selection{background:#101110!important;color:#d8fa00!important}\n*::-webkit-scrollbar{width:8px;height:8px}\n*::-webkit-scrollbar-track{background:transparent}\n*::-webkit-scrollbar-thumb{background:rgba(216,250,0,.42)!important;border-radius:999px;border:2px solid transparent;background-clip:padding-box}\n*::-webkit-scrollbar-thumb:hover{background:rgba(216,250,0,.72)!important;background-clip:padding-box}\nhtml[data-fz3-theme=\"light\"] *::-webkit-scrollbar-thumb{background:rgba(16,17,16,.26)!important;background-clip:padding-box}\nhtml[data-fz3-theme=\"light\"] *::-webkit-scrollbar-thumb:hover{background:rgba(16,17,16,.46)!important;background-clip:padding-box}\n\n.GAkraW_fade{right:12px}\ntextarea,input{caret-color:var(--fz3-lime)!important}\ntextarea:focus,input:focus{box-shadow:none!important}\na{color:var(--fz3-cyan)!important;text-underline-offset:3px}\npre,code,kbd,samp{font-family:var(--fz3-mono)!important}\n:focus-visible{outline:2px solid rgba(216,250,0,.75)!important;outline-offset:2px}\nhtml[data-fz3-theme=\"light\"] :focus-visible{outline-color:#101110!important}\n\n[class*=\"_thumbnail\"]:focus-visible{outline:2px solid rgba(216,250,0,.85)!important;outline-offset:-2px!important}\nhtml[data-fz3-theme=\"light\"] [class*=\"_thumbnail\"]:focus-visible{outline-color:#101110!important}\n\n[role=\"treeitem\"]:focus-visible,\n[role=\"menuitem\"]:focus-visible,\n[role=\"menuitemradio\"]:focus-visible,\n[role=\"menuitemcheckbox\"]:focus-visible,\n[role=\"option\"]:focus-visible,\n[role=\"menu\"] button:focus-visible,\n[role=\"menu\"] a:focus-visible,\n[role=\"listbox\"] button:focus-visible{outline-offset:-2px!important}\n\n.wtg9ga_brand:focus-visible{outline:none!important}\nbody:has(.wtg9ga_brand:focus-visible) .fz3-sb-brand{\n  outline:2px solid rgba(216,250,0,.75)!important;outline-offset:2px;\n}\nhtml[data-fz3-theme=\"light\"] body:has(.wtg9ga_brand:focus-visible) .fz3-sb-brand{outline-color:#101110!important}\n\n.wtg9ga_root{\n  background:#101110!important;border-right:1px solid rgba(255,255,255,.09);\n  --dsw-alias-label-primary:#f2f2ee;\n  --dsw-alias-label-secondary:rgba(242,242,238,.56);\n  --dsw-alias-label-tertiary:rgba(242,242,238,.36);\n  --dsw-alias-label-quaternary:rgba(242,242,238,.22);\n}\nhtml[data-fz3-theme=\"light\"] .wtg9ga_root{border-right-color:rgba(255,255,255,.10)}\n.wtg9ga_logoRow{height:52px!important}\n.wtg9ga_brandName,.wtg9ga_brandName *{color:#f2f2ee!important}\n.wtg9ga_iconButton{color:rgba(242,242,238,.44);border-radius:6px}\n.wtg9ga_iconButton:hover{color:#fff;background:rgba(255,255,255,.08)}\n\n.wtg9ga_newSession{\n  background:var(--fz3-lime)!important;border:1px solid #000!important;border-radius:999px!important;\n  color:#0a0b08!important;font-weight:700!important;letter-spacing:.01em!important;\n  box-shadow:3px 3px 0 rgba(0,0,0,.55);\n}\n.wtg9ga_newSession *{color:#0a0b08!important}\n.wtg9ga_newSession [class*=\"_kbd\"],\n.wtg9ga_newSession [class*=\"_key\"],\n.wtg9ga_newSession [class*=\"_separator\"]{\n  border-color:rgba(10,11,8,.32)!important;color:rgba(10,11,8,.66)!important;background:transparent!important;\n}\n.wtg9ga_newSession:hover{background:#f4ffb8!important}\n\n.wtg9ga_panelRow{\n  border-radius:999px!important;height:34px!important;min-height:34px!important;padding:0 12px!important;\n  color:rgba(242,242,238,.60)!important;transition:background-color .14s ease,color .14s ease;\n}\n.wtg9ga_panelRow:hover{background:rgba(255,255,255,.07)!important;color:#fff!important}\n\n.wtg9ga_panelRow[aria-current=\"page\"],.wtg9ga_panelRow[data-active=\"true\"],.wtg9ga_panelRow[data-selected=\"true\"]{\n  background:#f2f2ee!important;color:#0a0b08!important;box-shadow:none!important;\n}\n.wtg9ga_panelRow[aria-current=\"page\"] *,.wtg9ga_panelRow[data-active=\"true\"] *{color:#0a0b08!important}\n\n.GAkraW_sectionLabel{\n  font-family:var(--fz3-display)!important;font-size:13px!important;font-weight:700!important;\n  letter-spacing:.12em!important;text-transform:uppercase;color:rgba(242,242,238,.82)!important;\n}\n.GAkraW_sectionLabel::before{content:\"// \";color:var(--fz3-lime);font-weight:700}\n.GAkraW_sectionLabel svg{color:rgba(242,242,238,.55)}\n\n.wnFoaW_sessionRow{height:32px!important;border-radius:6px!important;color:rgba(242,242,238,.58)!important}\n.wnFoaW_sessionRow:hover{background:rgba(255,255,255,.06)!important;color:#fff!important}\n.wnFoaW_sessionRow.wnFoaW_selected,.wnFoaW_sessionRow[aria-selected=\"true\"]{\n  background:rgba(216,250,0,.12)!important;color:#fff!important;box-shadow:inset 2px 0 0 var(--fz3-lime);\n}\n.wnFoaW_sessionRow.wnFoaW_selected *,.wnFoaW_sessionRow[aria-selected=\"true\"] *{color:#fff!important}\n.wnFoaW_projectRow{border-radius:6px!important;color:rgba(242,242,238,.72)!important}\n.wnFoaW_projectRow:hover{background:rgba(255,255,255,.06)!important}\n[data-slot=\"sidebar.workspaces\"] svg{color:rgba(216,250,0,.72)}\n[data-slot=\"sidebar.footer.action\"]{color:rgba(242,242,238,.42)!important;border-radius:6px!important}\n[data-slot=\"sidebar.footer.action\"]:hover{color:var(--fz3-lime)!important;background:rgba(255,255,255,.06)!important}\n._5Qcc8a_trigger{border-radius:999px!important;color:rgba(242,242,238,.74)!important}\n._5Qcc8a_trigger:hover{background:rgba(255,255,255,.07)!important;color:#fff!important}\n\n.an3WzG_header{border-bottom:1px solid rgba(255,255,255,.08)!important;background:transparent!important}\nhtml[data-fz3-theme=\"light\"] .an3WzG_header{border-bottom-color:rgba(16,17,16,.14)!important}\n.an3WzG_tab{\n  border-radius:999px!important;padding:4px 12px!important;font-family:var(--fz3-mono)!important;\n  font-size:11px!important;letter-spacing:.05em;color:rgba(242,242,238,.44)!important;\n}\n.an3WzG_tab:hover{color:#fff!important}\n.an3WzG_tabActive{background:#f2f2ee!important;color:#0a0b08!important}\n\n.an3WzG_tabActive::after{display:none!important}\nhtml[data-fz3-theme=\"light\"] .an3WzG_tab{color:rgba(16,17,16,.46)!important}\nhtml[data-fz3-theme=\"light\"] .an3WzG_tab:hover{color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .an3WzG_tabActive{background:#101110!important;color:#f2f2ee!important}\n\n.an3WzG_root[data-phase=\"active\"] .an3WzG_composerSeat,\n.an3WzG_embeddedBody[data-content-phase=\"active\"] .an3WzG_composerSeat{\n  background:linear-gradient(180deg,rgba(10,10,10,0) 0px,#0a0a0a 36px)!important;\n}\nhtml[data-fz3-theme=\"light\"] .an3WzG_root[data-phase=\"active\"] .an3WzG_composerSeat,\nhtml[data-fz3-theme=\"light\"] .an3WzG_embeddedBody[data-content-phase=\"active\"] .an3WzG_composerSeat{\n  background:linear-gradient(180deg,rgba(239,239,237,0) 0px,#efefed 36px)!important;\n}\n.GRgSLq_card{\n  border-radius:20px!important;background:#141614!important;border:1px solid #2b2d28!important;\n  box-shadow:none!important;\n}\n.GRgSLq_card:focus-within{border-color:rgba(216,250,0,.50)!important;box-shadow:0 0 0 2px rgba(216,250,0,.14)!important}\n.GRgSLq_card textarea::placeholder,.GRgSLq_card input::placeholder,.GRgSLq_placeholder{color:rgba(242,242,238,.30)!important}\n.GRgSLq_placeholder *{color:inherit!important}\n.GRgSLq_primary{\n  background:var(--fz3-lime)!important;color:#0a0b08!important;border-radius:999px!important;box-shadow:none!important;\n  transition:filter .14s ease,transform .14s ease!important;\n}\n.GRgSLq_primary svg{color:#0a0b08!important;fill:#0a0b08!important}\n.GRgSLq_primary:hover:not(:disabled){background:#e6ff52!important;filter:none!important;transform:translateY(-1px)}\n.GRgSLq_add{\n  border:1px solid rgba(255,255,255,.16)!important;background:transparent!important;border-radius:999px!important;\n  color:rgba(242,242,238,.72)!important;\n}\n.GRgSLq_add:hover:not(:disabled){border-color:var(--fz3-lime)!important;color:var(--fz3-lime)!important;background:transparent!important}\n\n.yTDIAG_thumbnail{border:1px solid rgba(255,255,255,.14)!important;background:#101210!important}\n.yTDIAG_thumbnail:hover{border-color:rgba(216,250,0,.55)!important}\n.yTDIAG_remove{\n  width:18px!important;height:18px!important;top:5px!important;right:5px!important;\n  background:#0b0c0a!important;color:#f2f2ee!important;\n  border:1px solid rgba(216,250,0,.60)!important;box-shadow:0 1px 4px rgba(0,0,0,.55)!important;\n}\n.yTDIAG_remove:hover,.yTDIAG_remove:focus-visible{background:var(--fz3-lime)!important;color:#0a0b08!important;border-color:var(--fz3-lime)!important}\n.yTDIAG_remove svg{color:inherit!important}\nhtml[data-fz3-theme=\"light\"] .yTDIAG_thumbnail{border-color:rgba(16,17,16,.18)!important;background:#e8e8e2!important}\nhtml[data-fz3-theme=\"light\"] .yTDIAG_remove{background:#f7f7f3!important;color:#101110!important;border-color:rgba(16,17,16,.55)!important}\nhtml[data-fz3-theme=\"light\"] .yTDIAG_remove:hover,html[data-fz3-theme=\"light\"] .yTDIAG_remove:focus-visible{background:#101110!important;color:#f7f7f3!important;border-color:#101110!important}\n\n.WOwLGG_workspace,.m2hUqa_seat,._86kJGG_trigger,._9r0rkG_trigger{\n  border-radius:999px!important;font-family:var(--fz3-mono)!important;font-size:11px!important;letter-spacing:.03em;\n}\n.WOwLGG_workspace,.m2hUqa_seat{border:1px solid rgba(255,255,255,.13);color:rgba(242,242,238,.72)!important}\n.WOwLGG_workspace:hover,.m2hUqa_seat:hover{border-color:rgba(216,250,0,.45);color:#fff!important}\n._86kJGG_trigger,._9r0rkG_trigger{color:rgba(242,242,238,.50)!important}\n._86kJGG_trigger:hover,._9r0rkG_trigger:hover{color:#fff!important}\nhtml[data-fz3-theme=\"light\"] .GRgSLq_card{background:#fff!important;border-color:rgba(16,17,16,.22)!important;box-shadow:7px 7px 0 rgba(16,17,16,.08)!important}\nhtml[data-fz3-theme=\"light\"] .GRgSLq_card:focus-within{border-color:rgba(16,17,16,.45)!important;box-shadow:0 0 0 2px rgba(216,250,0,.22)!important}\nhtml[data-fz3-theme=\"light\"] .GRgSLq_card textarea::placeholder,html[data-fz3-theme=\"light\"] .GRgSLq_placeholder{color:rgba(16,17,16,.36)!important}\nhtml[data-fz3-theme=\"light\"] .GRgSLq_add{border-color:rgba(16,17,16,.20)!important;color:rgba(16,17,16,.62)!important}\nhtml[data-fz3-theme=\"light\"] .WOwLGG_workspace,html[data-fz3-theme=\"light\"] .m2hUqa_seat{border-color:rgba(16,17,16,.18);color:rgba(16,17,16,.68)!important}\nhtml[data-fz3-theme=\"light\"] ._86kJGG_trigger,html[data-fz3-theme=\"light\"] ._9r0rkG_trigger{color:rgba(16,17,16,.52)!important}\n\n.WOwLGG_root{position:relative}\n.WOwLGG_headline{position:relative;font-family:var(--fz3-display)!important;font-weight:700!important;letter-spacing:.015em!important;color:#f2f2ee!important}\n.WOwLGG_headline::before{\n  content:\"// NETWORK TERMINAL 05\";position:absolute;left:50%;top:-24px;transform:translateX(-50%);\n  font-family:var(--fz3-mono);font-size:10px;font-weight:600;letter-spacing:.30em;\n  color:rgba(216,250,0,.72);white-space:nowrap;pointer-events:none;\n}\n.WOwLGG_headline::after{\n  content:\"\";position:absolute;left:50%;bottom:-13px;width:42px;height:3px;transform:translateX(-50%) skewX(-24deg);\n  background:var(--fz3-lime);pointer-events:none;\n}\n.WOwLGG_previewBadge{\n  background:var(--fz3-lime)!important;color:#0a0b08!important;border:1px solid #000!important;\n  border-radius:2px!important;font-family:var(--fz3-mono)!important;font-size:10px!important;\n  font-weight:700!important;letter-spacing:.12em!important;line-height:15px!important;\n  padding:2px 7px!important;margin-top:2px!important;align-self:center!important;\n}\n\n.fz3-hero-brand-eye{filter:drop-shadow(0 0 8px rgba(96,148,255,.45))}\nhtml[data-fz3-theme=\"light\"] .WOwLGG_headline{color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .WOwLGG_headline::before{color:#6f8700}\nhtml[data-fz3-theme=\"light\"] .WOwLGG_previewBadge{border-color:#101110!important}\n\n.LOmM4q_bubble{\n  background:#23251f!important;color:#f2f2ee!important;border:1px solid rgba(255,255,255,.09);\n  border-radius:14px 14px 3px 14px!important;padding:10px 16px!important;\n}\nhtml[data-fz3-theme=\"light\"] .LOmM4q_bubble{\n  background:#111210!important;color:#f5f5f0!important;border-color:#111210!important;\n  border-radius:14px 14px 3px 14px!important;\n}\nhtml[data-fz3-theme=\"light\"] .LOmM4q_bubble *{color:#f5f5f0!important}\n[data-slot=\"main.conversation\"]{color:#f2f2ee}\nhtml[data-fz3-theme=\"light\"] [data-slot=\"main.conversation\"]{color:#101110}\n\n.AnXs9G_panel{\n  background:#1b1d1b!important;box-shadow:0 0 0 1px rgba(0,0,0,.55),0 40px 90px -44px rgba(0,0,0,.95)!important;\n}\n.AnXs9G_nav{box-shadow:inset -1px 0 0 rgba(255,255,255,.08)!important}\n.AnXs9G_navTitle{font-family:var(--fz3-display)!important;letter-spacing:.18em!important;color:rgba(242,242,238,.50)!important}\n.AnXs9G_navCell{color:rgba(242,242,238,.62)!important}\n.AnXs9G_navCell:hover{background:rgba(255,255,255,.06)!important}\n.AnXs9G_navCell.AnXs9G_active{background:var(--fz3-lime)!important;color:#0a0b08!important;font-weight:700!important}\n.AnXs9G_navCell.AnXs9G_active *{color:#0a0b08!important}\n.AnXs9G_header{box-shadow:inset 0 -1px 0 rgba(255,255,255,.08)!important}\n.AnXs9G_close{color:rgba(242,242,238,.6)!important}\n.AnXs9G_close:hover{background:rgba(255,255,255,.08)!important;color:#fff!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_panel{background:#fff!important;box-shadow:14px 14px 0 rgba(16,17,16,.10)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_nav{box-shadow:inset -1px 0 0 rgba(16,17,16,.12)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_navTitle{color:rgba(16,17,16,.50)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_navCell{color:rgba(16,17,16,.62)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_navCell.AnXs9G_active,html[data-fz3-theme=\"light\"] .AnXs9G_navCell.AnXs9G_active *{color:#0a0b08!important}\n\n._6qcDqa_linkButton,._7lc4_a_linkButton{color:var(--fz3-cyan)!important}\n._6qcDqa_linkButton._6qcDqa_primary,._7lc4_a_linkButton._7lc4_a_primary{background:var(--fz3-lime)!important;color:#0a0b08!important;font-weight:700!important;border-radius:999px!important}\n._6qcDqa_linkButton._6qcDqa_primary:hover,._7lc4_a_linkButton._7lc4_a_primary:hover{background:#e6ff52!important;color:#0a0b08!important}\n\n._7lc4_a_primary{color:#0a0b08!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_navCell:hover{background:rgba(16,17,16,.05)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_header{box-shadow:inset 0 -1px 0 rgba(16,17,16,.12)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_close{color:rgba(16,17,16,.6)!important}\nhtml[data-fz3-theme=\"light\"] .AnXs9G_close:hover{background:rgba(16,17,16,.06)!important;color:#101110!important}\n._button_1rv3m_2,._button_1rv3m_2:is(:hover,:focus-visible){border-radius:999px!important}\n\n.fz3-set{color:#f2f2ee}\n.fz3-set-card{background:transparent!important;border:1px solid rgba(255,255,255,.10)!important;border-radius:8px!important}\n.fz3-set-tab{border-radius:999px!important;background:transparent!important;border:1px solid rgba(255,255,255,.16)!important;color:rgba(242,242,238,.66)!important;font-family:var(--fz3-mono)!important;letter-spacing:.04em}\n.fz3-set-tab:hover{background:rgba(255,255,255,.05)!important;border-color:rgba(255,255,255,.32)!important;color:#f2f2ee!important}\n.fz3-set-tab.is-active{background:var(--fz3-lime)!important;border-color:var(--fz3-lime)!important;color:#0a0b08!important}\n.fz3-set-tab.is-active:hover{background:#e6ff52!important;border-color:#e6ff52!important;color:#0a0b08!important}\n.fz3-set-engine-controls{display:flex;align-items:center;gap:8px}\n.fz3-dash-section-title{font-family:var(--fz3-mono);letter-spacing:.16em;color:#f2f2ee!important}\n.fz3-dash-section-meta{color:rgba(242,242,238,.40)!important}\n.fz3-dash-kicker{color:rgba(242,242,238,.46)!important}\n.fz3-dash-value{color:#f2f2ee!important}\n.fz3-dash-value.is-on{color:var(--fz3-lime)!important}\n.fz3-dash-value.is-error{color:#ff8a72!important}\n.fz3-dash-desc,.fz3-dash-preview{color:rgba(242,242,238,.48)!important}\n.fz3-set-card-title{font-weight:700}\n.fz3-set-card-status{color:rgba(242,242,238,.40)!important}\n.fz3-set-line,.fz3-set-pair{border-top-color:rgba(255,255,255,.08)!important}\n.fz3-set-linkbtn{\n  color:rgba(242,242,238,.44)!important;font-family:var(--fz3-mono)!important;text-decoration:none!important;\n  border-bottom:1px dotted rgba(255,255,255,.22)!important;padding-bottom:1px!important;\n}\n.fz3-set-linkbtn:hover:not(:disabled){color:var(--fz3-lime)!important;border-bottom-color:var(--fz3-lime)!important}\n.fz3-set-name{font-weight:700}\n.fz3-set-sub,.fz3-set-desc,.fz3-set-note{color:rgba(242,242,238,.48)!important}\n.fz3-set-switch[data-on=\"1\"]{background:var(--fz3-lime)!important;border-color:var(--fz3-lime)!important}\n.fz3-set-switch[data-on=\"1\"]::after{background:#0a0b08!important}\n.fz3-set-btn{\n  border-radius:999px!important;background:transparent!important;border:1px solid rgba(255,255,255,.22)!important;\n  color:#f2f2ee!important;font-family:var(--fz3-mono)!important;font-size:11px!important;letter-spacing:.03em;\n}\n.fz3-set-btn:hover:not(:disabled){background:var(--fz3-lime)!important;border-color:var(--fz3-lime)!important;color:#0a0b08!important}\n.fz3-set-btn.is-ghost{background:transparent!important;border-color:rgba(255,255,255,.16)!important;color:rgba(242,242,238,.66)!important}\n.fz3-set-input{\n  border-radius:6px!important;background:#0e0f0e!important;border-color:rgba(255,255,255,.14)!important;\n  color:#f2f2ee!important;font-family:var(--fz3-mono)!important;\n}\n.fz3-set-input:focus{border-color:rgba(216,250,0,.6)!important;box-shadow:0 0 0 3px rgba(216,250,0,.12)!important}\n.fz3-set-dot.is-on{background:var(--fz3-lime);color:var(--fz3-lime)}\n.fz3-brandname b,:root[data-fz3-theme] .fz3-brandname b{\n  font-family:var(--fz3-display)!important;\n  font-size:13px!important;font-weight:700!important;letter-spacing:.16em!important;color:#f2f2ee!important;text-shadow:none!important;\n}\n.fz3-brandname b::before{content:\"// \";color:var(--fz3-lime);font-weight:700}\n.fz3-brandname i{font-family:var(--fz3-mono)!important;font-size:8px!important;letter-spacing:.18em!important;color:rgba(216,250,0,.72)!important}\n.fz3-brandmark-eye{filter:drop-shadow(0 0 6px rgba(96,148,255,.5))!important}\n.fz3-sb-text b{font-family:var(--fz3-display)!important;font-style:italic!important;font-size:19px!important;letter-spacing:.03em!important;color:#f2f2ee!important;text-shadow:none!important}\n.fz3-sb-text b::before{content:\"//\";font-family:var(--fz3-mono);font-style:normal;font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--fz3-lime);margin-right:6px;vertical-align:2px}\n.fz3-sb-text i{font-family:var(--fz3-mono)!important;font-size:8px!important;line-height:1.4!important;letter-spacing:.16em!important;color:rgba(216,250,0,.60)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-brandname b,html[data-fz3-theme=\"light\"] .fz3-sb-text b{color:#f2f2ee!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set{color:#101110}\nhtml[data-fz3-theme=\"light\"] .fz3-set-card{background:transparent!important;border-color:rgba(16,17,16,.14)!important;border-radius:8px!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-tab{border-color:rgba(16,17,16,.18)!important;color:rgba(16,17,16,.62)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-tab:hover{background:rgba(16,17,16,.05)!important;border-color:rgba(16,17,16,.32)!important;color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-tab.is-active{background:var(--fz3-lime)!important;border-color:var(--fz3-lime)!important;color:#0a0b08!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-tab.is-active:hover{background:#e6ff52!important;border-color:#e6ff52!important;color:#0a0b08!important}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-section-title{color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-section-meta,html[data-fz3-theme=\"light\"] .fz3-dash-kicker,html[data-fz3-theme=\"light\"] .fz3-dash-desc,html[data-fz3-theme=\"light\"] .fz3-dash-preview{color:rgba(16,17,16,.52)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-value{color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .fz3-dash-value.is-on{color:#4b7c00!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-line,html[data-fz3-theme=\"light\"] .fz3-set-pair{border-top-color:rgba(16,17,16,.10)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-sub,html[data-fz3-theme=\"light\"] .fz3-set-desc,html[data-fz3-theme=\"light\"] .fz3-set-note{color:rgba(16,17,16,.52)!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-btn{border-color:rgba(16,17,16,.22)!important;color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-input{background:#fff!important;border-color:rgba(16,17,16,.16)!important;color:#101110!important}\nhtml[data-fz3-theme=\"light\"] .fz3-set-linkbtn{color:rgba(16,17,16,.52)!important;border-bottom-color:rgba(16,17,16,.22)!important}\n\n.fz3-screen{background:#0a0a0a!important}\n.fz3-boot{background:#0a0a0a!important}\n\n.fz3-boot-fill{filter:blur(46px) brightness(.58) saturate(1.15)!important}\n.fz3-boot video{filter:saturate(1.04) contrast(1.02) brightness(1.02)!important}\n.fz3-boot::after{\n  background:\n    repeating-linear-gradient(0deg,rgba(0,0,0,.10) 0 1px,transparent 1px 3px),\n    radial-gradient(124% 100% at 50% 50%,transparent 66%,rgba(0,0,0,.46) 100%)!important;\n}\n.fz3-boot-sound{color:rgba(216,250,0,.78)!important;font-family:var(--fz3-mono)!important;letter-spacing:.24em!important}\n.fz3-copy-lines{color:#efefec!important;text-shadow:0 2px 16px rgba(0,0,0,.65)!important}\n.fz3-copy-sub{color:rgba(242,242,238,.42)!important;font-family:var(--fz3-mono)!important}\n.fz3-skip2{color:rgba(216,250,0,.62)!important;font-family:var(--fz3-mono)!important;letter-spacing:.22em!important}\n.fz3-skip2:hover{color:#eaff5a!important}\n.fz3-eye::before{background:radial-gradient(closest-side,rgba(216,250,0,.22),rgba(216,250,0,.09) 46%,transparent 78%)!important}\n.fz3-eye-halo{background:radial-gradient(closest-side,rgba(216,250,0,.17),rgba(216,250,0,.07) 46%,transparent 82%)!important}\n\n.fz3-atmos-frame{border-color:rgba(216,250,0,.08)!important}\n.fz3-atmos-frame::before{border-color:rgba(216,250,0,.34)!important}\n.fz3-atmos-glow{background:radial-gradient(circle,rgba(216,250,0,.10),rgba(216,250,0,.03) 52%,transparent 78%)!important}\n.fz3-atmos-flash{background:radial-gradient(ellipse at 60% 20%,rgba(216,250,0,.10),rgba(216,250,0,.03) 42%,transparent 72%)!important}\n.fz3-voice:hover{color:var(--fz3-lime)!important;background:rgba(216,250,0,.10)!important;border-color:rgba(216,250,0,.35)!important;box-shadow:none!important}\n.fz3-voice[data-state=\"play\"]{color:var(--fz3-lime)!important;text-shadow:none!important}\n.fz3-voice[data-state=\"busy\"]{color:var(--fz3-amber)!important}\n\nbutton,a,[role=\"button\"],[role=\"treeitem\"]{transition-duration:.14s!important}\n\nhtml[data-fz3-phase=\"dock\"] .fz3-atmos-glow,\nhtml[data-fz3-phase=\"dock\"] .fz3-atmos-flash{\n  animation:none!important;opacity:0!important;transition:opacity .5s ease!important;\n}\n\n.fz3-rim{filter:none!important}\n\nhtml[data-fz3-phase=\"dock\"] body::before,\nhtml[data-fz3-phase=\"dock\"] body::after{display:none!important}\n\n[class*=\"_shortcut_\"] [class*=\"_keys_\"],\n[class*=\"_shortcut_\"] [class*=\"_shortcutKeys_\"],\n[class*=\"_shortcut_\"] [class*=\"_key\"]{color:rgba(242,242,238,.56)!important}\nhtml[data-fz3-theme=\"light\"] [class*=\"_shortcut_\"] [class*=\"_keys_\"],\nhtml[data-fz3-theme=\"light\"] [class*=\"_shortcut_\"] [class*=\"_shortcutKeys_\"],\nhtml[data-fz3-theme=\"light\"] [class*=\"_shortcut_\"] [class*=\"_key\"]{color:rgba(16,17,16,.52)!important}\n\n.fz3-copy-title,.fz3-set-name,.fz3-bill-head{font-family:var(--fz3-display)!important}\n.fz3-copy-title,.fz3-set-name,.fz3-bill-head,.fz3-sb-text b,.fz3-brandname b,.GAkraW_sectionLabel,.WOwLGG_headline,.AnXs9G_navTitle{font-synthesis-weight:none}\n\n"
const FAIRY_VERSION="1.3.1"
const updateKey='fairy-workspace.updates', releasePage='https://github.com/Toki-8424/dsh-fairy-workspace/releases/'
const updateListeners=new Set()
let updateState={auto:true}, updater
function subscribeUpdates(fn){updateListeners.add(fn);return ()=>updateListeners.delete(fn)}
function startUpdates(ctx){
  let timer,disposed=false
  function publish(patch){
    if(disposed)return
    updateState={...updateState,...patch}
    for(const notify of updateListeners)notify()
  }
  function schedule(delay){
    clearTimeout(timer)
    if(!disposed&&updateState.auto)timer=setTimeout(()=>check(false),delay)
  }
  async function check(manual){
    if(disposed||updateState.busy||updateState.done)return
    clearTimeout(timer)
    publish({busy:true,message:'正在检查更新…'})
    try{
      const response=await fetch('/fairy-workspace/release'+(manual?'?manual=1':''),{cache:'no-store',signal:AbortSignal.timeout(20000)})
      const info=await response.json()
      if(!response.ok||info.current!==FAIRY_VERSION||typeof info.available!=='boolean')throw Error()
      publish({busy:false,info,message:info.available?'':'已是最新版本'})
      if(!disposed)try{localStorage.setItem(updateKey+'.checked',JSON.stringify({time:Date.now(),info}))}catch{}
      schedule(86400000)
    }catch{
      publish({busy:false,message:'检查失败，请确认网络连接后重试。'})
      schedule(3600000)
    }
  }
  async function install(info){
    if(disposed||updateState.busy||updateState.done||!info?.available||info!==updateState.info)return
    let installing=false
    publish({busy:true,message:'正在下载并校验安装包…'})
    try{
      const manager=ctx.remote?.pluginManager
      if(!manager?.installBundle){publish({message:'请从 GitHub 下载并手动安装。'});return}
      const {version,digest}=info
      const response=await fetch('/fairy-workspace/release-download',{method:'POST',headers:{'content-type':'application/json','x-fairy-action':'download'},body:JSON.stringify({version,digest}),signal:AbortSignal.timeout(150000)})
      const result=await response.json()
      if(!response.ok||result.version!==version||result.digest!==digest||!result.path.replaceAll('\\','/').endsWith('/'+digest+'/dsh-fairy-workspace-'+version+'.tgz'))throw Error()
      if(disposed)return
      installing=true
      publish({message:'校验通过，DSH 正在安装…'})
      const requestId=crypto.randomUUID()
      let reply=await manager.installBundle('file:'+result.path,{enabled:true,requestId})
      if(!reply?.ok&&manager.waitForInstall)reply=await manager.waitForInstall(requestId)
      const value=reply?.ok&&reply.value
      if(!value||value.error||value.bundle!==PKG||value.version!==version||!['applied','restart-required'].includes(value.application))throw Error()
      publish({done:true,message:value.application==='applied'?'已更新到 v'+version:'安装完成，保存工作后请重启 DSH。'})
      clearTimeout(timer)
    }catch{
      publish({message:installing?'无法确认安装成功，请到 DSH 插件页核对版本。必要时可从 GitHub 重装旧版。':'下载或校验失败，未安装。请重新检查更新或从 GitHub 下载。'})
    }finally{publish({busy:false});if(!updateState.done)schedule(86400000)}
  }
  function toggle(auto){
    try{localStorage.setItem(updateKey,auto?'on':'off')}catch{}
    publish({auto});schedule(0)
  }
  updater={check,install,toggle}
  let auto=true,cache
  try{auto=localStorage.getItem(updateKey)!=='off';cache=JSON.parse(localStorage.getItem(updateKey+'.checked'))}catch{}
  const age=Date.now()-cache?.time
  const fresh=cache?.info?.current===FAIRY_VERSION&&age>=0&&age<86400000
  publish({auto,busy:false,done:false,info:fresh?cache.info:null,message:''})
  schedule(fresh?86400000-age:0)
  return ()=>{disposed=true;clearTimeout(timer)}
}
function UpdateEntry({settings=false}){
  const state=React.useSyncExternalStore(subscribeUpdates,()=>updateState)
  const {info,auto,message,busy,done}=state
  const [open,setOpen]=useState(false), dialog=useRef(null)
  useLayoutEffect(()=>{if(open)dialog.current?.showModal()},[open])
  const available=info?.available&&!done
  const button=(label,onClick,disabled=false,className='')=>h('button',{type:'button',className,disabled,onClick:e=>{e.stopPropagation();onClick()}},label)
  const entry=settings?h('div',{className:'fw-check'},h('strong',null,'Fairy v'+FAIRY_VERSION),
    h('label',null,h('input',{type:'checkbox',checked:auto,onChange:e=>updater.toggle(e.target.checked)}),' 每天检查 GitHub 更新'),
    button('检查更新',()=>updater.check(true),busy||done),available&&button('查看 v'+info.version,()=>setOpen(true)),
    message&&h('span',{role:'status'},message),message&&!busy&&!done&&h('a',{href:releasePage+'latest',target:'_blank',rel:'noopener noreferrer'},'GitHub 发行页 ↗')):available&&button('↑ 可更新',()=>setOpen(true),false,'fw-update')
  if(!open)return entry||null
  const notes=String(info?.notes||'').split(/\n## 安装或升级/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|^#+ /gm,'').trim()
  const modal=h('dialog',{ref:dialog,className:'fw-release','aria-label':'Fairy 更新',onClose:()=>setOpen(false)},
    h('small',null,'FAIRY  /  v'+FAIRY_VERSION),h('h2',null,done?'更新状态':available?'发现新版本 v'+info.version:'检查更新'),
    available&&h('div',{className:'fw-notes'},notes||'请查看 GitHub 发行说明。'),
    available&&h('p',null,'确认后下载并校验安装包，更新当前配置的所有会话。个人设置保留，请先保存工作。'),
    message&&h('p',{role:'status'},message),
    h('footer',null,h('a',{href:releasePage+'latest',target:'_blank',rel:'noopener noreferrer'},'GitHub 发行页 ↗'),
      button(available&&!busy?'稍后':'关闭',()=>{dialog.current.close();setOpen(false)}),available&&button('立即更新',()=>updater.install(info),busy,'fw-install')))
  return h(React.Fragment,null,entry,createPortal?createPortal(modal,document.body):modal)
}

// Display-only preferences. Never change the model, its instructions or chat text.
const profileKey='fairy-workspace.display.v1'
const magpieURL='https://usemagpie.ai/'
const companionStyles={mixed:'随机混合',simple:'简洁',gentle:'温柔',playful:'俏皮'}
const factoryProfile={name:'Fairy',owner:'',quota:true,recommend:true,tip:true,companion:true,companionStyle:'mixed'}
const profileListeners=new Set()
function displayText(value){
  return typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,20).join(''):''
}
function normalizeProfile(input){
  return {name:displayText(input?.name)||'Fairy',owner:displayText(input?.owner),quota:input?.quota!==false,recommend:input?.recommend!==false,tip:input?.tip!==false,
    companion:input?.companion!==false,companionStyle:Object.keys(companionStyles).includes(input?.companionStyle)?input.companionStyle:'mixed'}
}
function readProfile(){
  try{return normalizeProfile(JSON.parse(localStorage.getItem(profileKey))||factoryProfile)}catch{return normalizeProfile(factoryProfile)}
}
let identity=readProfile()
function standbyText(en){return en?(identity.owner?'I’m here, '+identity.owner+'.':'I’m here.'):((identity.owner?identity.owner+'，':'')+'我在。')}
function updateProfile(value){
  identity=normalizeProfile(value)
  // Encode each scalar, so quotes, parentheses and CSS tokens are inert.
  document.documentElement.style.setProperty('--fw-name','"'+Array.from(identity.name,c=>'\\'+c.codePointAt(0).toString(16)+' ').join('')+'"')
  document.querySelectorAll('.evn-greeting strong').forEach(el=>{el.textContent=standbyText(el.parentElement.lang==='en')})
  document.querySelectorAll('.evn-head em').forEach(el=>{el.textContent=identity.name;el.title=identity.name})
  for(const listener of profileListeners)listener(identity)
}
function storeProfile(change){
  updateProfile({...identity,...change})
  try{localStorage.setItem(profileKey,JSON.stringify(identity));return true}catch{return false}
}
function installProfile(){
  updateProfile(readProfile())
  function onChange(e){if(e.key===profileKey||e.key===null)updateProfile(readProfile())}
  window.addEventListener('storage',onChange)
  return ()=>{window.removeEventListener('storage',onChange);document.documentElement.style.removeProperty('--fw-name')}
}
function useIdentity(){
  const [value,setValue]=useState(identity)
  useLayoutEffect(()=>{profileListeners.add(setValue);setValue(identity);return ()=>{profileListeners.delete(setValue)}},[])
  return value
}
function AssistantLabel(){return useIdentity().name}
function ProfilePanel(){
  const current=useIdentity(),[name,setName]=useState(current.name),[owner,setOwner]=useState(current.owner),[message,feedback]=useState('')
  useEffect(()=>{setName(current.name);setOwner(current.owner)},[current.name,current.owner])
  function save(changes){feedback(storeProfile({...changes,tip:false})?'已保存':'本次已生效，但浏览器未允许保存。')}
  const input=(label,value,set,placeholder)=>h('label',null,label,h('input',{className:'fz3-set-input',maxLength:20,placeholder,value,onChange:e=>set(e.target.value)}))
  const check=(key,label)=>h('label',null,h('input',{type:'checkbox',checked:current[key],onChange:e=>save({[key]:e.target.checked})}),label)
  return h('section',{className:'fw-profile'},h('div',{className:'fz3-set-card-title'},'个性化'),
    h('div',{className:'fw-pair'},input('助手名称',name,setName,'Fairy'),input('对你的称呼',owner,setOwner,'留空时省略称呼')),
    h('div',{className:'fz3-set-desc'},'仅更改界面显示和文字问候。预录音频中的称呼保持原样。'),
    h('div',{className:'fw-pair'},h('button',{type:'button',className:'fz3-set-btn',onClick:()=>save({name,owner})},'保存称呼'),
    h('button',{type:'button',className:'fz3-set-linkbtn',onClick:()=>{setName('Fairy');setOwner('');save({name:'Fairy',owner:''})}},'恢复默认称呼'),h('span',{role:'status'},message)),
    check('quota','在左下角显示 Magpie 模型额度'),current.quota&&check('recommend','额度不可用时显示 Magpie 使用提示'),
    h('div',{className:'fz3-set-desc'},'推荐搭配 ',h('a',{href:magpieURL,target:'_blank',rel:'noopener noreferrer'},'Magpie（官网与下载）'),' 使用。仅显示本机 Magpie 可确认的额度。其他功能无需安装 Magpie。'),
    h('div',{className:'fw-companion-controls'},check('companion','工作陪伴语'),current.companion&&h('label',null,'风格',
      h('select',{value:current.companionStyle,onChange:e=>save({companionStyle:e.target.value})},
        Object.entries(companionStyles).map(([value,label])=>h('option',{key:value,value},label))))),
    h('div',{className:'fz3-set-desc'},'每次新任务在右侧眼徽下显示一句随机提示。文案保存在本地，不消耗模型额度。'))
}
function DisplayHint(){
  const prefs=useIdentity()
  if(!prefs.tip)return null
  return h('div',{className:'fw-hint'},h('span',null,'在设置 → Fairy → 外观中自定义助手名称和称呼。'),h('button',{type:'button',onClick:()=>storeProfile({tip:false})},'知道了'))
}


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

    // Only the model projection is used. Never inspect prompts, account names or history.
    const evaModels = new Map()
    const evaNotify = () => window.dispatchEvent(new Event('eva:selection'))
    function evaRoute(value) {
      const s = String(value || '').trim().replace(/^magpie\//i,'')
      return /^[a-z0-9][a-z0-9._-]{0,79}\/[\p{L}\p{N}][\p{L}\p{N}._+:/-]{0,191}$/iu.test(s) && !/^(auto|group|magpie)\//i.test(s) ? s : ''
    }
    function evaProjectionRoute(s) {
      const provider = s?.provider?.id ?? s?.provider
      const fields = [s?.model?.id,s?.model,s?.modelId,s?.id].filter(v=>typeof v==='string' && v)
      const model = fields.find(v=>v.includes('/')) ?? fields[0]
      if (typeof model !== 'string') return ''
      if (/^magpie\//i.test(model) || !provider || /^magpie$/i.test(provider)) return evaRoute(model)
      if (typeof provider==='string' && !model.includes('/')) return evaRoute((/^chatgpt$/i.test(provider)?'codex':provider)+'/'+model)
      return ''
    }
    function evaLabelRoute(label) {
      const text = label.replace(/^(选择模型|select model)[，,:：\s]*(?:当前|current(?:ly)?)?[:：\s]*/i,'').split(/，推理|, reasoning/i)[0]
      const explicit = text.split(/[\s·，,：]+/).map(evaRoute).filter(Boolean)
      if (explicit.length===1) return explicit[0]
      const fields=text.split(/\s*·\s*/)
      if (fields.length!==2) return ''
      let [model,provider]=fields
      if (/^(chatgpt|codex|zcode)$/i.test(model)) [model,provider]=[provider,model]
      if (/^chatgpt$/i.test(provider)) provider='codex'
      if (/^magpie$/i.test(provider)) return ''
      return evaRoute(provider.toLowerCase().replace(/\s+/g,'-')+'/'+model.toLowerCase().replace(/\s+/g,'-'))
    }
    function EvaSelection({useProjection}) {
      const projection = useProjection('modelSelection')
      const route = evaProjectionRoute(projection?.next ?? projection?.lastUsed)
      const key = useRef(null)
      useLayoutEffect(() => {
        evaModels.set(key, route); evaNotify()
        return () => { evaModels.delete(key); evaNotify() }
      }, [route])
      return null
    }
    function evaCurrent() {
      const buttons = [...document.querySelectorAll('[aria-label^="选择模型"],[aria-label^="Select model" i]')].filter(b => b.getClientRects().length)
      const button = buttons.find(b => b.closest('form')?.contains(document.activeElement)) || (buttons.length === 1 ? buttons[0] : null)
      const label = button?.getAttribute('aria-label')?.split(/，推理|, reasoning/i)[0] || ''
      const visible = evaLabelRoute(label)
      if (buttons.length>1 || evaModels.size>1) return visible
      return evaModels.values().next().value || visible
    }
    function evaReset(ms) {
      const mins = Math.ceil(ms / 60000)
      const hrs = Math.round(ms / 3600000)
      return (hrs >= 24 ? Math.floor(hrs/24)+' 天'+(hrs%24 ? ' '+hrs%24+' 小时' : '') : mins < 60 ? mins+' 分钟' : hrs+' 小时')+'后重置'
    }
    function EvaQuota() {
      const prefs=useIdentity()
      return h(React.Fragment,null,h(DisplayHint),prefs.quota&&h(MagpieQuota,{prefs}))
    }
    function MagpieQuota({prefs}) {
      const [route, select] = useState(evaCurrent)
      const [snapshot, update] = useState(null)
      useLayoutEffect(() => {
        const sync = () => {if(!document.hidden)select(evaCurrent())}
        window.addEventListener('eva:selection', sync)
        const timer = setInterval(sync, 2200)
        document.addEventListener('visibilitychange',sync)
        sync()
        return () => { clearInterval(timer); window.removeEventListener('eva:selection', sync);document.removeEventListener('visibilitychange',sync) }
      }, [])
      const split=route.indexOf('/'), model=route.slice(split+1)
      useEffect(() => {
        if (!route) { update(null); return }
        let active = true, pending = false
        const controller = new AbortController()
        const query = new URLSearchParams({provider:route.slice(0,split),model})
        async function refresh() {
          if (pending || document.hidden) return
          pending = true
          try {
            const r = await fetch('/fairy-workspace/eva-quota?'+query, { cache:'no-store', signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]) })
            const data = r.ok ? await r.json() : null
            if (active) update({route,data})
          } catch { if (active) update({route,data:null}) }
          finally { pending = false }
        }
        refresh()
        const timer = setInterval(refresh,15000)
        document.addEventListener('visibilitychange',refresh)
        return () => { active=false; controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange',refresh) }
      },[route])
      const data = snapshot?.route === route ? snapshot.data : null
      const cards = data?.cards?.map(c=>({...c,windows:c.windows.filter(w=>w.reset==null || w.reset>Date.now())})).filter(c=>c.balance || c.windows.length) || []
      if(!cards.length&&(!route||snapshot?.route===route))return prefs.recommend?h('div',{className:'fw-hint'},
        h('span',null,route?'Magpie 暂未提供可确认的额度。':'当前模型暂无额度映射。'),
        h('a',{href:magpieURL,target:'_blank',rel:'noopener noreferrer'},'了解并安装 Magpie'),
        h('button',{type:'button',onClick:()=>storeProfile({recommend:false})},'不再提示')):null
      return h('div',{className:'eva-quota'},
        h('div',{className:'eq-line eq-head',title:route},h('strong',null,model),h('small',null,data?.source==='cache'?'MAGPIE · 供应商缓存':'MAGPIE')),
        !cards.length ? h('span',null,'读取额度中…') : h('div',{className:'eq-cards',key:route},
          cards.map(c=>h('div',{key:c.index,className:'eq-card'},
            data.total>1 && h('span',null,'可用账号 '+c.index+' / '+data.total),
            c.balance && h('div',{className:'eq-line'},'剩余余额',h('strong',null,c.balance.value+' '+c.balance.unit)),
            c.windows.map((w,i)=>h('div',{key:i,className:'eq-window',style:{'--gauge':w.remaining<30?'#ffbc50':i%2?'#8dd4f8':'#d8fa00'}},
              h('div',{className:'eq-line'},h('strong',null,w.label),h('span',null,'剩余 ',h('b',null,w.remaining+'%'))),
              h('div',{className:'eq-bar'},h('div',{style:{width:w.remaining+'%'}})),
              h('div',{className:'eq-line'},h('code',null,w.limit ? w.count.toLocaleString('en-US')+' / '+w.limit.toLocaleString('en-US') : ''),w.reset && h('span',{title:new Date(w.reset).toLocaleString()},evaReset(w.reset-Date.now())))
            ))
          ))
        )
      )
    }

    function makeEvaHero() {
      const el = document.createElement('div')
      el.className = 'evn-hero'
      const uid = 'evn-' + Math.random().toString(36).slice(2) + '-'
      // Scope every definition and clip reference, including multiple open panels.
      const eye = FAIRY_EYE_SVG.replace(/id="([^"]+)"/g, 'id="'+uid+'$1"').replace(/url\(#/g, 'url(#'+uid)
      let seed = 763
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
      let dust = '', rings = ''
      for (let i=0; i<150; i++) {
        dust += '<circle cx="'+random()*480+'" cy="'+random()*214+'" r="'+(.32+random()**5*1.2)+'" opacity="'+(.18+random()*.7)+'"/>'
      }
      for (const [r,c,w,d] of [[98,'#5697f362',1,'160 12 7 20'],[92,'#96ccffac',4,'1 6'],[83,'#608aff99',1,'90 8 24 10'],[79,'#77edff',2,'41 96 6 104'],[71,'#7ccfff80',1,'20 3'],[60,'#e3fbff',1,'120 64']]) {
        rings += '<circle cx="0" cy="0" r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
      }
      el.innerHTML = '<div class="evn-head"><div><em></em>任务网络 <small>// H.D.D Ⅲ</small></div><span role="status"></span><button type="button" aria-expanded="true" aria-controls="'+uid+'sky" aria-label="折叠眼徽"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 10L8 5L13 10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></div>' +
        '<div id="'+uid+'sky" class="evn-sky" aria-hidden="true"><svg class="evn-dust" viewBox="0 0 480 214" preserveAspectRatio="none" fill="#99ddff">'+dust+'</svg>' +
        '<div class="evn-feed"><div></div></div><div class="evn-feed evn-right"><div></div></div>' +
        '<svg class="evn-scope" viewBox="-107 -103 214 214" fill="none"><g>'+rings+'</g><path stroke="#77edff" d="M-135 0H-65 M0 65V111"/><path stroke="#b993ff" d="M65 0H135"/><g fill="#bcf6ff">'+[-121,-98,-74,74,98,121].map(x=>'<circle cx="'+x+'" r="2"/>').join('')+'</g><circle class="evn-return" r="70" stroke="#b7ffff" stroke-width="2"/></svg>' +
        '<div class="evn-eye">'+eye+'</div><div class="evn-tag"> · ONLINE</div></div>'
      el.querySelector('em').textContent=identity.name
      el.querySelector('.evn-scope').setAttribute('viewBox','-107 -107 214 214')
      el.querySelector('.evn-scope path').setAttribute('d','M-135 0H-65 M0 65V83 M0 102V120')
      const button = el.querySelector('button'), status = el.querySelector('[role=status]')
      const feeds = el.querySelectorAll('.evn-feed div'), tag = el.querySelector('.evn-tag')
      button.onclick = () => {
        const closed = el.classList.toggle('evn-folded')
        button.setAttribute('aria-expanded', String(!closed))
        button.setAttribute('aria-label', closed ? '展开眼徽' : '折叠眼徽')
      }
      const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0
      let previous = '', lastSignal, wasBusy = false
      el.refresh = (state = {}) => {
        const [running, children, jobs, waiting, errors, done, signal] = ['running','children','jobs','waiting','errors','done','signal'].map(k=>count(state[k]))
        const busy = !!(running || jobs)
        const mode = errors ? 'error' : busy ? 'active' : waiting ? 'wait' : done ? 'done' : 'idle'
        const current = [running,children,jobs,waiting,errors,done].join('/')
        if (current !== previous) {
          const summary = errors ? '异常 '+errors : busy ? (running > 1 ? '并行中 ' : running ? '运行中 ' : '后台运行 ')+(running || jobs) : waiting ? '空闲 '+waiting : done ? '已完成 '+done : '待机'
          status.textContent = summary
          tag.textContent = ' · '+({error:'ALERT',wait:'WAITING',active:'ONLINE',done:'COMPLETE',idle:'STANDBY'})[mode]
          el.dataset.mode = mode
          el.classList.toggle('evn-busy',busy)
          // No task titles, arguments, commands, file names or tool output enter this layer.
          const lines = ['RUNNING   / '+running,'子代理  ·  '+children,'JOBS      / '+jobs,'空闲     · '+waiting,'COMPLETE  / '+done,'异常     · '+errors]
          const right = ['TASKS  //  '+mode.toUpperCase(),'后台运行 · '+jobs,'AGENTS  / '+children,'已完成 · '+done,'IDLE    / '+waiting,'运行中 · '+running]
          ;[lines,right].forEach((list,i)=>{feeds[i].textContent = list.concat(list,list,list).join('\n')})
          previous = current
        }
        if (busy && !wasBusy) el.dataset.blink = el.dataset.blink === 'a' ? 'b' : 'a'
        if (lastSignal !== undefined && signal > lastSignal) el.dataset.pulse = el.dataset.pulse === 'a' ? 'b' : 'a'
        lastSignal = signal
        wasBusy = busy
      }
      el.refresh()
      lastSignal = undefined
      return el
    }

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

function evnSpace(panel,canvas,eye){
  const host=panel.parentElement,controls=canvas.querySelector('[data-graph-controls]')
  const stream=evnStream(panel),head=eye.querySelector('.evn-head'),foldEye=head.querySelector('button')
  const make=(parent,cls,label,html)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=html;parent.append(b);return b}
  const tree=make(head,'evn-tree','切换到树状图','<svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M10 6v4M4 14v-4h12v4"/><rect x="7" y="2" width="6" height="4" rx="1"/><rect x="1.5" y="14" width="5" height="4" rx="1"/><rect x="13.5" y="14" width="5" height="4" rx="1"/></svg>')
  const more=make(head,'evn-more','视图选项','⋮')
  const menu=document.createElement('div');menu.className='evn-menu';menu.hidden=true;panel.append(menu)
  menu.append(foldEye);foldEye.textContent='折叠眼徽';foldEye.addEventListener('click',()=>{foldEye.textContent=foldEye.getAttribute('aria-label');closeMenu()})
  const jobs=make(eye,'evn-jobs','后台任务','<span>›_</span> 后台任务 <b>00</b> ›<small>运行中 0</small>')
  const archive=make(panel,'evn-archive','展开已完成任务','')
  const scale=document.createElement('div');scale.className='evn-scale';panel.append(scale)
  const beam=document.createElementNS('http://www.w3.org/2000/svg','svg');beam.classList.add('evn-stem');beam.setAttribute('aria-hidden','true');beam.innerHTML='<path fill="none" stroke="#81deff"/><circle r="2" fill="#b5ffff"/>';canvas.prepend(beam)
  const bar=()=>host.querySelector('section[class*="_jobsDrawer"] button[class*="_jobsDrawerBar"]')
  const toggle=()=>controls.querySelector('[aria-pressed]')
  let timer
  function closeMenu(){menu.hidden=true;more.setAttribute('aria-expanded','false')}
  function drawer(open){panel.classList.toggle('evn-open',open);jobs.setAttribute('aria-expanded',String(open));if(open&&bar()?.getAttribute('aria-expanded')==='false')bar().click()}
  function outside(e){if(!menu.contains(e.target)&&!more.contains(e.target))closeMenu();if(!jobs.contains(e.target)&&!e.target.closest('[class*="_jobsDrawer"],[role="dialog"],[role="menu"]'))drawer(false)}
  function escape(e){if(e.key==='Escape'){if(!menu.hidden)more.focus();closeMenu();drawer(false)}}
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape)
  more.onclick=()=>{drawer(false);menu.hidden=!menu.hidden;more.setAttribute('aria-expanded',String(!menu.hidden))}
  tree.onclick=()=>controls.querySelector('button')?.click()
  jobs.onclick=()=>drawer(!panel.classList.contains('evn-open'))
  const grouped=()=>!!canvas.querySelector('[data-graph-node][class*="_nodeFold"]')
  archive.onclick=()=>{
    const button=toggle(),reset=!grouped()&&button?.getAttribute('aria-pressed')==='true'
    button?.click()
    // The host can retain its folded preference after every group was individually opened.
    if(reset)requestAnimationFrame(()=>{if(panel.isConnected&&archive.isConnected&&toggle()?.getAttribute('aria-pressed')==='false')toggle().click()})
  }
  for(const [i,label] of ['缩小','放大','恢复自适应'].entries())make(menu,'evn-option',label,label).onclick=()=>{controls.querySelectorAll('button')[i+2]?.click();if(i===2)closeMenu()}
  function flash(){scale.textContent=canvas.querySelector('[data-evn-scale]')?.dataset.evnScale||'';scale.hidden=false;clearTimeout(timer);timer=setTimeout(()=>scale.hidden=true,850)}
  scale.hidden=true
  const watch=new MutationObserver(records=>{if(records.some(r=>r.attributeName==='data-evn-scale')&&canvas.dataset.evnFit==='manual')flash();if(records.some(r=>r.attributeName==='aria-pressed'))updateFold();if(panel.classList.contains('evn-open')&&bar()?.getAttribute('aria-expanded')==='false')drawer(false)})
  watch.observe(host,{subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-expanded','data-evn-scale']})
  let stats={}
  function updateFold(){
    const folded=grouped(),action=folded?'展开已收起任务':stats.waiting?'收起非运行任务':'收起已结束任务'
    const {children,done,waiting,errors}=stats,canFold=!!(done||waiting||errors)
    const pad=n=>String(n||0).padStart(2,'0')
    archive.hidden=!canFold&&!children;archive.disabled=!canFold
    archive.textContent=children?`子代理运行中 ${pad(children)}　/　已完成 ${pad(done)}`+(canFold?(folded?'　⌄':'　⌃'):''):(folded?'⌄　':'⌃　')+action+'　'+pad(done+waiting+errors)
    archive.setAttribute('aria-label',canFold?action:archive.textContent);archive.title=canFold?action:''
  }
  updateFold()
  return {update(counts,total){stream.update(counts);jobs.disabled=!total;jobs.querySelector('b').textContent=String(total).padStart(2,'0');jobs.querySelector('small').textContent='运行中 '+counts.jobs;jobs.setAttribute('aria-label',`后台任务 ${total}，运行中 ${counts.jobs}`);if(!total)drawer(false);stats={...counts};const rootState=canvas.querySelector('[data-depth="0"] [data-card-bar]')?.dataset.cardBar;const key={done:'done',idle:'waiting',error:'errors'}[rootState];if(key&&stats[key])stats[key]--;updateFold()},dispose(){watch.disconnect();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);clearTimeout(timer);stream.dispose();menu.remove();archive.remove();scale.remove();beam.remove();panel.classList.remove('evn-open')}}
}

// Fit the actual card bounds, excluding controls and the header/drawer. Preserve the
// native pan/zoom handlers by composing their relative transforms after a gesture.
function evnFitBox(w,h,bar,boxes){
  if(!boxes.length||w<40||h<bar+30)return null
  const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y))
  const width=Math.max(...boxes.map(b=>b.x+b.w))-x,height=Math.max(...boxes.map(b=>b.y+b.h))-y
  const free=h-bar, k=Math.min(1.27,(w-28)/width,(free-24)/height)
  if(!Number.isFinite(k)||k<=0)return null
  return {x:(w-width*k)/2-x*k,y:(free-height*k)/2-y*k,k}
}
function evnManual(n,origin,fit){
  const ratio=n.k/origin.k
  return {x:n.x+(fit.x-origin.x)*ratio,y:n.y+(fit.y-origin.y)*ratio,k:fit.k*ratio}
}
function evnMoved(p,n,w,h,time){
  return !!p && p.w===w && p.h===h && time<=p.until && (p.zoom ? n.k!==p.start.k : n.k===p.start.k && (n.x!==p.start.x||n.y!==p.start.y))
}
function evnArrange(inner,cards){
  const root=cards.find(c=>c.dataset.depth==='0'),kids=cards.filter(c=>c!==root)
  const flat=!!root&&kids.every(c=>c.dataset.depth==='1'&&!c.className.includes('_nodeWorkflow'))
  const set=(el,key,value)=>{if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value)}
  inner.classList.toggle('evn-flat',flat)
  const edges=[...inner.querySelectorAll('svg[class*="_edges"] > path')]
  if(!flat){for(const p of edges)if(p.style.d)p.style.removeProperty('d');return cards.map(c=>({x:parseFloat(c.style.left),y:parseFloat(c.style.top),w:c.offsetWidth,h:c.offsetHeight}))}
  const boxes=new Map()
  function place(c,x,y,w,h,i){
    for(const [key,v] of Object.entries({nx:x,ny:y,nw:w,nh:h}))set(c,'--'+key,v+'px')
    if(i)set(c,'--seq','"'+String(i).padStart(2,'0')+' "')
    boxes.set(c,{x,y,w,h})
  }
  place(root,63,0,311,108,0)
  const start=boxes.get(root);start.h=root.offsetHeight
  let top=start.h+42
  for(let i=0;i<kids.length;i+=2){
    const pair=kids.slice(i,i+2)
    pair.forEach((c,j)=>place(c,pair.length===1?119:j*238,top,199,78,i+j+1))
    for(const c of pair)boxes.get(c).h=c.offsetHeight
    top+=Math.max(...pair.map(c=>boxes.get(c).h))+24
  }
  evaLinkTargets(cards,edges).forEach((c,i)=>{
    const b=boxes.get(c),p=edges[i];if(!b||c===root)return
    const x=218.5,y=start.h,end=b.x+b.w/2,mid=b.y+b.h/2
    const d=end===x?`M ${x} ${y} V ${b.y}`:b.y===y+42?`M ${x} ${y} C ${x} ${y+20} ${end} ${y+16} ${end} ${b.y}`:`M ${x} ${y} V ${mid-18} Q ${x} ${mid} ${end<x?199:238} ${mid}`
    set(p,'d',`path("${d}")`)
  })
  return cards.map(c=>boxes.get(c))
}
function evnResponsive(canvas){
  const inner=canvas.querySelector('[class*="_canvasInner"]'),controls=canvas.querySelector('[data-graph-controls]')
  if(!inner||!controls)return ()=>{}
  const level=controls.querySelector('[class*="_controlZoomLevel"]')
  let origin,anchor,current,drag,root,pending,queued=0
  const read=()=>{const m=new DOMMatrixReadOnly(inner.style.transform||undefined);return {x:m.e,y:m.f,k:m.a||1}}
  const fitButton=controls.querySelector('button:last-child')
  const caption=fitButton?.title
  if(fitButton)fitButton.title='自适应 · 双击画布也可恢复'
  function render(){
    queued=0
    if(canvas.parentElement?.classList.contains('evn-paused'))return
    const cards=Array.from(inner.querySelectorAll('[data-graph-node]'))
    const id=cards.find(c=>c.dataset.depth==='0')?.dataset.graphNode
    if(root!==id){origin=null;pending=null;root=id}
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const boxes=evnArrange(inner,cards)
    const bar=0
    const fit=evnFitBox(w,h,bar,boxes)
    if(!fit){canvas.removeAttribute('data-evn-fit');return}
    const native=read()
    if(evnMoved(pending,native,w,h,performance.now())){origin=pending.start;anchor=pending.anchor;pending=null}
    current=origin?evnManual(native,origin,anchor):fit
    if(!origin)current.y=Math.min(current.y,26-Math.min(...boxes.map(b=>b.y))*current.k)
    const {k,x,y}=current
    const stem=canvas.querySelector('.evn-stem'),box=boxes[cards.findIndex(c=>c.dataset.depth==='0')]
    if(stem&&box){const cx=x+(box.x+box.w/2)*k,cy=y+box.y*k,d=`M ${w/2} 0 Q ${w/2} ${cy/2} ${cx} ${cy}`;if(stem.querySelector('path').getAttribute('d')!==d){stem.querySelector('path').setAttribute('d',d);stem.querySelector('circle').setAttribute('cx',cx);stem.querySelector('circle').setAttribute('cy',cy)}}
    canvas.style.setProperty('--evn-view',`translate(${x}px,${y}px) scale(${k})`)
    canvas.dataset.evnFit=origin?'manual':'auto'
    if(level&&level.dataset.evnScale!==Math.round(k*100)+'%')level.dataset.evnScale=Math.round(k*100)+'%'
  }
  const schedule=()=>{if(!queued)queued=requestAnimationFrame(render)}
  function manual(e){
    if(origin||!current||e?.deltaY===0)return
    const zoom=e?.type!=='pointermove',now=performance.now()
    if(!pending||pending.until<now||pending.zoom!==zoom)pending={start:read(),anchor:current,w:canvas.clientWidth,h:canvas.clientHeight,zoom}
    pending.until=now+140
  }
  function auto(){pending=null;origin=null;schedule()}
  function down(e){if(e.button===0&&!e.target.closest('[data-graph-node],[data-graph-controls]'))drag=[e.clientX,e.clientY]}
  function move(e){if(drag&&e.buttons===1&&Math.abs(e.clientX-drag[0])+Math.abs(e.clientY-drag[1])>4)manual(e)}
  function up(){drag=null}
  function click(e){const b=e.target.closest('button');if(!b)return;if(b===fitButton)auto();else if(['+','−','-'].includes(b.textContent.trim()))manual()}
  function double(e){if(!e.target.closest('[data-graph-node],[data-graph-controls]'))auto()}
  const handlers=[[canvas,'wheel',manual],[controls,'click',click],[canvas,'dblclick',double],[canvas,'pointerdown',down],[window,'pointermove',move],[window,'pointerup',up],[window,'pointercancel',up]]
  for(const [target,name,fn] of handlers)target.addEventListener(name,fn,{capture:true,passive:true})
  const resize=new ResizeObserver(schedule);[canvas,controls,inner].forEach(n=>resize.observe(n))
  const observer=new MutationObserver(records=>{if(records.some(r=>r.attributeName!=='style'||r.target.localName!=='path'))schedule()})
  observer.observe(inner,{attributes:true,attributeFilter:['style','data-graph-node','d','data-card-bar'],subtree:true,childList:true,characterData:true})
  observer.observe(canvas.parentElement,{attributes:true,attributeFilter:['class']})
  schedule()
  return ()=>{
    resize.disconnect();observer.disconnect();cancelAnimationFrame(queued)
    for(const [target,name,fn] of handlers)target.removeEventListener(name,fn,true)
    if(fitButton)fitButton.title=caption
    canvas.style.removeProperty('--evn-view');delete canvas.dataset.evnFit
    if(level)delete level.dataset.evnScale
    inner.classList.remove('evn-flat');inner.querySelectorAll('svg[class*="_edges"] > path').forEach(p=>p.style.removeProperty('d'))
    inner.querySelectorAll('[data-graph-node]').forEach(c=>['--nx','--ny','--nh','--nw','--seq'].forEach(k=>c.style.removeProperty(k)))
  }
}

// Enhance only Better Sidebar's graph. The tree, viewport, job controls and cards remain native.
function evaJobCount(label) {
  return Number(label.match(/(\d+)\s*(?:运行中|running\b)/i)?.[1] || 0)
}
function evaLinkTargets(nodes, paths) {
  // Native paths and cards share unscaled coordinates, even while the viewport is panned.
  const ends = new Map(nodes.map(n => [`${Math.round(parseFloat(n.style.left)+parseFloat(n.style.width)/2)}:${Math.round(parseFloat(n.style.top))}`,n]))
  return paths.map(p=>{
    const m=p.getAttribute('d')?.match(/L\s+([-+.\de]+)\s+([-+.\de]+)\s*$/i)
    return m && ends.get(`${Math.round(+m[1])}:${Math.round(+m[2])}`)
  })
}
function evaNetwork(canvas) {
  const panel=canvas.parentElement, host=panel.parentElement
  const eye=makeEvaHero()
  const caption=evnCompanion(eye,canvas.getAttribute('aria-label')==='Workflow graph')
  panel.classList.add('evn-panel'); canvas.classList.add('evn-canvas'); panel.prepend(eye)
  const space=evnSpace(panel,canvas,eye),releaseFit=evnResponsive(canvas)
  const flows=new Map(), svgNS='http://www.w3.org/2000/svg'
  let active=false, previous=new Map(), root, frame=0, signal=0, last='', priorDone=0
  function remove(id) {
    const flow=flows.get(id)
    if (!flow) return
    clearTimeout(flow.timeout); flow.path.remove(); flows.delete(id)
  }
  function pulse(id,svg,d,back) {
    let flow=flows.get(id)
    if (!flow || flow.back!==back || flow.path.parentNode!==svg) {
      remove(id)
      const path=document.createElementNS(svgNS,'path')
      path.setAttribute('class','evn-flow'+(back?' evn-back':'')); path.setAttribute('pathLength','100')
      path.setAttribute('d',d); svg.appendChild(path)
      flow={path,back,timeout:back?setTimeout(()=>remove(id),930):0}; flows.set(id,flow)
    } else if(flow.path.getAttribute('d')!==d) flow.path.setAttribute('d',d)
  }
  function sync() {
    frame=0
    if(!active || !canvas.isConnected) return
    const cards=[...canvas.querySelectorAll('[data-graph-node]')]
    const nextRoot=cards.find(c=>c.dataset.depth==='0')?.dataset.graphNode
    if(root!==nextRoot){for(const id of flows.keys())remove(id);previous.clear();root=nextRoot;signal=0;last=''}
    const counts={running:0,children:0,waiting:0,errors:0,done:0,jobs:evaJobCount(host.querySelector('[class*="_jobsDrawerCount"]')?.textContent || '')}
    const next=new Map(), completedGroups=new Set()
    let index=0
    for(const card of cards){
      const id=card.dataset.graphNode, bar=card.querySelector('[data-card-bar]')
      const state=bar?.dataset.cardBar || 'unknown'
      const folded=card.className.includes('_nodeFold')
      if(card.className.includes('_nodeWorkflow'))continue
      card.toggleAttribute('data-evn-violet',id!==root && !folded && index++%2===1)
      if(folded){
        const tally=card.getAttribute('aria-label')||''
        const done=Number(tally.match(/✓\s*(\d+)\s*(?:已完成|completed)/i)?.[1]||0)
        counts.done+=done
        if(done)completedGroups.add(id)
        counts.errors+=Number(tally.match(/(?:出错|Error)\s*(\d+)/i)?.[1]||0)
        counts.waiting+=Number(tally.match(/(\d+)\s*待命|Idle\s*(\d+)/i)?.slice(1).find(Boolean)||0)
        continue
      }
      if(state==='running'){ counts.running++; if(id!==root)counts.children++ }
      if(state==='error')counts.errors++
      if(state==='idle')counts.waiting++
      if(state==='done')counts.done++
      if(id!==root && previous.get(id)?.state==='running' && state==='done')signal++
      next.set(id,{state,d:previous.get(id)?.d})
    }
    const svg=canvas.querySelector('[class*="_canvasInner"] > svg[class*="_edges"]')
    const paths=svg?[...svg.querySelectorAll(':scope > path:not(.evn-flow)')]:[]
    const seen=new Set()
    const targets=evaLinkTargets(cards,paths)
    targets.forEach((card,i)=>{
      const path=paths[i],id=card?.dataset.graphNode,item=next.get(id)
      const running=item?.state==='running'
      path.dataset.evnEdge=running?(card.hasAttribute('data-evn-violet')?'violet':'blue'):'quiet'
      if(!item)return
      item.d=path.getAttribute('d');seen.add(id)
      if(running)pulse(id,svg,item.d,false)
      else if(item.state==='done' && (previous.get(id)?.state==='running'||flows.get(id)?.back))pulse(id,svg,item.d,true)
      else remove(id)
    })
    // An aggregate can confirm an increase but cannot identify a particular child.
    const gone=[...previous].filter(([id,v])=>id!==root&&v.state==='running'&&!next.has(id))
    if(svg && root && completedGroups.size && gone.length && counts.done-priorDone===gone.length &&
      [...next].every(([id,v])=>previous.get(id)?.state===v.state)){
      const groupIndex=targets.findIndex(c=>completedGroups.has(c?.dataset.graphNode))
      if(completedGroups.size===1 && groupIndex>=0)pulse('evn:aggregate',svg,paths[groupIndex].getAttribute('d'),true)
      signal++
    }
    priorDone=counts.done
    for(const [id,flow] of flows)if(!seen.has(id)&&!flow.back)remove(id)
    previous=next
    const total=Number(host.querySelector('[class*="_jobsDrawerCount"]')?.textContent.match(/\d+/)?.[0]||0)
    const alone=!!root&&next.get(root)?.state==='running'&&!counts.children&&!cards.some(c=>c.className.includes('_nodeWorkflow'))
    panel.classList.toggle('evn-solo',alone)
    caption.graph(root,next.get(root)?.state,counts.children)
    const signature=JSON.stringify([counts,signal,total,cards.length,completedGroups.size])
    if(signature!==last){eye.refresh({...counts,signal});space.update(counts,total);last=signature}
  }
  function schedule(){if(active&&!frame)frame=requestAnimationFrame(sync)}
  const mo=new MutationObserver(records=>{
    if(records.some(r=>!eye.contains(r.target)&&!r.target.classList?.contains('evn-flow') && (r.type!=='characterData'||r.target.parentElement?.closest('[class*="_jobsDrawerCount"]'))))schedule()
  })
  let visible=false
  function visibility(){
    active=visible&&!document.hidden
    panel.classList.toggle('evn-paused',!active)
    mo.disconnect()
    if(active){mo.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-card-bar','data-running','d','data-graph-node']});schedule()}
  }
  const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;visibility()})
  io.observe(panel);document.addEventListener('visibilitychange',visibility);visibility()
  return ()=>{
    active=false;cancelAnimationFrame(frame);io.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',visibility)
    for(const id of flows.keys())remove(id)
    caption.dispose();releaseFit();space.dispose();eye.remove();panel.classList.remove('evn-panel','evn-paused','evn-solo');canvas.classList.remove('evn-canvas')
    canvas.querySelectorAll('[data-evn-edge]').forEach(p=>delete p.dataset.evnEdge)
    canvas.querySelectorAll('[data-evn-violet]').forEach(c=>delete c.dataset.evnViolet)
  }
}
const evnListeners=new Set()
let evnWorking=false
// Keep only a small, in-memory selection per session. Reopening the graph or
// returning from a pending confirmation should not reroll the current line.
const evnPhrases={
  simple:[['#，正在工作…','# is working…'],['# 正在处理任务…','# is on it…'],['# 正在分析…','# is analyzing…']],
  gentle:[['@交给 # 吧…','@leave it to #…'],['@不用着急，# 在呢…','@take your time. # is here…'],['去喝口水吧，这里有 #…','Take a sip of water. # is on it…'],['# 陪你一步步来…','# is with you, step by step…']],
  playful:[['# 的小脑袋正在高速运转…','# is thinking at warp speed…'],['嘘，# 正在集中精神…','Shh, # is focusing…'],['# 正在努力营业中…','# is hard at work…']]
}
evnPhrases.mixed=Object.values(evnPhrases).flat()
const evnTasks=new Map()
let evnCurrent=null,evnLastLine=null
function evnTrack(id,status,turn){
  let task=evnTasks.get(id)
  const running=status==='running'||status==='waiting'
  if(!task || (running && (!task.active || (turn!=null && task.turn!=null && turn!==task.turn)))){
    task={id,prior:task?.line}
  }
  if(turn!=null)task.turn=turn
  task.active=running
  task.status=status
  if(running && (!task.line || task.style!==identity.companionStyle)){
    task.style=identity.companionStyle
    const options=evnPhrases[task.style].filter(line=>line!==task.prior && line!==evnLastLine)
    task.line=evnLastLine=options[Math.floor(Math.random()*options.length)]
  }
  evnTasks.delete(id);evnTasks.set(id,task)
  if(evnTasks.size>64)evnTasks.delete(evnTasks.keys().next().value)
  return task
}
function evnCompanion(hero,en){
  const label=document.createElement('div'),text=document.createElement('span'),dots=document.createElement('span')
  label.className='evn-companion';label.lang=en?'en':'zh';label.setAttribute('role','status')
  dots.className='evn-ellipsis';label.append(text,dots);hero.append(label)
  const standby=hero.querySelector('.evn-greeting')
  let graphId,graphState,children=0
  function render(){
    const status=evnCurrent?.status || graphState
    const template=status==='waiting'?['@# 在等你确认','@# needs your confirmation']:
      status==='failed'?['# 遇到了问题，请查看任务详情','# hit a problem. Check the task details.']:
      children>1?['# 正在协调大家的工作…','# is coordinating the team…']:
      children && status!=='running'?['# 正在跟进子任务…','# is tracking the subtasks…']:
      status==='running'?evnTrack(evnCurrent?.id??graphId,status).line:
      status==='done'?['# 已完成任务','# finished the task']:null
    const show=identity.companion && !!template
    hero.classList.toggle('evn-has-companion',show)
    label.hidden=!show
    if(standby)standby.setAttribute('aria-hidden',String(show||evnWorking))
    if(!show)return
    const prefix=identity.owner?identity.owner+(en?', ':'，'):''
    const line=template[en?1:0].replace(/[#@]/g,key=>key==='#'?identity.name:prefix)
    if(label.title===line)return
    label.title=line;text.textContent=line.replace(/…$/,'');dots.textContent=line.endsWith('…')?'…':''
  }
  evnListeners.add(render);profileListeners.add(render);render()
  return {
    graph(id,state,count){
      graphId=id;graphState=state==='error'?'failed':state;children=count
      if(!evnCurrent && id)evnTrack(id,graphState)
      render()
    },
    dispose(){evnListeners.delete(render);profileListeners.delete(render)}
  }
}
function evnSessionState(id,running,status,turn){
  evnCurrent=id?evnTrack(id,status || (running?'running':'idle'),turn):null
  evnWorking=!!id&&running===true
  for(const update of evnListeners)update(evnWorking)
}
function evaStandby(notice){
  const hero=makeEvaHero(),sky=hero.querySelector('.evn-sky')
  hero.querySelector('.evn-head').remove()
  sky.querySelector('.evn-dust').setAttribute('viewBox','0 0 480 740')
  sky.querySelectorAll('.evn-dust circle').forEach(dot=>dot.setAttribute('cy',Number(dot.getAttribute('cy'))*740/214))
  sky.querySelectorAll('.evn-feed,.evn-tag').forEach(n=>n.remove())
  sky.querySelector('.evn-scope path').setAttribute('d','M-140 0H-65')
  const english=notice.textContent.trim()==='No subagents'
  const greeting=document.createElement('div')
  greeting.className='evn-greeting'
  greeting.lang=english?'en':'zh'
  greeting.innerHTML='<strong></strong><span></span>'
  greeting.firstChild.textContent=standbyText(english)
  greeting.lastChild.textContent=english?'Take your time. We can start whenever you’re ready.':'慢慢来，等你准备好了，我们一起开始。'
  hero.append(greeting);notice.classList.add('evn-standby');notice.append(hero)
  let visible=false
  const stream=evnStream(notice)
  const update=working=>{
    notice.classList.toggle('evn-solo',working)
    stream.update({running:working?1:0})
  }
  evnListeners.add(update);update(evnWorking)
  const caption=evnCompanion(hero,english)
  const pause=()=>{const paused=!visible||document.hidden;hero.classList.toggle('evn-rest',paused);notice.classList.toggle('evn-paused',paused)}
  const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;pause()})
  io.observe(notice);document.addEventListener('visibilitychange',pause);pause()
  return ()=>{caption.dispose();evnListeners.delete(update);stream.dispose();io.disconnect();document.removeEventListener('visibilitychange',pause);hero.remove();notice.classList.remove('evn-standby','evn-paused','evn-solo')}
}
function installEvaNetwork() {
  const selector='[class*="_graphView"] > [role="group"]:is([aria-label="工作流图"],[aria-label="Workflow graph"])'
  const empty='[data-sidebar-surface="tasks"] > [data-kind="empty"][class*="_noticePage"]'
  const match=selector+','+empty+', [data-graph-controls]',mounted=new Map(),idle=new Map()
  function scan(){
    for(const [notice,dispose] of idle)if(!notice.isConnected||!notice.matches(empty)||!notice.querySelector('.evn-hero')){dispose();idle.delete(notice)}
    for(const notice of document.querySelectorAll(empty))if(!idle.has(notice)&&['暂无子代理','No subagents'].includes(notice.textContent.trim()))idle.set(notice,evaStandby(notice))
    for(const [canvas,dispose] of mounted)if(!canvas.isConnected||!canvas.matches(selector)){dispose();mounted.delete(canvas)}
    for(const canvas of document.querySelectorAll(selector))if(!mounted.has(canvas)&&canvas.querySelector('[data-graph-controls]'))mounted.set(canvas,evaNetwork(canvas))
  }
  const observer=new MutationObserver(records=>{
    if([...mounted.keys(),...idle.keys()].some(c=>!c.isConnected)||records.some(r=>idle.has(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(match)||n.querySelector(match)))))scan()
  })
  observer.observe(document.body,{subtree:true,childList:true});scan()
  return ()=>{observer.disconnect();for(const dispose of [...mounted.values(),...idle.values()])dispose();mounted.clear();idle.clear();evnTasks.clear();evnCurrent=evnLastLine=null;evnWorking=false}
}

function evaWorkspaceModel(ws, sessions, statuses, visits = {}) {
  const rows = sessions.byId, archived = new Set(ws.archivedSessionIds)
  let current = Object.values(rows).find(r => r.retainedBy?.mainView > 0)
  const child = r => r?.origin === 'side' || r?.origin === 'subagent'
  const seen = new Set()
  while (child(current) && rows[current.parentId] && !seen.has(current.id)) {
    seen.add(current.id)
    current = rows[current.parentId]
  }
  const owners = new Map()
  for (const w of ws.items) for (const id of w.sessionIds) owners.set(id,w)
  const items = []
  for (const r of Object.values(rows)) {
    if (child(r) || archived.has(r.id) || (r.blank && r !== current)) continue
    const owner = owners.get(r.id), state = statuses.get(r.id)
    const waiting = Boolean(state?.pendingInteraction?.kind)
    const status = waiting ? 'waiting' : (state?.running ?? r.running) ? 'running'
      : state?.completionUnread && !state.completionFailed ? 'done' : 'idle'
    items.push({id:r.id, title:r.blank ? '新会话' : r.title?.trim() || '未命名会话',
      wid:owner?.workspaceId ?? '', workspace:owner?.title?.trim() || owner?.path?.split(/[\\/]/).filter(Boolean).pop() || '未分组',
      time:Math.max(r.updatedAt || 0, visits[r.id] || 0), status})
  }
  return {active:current?.id, items:items.sort((a,b) => b.time-a.time)}
}
function evaRememberTab(ids, active) {
  return !active || ids.includes(active) ? ids : [...ids,active]
}

function EvaTabs({items, active, open, start, workspaces, ids, setIds, reveal}) {
  const [browse, setBrowse] = React.useState(null);
  const [drop, setDrop] = React.useState(null);
  const storageKey = 'eva.workspace.tabs.v1';
  const colors = ['#def544','#95bfff','#d5afff','#76e3c8','#ffbf83','#f99ec6'];
  const names = ['青柠','天蓝','淡紫','薄荷','杏橙','粉红'];
  const [prefs, save] = React.useState(() => {
    try { return new Map(JSON.parse(localStorage.getItem(storageKey))); }
    catch { return new Map(); }
  });
  const [menu, show] = React.useState(null);
  const strip = React.useRef(null), popup = React.useRef(null), dragging = React.useRef(null);
  const byId = new Map(items.map(item => [item.id, item]));
  const grouped = new Map();
  for (const id of new Set(ids)) {
    const item = byId.get(id);
    if (!item) continue;
    if (!grouped.has(item.wid)) grouped.set(item.wid, []);
    grouped.get(item.wid).push(item);
  }
  const pref = wid => prefs.get(wid) || {};
  const pinned = wid => !!pref(wid).pinned;
  const order = [...grouped.keys()].sort((a,b) => Number(pinned(b)) - Number(pinned(a)));
  const flatten = list => list.flatMap(wid => grouped.get(wid).map(item => item.id));
  const current = byId.get(active);
  function change(wid, patch) {
    save(old => new Map(old).set(wid, {...old.get(wid), ...patch}));
  }
  React.useEffect(() => {
    let next = prefs;
    for (const wid of order) {
      if (colors.includes(next.get(wid)?.color)) continue;
      if (next === prefs) next = new Map(prefs);
      const used = order.map(key => next.get(key)?.color);
      const color = colors.find(c => !used.includes(c)) || colors[next.size % colors.length];
      next.set(wid, {...next.get(wid), color});
    }
    if (next !== prefs) save(next);
    try { localStorage.setItem(storageKey, JSON.stringify([...next])); } catch {}
  }, [prefs, JSON.stringify(order)]);
  React.useLayoutEffect(() => {
    if (current && pref(current.wid).folded) change(current.wid, {folded:false});
  }, [active, current?.wid, reveal]);
  React.useLayoutEffect(() => {
    const el = strip.current;
    const reveal = () => {
      const button = el.querySelector('[aria-current=true]');
      if (!button) return;
      const rect = button.getBoundingClientRect(), view = el.getBoundingClientRect();
      if (rect.left < view.left) el.scrollLeft += rect.left - view.left;
      else if (rect.right > view.right) el.scrollLeft += rect.right - view.right;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, JSON.stringify(order), prefs, reveal]);
  React.useEffect(() => {
    const el = strip.current;
    function wheel(e) {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const before = el.scrollLeft;
      el.scrollLeft += e.deltaY * (e.deltaMode ? 24 : 1);
      if (el.scrollLeft !== before) e.preventDefault();
    }
    el.addEventListener('wheel', wheel, {passive:false});
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const selected = menu && grouped.get(menu.wid);
  React.useLayoutEffect(() => {
    const box = popup.current;
    if (!menu || !box) return;
    box.showPopover?.();
    box.style.left = Math.max(4, Math.min(menu.x, innerWidth - box.offsetWidth - 4)) + 'px';
    box.style.top = Math.max(4, Math.min(menu.y, innerHeight - box.offsetHeight - 4)) + 'px';
    box.querySelector('button')?.focus();
    const outside = e => { if (!box.contains(e.target)) show(null); };
    const dismiss = () => show(null);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [menu, !!selected]);
  function close(removing) {
    const all = flatten(order), left = all.filter(id => !removing.includes(id));
    setIds([...left, ...ids.filter(id => !byId.has(id))]);
    if (!removing.includes(active)) return;
    if (!left.length) return start(current.wid);
    open(all.slice(all.indexOf(active)+1).find(id => left.includes(id)) ?? left.at(-1));
  }
  function move(wid, index) {
    if (!grouped.has(order[index]) || pinned(order[index]) !== pinned(wid)) return;
    const next = order.filter(key => key !== wid);
    next.splice(index, 0, wid);
    setIds([...flatten(next), ...ids.filter(id => !byId.has(id))]);
  }
  const button = (cls, label, action, extra, ...children) => h('button', {
    type:'button', className:'evt-'+cls, title:label, 'aria-label':label, onClick:action, ...extra
  }, ...children);
  const arrow = h('span', {className:'evt-chevron', 'aria-hidden':true});
  const status = {waiting:'等待确认', running:'正在活跃', done:'已完成', idle:'空闲'};
  function group(wid, index) {
    const list = grouped.get(wid), name = list[0].workspace || '工作区';
    const {folded, color, pinned:pin} = pref(wid);
    function context(e) {
      e.preventDefault(); e.stopPropagation();
      const anchor = e.currentTarget.closest('.evt-group').querySelector('.evt-label');
      const pos = anchor.getBoundingClientRect();
      show({wid, anchor, x:e.clientX || pos.left, y:e.clientY || pos.bottom});
    }
    function reorder(e) {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) return context(e);
      if (!e.altKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault(); move(wid, index + (e.key === 'ArrowLeft' ? -1 : 1));
    }
    return h('div', {className:'evt-group', key:wid, role:'group', 'aria-label':name,
      'data-drop':drop===wid ? (order.indexOf(dragging.current)<index ? 'after' : 'before') : undefined,
      onDragLeave:e=>{ if (!e.currentTarget.contains(e.relatedTarget)) setDrop(null); },
      style:{'--evt-color':color || colors[index % colors.length]}, onContextMenu:context,
      onDragOver:e => {
        if (dragging.current == null || pinned(wid) !== pinned(dragging.current)) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        setDrop(wid===dragging.current ? null : wid);
        const rect = strip.current.getBoundingClientRect();
        strip.current.scrollLeft += e.clientX < rect.left+30 ? -16 : e.clientX > rect.right-30 ? 16 : 0;
      },
      onDrop:e => {
        if (!grouped.has(dragging.current)) return;
        e.preventDefault(); e.stopPropagation(); move(dragging.current, index); dragging.current = null; setDrop(null);
      }
    }, button('label', name+' · '+list.length+' 个标签，点击'+(folded?'展开':'折叠')+'，右键设置，拖动或 Alt + 左右键移动',
      () => change(wid,{folded:!folded}), {
        'aria-expanded':!folded, 'aria-current':folded && current?.wid === wid || undefined,
        'data-state':folded ? (list.some(i=>i.status==='waiting') ? 'waiting' : list.some(i=>i.status==='running') ? 'running' : undefined) : undefined,
        draggable:true, onKeyDown:reorder,
        onDragStart:e => {
          dragging.current = wid;
          e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-eva-group',wid);
          e.dataTransfer.setDragImage(e.currentTarget.parentElement, 18, 20);
        }, onDragEnd:() => { dragging.current = null; setDrop(null); }
      }, pin && h('span',{'aria-label':'已固定'},'◆'), h('span',{className:'evt-text'},name), folded && list.length, arrow),
    !folded && list.map((item,i) => {
      const title = item.title || '新会话', isCurrent = active === item.id;
      return h('div',{key:item.id, className:'evt-tab'+(isCurrent?' evt-active':''),'data-state':item.status},
        button('open',title+' · '+status[item.status],() => open(item.id),{
          'aria-current':isCurrent || undefined,
          onKeyDown:e => { if (e.key === 'Delete') { e.preventDefault(); close([item.id]); } }
        }, h('span',{className:'evt-text'},title)),
        button('close','关闭 '+title,() => close([item.id]),{},'×'));
    }));
  }
  function settings() {
    const {wid,anchor} = menu, index = order.indexOf(wid);
    function finish(fn) { show(null); anchor.focus({preventScroll:true}); fn(); }
    const action = (text, fn, disabled=false) => button('action',text,() => finish(fn),{disabled},text);
    return h('div',{ref:popup, className:'evt-menu', popover:'manual', role:'group', 'aria-label':'工作区标签设置',
      onKeyDown:e => { if (e.key === 'Escape') { e.stopPropagation(); finish(() => {}); } }
    },h('div',{className:'evt-colors'},colors.map((color,i) => button('swatch',names[i],
      () => finish(() => change(wid,{color})),{key:color, style:{background:color},'aria-pressed':pref(wid).color===color},pref(wid).color===color?'✓':''))),
      action('在此工作区新建会话',() => start(wid)),
      action(pinned(wid)?'取消固定':'固定到左侧',() => change(wid,{pinned:!pinned(wid)})),
      ...[-1,1].map(d => h(React.Fragment,{key:d},action(d<0?'整组左移':'整组右移',() => move(wid,index+d),
        !grouped.has(order[index+d]) || pinned(order[index+d])!==pinned(wid)))),
      action('关闭整组（'+selected.length+'）',() => close(selected.map(item => item.id))));
  }
  const count = flatten(order).length;
  return h('nav',{className:'evt-bar','aria-label':'会话标签'},
    h('div',{className:'evt-strip',ref:strip},order.map(group)),
    button('plus','新建会话',() => start(current?.wid),{},'+'),
    button('all','全部工作区，已打开 '+count+' 个标签',e => setBrowse(browse ? null : e.currentTarget),
      {'aria-expanded':!!browse,'aria-haspopup':'dialog'},'全部 ',count,arrow),
    browse && h(EvaTabPicker,{anchor:browse,items,active,current,open,start,workspaces,grouped,order,
      colors,pref,status,button,arrow,dismiss:()=>setBrowse(null)}),
    selected && settings());
}

// Only build the full workspace tree while the picker is open. The strip tracks open tabs only.
function EvaTabPicker({anchor,items,active,current,open,start,workspaces=[],grouped,order,
  colors,pref,status,button,arrow,dismiss}) {
  const ref = React.useRef(null);
  const [scope, setScope] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [folds, setFolds] = React.useState(new Map());
  const term = query.trim().toLowerCase();
  const groups = React.useMemo(() => {
    const map = new Map();
    function add(wid, name) {
      if (!map.has(wid)) map.set(wid, {wid,name,rows:[]});
      return map.get(wid);
    }
    for (const w of workspaces) add(w.workspaceId, w.title?.trim() || w.path?.split(/[\\/]/).filter(Boolean).pop() || '未分组');
    for (const item of items) add(item.wid, item.workspace).rows.push(item);
    return map;
  },[workspaces,items]);
  const filters = [['all','所有工作区'],['opened','当前工作区']];
  for (const key of ['running','waiting']) {
    const count = items.filter(item => item.status === key).length;
    if (count) filters.push([key,status[key],count]);
  }
  const mode = filters.some(([k])=>k===scope) ? scope : 'all';
  React.useEffect(()=>{ if (mode !== scope) setScope(mode); },[mode,scope]);
  React.useLayoutEffect(()=>{
    const box = ref.current;
    box.showPopover?.();
    const position = () => {
      const r = anchor.getBoundingClientRect();
      const top = Math.max(4, r.bottom + 8);
      box.style.top = top+'px';
      box.style.maxHeight = `calc(100dvh - ${top+8}px)`;
      box.style.left = Math.max(4,Math.min(r.right,innerWidth-4)-box.offsetWidth)+'px';
    };
    position();
    box.querySelector('input').focus({preventScroll:true});
    const outside = e => {if (!box.contains(e.target) && !anchor.contains(e.target)) dismiss();};
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('focusin',outside,true);
    window.addEventListener('resize',position);
    const resize = new ResizeObserver(position);
    resize.observe(anchor.closest('.evt-bar'));
    return () => {
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('focusin',outside,true);
      window.removeEventListener('resize',position);
      resize.disconnect();
    };
  },[anchor]);
  React.useLayoutEffect(()=>{ref.current.querySelector('.evt-list').scrollTop=0;},[mode,term]);
  function keyboard(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault(); e.stopPropagation(); dismiss(); anchor.focus(); return;
    }
    const input = e.target.tagName==='INPUT';
    if (e.key==='Enter' && input) {
      e.preventDefault(); ref.current.querySelector('.evt-result, .evt-create')?.click(); return;
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const rows = [...ref.current.querySelectorAll('.evt-list button')];
    const direction = e.key==='ArrowDown'?1:-1;
    const index = rows.indexOf(e.target);
    rows[index<0 ? (direction>0?0:rows.length-1) : (index+direction+rows.length)%rows.length]?.focus();
  }
  const listing = mode==='opened' ? order.map(wid=>groups.get(wid)) : [...groups.values()];
  let total = 0;
  const sections = listing.map(({wid,name,rows},i) => {
    const matches = name.toLowerCase().includes(term);
    const filtered = rows.filter(r=>(mode==='all'||mode==='opened'||r.status===mode) &&
      (matches || r.title.toLowerCase().includes(term)));
    if (!filtered.length && (!matches || mode!=='all')) return null;
    total += filtered.length;
    const key = JSON.stringify([mode,wid]);
    const expanded = folds.get(key) ?? (!!term || mode!=='all' || wid===current?.wid);
    const opened = grouped.get(wid)?.length;
    const count = opened && !term && (mode==='all' || mode==='opened')
      ? '已打开 '+opened : filtered.length;
    return h('div',{className:'evt-section',key:wid,style:{'--evt-color':pref(wid).color || colors[i%colors.length]}},
      button('heading',name,()=>setFolds(old=>new Map(old).set(key,!expanded)),{'aria-expanded':expanded},
        arrow,h('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'var(--evt-color)',strokeWidth:1.7,'aria-hidden':true},
          h('path',{d:'M2 5h7l3 3h10v12H2z'})),h('span',{className:'evt-text'},name),h('small',null,count)),
      expanded && !rows.length && button('create','新建会话',()=>{dismiss();start(wid);},{},'+ 新建会话'),
      expanded && filtered.map(item=>button('result',item.title+' · '+status[item.status],()=>{dismiss();open(item.id);},
        {key:item.id,'aria-current':item.id===active||undefined},
        h('span',{className:'evt-status evt-'+item.status,'aria-hidden':true},item.status==='waiting'?'!':item.status==='done'?'✓':null),
        h('span',{className:'evt-text'},item.title),h('small',null,item.id===active?'当前':status[item.status]))));
  }).filter(Boolean);
  return h('div',{ref,className:'evt-picker',role:'dialog','aria-label':'工作区和对话',popover:'manual',onKeyDown:keyboard},
    h('input',{placeholder:'搜索工作区或对话','aria-label':'搜索工作区或对话',value:query,
      onChange:e=>{setQuery(e.target.value);setFolds(new Map());}}),
    h('div',{className:'evt-filters'},filters.map(([k,title,n])=>button('filter',title,()=>setScope(k),
      {key:k,'data-scope':k,'aria-pressed':mode===k},title,n && h('small',null,n)))),
    h('div',{className:'evt-list'},sections.length ? sections : h('div',{className:'evt-empty'},term?'没有匹配的对话':'暂无工作区')),
    h('div',{className:'evt-summary'},sections.length+' 个工作区 · '+total+' 个对话',h('span',null,'↑ ↓ 选择　↵ 打开')));
}

function evfIcon(kind) {
  const path = {
    search: 'M17 17l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    down: 'm5 9 7 7 7-7', done: 'm4 12 5 5L20 6',
    idle: 'M12 6v6l5 3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    enter: 'M21 5v9H3m6-6-6 6 6 6'
  }[kind]
  return h('svg', { className: 'evf-icon evf-' + kind, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
    strokeLinejoin: 'round', 'aria-hidden': true },
    path ? h('path', { d: path }) : kind === 'waiting' ? [
      h('circle', { key: 'dot', cx: 12, cy: 12, r: 10, fill: 'currentColor' }),
      h('path', { key: 'bang', d: 'M12 5v9m0 4v.1', stroke: '#27202a', strokeWidth: 2.6 })
    ] : [h('circle', { key: 'ring', cx: 12, cy: 12, r: 8, opacity: .3 }),
      h('path', { key: 'arc', d: 'M4 12a8 8 0 0 1 16 0' })])
}

function evfSplitHeight(value, available) {
  return Math.round(Math.max(64, Math.min(value, available - 88)))
}

// DSH's parent wheel listener forwards events outside its tree to the tree.
// Keep native momentum inside the upper list and route its fixed header there too.
function evfUpperWheel(event, list) {
  if (event.defaultPrevented || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY)) return
  event.stopPropagation()
  if (list.contains(event.target) || !event.cancelable) return
  event.preventDefault()
  const unit = event.deltaMode===1 ? 16 : event.deltaMode===2 ? list.clientHeight : 1
  list.scrollTop += event.deltaY * unit
}

function EvaSplit({panel, custom, resize}) {
  const bar = React.useRef(null), drag = React.useRef(null)
  const [available, measure] = React.useState(0)
  const [actual, setActual] = React.useState(64)
  React.useLayoutEffect(() => {
    const el = bar.current.parentElement, seat = el.parentElement, port = seat.parentElement
    const read = () => {
      const nav = port.querySelector(':scope > nav')
      measure(Math.max(152, port.clientHeight - (nav?.offsetHeight || 0) - (seat.offsetHeight - el.offsetHeight)))
      setActual(el.offsetHeight)
    }
    const observer = new ResizeObserver(read)
    for (const node of [el, port, port.querySelector(':scope > nav')]) if (node) observer.observe(node)
    const list = el.querySelector('.evf-groups')
    const wheel = event => evfUpperWheel(event,list)
    seat.addEventListener('wheel',wheel,{passive:false})
    read()
    return () => {
      seat.removeEventListener('wheel',wheel)
      observer.disconnect()
    }
  },[panel])
  React.useLayoutEffect(() => {
    const el = bar.current.parentElement
    if (custom === null) el.style.removeProperty('height')
    else el.style.height = evfSplitHeight(custom,available)+'px'
  },[custom,available,panel])
  const change = value => resize(evfSplitHeight(value,available))
  function finish(e, cancel) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (cancel) resize(d.previous)
    bar.current.removeAttribute('data-moving')
  }
  return h('div',{ref:bar,className:'evf-split',role:'separator',tabIndex:0,
    title:'上下拖动调整高度 · 双击恢复自动布局', 'aria-label':'调整任务分组和工作区高度',
    'aria-orientation':'horizontal','aria-valuemin':64,'aria-valuemax':Math.max(64,available-88),
    'aria-valuenow':actual,'aria-valuetext':'上方分组 '+actual+' 像素',
    onPointerDown:e=>{
      if (!e.isPrimary || e.button!==0) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.setAttribute('data-moving','')
      drag.current={id:e.pointerId,y:e.clientY,height:panel.current.offsetHeight,previous:custom}
    },
    onPointerMove:e=>{
      const d=drag.current
      if (d && d.id===e.pointerId) change(d.height+e.clientY-d.y)
    },
    onPointerUp:e=>finish(e,false), onPointerCancel:e=>finish(e,true), onLostPointerCapture:e=>finish(e,false),
    onDoubleClick:()=>resize(null),
    onKeyDown:e=>{
      const step=e.shiftKey?32:8
      const sizes={ArrowUp:actual-step,ArrowDown:actual+step,Home:64,End:available-88}
      if (!Object.hasOwn(sizes,e.key) && e.key!=='Enter') return
      e.preventDefault();e.stopPropagation()
      if(e.key==='Enter') resize(null); else change(sizes[e.key])
    }})
}

function EvaRecent({ items, active, open, search }) {
  const panel = React.useRef(null), keyName = 'eva.sidebar.split.v1'
  const [custom,resize] = React.useState(()=>{
    try { const n=Number(localStorage.getItem(keyName)); if(Number.isFinite(n)&&n>=64) return n } catch {}
    return null
  })
  React.useEffect(()=>{
    const timer=setTimeout(()=>{
      try { if(custom===null) localStorage.removeItem(keyName); else localStorage.setItem(keyName,String(custom)) } catch {}
    },120)
    return ()=>clearTimeout(timer)
  },[custom])
  const [folded, setFolded] = React.useState({})
  function group(key, name, list) {
    if (!list.length) return null
    return h('section', { className: 'evf-group', 'data-recent': key==='recent' ? '' : undefined },
      h('button', { type: 'button', className: 'evf-heading', 'aria-expanded': !folded[key],
        onClick: () => setFolded(prev => ({ ...prev, [key]: !prev[key] })) },
        name, h('span', null, key !== 'recent' ? list.length : null), evfIcon('down')),
      !folded[key] && h('div', { className: 'evf-rows' }, list.map(item =>
        h('button', { key: item.id, className: 'evf-row', type: 'button',
          'aria-current': item.id === active ? 'true' : undefined,
          title: [item.title, item.workspace].filter(Boolean).join(' · '), onClick: () => open(item.id) },
          evfIcon(item.status), h('span', null, item.title || '新会话'), h('small', null, item.workspace)))))
  }
  return h('div', { ref:panel, className: 'evf-recent', 'data-sized':custom!==null?'':undefined },
    h('button', { className: 'evf-trigger', type: 'button', onClick: () => search(), 'aria-haspopup': 'dialog' },
      evfIcon('search'), '搜索所有会话', h('span', null, 'Cmd K')),
    h('div', { className: 'evf-groups' },
      group('waiting', '等我回复', items.filter(x => x.status === 'waiting')),
      group('running', '执行中', items.filter(x => x.status === 'running')),
      group('recent', '最近访问', items.filter(x => x.status !== 'running' && x.status !== 'waiting').slice(0,20))),
    h(EvaSplit,{panel,custom,resize}))
}

function evfTime(time) {
  if (!time) return ''
  const now = new Date(), date = new Date(time)
  const minutes = Math.floor((now - date) / 60000)
  if (minutes < 60) return minutes < 1 ? '刚刚' : minutes + ' 分钟前'
  const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const days = (day(now) - day(date)) / 86400000
  if (!days) return Math.floor(minutes / 60) + ' 小时前'
  if (days === 1) return '昨天'
  if (days < 7) return '周' + '日一二三四五六'[date.getDay()]
  return (now.getFullYear() === date.getFullYear() ? '' : date.getFullYear() + ' 年 ') +
    (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日'
}

function EvaFinder({ items, active, open, ids, mode, close }) {
  const modal = React.useRef(null), input = React.useRef(null), results = React.useRef(null)
  const [scope, setScope] = React.useState(mode)
  const [query, setQuery] = React.useState('')
  const [cursor, setCursor] = React.useState(0)
  const [limit, setLimit] = React.useState(60)
  const current = items.find(x => x.id === active)
  const opened = new Set(ids)
  const term = query.trim().toLowerCase()
  const matches = items.filter(item => {
    if (scope === 'live' && !['running','waiting'].includes(item.status)) return false
    if (scope === 'opened' && !opened.has(item.id)) return false
    if (scope === 'current' && (!current || current.wid !== item.wid)) return false
    return !term || [item.title || '新会话', item.workspace || ''].some(text => text.toLowerCase().includes(term))
  })
  const selected = Math.min(matches.length - 1, cursor)
  function highlight(text) {
    if (!term || !text) return text
    const at = text.toLowerCase().indexOf(term)
    return at < 0 ? text : h(React.Fragment, null, text.slice(0, at),
      h('mark', null, text.slice(at, at + term.length)), text.slice(at + term.length))
  }
  function choose(item) {
    close()
    open(item.id)
  }
  React.useLayoutEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    input.current.focus()
    return () => dialog.close()
  }, [])
  React.useLayoutEffect(() => { setScope(mode) }, [mode])
  React.useLayoutEffect(() => {
    setCursor(0)
    setLimit(60)
    results.current.scrollTop = 0
  }, [scope, query])
  React.useLayoutEffect(() => {
    if (selected >= 0) results.current.children[selected]?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  function keyboard(e) {
    e.stopPropagation()
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (matches.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      setCursor((selected + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length)
      input.current.focus()
    } else if (e.key === 'Enter' && e.target === input.current) {
      e.preventDefault()
      if (matches[selected]) choose(matches[selected])
    }
  }
  return h('dialog', { className: 'evf-dialog', ref: modal, 'aria-label': '快速切换', onKeyDown: keyboard,
    onCancel: e => { e.preventDefault(); close() }, onClick: e => {
      e.stopPropagation()
      if (e.target === modal.current) close()
    } },
    h('div', { className: 'evf-bar' }, evfIcon('search'),
      h('input', { ref: input, placeholder: '搜索所有会话', 'aria-label': '搜索会话或工作区',
        role: 'combobox', 'aria-expanded': true, 'aria-controls': 'evf-options',
        'aria-activedescendant': selected >= 0 ? 'evf-option-' + selected : undefined,
        value: query, onChange: e => setQuery(e.target.value) }),
      h('button', { type: 'button', 'aria-label': '关闭', onClick: () => close() }, 'esc')),
    h('div', { className: 'evf-scopes' },
      [['all', '所有工作区'], ['current', '当前工作区'], ['opened', '已打开'], ['live', '活跃']].map(([key, label]) =>
        h('button', { key, type: 'button', disabled: key === 'current' && !current,
          'aria-pressed': key === scope, onClick: () => { setScope(key); input.current.focus() } }, label)),
      h('span', { role: 'status' }, matches.length + ' 个结果')),
    h('div', { className: 'evf-results', ref: results, id: 'evf-options', role: 'listbox', 'aria-label': '会话',
      onScroll: e => {
        const el = e.currentTarget
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 150 && limit < matches.length)
          setLimit(Math.max(limit, selected + 1) + 60)
      } },
      matches.length ? matches.slice(0, Math.max(limit, selected + 1)).map((item, i) =>
        h('button', { type: 'button', className: 'evf-option', key: item.id, role: 'option', tabIndex: -1,
          id: 'evf-option-' + i, 'aria-selected': i === selected, 'aria-setsize': matches.length, 'aria-posinset': i + 1,
          onClick: () => choose(item) }, evfIcon(item.status),
          h('span', null, h('strong', null, highlight(item.title || '新会话')), h('small', null, highlight(item.workspace))),
          h('span', { className: 'evf-meta evf-' + item.status }, item.status === 'running' ? '执行中' :
            item.status === 'waiting' ? '等我回复' : evfTime(item.time)), evfIcon('enter')))
        : h('div', { className: 'evf-empty' }, term ? '没有匹配的会话' : '暂无会话')),
    h('div', { className: 'evf-foot' }, h('span', null, '↑ ↓　选择'), evfIcon('enter'), '切换会话',
      h('span', null, 'Cmd K　 快速切换')))
}

// Build a stable pre-order view from the session list, without reading transcripts.
function fairyTaskRows(active, byId, statuses) {
  const get = id => id && byId && Object.hasOwn(byId, id) ? byId[id] : undefined
  const side = s => s.origin === 'side' || (s.origin === 'subagent' && s.displayTitle?.startsWith('Side: '))
  if (!get(active) || side(get(active))) return []

  let root = active
  const visited = new Set()
  while (get(root).origin === 'subagent') {
    visited.add(root)
    const parent = get(root).parentId
    if (!get(parent) || visited.has(parent)) {
      root = active
      break
    }
    if (side(get(parent))) return []
    root = parent
  }

  const children = new Map()
  for (const [id, s] of Object.entries(byId)) {
    if (s?.origin !== 'subagent' || !s.parentId || side(s)) continue
    if (!children.has(s.parentId)) children.set(s.parentId, [])
    children.get(s.parentId).push(id)
  }

  visited.clear()
  const rows = [], stack = [{id:root, parentId:null, depth:0}]
  while (stack.length) {
    const {id, parentId, depth} = stack.pop()
    if (visited.has(id)) continue
    visited.add(id)
    const s = get(id), live = statuses?.get(id)
    // Follow the original graph for stopped agents. Missing run information stays idle.
    const status = live?.pendingInteraction ? 'waiting'
      : (live?.running ?? s.running) ? 'running'
      : live?.completionFailed ? 'failed'
      : live?.completionUnread || (children.has(root) && s.running===false) ? 'done' : 'idle'
    const title = s.title?.trim() || s.displayTitle?.trim() || (depth ? '子代理' : '主代理')
    rows.push({id, parentId, title, status, depth})
    const branch = children.get(id) || []
    for (let i = branch.length - 1; i >= 0; i--) {
      stack.push({id:branch[i], parentId:id, depth:depth + 1})
    }
  }
  return rows
}

// The animated layers own their DOM. React owns the tree and its controls.
function FairyTaskGraph({rows,active,open}) {
  const profile=useIdentity(), panel=React.useRef(null), eye=React.useRef(null), layers=React.useRef(null)
  const [folded,setFolded]=React.useState(new Set())
  const solo=rows.length<2
  // Match the original task view for inactive ordinary agents in a graph.
  const main=rows[0]
  const [expanded,setExpanded]=React.useState(new Set())
  const [preview,setPreview]=React.useState('')
  React.useEffect(()=>{
    if(solo)return
    const refresh=()=>{
      const flows=[...document.querySelectorAll('[data-chat-flow]')].filter(f=>f.getClientRects().length&&!f.closest('[inert],[aria-hidden=true],.fwt-graph'))
      const replies=flows.length===1?flows[0].querySelectorAll('[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"]) [class*="_markdown"]'):[]
      const last=replies[replies.length-1]
      setPreview(last?.getClientRects().length?last.textContent.trim().slice(0,160):'')
    }
    refresh();const timer=setInterval(refresh,1200)
    return ()=>clearInterval(timer)
  },[solo,active])
  React.useLayoutEffect(()=>{
    const root=panel.current, hero=makeEvaHero(), stream=evnStream(root)
    const greeting=document.createElement('div')
    greeting.className='evn-greeting'
    greeting.innerHTML='<strong></strong><span>慢慢来，等你准备好了，我们一起开始。</span>'
    hero.append(greeting)
    eye.current.append(hero)
    const caption=evnCompanion(hero,false)
    layers.current={hero,stream,caption,greeting}
    let visible=true
    const pause=()=>root.classList.toggle('evn-paused',!visible || document.hidden)
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause()})
    observer.observe(root)
    document.addEventListener('visibilitychange',pause)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',pause)
      stream.dispose();caption.dispose();hero.remove()
    }
  },[])
  React.useLayoutEffect(()=>{
    const {hero,stream,caption,greeting}=layers.current
    const count=status=>rows.filter(row=>row.status===status).length
    const running=count('running'), waiting=count('waiting'), errors=count('failed'), done=count('done')
    const children=running-Number(main?.status==='running')
    panel.current.classList.toggle('evn-solo',solo && !!running)
    if(solo && hero.classList.contains('evn-folded'))hero.querySelector('button').click()
    hero.querySelector('em').textContent=profile.name
    greeting.firstChild.textContent=standbyText(false)
    hero.refresh({running,children,waiting,errors,done,signal:done})
    if(hero.dataset.mode==='wait')hero.querySelector('[role=status]').textContent='待确认 '+waiting
    caption.graph(main?.id || active,main?.status || 'idle',children)
    stream.update({running,children})
  },[rows,active,profile,solo])

  const branches=new Map()
  for(const row of rows.slice(1)){
    if(!branches.has(row.parentId))branches.set(row.parentId,[])
    branches.get(row.parentId).push(row)
  }
  function toggle(id){
    setFolded(previous=>{
      const next=new Set(previous)
      if(!next.delete(id))next.add(id)
      return next
    })
  }
  const completed=new Set()
  for(const row of [...rows].reverse())if(row.status==='done'&&(branches.get(row.id)||[]).every(c=>completed.has(c.id)))completed.add(row.id)
  const agents=rows.slice(1),running=agents.filter(r=>r.status==='running').length
  const parallel=!solo&&(!!running||main.status==='running')
  const [tree,setTree]=React.useState(false)
  const grid=!!running&&!tree&&agents.every(r=>r.depth===1)
  const archive=grid&&completed.size>1
  const visibleAgents=archive?agents.filter(r=>!completed.has(r.id)):agents
  function group(parent,members,index){
    const openGroup=expanded.has(parent),first=members[0]
    const change=()=>setExpanded(old=>{const next=new Set(old);if(!next.delete(parent))next.add(parent);return next})
    return h('li',{key:'fold:'+parent,className:'fwt-node'},
      h('button',{className:'fwt-row fwt-group _nodeFold',type:'button','data-graph-node':'group:'+parent,'aria-expanded':openGroup,onClick:change},
        h('span',{className:'_kindBadge'},h('i',null,String(index+1).padStart(2,'0')),' ✓ '+members.length+' 已完成'),
        h('strong',{className:'_cardName'},first.title+(members.length>1?' …':'')),
        h('span',{'data-card-bar':'done'},'☷  '+(openGroup?'收起':'展开'),h('span',null,openGroup?'⌃':'⌄'))),
      openGroup&&h('ul',null,members.map((m,i)=>node(m,i+index))))
  }
  function node(row,index){
    const {id,title,status}=row, children=branches.get(id)||[], closed=folded.has(id)
    const finished=grid?[]:children.filter(c=>completed.has(c.id)),live=grid&&row===main?visibleAgents:children.filter(c=>!completed.has(c.id))
    const state=({running:'运行中',waiting:'待确认',done:'已完成',idle:'空闲',failed:'异常'})[status]
    const root=row===main,label=root?(grid?'主代理 · '+profile.name:'主代理'):grid?'子代理':'子代理 '+String(index+1).padStart(2,'0')
    const side=index%2, last=index===visibleAgents.length-1, single=last&&!side
    const edge=single?'M50 0 V42':index<2?'M100 0 C100 21 50 16 50 42':'M100 0 V72 Q100 91 93 91'
    const bar=({failed:'error',waiting:'idle'})[status]||status
    return h('li',{key:id,className:'fwt-node','data-state':status},
      grid&&!root?h('svg',{className:'fwt-branch',viewBox:'0 0 100 140',preserveAspectRatio:'none','aria-hidden':true},
        !side&&!single&&index+2<visibleAgents.length&&h('path',{className:'fwt-spine',d:'M100 0 V140'}),
        h('path',{className:'fwt-link',d:edge}),status==='running'&&h('path',{className:'evn-flow',pathLength:100,d:edge})):
      h('svg',{className:'fwt-stem',viewBox:'0 0 48 42','aria-hidden':true},h('path',{className:'fwt-link',d:grid?'M24 0 V42':root?'M1 0 Q1 24 24 41':'M24 0 V41'}),h('circle',{cx:24,cy:41,r:2})),
      h('div',{className:'fwt-row','data-graph-node':id,'data-depth':row.depth,'data-evn-violet':grid&&!root&&side?'':undefined,'aria-current':root||undefined},
        h('button',{type:'button',className:'fwt-card _cardTop','data-state':status,'data-id':id,title,onClick:()=>open(id)},
          h('span',{className:'_kindBadge'},grid&&!root&&h('i',null,String(index+1).padStart(2,'0')+' '),label),h('strong',{className:'_cardName'},title||label),
          root&&!grid&&h('span',{className:'_cardText'},preview||children[0]?.title),
          h('span',{'data-card-bar':bar},h('b',null,'•'),state)),
        live.length>0&&h('button',{type:'button',className:'fwt-toggle','aria-expanded':!closed,
          'aria-label':(closed?'展开':'折叠')+label+'的子代理',onClick:()=>toggle(id)},closed?'＋':'−')),
      children.length>0&&!closed&&h('ul',null,live.map(node),finished.length>0&&group(id,finished,live.length)))
  }
  return h('div',{ref:panel,className:'fwt-graph evn-panel'+(parallel?' fwt-parallel':'')+(grid?' fwt-grid':'')},
    h('div',{ref:eye,className:'fwt-eye'+(solo?' evn-standby':'')},!solo&&h('span',{className:'fwt-count',title:'运行中的子代理'},'›_ ',h('b',null,String(running).padStart(2,'0'))),
      running>0&&agents.every(r=>r.depth===1)&&h('button',{type:'button',className:'fwt-view','aria-label':tree?'切换到任务网络':'切换到树状图',onClick:()=>setTree(!tree)},h('svg',{width:18,height:18,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.4},h('path',{d:'M10 6v4M4 14v-4h12v4'}),...[ [7,2],[1,14],[13,14] ].map(([x,y])=>h('rect',{key:x,x,y,width:6,height:4,rx:1}))))),
    !solo&&h('div',{className:'evn-canvas fwt-canvas'},h('ul',{className:'fwt-tree','aria-label':'代理任务网络'},node(main,0))),
    parallel&&h('button',{type:'button',className:'evn-archive fwt-summary',disabled:!archive&&!tree,onClick:()=>setTree(!tree)},'子代理运行中 '+String(running).padStart(2,'0')+'　/　已完成 '+String(completed.size).padStart(2,'0')+(archive?'　⌄':tree?'　⌃':'')))
}

// The active conversation owns the data. Hidden sidebar tabs do not render graphs.
const fairyTaskKind='fairy-workspace-tasks'
const fairyTaskListeners=new Set()
let fairyTaskSnapshot=null, fairySidebar=null
function publishFairyTasks(state){
  fairyTaskSnapshot=state
  for(const fn of fairyTaskListeners)fn()
}
function subscribeFairyTasks(fn){fairyTaskListeners.add(fn);return ()=>fairyTaskListeners.delete(fn)}
function FairyTaskContent(){
  const state=React.useSyncExternalStore(subscribeFairyTasks,()=>fairyTaskSnapshot)
  const rows=React.useMemo(()=>state?.active?fairyTaskRows(state.active,state.byId,state.statuses):[],[state])
  if(!rows.length)return h('div',{className:'fwt-empty'},'打开对话后，在这里查看任务进度')
  const open=id=>{
    const target=id===state.active?id:state.sessionApi?.subagentAddress?.(id)??id
    state.nav.openSession(target)
  }
  // Historical sessions stay in DSH. Only active collaboration opens the graph.
  const collaborating=rows.some(row=>row.depth>0&&(row.status==='running'||row.status==='waiting'))
  return h('div',{className:'fwt-body'},h(FairyTaskGraph,{key:state.active,rows:collaborating?rows:rows.slice(0,1),active:state.active,open}))
}
function FairyTaskTab({useTabInfo}){
  const {tab}=useTabInfo()
  return tab.visible===false?null:h(FairyTaskContent)
}
function installFairyTasks(ctx){
  if(!ctx.inject)return
  ctx.inject(['sidebarRightTabs','sidebarRight'],scope=>{
    const tabs=scope.get('sidebarRightTabs'),side=scope.get('sidebarRight')
    if(!tabs?.register||!side?.openTab)return
    scope.effect(()=>{
      const unregister=tabs.register({id:fairyTaskKind,kind:fairyTaskKind,title:()=>'Fairy · 任务管理',priority:'extension',keepMounted:false})
      const leave=ctx.slots.inject('sidebar.right.pane.tab',()=>{
        ctx.slots.register({name:'sidebar.right.pane.tab',key:fairyTaskKind},FairyTaskTab)
        fairySidebar=side
      })
      return ()=>{if(fairySidebar===side)fairySidebar=null;if(typeof leave==='function')leave();unregister?.()}
    })
  })
}
function FairyTaskButton({active,byId,statuses,nav,sessionApi}){
  const [drawer,setDrawer]=useState(false)
  const trigger=useRef(null)
  useLayoutEffect(()=>{publishFairyTasks({active,byId,statuses,nav,sessionApi})},[active,byId,statuses,nav,sessionApi])
  useLayoutEffect(()=>()=>publishFairyTasks(null),[])
  const close=()=>{setDrawer(false);trigger.current?.focus({preventScroll:true})}
  function show(event){
    if(drawer)return close()
    if(fairySidebar && !event.shiftKey){
      try{
        if(!fairySidebar.mounted || fairySidebar.mounted.getSnapshot()){
          fairySidebar.openTab(fairyTaskKind);return
        }
      }catch{}
    }
    setDrawer(true)
  }
  return h(React.Fragment,null,h('button',{type:'button',className:'fwt-trigger',ref:trigger,title:'打开 Fairy 任务管理 · Shift 点击使用浮窗','aria-label':'Fairy 任务管理',onClick:show},
    h('svg',{viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true},h('path',{d:'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17'})),h('span',null,'任务管理')),
    drawer&&createPortal(h('section',{className:'fwt-drawer',role:'dialog','aria-label':'Fairy 任务管理',onKeyDown:e=>{if(e.key==='Escape'){e.stopPropagation();close()}}},
      h('div',{className:'fwt-head'},'Fairy · 任务管理',h('button',{type:'button',autoFocus:true,'aria-label':'关闭任务管理',onClick:close},'×')),h(FairyTaskContent)),document.body))
}

// Register once in shell.overlay. Portals occupy their own flex rows and never replace native navigation.
function evaSeats() {
  const [seats, update] = React.useState({})
  useLayoutEffect(() => {
    const top = document.createElement('div'), side = document.createElement('div')
    top.className = 'evw-top'; side.className = 'evw-side'
    let frame = 0, lastTop, lastSide
    function sync() {
      frame = 0
      const head = document.querySelector('header > [data-conversation-header-leading]')?.parentElement
      const port = document.querySelector('[data-sidebar-scrollport]')
      if (head && top.nextSibling !== head) head.before(top)
      if (!head && top.parentNode) top.remove()
      if (port && port.firstElementChild !== side) port.prepend(side)
      if (!port && side.parentNode) side.remove()
      if (lastTop !== head || lastSide !== port) {
        lastTop = head; lastSide = port
        update({top:head && top, side:port && side})
      }
    }
    sync()
    const observer = new MutationObserver(records => {
      if (!frame && (!top.isConnected || !side.isConnected || records.some(r => r.type==='attributes'))) frame = requestAnimationFrame(sync)
    })
    observer.observe(document.body,{childList:true, subtree:true, attributes:true,attributeFilter:['data-sidebar-scrollport']})
    return () => { observer.disconnect(); cancelAnimationFrame(frame); top.remove(); side.remove() }
  },[])
  return seats
}
function evaReadList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) return [...new Set(saved.filter(id => typeof id === 'string'))]
  } catch {}
  return []
}
function EvaWorkspace({services}) {
  const [ws, sessions, statuses, nav, sessionApi] = services
  const useSource = source => React.useSyncExternalStore(
    useCallback(fn => source.subscribe(fn),[source]), () => source.getSnapshot())
  const w = useSource(ws), s = useSource(sessions), t = useSource(statuses)
  const key = 'eva.openSessions.v1'
  const [ids,setIds] = useState(() => evaReadList(key))
  const [mode,setMode] = useState(null)
  const [reveal,requestReveal] = useState(0)
  const [visits,setVisits] = useState(() => {
    try {return Object.fromEntries(JSON.parse(localStorage.getItem(key+'.visits')))} catch {return {}}
  })
  const {active,items} = React.useMemo(() => evaWorkspaceModel(w,s,t,visits),[w,s,t,visits])
  const current=items.find(item=>item.id===active)
  const live=t.get(active)
  const activeStatus=current?.status==='idle' && live?.completionFailed ? 'failed' : current?.status || 'idle'
  const soloRunning=activeStatus==='running'
  const taskId=live?.turnId ?? s.byId[active]?.turnId ?? null
  const workers=React.useMemo(()=>evaWorkerCount(active,soloRunning,s.byId,t),[active,soloRunning,s,t])
  useLayoutEffect(()=>{
    evaSetWorkers(workers)
    return ()=>evaSetWorkers(0)
  },[workers,active])
  useLayoutEffect(()=>{
    evnSessionState(active,soloRunning,activeStatus,taskId)
  },[active,soloRunning,activeStatus,taskId])
  useLayoutEffect(()=>()=>evnSessionState(null,false,'idle',null),[])
  const {top,side} = evaSeats()
  useLayoutEffect(() => {
    if (!active) return
    setIds(old => evaRememberTab(old,active))
    setVisits(old => Object.fromEntries([[active, Date.now()], ...Object.entries(old).filter(([id]) => id!==active).slice(0,99)]))
  },[active])
  useEffect(() => {
    try { localStorage.setItem(key,JSON.stringify(ids)); localStorage.setItem(key+'.visits',JSON.stringify(Object.entries(visits))) } catch {}
  },[ids,visits])
  useEffect(() => {
    const shortcut = e => {
      if (e.isComposing || e.altKey || e.shiftKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase()!=='k') return
      if (!mode && document.querySelector('dialog[open], [aria-modal="true"]:not([data-shortcut-modal="sidebar"])')) return
      e.preventDefault(); e.stopPropagation()
      if (!e.repeat) setMode(mode ? null : 'all')
    }
    window.addEventListener('keydown',shortcut,true)
    return () => window.removeEventListener('keydown',shortcut,true)
  },[mode])
  const open = id => {nav.openSession(id); requestReveal(n=>n+1); setMode(null)}
  const start = wid => nav.startSession(wid || undefined)
  const props = {items,active,ids:evaRememberTab(ids,active),setIds,open,start,reveal}
  return h(React.Fragment,null,
    top && createPortal(h(React.Fragment,null,h(EvaTabs,{...props,workspaces:w.items}),
      h(FairyTaskButton,{active,byId:s.byId,statuses:t,nav,sessionApi})),top),
    side && createPortal(h(EvaRecent,{...props,search:()=>setMode('all')}),side),
    mode && h(EvaFinder,{...props,mode,close:()=>setMode(null)}))
}
function EvaWorkspaceEntry({host}) {
  const [services,set] = useState(null)
  useEffect(() => {
    let timer
    function connect() {
      const get = name => host.get(name)
      const sources = [get('workspaces')?.list,get('sessions')?.list,get('uiSession:sessionStatus') ?? get('uiSession.sessionStatus'),get('uiWorkspace')]
      if (sources.every(Boolean)) set([...sources,get('sessions')])
      else timer=setTimeout(connect,1500)
    }
    connect()
    return () => clearTimeout(timer)
  },[host])
  return services && createPortal ? h(EvaWorkspace,{services}) : null
}

// Keep the host's node seats, disclosure buttons and file actions in place.
function evaRecords() {
  const selector = '[data-chat-flow-kind="tool-call"][data-chat-turn]'
  const reply = '[data-chat-flow-kind="assistant-step"][data-chat-turn]:not([data-chat-group-part="reasoning"])'
  const target = selector+','+reply
  const labels = new Map(Object.entries({
    read:['读取文件','Read files'],read_image:['读取图片','Read images'],
    grep:['搜索文件内容','Search files'],glob:['查找文件','Find files'],
    cordis_inspect:['查询运行时','Inspect runtime'],send_message:['发送消息','Send messages'],
    web_search:['搜索网页','Search web'],web_fetch:['读取网页','Read pages'],
    bash:['运行命令','Run commands'],edit:['编辑文件','Edit files'],write:['写入文件','Write files'],
    apply_patch:['应用补丁','Apply patches']
  }))
  const groups = new Map(), dirty = new Set(), owner = new WeakMap()
  let frame = 0, prune = false
  function show(slot) {
    if (slot.hasAttribute('data-evr-folded')) {
      if (slot.getAttribute('hidden') === 'until-found') slot.removeAttribute('hidden')
      slot.removeAttribute('data-evr-folded')
    }
  }
  function render(g, open) {
    g.open = open
    if (g.button.getAttribute('aria-expanded') !== String(open)) g.button.setAttribute('aria-expanded',String(open))
    for (const slot of g.slots) {
      if (open) show(slot)
      else if (!slot.hasAttribute('hidden')) {
        slot.setAttribute('data-evr-folded','')
        slot.setAttribute('hidden','until-found')
      }
    }
  }
  function clear(g) {
    g.button.remove()
    for (const slot of g.slots) {
      if (owner.get(slot) === g) { show(slot); owner.delete(slot) }
    }
  }
  function scan(parent) {
    const signed = new Set()
    const old = groups.get(parent) || new Map(), next = new Map()
    let run
    const runs = []
    for (const row of parent.children) {
      if (row.matches(reply)) {
        const turn = row.dataset.chatTurn
        const visible = !row.hidden && !row.hasAttribute('data-turn-process-hidden') && row.querySelector('[class*="_markdown"]')
        row.toggleAttribute('data-evr-continuation',!!(visible && signed.has(turn)))
        if (visible) signed.add(turn)
      }
      if (!row.matches(selector) || row.hidden || row.hasAttribute('data-turn-process-hidden')) {
        // Empty assistant shells occur between consecutive tool-only steps.
        if (!row.matches('[data-chat-flow-kind="assistant-step"]:is(:empty,:has(> [data-slot="conversation.chat.node"]:empty))')) run = null
        continue
      }
      const slot = row.querySelector(':scope > [data-slot="conversation.chat.node"]')
      const tool = slot?.querySelector('[data-inspect-scope][data-tool][data-state="ok"]')
      const name = tool?.dataset.tool
      if (!labels.has(name) || (slot.hidden && !owner.has(slot)) || slot.querySelector('[data-subcalls],[role="alert"],[data-state]:is([data-state="running"],[data-state="error"],[data-state="preparing"])')) {
        run = null; continue
      }
      const turn = row.dataset.chatTurn
      if (!run || run.name !== name || run.turn !== turn) {
        run = {name,turn,first:row,slots:[]}; runs.push(run)
      }
      run.slots.push(slot)
    }
    for (const {name,turn,first,slots} of runs) {
      if (slots.length < 2) continue
      let g = old.get(first)
      if (!g || g.name !== name || g.turn !== turn) {
        const button = document.createElement('button')
        button.type = 'button'; button.className = 'evr-toggle'
        g = {button,name,turn,slots:[],open:false}
        button.addEventListener('click',() => render(g,!g.open))
      }
      if (g.slots.length !== slots.length || slots.some((s,i)=>s!==g.slots[i])) {
        const members = new Set(slots)
        for (const s of g.slots) if (!members.has(s) && owner.get(s) === g) { show(s); owner.delete(s) }
        g.slots = slots
        for (const s of slots) owner.set(s,g)
        const title = labels.get(name)[/^en/i.test(document.documentElement.lang) ? 1 : 0]
        g.button.textContent = title + '  ' + String(slots.length).padStart(2,'0')
      }
      if (g.button.parentNode !== first) first.prepend(g.button)
      render(g,g.open || slots.some(s=>s.contains(document.activeElement)))
      next.set(first,g)
    }
    for (const [row,g] of old) if (next.get(row)!==g) clear(g)
    if (next.size) groups.set(parent,next); else groups.delete(parent)
  }
  function flush() {
    frame = 0
    if(prune)for (const [parent,items] of groups) if (!parent.isConnected) {
      for (const g of items.values()) clear(g)
      groups.delete(parent)
    }
    prune=false
    for (const p of dirty) if (p?.isConnected) scan(p)
    dirty.clear()
  }
  function reveal(e) {
    const g = owner.get(e.target.closest?.('[data-evr-folded]'))
    if (g) render(g,true)
  }
  function collect(element){
    if (element.matches(target)) dirty.add(element.parentElement)
    if (element.firstElementChild) for (const n of element.querySelectorAll(target)) dirty.add(n.parentElement)
  }
  const observer = new MutationObserver(records=>{
    for (const r of records) {
      if(r.target.classList.contains('evr-toggle'))continue
      // Text-only token updates inside an existing message cannot change grouping.
      if(r.type==='childList'&&r.addedNodes.length<=1&&r.removedNodes.length<=1&&
         r.addedNodes[0]?.nodeType!==1&&r.removedNodes[0]?.nodeType!==1&&
         !r.target.matches('[data-chat-flow-kind],[data-slot="conversation.chat.node"]'))continue
      const row = r.target.closest(target)
      if(row?.matches(reply)&&r.target.closest('[class*="_markdown"]'))continue
      if (row) dirty.add(row.parentElement)
      if (groups.has(r.target)) dirty.add(r.target)
      for (const node of r.addedNodes) if (node.nodeType===1&&!row) collect(node)
      for (const n of r.removedNodes) if (n.nodeType===1) {
        if (n.matches(reply)) dirty.add(r.target)
        if (!row && groups.size && (groups.has(n)||n.firstElementChild)) prune = true
      }
    }
    if (!frame && (dirty.size || prune)) frame=requestAnimationFrame(flush)
  })
  function visibility(){
    observer.disconnect();cancelAnimationFrame(frame);frame=0;dirty.clear()
    if(document.hidden)return
    prune=true
    for(const parent of groups.keys())dirty.add(parent)
    collect(document.body);flush()
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-tool','data-state','data-chat-turn','data-turn-process-hidden','data-chat-flow-kind','data-chat-group-part','data-subcalls','role']})
  }
  visibility()
  document.addEventListener('beforematch',reveal,true)
  document.addEventListener('visibilitychange',visibility)
  return ()=>{
    observer.disconnect();cancelAnimationFrame(frame);document.removeEventListener('beforematch',reveal,true)
    document.removeEventListener('visibilitychange',visibility)
    for (const items of groups.values()) for (const g of items.values()) clear(g)
    groups.clear();dirty.clear()
    for (const row of document.querySelectorAll('[data-evr-continuation]')) row.removeAttribute('data-evr-continuation')
  }
}

// Count only this conversation and its descendants, including when Tasks is unmounted.
function evaWorkerCount(active,main,rows,statuses){
  if(!active)return 0
  let count=Number(main)
  for(const id in rows){
    const s=rows[id]
    if(s.origin!=='subagent')continue
    const state=statuses.get(s.id)
    if(!(state?.running??s.running)||state?.pendingInteraction)continue
    let parent=s.parentId
    if(parent!==active){
      const seen=new Set([s.id])
      while(parent&&parent!==active&&!seen.has(parent)&&rows[parent]?.origin==='subagent'){
        seen.add(parent);parent=rows[parent].parentId
      }
    }
    if(parent===active)count++
  }
  return count
}
let evaWorkers=0, evaRefreshField=null
function evaSetWorkers(n){evaWorkers=n;evaRefreshField?.()}
function evaFusion(){
  const root=document.documentElement
  root.classList.add('eva-fusion')
  const canvas=document.createElement('canvas'), motion=matchMedia('(prefers-reduced-motion: reduce)')
  canvas.width=canvas.height=0
  canvas.className='evf-stars';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas)
  const ctx=canvas.getContext('2d'), atlas=document.createElement('canvas')
  const words=['[01] READ','await map()','run.task','state.next','[02] RUN','event.emit','[ok] true','flow / 03','return 1','> sync()','scope.id','node[4]','dispatch','log.next','0x4D 2F','task.queue','[05] ACK','> verify','async {}','agent.map','result.ok']
  atlas.width=atlas.height=0
  function prepareGlyphs(){
    if(atlas.width)return
    atlas.width=144;atlas.height=words.length*26
    const ink=atlas.getContext('2d');ink.font='16px Menlo, monospace';ink.fillStyle='#8ad4ff'
    words.forEach((word,i)=>ink.fillText(word,1,i*26+18))
  }
  function freeField(){
    if(canvas.width)canvas.width=canvas.height=0
    if(atlas.width)atlas.width=atlas.height=0
  }
  let timer=0,layout=0,prev=0,clock=0,bar,panel,header,badge,w,h,mid,live=false,disposed=false
  const resize=new ResizeObserver(schedule)
  function schedule(){if(!disposed&&!layout&&!document.hidden)layout=requestAnimationFrame(sync)}
  function visibility(){
    if(document.hidden){cancelAnimationFrame(layout);sync()}
    else schedule()
  }
  function sync(){
    layout=0
    clearTimeout(timer);live=false
    if(!evaWorkers||document.hidden){
      observer.disconnect();resize.disconnect();bar=header=panel=null
      badge?.remove();root.classList.remove('evf-working')
      if(document.hidden||motion.matches)freeField()
      else if(canvas.width)timer=setTimeout(freeField,1050)
      return
    }
    observer.observe(document.body,{childList:true,subtree:true})
    const next=document.querySelector('.evt-bar'),head=document.querySelector('header > [data-conversation-header-leading]')?.parentElement
    const visible=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.right>0&&r.left<innerWidth&&e.checkVisibility?.()!==false}
    const tasks=[...document.querySelectorAll('.fwt-graph')].find(visible) || [...document.querySelectorAll('[data-sidebar-surface="tasks"]')].find(visible)
    if(bar!==next||panel!==tasks||header!==head){
      resize.disconnect();bar=next;panel=tasks;header=head
      for(const el of [bar,panel,header])if(el)resize.observe(el)
    }
    const rect=(header||bar)?.getBoundingClientRect(),edge=tasks?.getBoundingClientRect()
    const open=edge&&edge.left>100&&edge.left<innerWidth-90
    const working=!!(evaWorkers&&rect?.width>0&&rect.right>0)
    const show=working&&!open&&bar&&rect.width>405
    if(show){
      if(!badge){badge=document.createElement('span');badge.className='evf-live';badge.setAttribute('role','status')}
      const label=evaWorkers>1?'并行中 '+evaWorkers:'执行中'
      if(badge.textContent!==label)badge.textContent=label
      if(bar.parentNode!==badge.parentNode)bar.after(badge)
    }else if(badge?.isConnected)badge.remove()
    root.classList.toggle('evf-working',working)
    if(!working||!ctx||!innerHeight)return freeField()
    const anchor=open?edge.left:Math.min(innerWidth,rect?.right||innerWidth)-Math.min(115,(rect?.width||0)*.14)
    const left=Math.max(0,Math.round(anchor-Math.min(202,(rect?.width||0)*.32)))
    mid=anchor-left;w=Math.max(1,Math.min(innerWidth-left,Math.round(mid+Math.max(330,edge?.width||0))));h=innerHeight
    const scale=Math.min(1.25,devicePixelRatio||1,Math.sqrt(900000/(w*h)),4096/w,4096/h)
    canvas.style.left=left+'px';canvas.style.width=w+'px';canvas.style.height=h+'px'
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx?.setTransform(scale,0,0,scale,0,0)
    }
    prepareGlyphs();live=true;prev=performance.now();paint()
  }
  const ease=(x,y)=>Math.max(0,Math.min(1,x/Math.max(80,mid*.9),y/135,(h-y)/100))
  function paint(){
    if(!live||document.hidden)return
    const now=performance.now();clock+=Math.min(now-prev,120)/1000;prev=now
    ctx.clearRect(0,0,w,h)
    ctx.lineWidth=.7;ctx.strokeStyle='#75cfff';ctx.fillStyle='#94eaff'
    for(let j=0;j<23;j++){
      const lane=(j-11)/11,offset=mid+lane*mid*.7+20
      ctx.globalAlpha=.035;ctx.beginPath();ctx.moveTo(offset,0);ctx.bezierCurveTo(offset+104+lane*34,h*.3,offset-105,h*.65,offset+16,h);ctx.stroke()
      const t=(clock*(.027+.006*(j%4))+j*.618)%1,x=offset+Math.sin(t*6.28)*42,y=h*t
      ctx.globalAlpha=ease(x,y)*.58;ctx.beginPath();ctx.arc(x,y,1.25,0,6.29);ctx.fill()
    }
    for(let j=0;j<Math.ceil(w/43);j++){
      const step=j%2?19:23,n=Math.ceil(h/step)+1
      for(let i=0;i<n;i++){
        const y=(i*step+clock*(8+j%4*3)+j*79)%(n*step),x=10+j*43+Math.sin(6*y/h+j*.24)*Math.min(56,mid*.35)
        const alpha=ease(x,y)*(.045+.135*((i*17+j*11)%23)/22)*(j%2?1:.64)
        if(!alpha)continue
        ctx.globalAlpha=alpha;ctx.drawImage(atlas,0,((i*13+j*5)%words.length)*26,144,26,x,y,j%2?72:61,13)
      }
    }
    ctx.globalAlpha=1
    if(!motion.matches)timer=setTimeout(paint,55)
  }
  const seats='.evt-bar,.fwt-graph,[data-sidebar-surface="tasks"],[data-conversation-header-leading]'
  const observer=new MutationObserver(records=>{
    if(layout)return
    if((panel&&!panel.isConnected)||(bar&&!bar.isConnected)||(header&&!header.isConnected))return schedule()
    for(const record of records)for(const n of record.addedNodes){
      if(n.nodeType===1&&(n.matches(seats)||(n.firstElementChild&&n.querySelector(seats))))return schedule()
    }
  })
  evaRefreshField=schedule;window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',schedule);sync()
  let release
  try{release=evaRecords()}catch(err){console.warn('Fairy Workspace records',err)}
  return ()=>{
    disposed=true;live=false;evaRefreshField=null;observer.disconnect();resize.disconnect();clearTimeout(timer);cancelAnimationFrame(layout)
    window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',schedule);freeField()
    badge?.remove();canvas.remove();root.classList.remove('eva-fusion','evf-working');release?.()
  }
}

const evaPaletteKey='eva.fusion.palette.v1'
const evaPaletteListeners=new Set()
let evaPalette='onyx'
function evaApplyPalette(value){
  evaPalette=value==='blue'?'blue':'onyx'
  document.documentElement.dataset.evaPalette=evaPalette
  for(const listener of evaPaletteListeners)listener(evaPalette)
}
function installEvaPalette(){
  let initial
  try{initial=localStorage.getItem(evaPaletteKey)}catch{}
  evaApplyPalette(initial)
  function sync(event){
    if(event.key===evaPaletteKey||event.key===null)evaApplyPalette(event.newValue)
  }
  window.addEventListener('storage',sync)
  return ()=>{window.removeEventListener('storage',sync);delete document.documentElement.dataset.evaPalette}
}
function EvaPalette(){
  const [selected,setSelected]=useState(evaPalette)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    evaPaletteListeners.add(setSelected);setSelected(evaPalette)
    return ()=>{evaPaletteListeners.delete(setSelected)}
  },[])
  function choose(id){
    evaApplyPalette(id)
    try{localStorage.setItem(evaPaletteKey,id);setFailed(false)}catch{setFailed(true)}
  }
  return h('div',{className:'eva-palette'},
    h('div',{className:'fz3-set-card-title'},'界面皮肤'),
    h('div',{className:'eva-palette-options',role:'group','aria-label':'界面皮肤'},
      ...[['onyx','曜黑','石墨黑底 · 冰蓝微光'],['blue','星流蓝','深蓝渐变 · 蓝紫光晕']].map(([id,title,desc])=>
        h('button',{type:'button',key:id,'data-skin':id,'aria-pressed':selected===id,onClick:()=>choose(id)},
          h('span',{className:'eva-swatch','aria-hidden':true}),h('strong',null,title),h('small',null,desc)))),
    h('div',{className:'fz3-set-desc',role:'status'},failed?'已切换，本次无法保存偏好。':'即时生效，自动记住这台设备上的选择。'))
}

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
