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
