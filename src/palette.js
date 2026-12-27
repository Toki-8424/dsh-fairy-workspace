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
