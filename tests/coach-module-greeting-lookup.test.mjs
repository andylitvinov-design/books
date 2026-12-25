import test from 'node:test'
import assert from 'node:assert/strict'
import {coachIntroAudioPath,findAcquaintanceGreeting} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {isModuleIntroPath} from '../lib/coaching/coach-modules/recorded-greeting.mjs'
const media=()=>new Response(null,{status:200,headers:{'content-type':'audio/mpeg','content-length':'512'}})
const missing=()=>new Response(null,{status:404})
for(const id of ['carmen','cleopatra','dion'])for(const locale of ['ru','en']){
 test(id+' '+locale+' resolves its exact module recording without a legacy request',async()=>{
  const expected=coachIntroAudioPath(id,locale),calls=[]
  assert.ok(isModuleIntroPath(expected))
  const found=await findAcquaintanceGreeting(id,locale,new AbortController().signal,async(path,options)=>{
   calls.push(path);assert.equal(options.method,'HEAD');return path===expected+'&archive=1'?media():missing()
  })
  assert.equal(found,expected)
  assert.deepEqual(calls,[expected+'&archive=1'])
 })
}
test('legacy still tries short opening first then its exact saved presentation',async()=>{
 for(const [id,locale,short] of [['mira','ru','/api/coaching/intro/ru/mira?v=8'],['merlin','ru','/api/coaching/intro/ru/merlin?v=12']]){
  const calls=[],expected=coachIntroAudioPath(id,locale)
  const found=await findAcquaintanceGreeting(id,locale,new AbortController().signal,async path=>{calls.push(path);return path===expected+'&archive=1'?media():missing()})
  assert.equal(found,expected);assert.deepEqual(calls,[short+'&archive=1',expected+'&archive=1'])
 }
})
test('unavailable locale or cancellation performs no archive request',async()=>{
 for(const id of ['carmen','cleopatra','dion'])assert.equal(await findAcquaintanceGreeting(id,'es',new AbortController().signal,()=>assert.fail('unsupported locale')),null)
 const c=new AbortController();c.abort()
 assert.equal(await findAcquaintanceGreeting('mira','ru',c.signal,()=>assert.fail('aborted')),null)
})
test('missing module recording fails closed, without legacy request or synthesis',async()=>{
 const path=coachIntroAudioPath('dion','ru'),calls=[]
 assert.equal(await findAcquaintanceGreeting('dion','ru',new AbortController().signal,async target=>{calls.push(target);return missing()}),null)
 assert.deepEqual(calls,[path+'&archive=1'])
})
