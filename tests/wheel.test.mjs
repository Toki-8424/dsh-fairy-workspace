import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
const wheel = vm.runInNewContext(readFileSync(new URL('../src/finder.js',import.meta.url),'utf8')+'\nevfUpperWheel')
function run(input) {
  const list={scrollTop:100,clientHeight:160,contains:target=>target==='row'}
  const event={deltaY:10,deltaX:0,cancelable:true, target:'row',stopPropagation(){this.stopped=true},preventDefault(){this.defaultPrevented=true},...input}
  wheel(event,list)
  return [!!event.stopped,!!event.defaultPrevented,list.scrollTop]
}
test('upper list retains native scrolling and stops both directions reaching the workspace',()=>{
  for (const deltaY of [-300,300]) for (const cancelable of [true,false]) assert.deepEqual(run({deltaY,cancelable}),[true,false,100])
})
test('upper search and padding route pixel, line and page wheels to the upper list only',()=>{
  for (const [deltaMode,expected] of [[0,101],[1,116],[2,260]]) assert.deepEqual(run({target:'header',deltaY:1,deltaMode}),[true,true,expected])
})
test('zoom, horizontal movement and handled events pass through',()=>{
  for (const input of [{ctrlKey:true},{deltaX:90},{deltaY:0}]) assert.deepEqual(run(input),[false,false,100])
  assert.deepEqual(run({defaultPrevented:true}),[false,true,100])
})
