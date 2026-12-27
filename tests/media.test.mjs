import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('fresh installation has a video, poster and five greetings per time slot',async()=>{
  process.env.DSH_HOME=await mkdtemp(join(tmpdir(),'fairy-media-'))
  delete process.env.FAIRY_WORKSPACE_MEDIA_DIR
  const {media}=await import('../lib/storage.js')
  const expected=['morning','noon','afternoon','evening','night'].flatMap(slot=>
    ['','-2','-3','-4','-5'].map(i=>`greet-${slot}${i}.mp3`))
  assert.deepEqual(await media(),{boot:true,poster:true,greetings:expected.sort()})
})
