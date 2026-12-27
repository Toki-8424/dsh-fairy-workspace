// Run with Playwright and the path to React 18 node_modules. No system clipboard access.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const root=join(__dirname,'..','src')
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true})
  try{
    for(const width of [360,1100]){
      const page=await browser.newPage({viewport:{width,height:width===360?480:760}})
      page.setDefaultTimeout(3500)
      await page.setContent('<!doctype html><html><meta charset=utf-8><div class="fw-name-line"></div><div id="settings"></div></html>')
      for(const name of ['react','react-dom'])await page.addScriptTag({path:join(process.argv[2],name,'umd',name+'.production.min.js')})
      await page.addStyleTag({path:join(root,'updates.css')})
      await page.addScriptTag({path:join(root,'updates.js')})
      await page.evaluate(()=>{
        Object.assign(window,{FAIRY_VERSION:'1.3.4',PKG:'dsh-fairy-workspace',createPortal:ReactDOM.createPortal,h:React.createElement,useRef:React.useRef,useLayoutEffect:React.useLayoutEffect,useState:React.useState})
        document.documentElement.dataset.evaPalette=innerWidth===360?'blue':'onyx'
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.deny)throw Error();window.copied=text}}})
        window.fetch=async url=>url.endsWith('release-download')?new Response('denied',{status:403}):Response.json({available:true,version:'1.3.5',current:'1.3.4',notes:'untrusted '.repeat(500)})
        startUpdates({remote:{pluginManager:{installBundle:()=>{window.installed=true}}}})
        ReactDOM.createRoot(document.querySelector('.fw-name-line')).render(h(UpdateEntry))
        ReactDOM.createRoot(document.querySelector('#settings')).render(h(UpdateEntry,{settings:true}))
      })
      await page.locator('.fw-update').click()
      const modal=page.locator('dialog'), button=name=>modal.getByRole('button',{name,exact:true})
      await button('复制给 Agent').click()
      const text=await page.evaluate(()=>window.copied)
      assert(text.includes('/tag/v1.3.5')&&text.includes('SHA-256')&&!text.includes('untrusted'))
      await button('立即更新').click()
      await modal.locator('.fw-error').waitFor()
      assert((await modal.innerText()).includes('换用 Agent 更新'))
      assert(await modal.evaluate(m=>m.scrollWidth<=m.clientWidth))
      await modal.locator('.fw-agent summary').click();await button('复制终端命令').click()
      assert.match(await page.evaluate(()=>window.copied),/^dsh plugin --profile desktop add https:\/\/github.com\/Toki-8424\/dsh-fairy-workspace\/releases\/download\/v1\.3\.5\/dsh-fairy-workspace-1\.3\.5\.tgz --ignore-scripts$/)
      await page.evaluate(()=>window.deny=true);await button('复制给 Agent').click()
      assert(await modal.locator('textarea').first().evaluate(n=>n.selectionEnd===n.value.length&&n.selectionStart===0))
      assert(!await page.evaluate(()=>window.installed));await button('稍后').click()
      await page.locator('#settings .fw-agent').waitFor()
      console.log('PASS copy / error / CLI / clipboard denied',width);await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
