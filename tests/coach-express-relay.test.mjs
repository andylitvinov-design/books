import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import test from 'node:test'
import {getCoachBiography} from '../lib/coaching/coach-biographies.mjs'
import {readExpressEntry,bindExpressRelay} from '../lib/coaching/coach-express-relay.mjs'
import {createExpressRelayClient,connectClarityBrowserRelay} from '../lib/coaching/clarity-relay-client.mjs'
import {ANALYSIS_VOICE_CONNECTION_MS} from '../lib/coaching/express-analysis-voice-clock.mjs'
import {attachClarityRelayEntry} from '../lib/coaching/clarity-relay-entry.mjs'
import {geminiLivePcmMessage} from '../lib/coaching/gemini-live-transport.mjs'

class Socket extends EventEmitter{
  readyState=1
  bufferedAmount=0
  sent=[]
  terminations=0
  send(raw){this.sent.push(JSON.parse(raw))}
  close(){this.readyState=3;this.emit('close')}
  terminate(){this.terminations++;this.readyState=2}
}
const sessionId='00000000-0000-4000-8000-000000000001'
const selection={sessionId,personaId:'mira',locale:'en',recoveryProof:'server-signed-fixture',consent:true}
function setup({at=1000,deadlineAt=13000,activated=false,activate,allowance}={}){
  let time=at,releases=0
  const receipts=[]
  const tasks=new Set(),client=new Socket(),provider=new Socket()
  const app=createExpressRelayClient(selection)
  const entry=readExpressEntry(app.entry)
  const lane=bindExpressRelay({client,provider,entry,binding:{sessionId,deadlineAt,activated,allowance},model:'fixture-audio',
    activate:activate??(async()=>activated?deadlineAt:time+120000),release:receipt=>{releases++;receipts.push(receipt)},now:()=>time,
    schedule:(fn,delay)=>{const task={fn,at:time+delay};tasks.add(task);return task},cancel:task=>tasks.delete(task)})
  const move=(next,run=true)=>{
    time=next
    if(run)for(const task of [...tasks])if(task.at<=next&&tasks.delete(task))task.fn()
  }
  return {client,provider,app,lane,move,releases:()=>releases,receipts}
}
test('the first-party express relay forwards approved PCM, cues at 100s and forcibly stops at the 120s deadline',async()=>{
  const {client,provider,app,lane,move,releases}=setup()
  assert.equal(provider.sent[0].setup.model,'models/fixture-audio')
  assert.equal(Object.hasOwn(provider.sent[0].setup,'sessionResumption'),false)
  assert.match(provider.sent[0].setup.systemInstruction.parts[0].text,/EXPRESS INTRO CHAT/)
  assert.ok(provider.sent[0].setup.systemInstruction.parts[0].text.includes(getCoachBiography(selection.personaId).events[0][1]))
  assert.match(provider.sent[0].setup.systemInstruction.parts[0].text,/VOICE DELIVERY PROFILE[^\n]+mira-gemini-en/)
  assert.equal(provider.sent[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Sulafat')
  assert.deepEqual(provider.sent[0].setup.inputAudioTranscription,{languageCodes:['en-US']})
  provider.emit('message',JSON.stringify({setupComplete:{}}))
  await lane.settled()
  assert.equal(app.receive(JSON.stringify(client.sent[0])).deadlineAt,121000)
  const audio=geminiLivePcmMessage(new Uint8Array(64))
  client.emit('message',JSON.stringify(audio))
  assert.deepEqual(provider.sent.at(-1),audio)
  provider.emit('message',JSON.stringify({serverContent:{outputTranscription:{text:'fixture reply'},turnComplete:true}}))
  assert.equal(app.receive(JSON.stringify(client.sent.at(-1))).kind,'provider')
  move(101000)
  assert.match(JSON.stringify(provider.sent.at(-1)),/without opening any new question/)
  move(121000)
  assert.equal(provider.terminations,1)
  assert.equal(app.receive(JSON.stringify(client.sent.at(-1))).status,'time_limit')
  assert.equal(releases(),0)
  provider.close()
  await Promise.resolve()
  assert.equal(releases(),1)
})
test('slow provider setup leaves the full two minutes and reconnect keeps its original deadline',async()=>{
  const fresh=setup()
  fresh.move(9000)
  fresh.provider.emit('message',JSON.stringify({setupComplete:{}}))
  await fresh.lane.settled()
  assert.equal(fresh.client.sent[0].deadlineAt,129000)
  fresh.move(121000)
  assert.equal(fresh.provider.terminations,0)
  fresh.move(129000)
  assert.equal(fresh.provider.terminations,1)
  const resumed=setup({at:100000,deadlineAt:129000,activated:true})
  resumed.provider.emit('message',JSON.stringify({setupComplete:{}}))
  await resumed.lane.settled()
  assert.equal(resumed.client.sent[0].deadlineAt,129000)
  resumed.move(129000)
  assert.equal(resumed.provider.terminations,1)
})
test('a delayed deadline callback cannot forward audio or finish an obsolete asynchronous setup',async()=>{
  let ready
  const {client,provider,lane,move}=setup({at:111000,deadlineAt:121000,activate:()=>new Promise(r=>{ready=r})})
  provider.emit('message',JSON.stringify({setupComplete:{}}))
  await Promise.resolve()
  move(121000,false)
  ready()
  await lane.settled()
  assert.equal(provider.terminations,1)
  assert.equal(client.sent.some(m=>m.type==='hh_express_active'||m.type==='hh_express_ended'),false)
  const count=provider.sent.length
  client.emit('message',JSON.stringify(geminiLivePcmMessage(new Uint8Array(64))))
  assert.equal(provider.sent.length,count)
})
test('the registered relay dispatches express explicitly and rejects the mode when no provider is registered',async()=>{
  for(const available of [false,true]){
    const client=new Socket(),events=[]
    const entry=attachClarityRelayEntry(client,{owner:sessionId,readRun:()=>{},uuid:()=>sessionId,prepareBody:()=>{},authorizeRecovery:()=>{},open:()=>{throw Error('wrong route')},
      openExpress:available?async(raw,canOpen)=>{assert.equal(canOpen(),true);events.push(readExpressEntry(raw).sessionId);return {close(){}}}:null})
    client.emit('message',createExpressRelayClient(selection).entry)
    await entry.settled()
    if(available)assert.deepEqual(events,[sessionId])
    else assert.deepEqual(client.sent,[{type:'hh_express_unavailable'}])
    entry.close()
  }
})

test('Express never attributes a provider caption to the client without recent audible microphone PCM',async()=>{
  for(const pcm of [null,new Uint8Array(640)]){
    const f=setup()
    f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
    if(pcm)f.client.emit('message',JSON.stringify(geminiLivePcmMessage(pcm)))
    f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'No rush.',finished:true},outputTranscription:{text:'No rush.'}}}))
    const content=f.client.sent.at(-1).serverContent
    assert.equal(content.inputTranscription,undefined)
    assert.equal(content.outputTranscription.text,'No rush.')
    f.lane.close()
  }
})

test('Express preserves streaming speech provenance, rejects expired and duplicate captions, and accepts fresh speech',async()=>{
  const f=setup(),pcm=geminiLivePcmMessage(Uint8Array.of(1,2,3,4))
  f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
  f.client.emit('message',JSON.stringify(pcm))
  f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'I would',finished:false,languageCode:'en-US',startOffset:'1s',endOffset:'2s'}}}))
  assert.deepEqual(f.client.sent.at(-1).serverContent.inputTranscription,{text:'I would',finished:false,languageCode:'en-US',startOffset:'1s',endOffset:'2s'})
  f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'I would like to discuss learning.',finished:true,languageCode:'en-US',startOffset:'1s',endOffset:'3s'}}}))
  assert.equal(f.client.sent.at(-1).serverContent.inputTranscription.text,'I would like to discuss learning.')
  const count=f.client.sent.length
  f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'I would like to discuss learning.',finished:true,startOffset:'1s',endOffset:'3s'}}}))
  assert.equal(f.client.sent.length,count)
  f.move(10001)
  f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'Expired',finished:true,startOffset:'4s',endOffset:'5s'},outputTranscription:{text:'Which topic?'}}}))
  assert.equal(f.client.sent.at(-1).serverContent.inputTranscription,undefined)
  assert.equal(f.client.sent.at(-1).serverContent.outputTranscription.text,'Which topic?')
  f.client.emit('message',JSON.stringify(pcm))
  f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'Languages.',finished:true,languageCode:'en-US',startOffset:'6s',endOffset:'7s'}}}))
  assert.equal(f.client.sent.at(-1).serverContent.inputTranscription.text,'Languages.')
  f.lane.close()
})

test('Express settlement measures only active time after setup and requires an actual normal upstream close',async()=>{
  const f=setup()
  f.move(9000)
  f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
  f.move(14000)
  f.provider.readyState=3;f.provider.emit('close',1000)
  await f.lane.released()
  assert.deepEqual(f.receipts,[{elapsedMs:5000,observedEndMs:14000}])
  assert.equal(f.provider.terminations,0)
  f.provider.emit('close',1000)
  await f.lane.released()
  assert.equal(f.receipts.length,1)
})
test('a verified normal setup close has zero interactive time and never sends an active acknowledgement',async()=>{
  const f=setup()
  f.move(3000)
  f.provider.readyState=3;f.provider.emit('close',1000)
  await f.lane.released()
  assert.deepEqual(f.receipts,[{elapsedMs:0,observedEndMs:3000}])
  assert.equal(f.client.sent.some(packet=>packet.type==='hh_express_active'),false)
})
test('Express never refunds an unknown, forced or late upstream termination',async()=>{
  for(const kind of ['unknown','abnormal','forced','late']){
    const f=setup()
    f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
    f.move(kind==='late'?122000:5000,false)
    if(kind==='forced'){
      f.lane.close()
      assert.equal(f.receipts.length,0,'slot is held until the socket actually closes')
    }
    f.provider.readyState=3
    f.provider.emit('close',kind==='unknown'?undefined:kind==='abnormal'?1006:1000)
    await f.lane.released()
    assert.deepEqual(f.receipts,[null],kind)
  }
})
test('Express retains its own120 deadline and ignores stale Free allowance metadata',async()=>{
  const allowance={reservedSeconds:10,expiresAtMs:23000,startDelaySeconds:12}
  const f=setup({allowance})
  f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
  assert.equal(f.client.sent[0].deadlineAt,121000)
  f.move(121000)
  assert.equal(f.provider.terminations,1)
  const over=setup({allowance,activate:async()=>122000})
  over.provider.emit('message',JSON.stringify({setupComplete:{}}));await over.lane.settled()
  assert.equal(over.client.sent.some(packet=>packet.type==='hh_express_active'),false)
  assert.equal(over.provider.terminations,1)
  const reconnect=setup({at:5000,deadlineAt:11000,activated:true,allowance,activate:async()=>12000})
  reconnect.provider.emit('message',JSON.stringify({setupComplete:{}}));await reconnect.lane.settled()
  assert.equal(reconnect.client.sent.some(packet=>packet.type==='hh_express_active'),false)
  assert.equal(reconnect.provider.terminations,1)
})

import './coach-express-provider-scope.test.mjs'

test('Express forwards reordered and corrected timed speech until the completed boundary',async()=>{
 const f=setup()
 f.provider.emit('message',JSON.stringify({setupComplete:{}}));await f.lane.settled()
 f.client.emit('message',JSON.stringify(geminiLivePcmMessage(Uint8Array.of(1,2,3,4))))
 const emit=(text,start,end,extra={})=>f.provider.emit('message',JSON.stringify({serverContent:{inputTranscription:{text,finished:true,startOffset:start+'s',endOffset:end+'s'},...extra}}))
 emit('seven',2,3);emit('not',1,2);emit('four',2,3,{interimInputTranscription:{text:'please'}})
 assert.equal(f.client.sent.at(-3).serverContent.inputTranscription.text,'seven')
 assert.equal(f.client.sent.at(-2).serverContent.inputTranscription.text,'not')
 assert.equal(f.client.sent.at(-1).serverContent.inputTranscription.text,'four')
 assert.equal(f.client.sent.at(-1).serverContent.interimInputTranscription.text,'please')
 emit('four',2,3)
 f.provider.emit('message',JSON.stringify({serverContent:{turnComplete:true}}))
 const n=f.client.sent.length
 emit('old segment',1,2)
 assert.equal(f.client.sent.length,n)
 emit('x'.repeat(4097),4,5)
 assert.equal(f.client.sent.at(-1).serverContent.inputRejected,true)
 assert.equal(f.client.sent.at(-1).serverContent.inputTranscription,undefined)
 f.lane.close()
})

test('analysis browser watchdog follows the verified private connection deadline, not the old six-minute cutoff',()=>{
 const start=1700000000000,accountId='00000000-0000-4000-8000-000000000009'
 for(const [remaining,expected] of [[ANALYSIS_VOICE_CONNECTION_MS,ANALYSIS_VOICE_CONNECTION_MS+5000],[410000,415000],[1200,6200],[9999999,ANALYSIS_VOICE_CONNECTION_MS+5000],[0,null],[-1,null]]){
  let clock=start,serial=0;const timers=new Map(),closed=[],receipts=[]
  class BrowserSocket{
   constructor(){BrowserSocket.instance=this;this.readyState=0;this.bufferedAmount=0;this.sent=[]}
   send(raw){this.sent.push(JSON.parse(raw))}
   close(){this.readyState=3;this.onclose?.()}
   receive(message){this.onmessage({data:JSON.stringify(message)})}
  }
  const relay=connectClarityBrowserRelay({
   selection:{mode:'analysis',sessionId,accountId,personaId:'mira',locale:'en',consent:true,voiceConsent:true,storageConsent:true},
   explicitPlay:true,isForeground:()=>true,onClock:ack=>{receipts.push(ack);return true},onProvider:()=>{},onClosed:v=>closed.push(v),
   origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,now:()=>clock,
   schedule:(fn,ms)=>{const key=++serial;timers.set(key,{fn,at:clock+ms,ms});return key},cancel:key=>timers.delete(key),
   documentTarget:null,windowTarget:null})
  const socket=BrowserSocket.instance
  const startup=timers.get(serial)
  socket.readyState=1;socket.onopen()
  const entry=timers.get(serial);assert.equal(entry.ms,35000)
  socket.receive({type:'hh_express_active',sessionId,deadlineAt:start+remaining})
  assert.equal(receipts.length,1)
  if(expected===null){assert.equal(relay.snapshot().closed,true);assert.equal(closed[0].terminalVerified,false);continue}
  assert.equal(timers.get(serial).ms,expected)
  startup.fn();entry.fn()
  assert.equal(relay.snapshot().canSendAudio,true)
  if(remaining===ANALYSIS_VOICE_CONNECTION_MS){
   clock=start+365000
   for(const [key,timer] of [...timers])if(timer.at<=clock&&timers.delete(key))timer.fn()
   assert.equal(relay.snapshot().canSendAudio,true,'still live after the former 365s cutoff')
   clock=start+remaining
   socket.receive({type:'hh_express_ended',sessionId})
   assert.equal(relay.snapshot().closed,true)
   assert.equal(closed[0].terminalVerified,true)
   assert.equal(closed[0].status,'time_limit')
  }else{
   const timer=timers.get(serial);clock=timer.at;timer.fn()
   assert.equal(relay.snapshot().closed,true);assert.equal(closed[0].reason,'observation_unverified')
   assert.equal(closed[0].terminalVerified,false)
  }
  assert.equal(closed.length,1)
 }
})
