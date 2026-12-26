import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {waitForCoachRelayPlayback} from '../lib/coaching/coach-relay-playback-drain.mjs'
import {connectSmartStartRelay} from '../lib/coaching/smart-start-browser-relay.mjs'

test('queued terminal PCM drains once, with a hard timeout and cancellation',()=>{
 for(const mode of ['completed','stuck','hidden','cancelled']){
  let now=0,playing=true,visible=true,done=0,fn=null
  const cancel=waitForCoachRelayPlayback({current:()=>visible,playing:()=>playing,onDone:()=>done++,
   now:()=>now,schedule:cb=>{fn=cb;return cb},cancel:cb=>{if(fn===cb)fn=null}})
  assert.equal(done,0)
  if(mode==='cancelled'){cancel();assert.equal(fn,null);assert.equal(done,0);continue}
  if(mode==='completed')playing=false
  if(mode==='hidden')visible=false
  now=mode==='stuck'?3500:40
  const tick=fn;tick();tick()
  assert.equal(done,1)
 }
})

test('verified timer end is not the same as dropped relay or manual end',()=>{
 for(const mode of ['time_limit','dropped','manual']){
  let socket
  function Mock(){
  socket={readyState:1,send(){},close(){socket.readyState=3}}
  return socket
 }
  const receipts=[]
  const relay=connectSmartStartRelay({mode:'standard',entry:{},Socket:Mock,location:{href:'https://test.local/'},
   onReady(){},onProvider(){},onClosing(){},onClosed:r=>receipts.push(r)})
  socket.onopen()
  socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_ready',remainingMs:12000})})
  if(mode==='dropped')socket.onclose()
  else{
   if(mode==='manual')relay.finish()
   socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_end',verified:true,...(mode==='time_limit'?{reason:mode}:{})})})
  }
  socket.onclose()
  assert.deepEqual(receipts,[{terminalVerified:mode!=='dropped',status:'closed',
   reason:mode==='dropped'?'connection':mode==='time_limit'?mode:null}])
  assert.equal(relay.snapshot().canSendAudio,false)
 }
})

test('standard close retires capture immediately and publishes the outcome after complete queued speech drains',async()=>{
 const s=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const ctx=s.slice(s.indexOf('  async function connectAcquaintanceRelay('),s.indexOf('  async function begin('))
 for(const [complete,verified,mode] of [[true,true,'time_limit'],[true,false,'connection'],[false,false,'connection']]){
  const events=[],r={modelTurnComplete:complete,player:{playing:true},context:{state:'running'},abort:new AbortController(),
   nativeAcquaintance:{mode:'standard',prepare:async()=>({}),onClose:x=>events.push(['result',x.reason])}}
  const runtime={current:r}
  let hooks,done
  const connect=runInNewContext(ctx+'\nconnectAcquaintanceRelay',{
   runtime,document:{visibilityState:'visible'},
   connectSmartStartRelay:options=>{hooks=options;return {}},
   waitForCoachRelayPlayback:options=>{assert.equal(options.current(),true);done=options.onDone;events.push('drain');return ()=>{}},
   finishCourseMedia:()=>{runtime.current=null;events.push('retire')},releasePausedCapture:()=>events.push('stop-mic'),
   notify:x=>events.push(x),t:{connection:'connection lost'}
  })
  await connect(r)
  hooks.onClosed({terminalVerified:verified,reason:mode})
  if(complete){assert.deepEqual(events,['stop-mic','drain']);done()}
  assert.deepEqual(events,[...(complete?['stop-mic','drain']:[]),'retire',...(!verified?['connection lost']:[]),['result',mode]])
 }
})

test('standard launch preserves a server denial through the end receipt and retries the identical selection',()=>{
 const entry={accountId:'fixture',personaId:'dion',locale:'ru',courseSessionId:'module_tarot_session_v1',protocolId:'same'}
 for(const reason of ['session_not_admitted','allowance_busy','provider_setup_failed','provider_disconnected','unrecognized']){
  const sent=[],receipts=[]
  for(let attempt=0;attempt<2;attempt++){
   let socket
   function Mock(){
    socket={readyState:1,send:value=>sent.push(JSON.parse(value)),close(){socket.readyState=3}}
    return socket
   }
   const relay=connectSmartStartRelay({mode:'standard',entry,Socket:Mock,location:{href:'https://test.local/'},
    onReady(){},onProvider(){assert.fail('A rejected relay must not forward content')},onClosing(){},onClosed:r=>receipts.push(r)})
   const server=packet=>socket.onmessage({data:JSON.stringify(packet)})
   socket.onopen()
   if(reason==='provider_disconnected')server({type:'hh_anti_stress_native_ready',remainingMs:10000})
   server({type:'hh_anti_stress_native_error',reason})
   assert.equal(relay.snapshot().canSendAudio,false)
   server({type:'hh_standard_module_provider',packet:{serverContent:{turnComplete:true}}})
   server({type:'hh_anti_stress_native_end',verified:true})
   socket.onclose()
  }
  assert.deepEqual(sent,[entry,entry])
  assert.deepEqual(receipts.map(r=>r.reason),Array(2).fill(reason==='unrecognized'?'connection':reason))
 }
})

test('local relay fault cannot appear as a normal session end merely because release is verified',async()=>{
 const {geminiLivePcmMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {standardVoiceNotice}=await import('../lib/coaching/standard-voice-status.mjs')
 for(const mode of ['bad frame','overload','send failed']){
  let socket,failSend=false
  function Mock(){socket={readyState:1,bufferedAmount:0,send(){if(failSend){failSend=false;throw Error('socket')}} ,close(){socket.readyState=3}};return socket}
  const receipts=[],closing=[]
  const relay=connectSmartStartRelay({mode:'standard',entry:{},Socket:Mock,location:{href:'https://test.local/'},
   onReady(){},onProvider(){},onClosing:r=>closing.push(r),onClosed:r=>receipts.push(r)})
  socket.onopen()
  socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_ready',remainingMs:12000})})
  if(mode==='bad frame')socket.onmessage({data:'invalid'})
  else{
   if(mode==='overload')socket.bufferedAmount=256001
   else failSend=true
   assert.equal(relay.sendAudio(geminiLivePcmMessage(new Uint8Array(640))),false)
  }
  assert.equal(relay.snapshot().canSendAudio,false)
  socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_end',verified:true})})
  socket.onclose()
  assert.deepEqual(closing,['connection'])
  assert.deepEqual(receipts,[{terminalVerified:true,status:'closed',reason:'connection'}])
  assert.ok(standardVoiceNotice(receipts[0].reason,'ru'))
  assert.ok(standardVoiceNotice(receipts[0].reason,'en'))
 }
})

test('standard server fault retires the local microphone and has a bounded wait even if the end receipt never arrives',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 let socket
 function Mock(){socket={readyState:1,send(){},close(){socket.readyState=3}};return socket}
 const receipts=[],closing=[]
 const relay=connectSmartStartRelay({mode:'standard',entry:{},Socket:Mock,location:{href:'https://test.local/'},
  onReady(){},onProvider(){assert.fail('after error')},onClosing:r=>closing.push(r),onClosed:r=>receipts.push(r)})
 socket.onopen()
 socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_ready',remainingMs:120000})})
 socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_error',reason:'provider_disconnected'})})
 assert.equal(relay.snapshot().canSendAudio,false)
 assert.deepEqual(closing,['provider_disconnected'])
 assert.deepEqual(receipts,[])
 t.mock.timers.tick(8000)
 assert.deepEqual(receipts,[{terminalVerified:false,status:'closed',reason:'provider_disconnected'}])
 socket.onclose();assert.equal(receipts.length,1)
})

test('standard navigation after pause waits for the original relay receipt without a second stop',async()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const controls=source.slice(source.indexOf('  function stopAcquaintanceMedia('),source.indexOf('  async function connectExpressRelay('))
 for(const outcome of ['released','disconnected','not_verified']){
  const frames=[],events=[],standardClosing={current:null},runtime={current:null}
  let socket
  function Mock(){
   socket={readyState:1,send:raw=>frames.push(JSON.parse(raw).type),close(){socket.readyState=3}}
   return socket
  }
  const relay=connectSmartStartRelay({mode:'standard',entry:{type:'enter'},Socket:Mock,location:{href:'https://test.local/'},
   onReady(){},onProvider(){},onClosing(){},onClosed:()=>events.push('receipt')})
  socket.onopen()
  const r={nativeAcquaintance:{mode:'standard'},clarityRelay:relay}
  runtime.current=r
  const controlsApi=runInNewContext(controls+'\n({stopAcquaintanceMedia,finishStandardSession})',{
   runtime,standardClosing,finishCourseMedia(){runtime.current=null;events.push('mic-off')}
  })
  if(outcome==='released')controlsApi.stopAcquaintanceMedia(r,'paused')
  const wait=controlsApi.finishStandardSession()
  assert.equal(wait,relay.closed)
  assert.equal(controlsApi.finishStandardSession(),wait)
  const left=wait.then(receipt=>{events.push('leave');return receipt})
  await Promise.resolve()
  assert.deepEqual(events,['mic-off'])
  assert.deepEqual(frames,['enter','hh_anti_stress_native_stop'])
  if(outcome==='disconnected')socket.onclose()
  else socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_end',verified:outcome==='released'})})
  assert.equal((await left).terminalVerified,outcome==='released')
  assert.deepEqual(events,['mic-off','receipt','leave'])
  assert.equal(standardClosing.current,null)
 }
})
