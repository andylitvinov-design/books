import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachModuleMotionSource} from '../lib/coaching/coach-module-media-contract.mjs'
const media={opening:'/opening.mp4',listening:'/listening.mp4'}
test('admitted coach calls open with a one-shot clip, then use the quiet loop',()=>{
 assert.equal(coachModuleMotionSource(media,{sessionContext:true}),media.opening)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,openingDone:true}),media.listening)
 assert.equal(coachModuleMotionSource(media,{presentationActive:true}),media.opening)
 assert.equal(coachModuleMotionSource(media),media.listening)
})
test('missing or failed clips cannot enable a player and never select a different persona',()=>{
 assert.equal(coachModuleMotionSource(null,{sessionContext:true}),null)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,failed:[media.opening]}),media.listening)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,failed:[media.opening,media.listening]}),null)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,openingDone:true,failed:[media.listening]}),null)
})
test('runtime uses this selection on exactly the admitted module, stays muted and honors reduced motion',()=>{
 const file=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(file,/const moduleMotion=coachModuleMotionMedia\(personaId\)/)
 assert.match(file,/coachModuleMotionSource\(moduleMotion,\{sessionContext,presentationActive,/)
 assert.match(file,/shouldPlay=requestPoster&&supported&&hasVideo&&motionAllowed/)
 assert.match(file,/isModuleMotion\?shouldPlay&&<video[^>]*muted loop=\{src===moduleMotion.listening\} playsInline/s)
})
test('transient or policy playback failure is not permanent media rejection',async()=>{
 const {coachMotionSourceFailed}=await import('../lib/coaching/coach-module-media-contract.mjs')
 for(const error of [{name:'AbortError'},{name:'NotAllowedError'},{name:'NetworkError'},null])assert.equal(coachMotionSourceFailed(error),false)
 assert.equal(coachMotionSourceFailed({name:'NotSupportedError'}),true)
 for(const code of [1,2,0])assert.equal(coachMotionSourceFailed({code}),false)
 for(const code of [3,4])assert.equal(coachMotionSourceFailed({code}),true)
 assert.equal(coachModuleMotionSource(media,{sessionContext:true,failed:[]}),media.opening)
})
test('stale playback cannot retire the new visual or complete its one-shot opening',()=>{
 const file=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(file,/if\(cancelled\|\|videoRef.current!==video\)return/)
 assert.match(file,/if\(!coachMotionSourceFailed\(error\)\)return/)
 assert.match(file,/if\(event.currentTarget!==videoRef.current\)return/)
 assert.match(file,/if\(!coachMotionSourceFailed\(event.currentTarget.error\)\)return/)
 assert.match(file,/return\(\)=>\{cancelled=true;if\(retryTimer!==null\)clearTimeout\(retryTimer\)\}/)
})
test('an interrupted video promise does not blacklist an admitted clip, but permanent failure does',async()=>{
 const {coachMotionSourceFailed}=await import('../lib/coaching/coach-module-media-contract.mjs')
 const file=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 const start=file.indexOf('    if(!isModuleMotion&&(presentationActive||sessionContext))return')
 const end=file.indexOf('\n  },[shouldPlay,src,',start)
 assert.ok(start>=0&&end>start)
 const playEffect=new Function('isModuleMotion','presentationActive','sessionContext','videoRef','shouldPlay','src','coachMotionSourceFailed','setVideoReady','setFailedLegacy','moduleMotion','setOpeningDone','personaId',file.slice(start,end))
 for(const [error,stale,cancel,expected] of [[{name:'AbortError'},false,false,[]],[{name:'NotAllowedError'},false,false,[]],[{name:'NotSupportedError'},true,false,[]],[{name:'NotSupportedError'},false,true,[]],[{name:'NotSupportedError'},false,false,[media.opening]]]){
  let reject;const pending=new Promise((_yes,no)=>reject=no),video={play:()=>pending};const ref={current:video};let failed=[],done=[]
  const cleanup=playEffect(true,false,true,ref,true,media.opening,coachMotionSourceFailed,()=>{},f=>failed=f(failed),media,id=>done.push(id),'fixture')
  if(stale)ref.current={};if(cancel)cleanup();reject(error);await Promise.resolve()
  assert.deepEqual(failed,expected)
  assert.deepEqual(done,expected.length?['fixture']:[]);cleanup()
 }
})

test('the real playback effect retries a transient abort exactly once, without reload, and cancels on unmount',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {coachMotionSourceFailed}=await import('../lib/coaching/coach-module-media-contract.mjs')
 const file=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 const start=file.indexOf('    if(!isModuleMotion&&(presentationActive||sessionContext))return')
 const end=file.indexOf('\n  },[shouldPlay,src,',start)
 const effect=new Function('isModuleMotion','presentationActive','sessionContext','videoRef','shouldPlay','src','coachMotionSourceFailed','setVideoReady','setFailedLegacy','moduleMotion','setOpeningDone','personaId',file.slice(start,end))
 for(const [error,cancel,expected] of [['AbortError',false,2],['AbortError',true,1],['NotAllowedError',false,1]]){
  let calls=0,failed=[],done=[]
  const v={play(){calls++;return Promise.reject({name:error})},load(){assert.fail('no media reload')}}
  const cleanup=effect(true,false,true,{current:v},true,media.opening,coachMotionSourceFailed,()=>{},f=>failed=f(failed),media,id=>done.push(id),'fixture')
  await Promise.resolve()
  if(cancel)cleanup()
  t.mock.timers.tick(200);await Promise.resolve()
  t.mock.timers.tick(1000);await Promise.resolve()
  assert.equal(calls,expected);assert.deepEqual(failed,[]);assert.deepEqual(done,[])
  cleanup()
 }
})
