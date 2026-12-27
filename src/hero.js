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
        '<div id="'+uid+'sky" class="evn-sky" aria-hidden="true"><svg class="evn-dust" viewBox="0 0 480 214" preserveAspectRatio="none" fill="#99ddff"><g id="'+uid+'dust">'+dust+'</g><use href="#'+uid+'dust" y="-100%"/></svg>' +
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
