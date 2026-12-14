import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativeAttemptClock} from '../lib/coaching/native-attempt-clock.mjs'
import {coachMinuteRuler} from '../lib/coaching/session-timebox.mjs'
const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const helpers=source.slice(source.indexOf('const elapsedVoice='),source.indexOf('export function nativeVoiceStartNotice'))
function fixture(){
 let now=0
 const patches=[]
 const api=new Function('performance','publish',helpers+'\nreturn {nativeClockView,startDialogueClock,pauseAttempt}')({now:()=>now},(_r,patch)=>patches.push(patch))
 return {...api,advance:ms=>{now+=ms},patches}
}
test('entry dialogue advances independently of saved 6:59 and pauses on interruption',()=>{
 const a=fixture(),r={pendingRecovery:{remaining:781},attemptClock:createNativeAttemptClock(1200,419),navigationClock:createNativeAttemptClock(1200),entryReady:false,protocolCapture:{snapshot:()=>({})},reviewedSave:{setElapsed:()=>assert.fail('entry must not write the practice clock')}}
 a.startDialogueClock(r)
 a.advance(61000)
 assert.deepEqual(a.nativeClockView(r),{elapsed:0,remaining:781,navigationElapsed:61})
 assert.equal(coachMinuteRuler(a.nativeClockView(r).navigationElapsed,1200).completed,1)
 a.pauseAttempt(r);a.advance(120000)
 assert.equal(a.nativeClockView(r).navigationElapsed,61)
 a.startDialogueClock(r);a.advance(60000)
 assert.equal(a.nativeClockView(r).navigationElapsed,121)
 assert.equal(r.attemptClock.elapsed(999999),419)
})
test('continue restores six minute dots; restart resets both timer and dots; pause freezes both',()=>{
 for(const [initial,expectedDots] of [[419,6],[0,0]]){
  const a=fixture(),saved=[],r={entryReady:true,attemptClock:createNativeAttemptClock(1200,initial),protocolCapture:{snapshot:()=>({})},reviewedSave:{setElapsed:(_shot,value)=>saved.push(value)}}
  a.startDialogueClock(r)
  assert.deepEqual(a.nativeClockView(r),{elapsed:initial,remaining:1200-initial,navigationElapsed:null})
  assert.equal(coachMinuteRuler(a.nativeClockView(r).elapsed,1200).completed,expectedDots)
  a.advance(61000)
  assert.equal(a.nativeClockView(r).remaining,1200-initial-61)
  assert.equal(coachMinuteRuler(a.nativeClockView(r).elapsed,1200).completed,expectedDots+1+(initial===419?1:0))
  a.pauseAttempt(r);a.advance(100000)
  assert.equal(a.nativeClockView(r).elapsed,initial+61)
  assert.deepEqual(saved,[initial+61])
  a.startDialogueClock(r);a.advance(1000)
  assert.equal(a.nativeClockView(r).elapsed,initial+62)
 }
})
test('one tick projects clock and minute marks from the same sample; entry and practice are labelled separately',()=>{
 assert.match(source,/publish\(r,clockView\)/)
 assert.match(source,/const minuteRuler=coachMinuteRuler\(displayElapsed,seconds\)/)
 assert.match(source,/data-coach-clock-mode=\{selecting\?'entry':'practice'\}/)
 assert.match(source,/r\.pendingRecovery=null;r\.navigationClock=null/)
 assert.match(source,/setElapsed\(0\);setRemaining\(null\);setNavigationElapsed\(null\)/)
})
