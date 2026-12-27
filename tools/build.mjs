import {readFileSync,writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {strict as assert} from 'node:assert'
const read=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')
const join=(list,ext)=>list.split(' ').map(n=>read(n+'.'+ext)).join('\n')
const theme=join('hero network space tabs finder layout shell records stars palette quota identity taskgraph tasks','css')
const css=read('base.css').replace('/* FAIRY_WORKSPACE_CSS */',()=>theme)
assert(css.includes(theme))
const modules=join('identity settings quota-ui hero stream space fit network model tabs finder taskrows taskgraph tasks bridge records stars palette end','js')
const output=read('start.js')+'\n    const CSS = '+JSON.stringify(css)+'\n'+modules
new Script(output)
assert(!/fairy-zzz|sky_wing_dn|pluginManager|\/Users\//i.test(output))
writeFileSync(new URL('../client.js',import.meta.url),output)
