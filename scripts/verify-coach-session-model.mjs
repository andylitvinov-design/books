// Local-only model oracle. Never import this into the application.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {captureAfterCoachVoiceAdmission} from '../lib/coaching/native-voice-window.mjs'
import {createNativeRecoveryFence,nativeInterruptedContinueDecision} from '../lib/coaching/native-practice-resume.mjs'
import {connectSmartStartRelay} from '../lib/coaching/smart-start-browser-relay.mjs'
import {geminiLivePcmMessage} from '../lib/coaching/gemini-live-transport.mjs'

const require=createRequire(import.meta.url)
const pkg=process.env.HH_QA_XSTATE_PACKAGE||'xstate'
assert.equal(require(pkg+'/package.json').version,'5.33.5')
const {assign,createMachine,createActor}=require(pkg)
const current=({context,event})=>event.epoch===context.epoch
const next=target=>({target,guard:current})
const replace={target:'selection',actions:assign({epoch:({context})=>context.epoch+1})}
const playing={hide:'parked',finish:'ending',deny:'error'}
const model=createMachine({
  initial:'idle',context:{epoch:1},states:{
    idle:{on:{select:'selection'}},
    selection:{on:{tap:{target:'consent_pending',guard:({event})=>event.trusted===true}}},
    consent_pending:{on:{admitted:next('connecting'),deny:'error'}},
    connecting:{on:{setup:next('listening'),finish:'ending',deny:'error'}},
    listening:{on:{...playing,interim:next('listening'),final:next('thinking'),pcm:next('speaking')}},
    thinking:{on:{...playing,pcm:next('speaking')}},
    speaking:{on:{...playing,drain:next('listening'),interrupt:next('listening'),practice:next('practice')}},
    practice:{on:{...playing,rating:'rating'}},
    rating:{on:{...playing,skip:'listening'}},
    parked:{on:{resume:{...next('reconnecting'),actions:replace.actions},finish:'ending'}},
    reconnecting:{on:{setup:next('listening'),deny:'error',finish:'ending'}},
    ending:{on:{verified:next('receipt_verified'),lost:'error'}},
    receipt_verified:{on:{complete:'completed'}},
    completed:{on:{select:replace}},
    error:{on:{retry:replace}},
  }
})
function run(){
  const actor=createActor(model).start()
  return {send:(type,data={})=>actor.send({type,epoch:actor.getSnapshot().context.epoch,...data}),state:()=>actor.getSnapshot().value,stop:()=>actor.stop()}
}
const selection=run()
selection.send('select')
selection.send('tap',{trusted:false})
selection.send('admitted')
assert.equal(selection.state(),'selection')
selection.send('tap',{trusted:true})
selection.send('setup')
assert.equal(selection.state(),'consent_pending')
for(const allowed of [false,true]){
  let active=true,captures=0
  const attempt=captureAfterCoachVoiceAdmission({prepare:async()=>allowed,signal:new AbortController().signal,
    isCurrent:()=>active,capture:()=>captures++})
  if(allowed)active=false // a replacement intent wins while admission is pending
  await assert.rejects(attempt,/COACH_VOICE_NOT_ADMITTED/)
  assert.equal(captures,0)
}
selection.send('deny')
selection.send('retry')
assert.equal(selection.state(),'selection')
selection.stop()

const scope={accountId:'synthetic',personaId:'carmen',program:'standard',locale:'en',courseSessionId:'module_tarot_session_v1'}
const fence=createNativeRecoveryFence()
fence.setAccount(scope.accountId)
fence.remember(scope,'first')
const recovery={kind:'resume',remaining:42,entry:{id:'first',revision:3}}
const canContinue=key=>nativeInterruptedContinueDecision(recovery,[fence.expected(key)])
for(const key of Object.keys(scope))assert.equal(canContinue({...scope,[key]:'other'}),null)
assert.equal(canContinue(scope).id,'first')
fence.setAccount('other')
assert.equal(canContinue(scope),null)

for(const mode of ['smart-start','standard'])for(const verified of [false,true]){
  const trace=run(),sent=[],closed=[]
  const sockets=[]
  class Socket{
    constructor(){sockets.push(this);this.readyState=1;this.bufferedAmount=0}
    send(data){sent.push(JSON.parse(data).type)}
    close(){this.readyState=3}
    receive(packet){this.onmessage({data:JSON.stringify(packet)})}
  }
  trace.send('select');trace.send('tap',{trusted:true})
  await captureAfterCoachVoiceAdmission({prepare:async()=>true,signal:new AbortController().signal,
    isCurrent:()=>true,capture:()=>trace.send('admitted')})
  const relay=connectSmartStartRelay({Socket,mode,entry:{type:'fixture'},location:{href:'https://example.invalid/'},
    onReady:()=>trace.send('setup'),onClosing:()=>trace.send('finish'),
    onProvider:()=>assert.fail('late provider event'),onClosed:r=>{closed.push(r);trace.send(r.terminalVerified?'verified':'lost')}})
  const [socket]=sockets
  const pcm=geminiLivePcmMessage(new Uint8Array(1024))
  socket.onopen()
  assert.equal(relay.sendAudio(pcm),false)
  assert.equal(trace.state(),'connecting')
  socket.receive({type:'hh_anti_stress_native_ready',remainingMs:20000})
  assert.equal(trace.state(),'listening')
  assert.equal(relay.sendAudio(pcm),true)
  for(const type of ['interim','final','pcm','interrupt','pcm','practice','rating','skip','hide','resume'])trace.send(type)
  trace.send('setup',{epoch:1})
  assert.equal(trace.state(),'reconnecting')
  trace.send('setup')
  assert.equal(trace.state(),'listening')
  assert.equal(relay.finish(),true)
  assert.equal(relay.finish(),false)
  assert.equal(sent.filter(t=>t==='hh_anti_stress_native_stop').length,1)
  assert.equal(relay.sendAudio(pcm),false)
  trace.send('select')
  assert.equal(trace.state(),'ending')
  socket.receive({type:'hh_smart_start_turn_complete'})
  if(verified)socket.receive({type:'hh_anti_stress_native_end',verified:true})
  else socket.onclose()
  socket.receive({type:'hh_anti_stress_native_end',verified:true})
  assert.equal(closed.length,1)
  assert.equal((await relay.closed).terminalVerified,verified)
  trace.send('complete');trace.send('select')
  assert.equal(trace.state(),verified?'selection':'error')
  trace.stop()
}
console.log('Voice model passed admission cancellation, scope, stale setup and four relay terminal traces')
