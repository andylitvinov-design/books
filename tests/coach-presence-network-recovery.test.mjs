import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachPresenceNetworkRecovery} from '../lib/coaching/coach-presence-network-recovery.mjs'
const video={},src='/approved.mp4'
const err={src,video,code:2,presenceOnly:true}
const ready={src,video,enabled:true,visible:true,online:true}
test('local video network failure is retriable exactly once at a restored visible connection',()=>{
 const recovery=createCoachPresenceNetworkRecovery()
 assert.equal(recovery.failed(err),true)
 assert.equal(recovery.recover({...ready,online:false}),false)
 assert.equal(recovery.recover({...ready,visible:false}),false)
 assert.equal(recovery.recover({...ready,enabled:false}),false)
 assert.equal(recovery.recover({...ready,video:{}}),false)
 assert.equal(recovery.recover({...ready,src:'/other.mp4'}),false)
 assert.equal(recovery.recover(ready),true)
 assert.equal(recovery.failed(err),false)
 assert.equal(recovery.recover(ready),false)
})
test('decode, unsupported media and presentation bridges stay failed without network retries',()=>{
 for(const code of [1,3,4,undefined]){
  const recovery=createCoachPresenceNetworkRecovery()
  assert.equal(recovery.failed({...err,code}),false)
  assert.equal(recovery.recover(ready),false)
 }
 const recovery=createCoachPresenceNetworkRecovery()
 assert.equal(recovery.failed({...err,presenceOnly:false}),false)
 assert.equal(recovery.recover(ready),false)
 recovery.failed(err);recovery.failed({...err,code:3})
 assert.equal(recovery.recover(ready),false)
})
import {readFileSync} from 'node:fs'
test('presence-only player installs independent recovery listeners even after failed media removes the active target',()=>{
 const source=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 const fail=source.slice(source.indexOf('const fail=useCallback'),source.indexOf('const videos='))
 assert.match(fail,/presenceNetworkRecovery.current.failed\(/)
 assert.match(fail,/video.error\?\.code/)
 const effect=source.slice(source.indexOf('const recoverFailedPresence='),source.indexOf('const videos='))
 assert.match(effect,/presenceNetworkRecovery.current.recover\(/)
 assert.match(effect,/window.addEventListener\('online',recoverFailedPresence\)/)
 assert.match(effect,/document.addEventListener\('visibilitychange',recoverFailedPresence\)/)
 assert.match(effect,/setFailed\(previous=>\(\{\.\.\.previous,presence:false\}\)\)/)
 assert.match(effect,/setPresenceRetryGeneration/)
 assert.ok(source.includes("videoRole+':'+(src||clip.src)+(videoRole==='presence'?':'+presenceRetryGeneration:'')"))
})

test('actual recovery callback re-enables a failed video only for exact visible online presence',()=>{
 const source=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 const callback=source.slice(source.indexOf('const recoverFailedPresence='),source.indexOf("document.addEventListener('visibilitychange',recoverFailedPresence)"))
 const recovery=createCoachPresenceNetworkRecovery()
 recovery.failed(err)
 const failedRef={current:{presence:true}},presenceRef={current:video}
 let state={presence:true},generation=0
 const document={visibilityState:'hidden'},navigator={onLine:false}
 const run=new Function('presenceNetworkRecovery','presenceSrc','presenceRef','enabled','document','navigator','failedRef','setFailed','setPresenceRetryGeneration',callback+';return recoverFailedPresence')
 const recover=run({current:recovery},src,presenceRef,true,document,navigator,failedRef,fn=>state=fn(state),fn=>generation=fn(generation))
 recover();assert.equal(state.presence,true)
 document.visibilityState='visible';recover();assert.equal(generation,0)
 navigator.onLine=true;recover();assert.equal(state.presence,false);assert.equal(failedRef.current.presence,false);assert.equal(generation,1)
 recover();assert.equal(generation,1)
})
