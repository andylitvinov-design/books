import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const extract=(from,to)=>{const a=source.indexOf('  function '+from+'('),b=source.indexOf(to,a);assert.ok(a>=0&&b>a);return source.slice(a,b)}
function fixture(fault){
 const calls=[],step=name=>{calls.push(name);if(name===fault)throw Error(name)}
 const track={readyState:'live',enabled:true,stop(){step('track.stop');this.readyState='ended'}}
 const socket={readyState:1,close(){step('socket.close');this.readyState=3}}
 const r={ended:false,ready:true,abort:{abort:()=>step('abort')},context:{close:()=>{step('context.close');return Promise.resolve()}},
  stream:{getTracks:()=>[track]},socket,source:{disconnect:()=>step('source.disconnect')},processor:{port:{onmessage:()=>{}},disconnect:()=>step('processor.disconnect')},
  sink:{disconnect:()=>step('sink.disconnect')},duplexCapture:{reset:()=>step('duplex.reset')},player:{stop:()=>step('player.stop')},
  screenWakeLock:{release:()=>step('wake.release')},privateGreeting:{cancel:()=>step('privateGreeting.cancel')},replyWatch:{clear:()=>step('replyWatch.clear')},
  speechReviewBuffer:{clear:()=>step('review.clear')},speechReviewQueue:{cancel:()=>step('review.cancel')},outputText:'synthetic unfinished response',
  pendingMic:[[1]],pendingAudio:[[1]],pendingAudioChars:1,liveToken:{token:'synthetic'},turnTiming:{discard:()=>step('timing.discard')}}
 const runtime={current:r},states=[]
 const ctx={runtime,generation:{current:0},starting:{current:true},navigator:{},restoreCoachIos27LiveDuplex:()=>step('restoreDuplex'),
  propsRef:{current:{onMicLevel:()=>step('micLevel'),onOutputInterim:()=>step('outputInterim'),onInputInterim:()=>step('inputInterim')}},
  retainFinalizedInput:()=>step('retain'),commitOutput:()=>step('commit'),clearTurnAccounting:()=>step('diagnostic.clear'),
  phaseChange:phase=>{states.push(phase);step('phase')},setAudioNeedsGesture:()=>step('gesture'),notify:()=>step('notice'),t:{connection:'connection'},clearTimeout:()=>{},
  stopCourseRelay:()=>assert.fail('not relay'),stopAcquaintanceMedia:()=>assert.fail('not relay')}
 const funcs=extract('silence','  // A background pause')+'\n'+extract('releasePausedCapture','  function parkPausedSocket(')+'\nstop'
 const stop=runInNewContext(funcs,ctx)
 return {stop,r,track,socket,calls,states,runtime}
}
for(const fault of ['retain','commit','review.clear','review.cancel','wake.release','privateGreeting.cancel','replyWatch.clear','outputInterim','gesture','phase']){
 test('explicit direct End releases microphone, socket and context despite '+fault+' failure',()=>{
  const h=fixture(fault);assert.doesNotThrow(h.stop)
  assert.equal(h.runtime.current,null);assert.equal(h.r.ended,true);assert.equal(h.track.readyState,'ended');assert.equal(h.socket.readyState,3)
  assert.equal(h.r.liveToken,null);assert.equal(h.r.pendingMic.length,0);assert.equal(h.r.pendingAudio.length,0)
  assert.ok(h.calls.includes('context.close'));assert.ok(h.states.includes('idle'))
  const closed=h.calls.filter(x=>x==='socket.close').length
  h.stop();assert.equal(h.calls.filter(x=>x==='socket.close').length,closed)
 })
}

test('course relay always requests real pause or change-coach when local media teardown fails',()=>{
 for(const change of [false,true]){
  const events=[],r={ended:false,ready:true,clarityRelay:{pause(){events.push('pause')},changeCoach(){events.push('change')}},player:{stop(){events.push('player')}}}
  const runtime={current:r},relayClosing={current:null},relayStopUnverified={current:false}
  const fn=runInNewContext(extract('stopCourseRelay','  function finishCourseSegment(')+'\nstopCourseRelay',{
   runtime,relayClosing,relayStopUnverified,finishCourseMedia(){throw Error('local renderer')},releasePausedCapture(){events.push('mic')},clearTurnAccounting(){events.push('clear')},notify(){events.push('notice')},t:{connection:'connection'}
  })
  assert.equal(fn(r,'paused',change),true)
  assert.equal(r.ended,true);assert.equal(runtime.current,null);assert.equal(relayClosing.current,r)
  assert.ok(events.includes('mic'));assert.equal(events.at(-1),change?'change':'pause')
  assert.equal(relayStopUnverified.current,false,'wait for actual server receipt')
  assert.equal(fn(r,'paused',change),false);assert.equal(events.filter(x=>x==='pause'||x==='change').length,1)
 }
})
test('throwing course terminal transport fails closed instead of reporting a released reservation',()=>{
 const resolutions=[],r={ended:false,ready:true,clarityRelay:{pause(){throw Error('transport')}},resolveCourseStop:value=>resolutions.push(value)}
 const runtime={current:r},relayClosing={current:null},relayStopUnverified={current:false}
 const fn=runInNewContext(extract('stopCourseRelay','  function finishCourseSegment(')+'\nstopCourseRelay',{
  runtime,relayClosing,relayStopUnverified,finishCourseMedia(){r.ended=true;runtime.current=null},releasePausedCapture(){},clearTurnAccounting(){},notify(){},t:{connection:'connection'}
 })
 assert.equal(fn(r),true);assert.equal(relayStopUnverified.current,true);assert.equal(relayClosing.current,null);assert.deepEqual(resolutions,[false])
})
