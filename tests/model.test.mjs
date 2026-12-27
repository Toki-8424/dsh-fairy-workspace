import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const ctx = vm.createContext({})
vm.runInContext(readFileSync(new URL('../src/model.js',import.meta.url),'utf8'), ctx)
const ws = {items:[{workspaceId:'one',title:'设计',sessionIds:['a','b']},{workspaceId:'two',path:'fixtures/开发',sessionIds:['c']}],archivedSessionIds:['z']}
const byId = {a:{id:'a',title:'同名',updatedAt:1},b:{id:'b',title:'测试',running:true},c:{id:'c',title:'同名',updatedAt:10},z:{id:'z'},kid:{id:'kid',origin:'side',parentId:'a',retainedBy:{mainView:1}},blank:{id:'blank',blank:true}}
test('same title, distinct workspaces, active parent and exclusions',()=>{
  const {active,items}=ctx.evaWorkspaceModel(ws,{byId},new Map(),{a:11})
  assert.equal(active,'a');assert.equal(items.length,3)
  assert.equal(items[0].workspace,'设计');assert.equal(items[1].workspace,'开发');assert.equal(items[2].status,'running')
})
test('pending interaction overrides running, unread success only',()=>{
  const {items}=ctx.evaWorkspaceModel(ws,{byId},new Map([['b',{pendingInteraction:{kind:'question'}}],['a',{completionUnread:true}],['c',{completionUnread:true,completionFailed:true}]]))
  assert.deepEqual(Object.fromEntries(items.map(i=>[i.id,i.status])),{a:'done',b:'waiting',c:'idle'})
})
test('open once, preserve order, reopen closed tab',()=>{
  const add=ctx.evaRememberTab, list=add([], 'a')
  assert.equal(list.length,1); assert.equal(add(list,'a'),list)
  assert.equal(add(add(list,'b'),'a').join(','),'a,b');assert.equal(add(['b'],'a').join(','),'b,a')
})
test('active new session, no background blank or side session',()=>{
  const {items}=ctx.evaWorkspaceModel(ws,{byId:{blank:{id:'blank',blank:true,retainedBy:{mainView:1}}}},new Map())
  assert.equal(items[0].title,'新会话')
})
test('workspace names on Windows and new pending interaction kinds',()=>{
  const w={...ws,items:[{workspaceId:'x',path:'C:\\work\\文档\\',sessionIds:['b']}]}
  const {items}=ctx.evaWorkspaceModel(w,{byId},new Map([['b',{running:true,pendingInteraction:{kind:'confirm'}}]]))
  const b=items.find(row=>row.id==='b')
  assert.equal(b.workspace,'文档');assert.equal(b.status,'waiting')
})
