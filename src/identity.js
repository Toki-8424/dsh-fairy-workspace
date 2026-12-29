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
    h('div',{className:'fz3-set-desc'},'开启后，右侧眼徽下会显示提示，聊天状态栏每 15 秒换一句。关闭后聊天栏保留助手名称和计时。文案由本机提供，不消耗模型额度。'))
}
function DisplayHint(){
  const prefs=useIdentity()
  if(!prefs.tip)return null
  return h('div',{className:'fw-hint'},h('span',null,'在设置 → Fairy → 外观中自定义助手名称和称呼。'),h('button',{type:'button',onClick:()=>storeProfile({tip:false})},'知道了'))
}
