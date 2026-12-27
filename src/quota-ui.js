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
