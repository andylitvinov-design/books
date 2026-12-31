import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const extract=(start,end)=>source.slice(source.indexOf('  function '+start+'('),source.indexOf('  function '+end+'('))
function fixture(fault){
 const calls=[]
 const step=name=>{calls.push(name);if(fault===name)throw Error(name)}
 const track={readyState:'live',enabled:true,stop(){calls.push('track.stop');this.readyState='ended'}}
 const socket={close(){calls.push('socket.close')},readyState:1}
 const r={turnTiming:{discard:()=>step('timing')},pendingDirectorHint:'pending',latestDirectorHint:'last',ready:true,introSent:true,paused:false,ended:false,context:{suspend(){calls.push('context.suspend');return Promise.resolve()}},
  stream:{getAudioTracks:()=>[track],getTracks:()=>{step('tracks');return [track]}},processor:{port:{onmessage:()=>{}}},socket,
  duplexCapture:{reset:()=>step('duplex')},player:{playing:false,setVolume:()=>step('volume')},
  replyWatch:{clear:()=>step('watch')},resumeHandle:'checkpoint',reconnects:0,liveToken:{expiresAt:'2099-01-01T00:00:00Z'},modelTurnComplete:true}
 const runtime={current:r}
 const context={runtime,propsRef:{current:{onMicLevel:()=>step('micLevel')}},setAudioNeedsGesture:()=>step('gesture'),
  phaseChange:()=>step('phase'),notify:()=>step('notice'),ordinaryIdleParkedTurn:()=>null,
  retainFinalizedInput:()=>step('caption'),GeminiLiveBargeDetector:class{},sendSocket:(r,packet)=>{assert.equal(packet.realtimeInput.audioStreamEnd,true);step('streamEnd');return true},
  t:{resumeUnavailable:'unavailable',resumeRetry:'retry',connection:'connection'},interrupt:()=>step('interrupt'),commitOutput:()=>step('output'),clearTimeout}
 const pause=runInNewContext(extract('invalidateDirectorSideband','canSendSideband')+extract('pauseSession','failPausedResume')+'\npauseSession',context)
 return {r,track,calls,pause}
}
for(const fault of ['caption','duplex','micLevel','volume','phase','tracks','timing']){
 test('ordinary pagehide releases mic and parks transport even if '+fault+' fails',()=>{
  const f=fixture(fault);assert.equal(f.pause({disconnect:true}),true)
  assert.equal(f.track.readyState,'ended');assert.equal(f.track.enabled,false)
  assert.equal(f.r.pendingDirectorHint,'');assert.equal(f.r.latestDirectorHint,'')
  assert.equal(f.r.paused,true);assert.equal(f.r.ready,false);assert.equal(f.r.socket,null)
  assert.equal(f.r.resumePending,true);assert.equal(f.r.resumeUnavailable,false)
  assert.equal(f.calls.filter(x=>x==='streamEnd').length,1)
  assert.equal(f.calls.filter(x=>x==='socket.close').length,1)
 })
}
test('normal in-document pause is idempotent and retains the original socket',()=>{
 const f=fixture();assert.equal(f.pause(),true);assert.equal(f.pause(),true)
 assert.equal(f.track.readyState,'ended');assert.equal(f.r.socket.readyState,1)
 assert.equal(f.calls.filter(x=>x==='streamEnd').length,1)
 assert.equal(f.calls.filter(x=>x==='track.stop').length,1)
 assert.equal(f.calls.includes('socket.close'),false)
})

test('track.stop remains independent if a revoked track rejects enabled assignment',()=>{
 const f=fixture();Object.defineProperty(f.track,'enabled',{get:()=>true,set:()=>{throw Error('revoked')}})
 assert.equal(f.pause({disconnect:true}),true)
 assert.equal(f.track.readyState,'ended');assert.equal(f.calls.filter(x=>x==='track.stop').length,1)
 assert.equal(f.calls.filter(x=>x==='socket.close').length,1)
})

test('unavailable track lists still allow the pagehide socket and audio context to be parked',()=>{
 const f=fixture('tracks')
 f.r.stream.getAudioTracks=()=>{throw Error('audio tracks unavailable')}
 assert.equal(f.pause({disconnect:true}),true)
 assert.equal(f.r.socket,null)
 assert.equal(f.calls.filter(x=>x==='socket.close').length,1)
 assert.equal(f.calls.filter(x=>x==='context.suspend').length,1)
 assert.equal(f.r.processor,null)
})
