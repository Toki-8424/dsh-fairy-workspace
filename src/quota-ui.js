    // Read the same session projection as the composer. No session history or prompt access.
    const evaModels = new Map()
    const evaNotify = () => window.dispatchEvent(new Event('eva:selection'))
    function evaRoute(text) {
      const s = String(text || '').toLowerCase()
      if (/(?:^|[^a-z0-9])gpt[- ]6\.3(?:[- ]astra)?(?![a-z0-9.-])/.test(s) && /(?:^|[\s·/，,])(?:codex|chatgpt)(?=$|[\s·/，,])/.test(s)) return 'codex'
      if (/(?:^|[^a-z0-9])glm[- ]5\.3[- ]flash(?![a-z0-9-])/.test(s) && /(?:^|[\s·/，,])zcode(?=$|[\s·/，,])/.test(s)) return 'zcode'
      return ''
    }
    function EvaSelection({useProjection}) {
      const projection = useProjection('modelSelection')
      const s = projection?.next ?? projection?.lastUsed
      const key = useRef(null)
      const route = evaRoute([s?.provider, s?.model, s?.modelId, s?.id].join(' '))
      useLayoutEffect(() => {
        evaModels.set(key, route); evaNotify()
        return () => { evaModels.delete(key); evaNotify() }
      }, [route])
      return null
    }
    function evaCurrent() {
      const buttons = [...document.querySelectorAll('[aria-label^="选择模型"],[aria-label^="Select model" i]')].filter(b => b.getClientRects().length)
      const button = buttons.find(b => b.closest('form')?.contains(document.activeElement)) || (buttons.length === 1 ? buttons[0] : null)
      const label = button?.getAttribute('aria-label') || ''
      const visible = evaRoute(label)
      if (visible || (label && /[·/]/.test(label.split(/，推理|, reasoning/i)[0]))) return visible
      const route = evaModels.size === 1 ? evaModels.values().next().value : ''
      if (label && (route === 'codex' ? !/gpt[- ]6\.3(?:[- ]astra)?(?![\w.-])/i.test(label) : !/glm[- ]5\.3[- ]flash(?![\w-])/i.test(label))) return ''
      return route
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
      useEffect(() => {
        if (!route) { update(null); return }
        let active = true, pending = false
        const controller = new AbortController()
        async function refresh() {
          if (pending || document.hidden) return
          pending = true
          try {
            const r = await fetch('/fairy-workspace/eva-quota', { cache:'no-store', signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]) })
            const data = r.ok ? (await r.json())[route] : null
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
      const rows = data?.windows?.filter(w => w.reset > Date.now() && Number.isFinite(w.remaining)) || []
      const z = route === 'zcode'
      if(!rows.length&&(!route||snapshot?.route===route))return prefs.recommend?h('div',{className:'fw-hint'},
        h('span',null,route?'暂无有效额度快照。':'当前模型暂无额度映射。'),
        h('a',{href:magpieURL,target:'_blank',rel:'noopener noreferrer'},'了解并安装 Magpie'),
        h('button',{type:'button',onClick:()=>storeProfile({recommend:false})},'不再提示')):null
      return h('div',{className:'eva-quota'},
        h('div',{className:'eq-line eq-head'},h('span',null,h('i',null,prefs.name),' 模型额度'),h('small',null,'MAGPIE')),
        rows.length ? h('div',{className:'eq-line eq-plan'}, h('strong',null,z ? 'ZCode · GLM-5.3 Flash' : 'GPT-6.3'),h('span',null,data.plan)) : h('span',null,route && snapshot?.route !== route ? '读取额度中…' : '额度暂不可用'),
        rows.map(w=>h('div',{key:w.label,className:'eq-window',style:{'--gauge':w.remaining<30?'#ffbc50':'#d8fa00'}},
          h('div',{className:'eq-line'},h('strong',null,w.label),h('span',null,'剩余 ',h('b',null,w.remaining+'%'))),
          h('div',{className:'eq-bar'},h('div',{style:{width:w.remaining+'%'}})),
          h('div',{className:'eq-line'},h('code',null,w.limit ? w.count.toLocaleString('en-US')+' / '+w.limit.toLocaleString('en-US') : ''),h('span',{title:new Date(w.reset).toLocaleString()},evaReset(w.reset-Date.now())))
        ))
      )
    }
