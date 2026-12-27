import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const ctx = vm.createContext({})
vm.runInContext(readFileSync(new URL('../src/taskrows.js',import.meta.url),'utf8'), ctx)
const rows = (...args) => structuredClone(ctx.fairyTaskRows(...args))
const child = (parentId, displayTitle) => ({origin:'subagent',parentId,displayTitle})

test('missing and standalone sessions expose only the selected row fields',()=>{
  assert.deepEqual(rows(null),[])
  assert.deepEqual(rows('constructor',{}),[])
  const main = {title:'  ',cwd:'private',prompt:'private',account:'private'}
  assert.deepEqual(rows('m',{m:main}),[{id:'m',parentId:null,title:'主代理',status:'idle',depth:0}])
})

test('opening a grandchild retains the whole tree and excludes side chats and unrelated sessions',()=>{
  const sessions = {g:child('a','检查'),m:{title:'项目'},a:child('m','执行'),b:child('m','复核'),
    other:{},c:child('other'),fork:{parentId:'m'},side:{origin:'side',parentId:'m'},
    chat:child('m','Side: 旁聊'),hidden:child('chat')}
  const tree = rows('g',sessions)
  assert.deepEqual(tree,rows('m',sessions))
  assert.deepEqual(tree.map(r=>[r.id,r.parentId,r.depth,r.title]),[
    ['m',null,0,'项目'],['a','m',1,'执行'],['g','a',2,'检查'],['b','m',1,'复核']])
  assert.deepEqual(rows('hidden',sessions),[])
})

test('pending and running take priority over reminders, retained historical children stay idle',()=>{
  const sessions = {m:{running:true},a:child('m'),b:child('m'),c:child('m'),
    d:{...child('m'),running:true},e:{...child('m'),retainedBy:{mainView:1}},f:{...child('m'),running:true}}
  const statuses = new Map([['m',{pendingInteraction:{kind:'question'}}],['a',{running:true,completionFailed:true}],
    ['b',{completionUnread:true,completionFailed:true}],['c',{completionUnread:true}],['d',{running:false}]])
  assert.deepEqual(rows('m',sessions,statuses).map(r=>r.status),['waiting','running','failed','done','idle','idle','running'])
  assert.deepEqual(rows('m',{m:{running:false},a:{...child('m'),running:false}}).map(r=>r.status),['done','done'])
})

test('incomplete and cyclic ancestry falls back to the selected session once',()=>{
  assert.deepEqual(rows('a',{a:child('missing'),b:child('a')}).map(r=>r.id),['a','b'])
  assert.deepEqual(rows('a',{a:child('b'),b:child('a')}).map(r=>r.id),['a','b'])
})
