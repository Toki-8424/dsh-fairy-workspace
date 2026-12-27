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
