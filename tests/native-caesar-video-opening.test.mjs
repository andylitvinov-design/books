import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CAESAR_VIDEO_OPENING_BUDGET_MS,nativeCaesarVideoOpeningStatus,waitForNativeCaesarVideoOpening} from '../lib/coaching/native-caesar-video-opening.mjs'

function simulated({status='connecting',current=true,deadline=12000}={}){
 let time=0,id=0
 const timers=new Map(),signal=new AbortController()
 const promise=waitForNativeCaesarVideoOpening({readStatus:()=>status,isCurrent:()=>current,deadline,signal:signal.signal,now:()=>time,
  scheduleTimer:(fn,delay)=>{timers.set(++id,{fn,due:time+delay});return id},cancelTimer:key=>timers.delete(key)})
 function advance(ms){
  const target=time+ms
  for(;;){
   const next=[...timers.entries()].sort((a,b)=>a[1].due-b[1].due)[0]
   if(!next||next[1].due>target)break
   timers.delete(next[0]);time=next[1].due;next[1].fn()
  }
  time=target
 }
 return {promise,timers,advance,setStatus:value=>{status=value},lose:()=>{current=false},abort:()=>signal.abort()}
}
test('Caesar startup uses actual portal status and a live video track, not a static portrait',()=>{
 const track={readyState:'live',muted:false}
 const video={srcObject:{getVideoTracks:()=>[track]},videoWidth:768,videoHeight:1366,readyState:2,paused:false,ended:false}
 let status='live'
 const portrait={querySelector:selector=>selector==='video'?video:selector==='[data-owner-simli-dialogue="coach"][data-caesar-video-status]'?{getAttribute:()=>status}:null}
 assert.equal(nativeCaesarVideoOpeningStatus(null),'connecting')
 assert.equal(nativeCaesarVideoOpeningStatus(portrait),'live')
 video.paused=true;assert.equal(nativeCaesarVideoOpeningStatus(portrait),'connecting')
 video.paused=false;track.muted=true;assert.equal(nativeCaesarVideoOpeningStatus(portrait),'connecting')
 track.muted=false;status='failed';assert.equal(nativeCaesarVideoOpeningStatus(portrait),'failed')
})
test('already ready image starts greeting without an extra timer',async()=>{
 const x=simulated({status:'live'})
 assert.equal(await x.promise,'ready');assert.equal(x.timers.size,0)
})
test('first voice cue waits for real video, then releases once',async()=>{
 const x=simulated()
 let settled=false;void x.promise.then(()=>{settled=true})
 x.advance(3000);await Promise.resolve();assert.equal(settled,false)
 x.setStatus('live');x.advance(80)
 assert.equal(await x.promise,'ready');assert.equal(x.timers.size,0)
})
test('unavailable video and deadline release voice with no late retry',async()=>{
 assert.equal(CAESAR_VIDEO_OPENING_BUDGET_MS,12000)
 for(const status of ['failed','unavailable','unconfirmed','rate','window','ended','voice-only']){
  const x=simulated({status});assert.equal(await x.promise,'voice-only');assert.equal(x.timers.size,0)
 }
 const x=simulated({deadline:12000});x.advance(12000)
 assert.equal(await x.promise,'timeout');assert.equal(x.timers.size,0)
 x.setStatus('live');x.advance(1000);assert.equal(x.timers.size,0)
})
test('hangup, detached run or account change cannot release an obsolete greeting',async()=>{
 const a=simulated();a.abort();assert.equal(await a.promise,'cancelled');assert.equal(a.timers.size,0)
 const b=simulated();b.lose();b.setStatus('live');b.advance(80);assert.equal(await b.promise,'cancelled');assert.equal(b.timers.size,0)
})
test('native host warms SDK on trusted start and gates only the fresh entry cue',()=>{
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const greet=host.slice(host.indexOf(' function greet(r){'),host.indexOf(' function continueConnection(r){'))
 assert.ok(greet.indexOf('if(r.pendingRecovery)')<greet.indexOf('waitForNativeCaesarVideoOpening('))
 assert.ok(greet.indexOf('if(!r.entrySaved)')<greet.indexOf('waitForNativeCaesarVideoOpening('))
 assert.ok(greet.indexOf('waitForNativeCaesarVideoOpening(')<greet.indexOf('r.entryReady=true'))
 assert.ok(greet.includes('r.ownerSimliOpeningWait!==wait'))
 assert.ok(greet.includes("result==='cancelled'||!current()"))
 assert.ok(greet.includes('r.ownerSimliOpeningDisabled=true'))
 assert.ok(greet.includes('view.stopOwnerSimli()'))
 assert.ok(greet.includes('r.socket===socket&&socket.readyState===1&&r.pauseGeneration===generation'))
 assert.ok(host.includes("void import('simli-client').catch(()=>{})"))
 assert.ok(host.includes('r.ownerSimliOpeningDeadline=Math.min('))
 assert.ok(host.includes('r.ownerSimliOpeningDisabled||r.ownerSimliAttempted'))
 assert.ok(host.includes('data-caesar-opening-result='))
})
