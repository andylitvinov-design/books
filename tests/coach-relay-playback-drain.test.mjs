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
