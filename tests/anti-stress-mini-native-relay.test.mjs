import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {miniId,miniServiceFixture} from './helpers/anti-stress-mini-live.mjs'
import {bindAcquaintanceLiveConnection} from '../lib/coaching/acquaintance-live-connection.mjs'
import {createMiniRelayClient,connectClarityBrowserRelay} from '../lib/coaching/clarity-relay-client.mjs'
import {attachClarityRelayEntry} from '../lib/coaching/clarity-relay-entry.mjs'
import {geminiLivePcmMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {ACQUAINTANCE_LIVE_FACT_TOOL} from '../lib/coaching/coach-acquaintance.mjs'

class Socket extends EventEmitter{
 constructor(){super();this.readyState=1;this.bufferedAmount=0;this.sent=[];this.closeCode=1000}
 send(value){this.sent.push(JSON.parse(value))}
 receive(value){this.emit('message',JSON.stringify(value))}
 close(){if(this.readyState===3)return;this.readyState=3;this.emit('close',this.closeCode)}
}
const drain=async()=>{for(let i=0;i<80;i++)await Promise.resolve()}
const pcm=geminiLivePcmMessage(Uint8Array.of(0,16,0,16))
async function fixture(){
 const f=miniServiceFixture(),entry=await f.start(),connection={...entry,connectionId:miniId(40)}
 const quota=await f.activate(entry,connection)
 const binding=await f.service.authorize(connection,{opening:true})
 const client=new Socket(),provider=new Socket(),releases=[]
 const relay=bindAcquaintanceLiveConnection({client,provider,binding:{...binding,...quota},sessionKind:'mini',clock:f.now,
  authorize:()=>f.service.authorize(connection,{opening:true}),
  recordTurn:turn=>f.service.recordTurn(connection,turn),
  finishEncounter:()=>f.service.finish(connection),
  releaseConnection:receipt=>{releases.push(receipt);return f.service.releaseConnection(connection,receipt)}})
 return {...f,entry,connection,client,provider,relay,releases}
}

test('Mini uses the native setup/PCM path and its exact saved-view ACK before audio',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 assert.equal(f.provider.sent.length,1);assert.ok(f.provider.sent[0].setup)
 assert.equal(f.provider.sent[0].setup.tools,undefined)
 f.client.receive(pcm);assert.equal(f.provider.sent.length,1)
 f.provider.receive({setupComplete:{}});await drain()
 const ack=f.client.sent.find(packet=>packet.type==='hh_mini_active')
 assert.ok(ack);assert.equal(ack.protocolId,f.entry.protocolId);assert.equal(ack.runId,f.entry.runId)
 assert.equal(ack.view.progress.groups.flatMap(group=>group.children).length,18)
 const browser=createMiniRelayClient(f.entry)
 assert.equal(browser.receive(JSON.stringify(ack)).status,'active')
 assert.doesNotMatch(JSON.stringify(f.client.sent),/apiKey|fixture-never-sent|login|turns/)
 f.client.receive(pcm);assert.deepEqual(f.provider.sent.at(-1),pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I can feel the chair.'},
  outputTranscription:{text:'You notice the support of the chair.'},turnComplete:true}})
 await drain()
 const commit=f.client.sent.find(packet=>packet.type==='hh_mini_committed')
 assert.ok(commit);assert.equal(commit.view.revision,3)
 assert.equal(browser.receive(JSON.stringify(commit)).kind,'mini-commit')
 assert.deepEqual(f.rows.get(f.entry.protocolId).turns.map(turn=>turn.role),['client','coach'])
 assert.equal(f.rows.get(f.entry.protocolId).reviewedFields.length,0)
})

test('private revocation closes the actual native controller before any queued PCM can leave',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain()
 f.advance(2000);f.consent.third_party_inference_enabled=false
 const sent=f.provider.sent.length
 f.client.receive(pcm);await drain()
 assert.equal(f.provider.readyState,3)
 assert.equal(f.provider.sent.slice(sent).some(packet=>packet.realtimeInput),false)
 assert.equal(f.client.sent.some(packet=>packet.type==='hh_mini_unavailable'),true)
 assert.equal(f.rows.get(f.entry.protocolId).turns.length,0)
 assert.equal(f.rows.get(f.entry.protocolId).live.providerClosure,'pending');assert.equal(f.leases.size,0)
})

test('setup failure does not emit a begin ACK or release an uncertain private connection',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({error:{message:'fixture setup unavailable'}});await drain()
 assert.equal(f.client.sent.some(packet=>packet.type==='hh_mini_active'),false)
 assert.deepEqual(f.releases,[null])
 assert.equal(f.rows.get(f.entry.protocolId).live.providerClosure,'pending');assert.equal(f.leases.size,0)
 assert.equal(f.rows.get(f.entry.protocolId).connectionId,null)
})

test('an owner stop closes the private provider and finishes the same Mini without touching Free',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain();f.advance(4200)
 f.client.receive({type:'hh_mini_stop'});await drain()
 assert.equal(f.provider.readyState,3)
 const ended=f.client.sent.find(packet=>packet.type==='hh_mini_ended')
 assert.equal(ended.reason,'stopped');assert.equal(ended.protocolId,f.entry.protocolId)
 assert.equal(ended.view.connected,false);assert.equal(ended.view.daybook,null)
 assert.deepEqual(f.releases,[{elapsedMs:4200}])
 assert.equal(f.rows.get(f.entry.protocolId).live.providerClosure,'verified');assert.equal(f.leases.size,0)
 assert.equal(f.rows.get(f.entry.protocolId).endedAt,f.now())
})

test('an abnormal provider close never clears the private connection hold',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain();f.advance(4200)
 f.provider.closeCode=1006;await f.relay.close();await drain()
 assert.deepEqual(f.releases,[null])
 assert.equal(f.rows.get(f.entry.protocolId).live.providerClosure,'pending');assert.equal(f.leases.size,0)
})

test('the hard 180-second server window closes Mini with no late speech or fabricated result',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain();f.advance(180001)
 const sent=f.provider.sent.length
 f.client.receive(pcm);f.provider.receive({serverContent:{inputTranscription:{text:'late evidence'},turnComplete:true}});await drain()
 assert.equal(f.provider.sent.slice(sent).some(packet=>packet.realtimeInput),false)
 assert.equal(f.rows.get(f.entry.protocolId).turns.length,0)
 assert.equal(f.rows.get(f.entry.protocolId).endedAt,f.entry.deadlineAt)
 const ended=f.client.sent.find(packet=>packet.type==='hh_mini_ended')
 assert.equal(ended.reason,'time_limit');assert.equal(ended.view.progress.remainingMs,0)
 assert.equal(ended.view.daybook,null)
})

test('the existing speech safety boundary wins before audio from the same provider packet',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain()
 f.client.receive(pcm)
 const count=f.client.sent.length
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true},
  modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'ABA='}}]},turnComplete:true}})
 await drain()
 assert.equal(f.provider.readyState,3)
 assert.equal(f.client.sent.slice(count).some(packet=>packet.serverContent?.modelTurn),false)
 assert.equal(f.client.sent.find(packet=>packet.type==='hh_mini_ended').reason,'stopped')
})

test('Mini rejects acquaintance tools and browser-selected clocks rather than accepting evidence',async t=>{
 const tool=await fixture();t.after(()=>tool.relay.close())
 tool.provider.receive({setupComplete:{}});await drain()
 tool.provider.receive({toolCall:{functionCalls:[{id:'fake',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:[]}}]}});await drain()
 assert.equal(tool.provider.readyState,3);assert.equal(tool.rows.get(tool.entry.protocolId).turns.length,0)
 const clock=await fixture();t.after(()=>clock.relay.close())
 clock.provider.receive({setupComplete:{}});await drain()
 clock.client.receive({type:'hh_mini_clock',elapsedMs:180000});await drain()
 assert.equal(clock.provider.readyState,3);assert.equal(clock.rows.get(clock.entry.protocolId).endedAt,null)
 assert.equal(clock.rows.get(clock.entry.protocolId).reviewedFields.length,0)
})

test('an interrupted Mini native turn is retained only as interrupted provenance',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain();f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I think six.'},outputTranscription:{text:'You said six'},interrupted:true,turnComplete:true}})
 await drain()
 const turns=f.rows.get(f.entry.protocolId).turns
 assert.ok(turns.length>0);assert.equal(turns.every(turn=>turn.interrupted===true),true)
 assert.equal(f.rows.get(f.entry.protocolId).reviewedFields.length,0)
})

test('the existing relay entry dispatches Mini only to its admitted handler without Clarity enrollment',async()=>{
 const client=new Socket(),calls=[],timers=new Map();let serial=0
 const f=miniServiceFixture(),confirmed=await f.start()
 const entry={type:'hh_mini_enter',accountId:miniId(1),runId:confirmed.runId,protocolId:confirmed.protocolId,personaId:'mira',locale:'en',recovery:confirmed.recovery,consent:true,voiceConsent:true}
 const relay=attachClarityRelayEntry(client,{owner:miniId(1),uuid:()=>miniId(9),
  readRun:()=>{throw Error('UNEXPECTED_CLARITY_READ')},open:()=>{throw Error('UNEXPECTED_CLARITY_OPEN')},
  prepareBody:()=>{throw Error('UNEXPECTED_CLARITY_BODY')},authorizeRecovery:()=>{throw Error('UNEXPECTED_CLARITY_S00')},
  openMini:async(frame,canOpen)=>{calls.push(JSON.parse(frame));assert.equal(canOpen(),true);return{close:async()=>{}}},
  schedule:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial},cancel:id=>timers.delete(id)})
 client.receive(entry);await relay.settled()
 assert.deepEqual(calls,[entry]);assert.equal(timers.size,0);assert.equal(client.sent.length,0)
 relay.close()
 const denied=new Socket()
 const closed=attachClarityRelayEntry(denied,{owner:miniId(1),uuid:()=>miniId(9),
  readRun:async()=>null,open:async()=>null,prepareBody:async()=>null,authorizeRecovery:async()=>null,
  schedule:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial},cancel:id=>timers.delete(id)})
 denied.receive(entry);await closed.settled()
 assert.deepEqual(denied.sent,[{type:'hh_mini_unavailable'}]);assert.equal(denied.readyState,3)
})

test('the native browser transport requires foreground explicit Play and uses only the existing same-origin socket',async()=>{
 let opened=0
 class BrowserSocket{
  constructor(url){this.url=url;this.readyState=0;this.bufferedAmount=0;opened++;BrowserSocket.last=this}
  send(value){this.sent=value}
  close(){this.readyState=3}
 }
 const f=miniServiceFixture(),entry=await f.start(),timers=new Map();let serial=0
 const options={selection:{...entry,mode:'mini'},explicitPlay:true,isForeground:()=>true,
  onClock:()=>true,onProvider:()=>{},origin:'https://site.test',WebSocketImpl:BrowserSocket,
  schedule:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial},cancel:id=>timers.delete(id),documentTarget:null,windowTarget:null}
 assert.throws(()=>connectClarityBrowserRelay({...options,explicitPlay:false}))
 assert.throws(()=>connectClarityBrowserRelay({...options,isForeground:()=>false}))
 assert.equal(opened,0)
 const relay=connectClarityBrowserRelay(options)
 assert.equal(BrowserSocket.last.url,'wss://site.test/api/app/my-coach/live-relay')
 BrowserSocket.last.readyState=1;BrowserSocket.last.onopen()
 assert.deepEqual(JSON.parse(BrowserSocket.last.sent),{type:'hh_mini_enter',accountId:f.actor.id,runId:entry.runId,protocolId:entry.protocolId,personaId:'mira',locale:'en',recovery:entry.recovery,consent:true,voiceConsent:true})
 assert.equal(relay.sendAudio(pcm),false)
 relay.pause();assert.equal(timers.size,0)
})


test('Mini discards a contradicted or explicitly rejected caption instead of recording its earlier prefix',async t=>{
 for(const frames of [
  [{inputTranscription:{text:'Yes',startOffset:'1s',endOffset:'3s',finished:true}},
   {inputTranscription:{text:'No',startOffset:'2s',endOffset:'4s',finished:true}}],
  [{inputTranscription:{text:'Yes',finished:true}},{inputRejected:true}]
 ]){
  const f=await fixture();t.after(()=>f.relay.close())
  f.provider.receive({setupComplete:{}});await drain();f.client.receive(pcm)
  for(const content of frames)f.provider.receive({serverContent:content})
  f.provider.receive({serverContent:{outputTranscription:{text:'Let me check that.'},turnComplete:true}})
  await drain()
  const record=f.rows.get(f.entry.protocolId)
  assert.equal(record.turns.filter(turn=>turn.role==='client').length,0)
  assert.equal(record.reviewedFields.length,0)
  assert.ok(record.turns.every(turn=>turn.interrupted===true))
  assert.ok(f.client.sent.some(packet=>packet.serverContent?.inputRejected===true))
 }
})
test('Mini allows a bounded late final suffix but never records an unresolved prefix as the entire answer',async t=>{
 for(const finish of [true,false]){
  const f=await fixture();t.after(()=>f.relay.close())
  f.provider.receive({setupComplete:{}});await drain();f.client.receive(pcm)
  f.provider.receive({serverContent:{inputTranscription:{text:'Yes',startOffset:'1s',endOffset:'2s',finished:true},
   interimInputTranscription:{text:'but not now'},outputTranscription:{text:'Let me check that.'},turnComplete:true}})
  await drain()
  assert.equal(f.rows.get(f.entry.protocolId).turns.length,0)
  f.provider.receive({serverContent:{inputTranscription:{text:'Yes',startOffset:'1s',endOffset:'2s',finished:true}}})
  await drain();assert.equal(f.rows.get(f.entry.protocolId).turns.length,0)
  if(finish){
   f.provider.receive({serverContent:{inputTranscription:{text:'but not now',startOffset:'2s',endOffset:'4s',finished:true}}})
   await drain()
   assert.deepEqual(f.rows.get(f.entry.protocolId).turns.filter(turn=>turn.role==='client').map(turn=>turn.text),['Yes but not now'])
  }else{
   await new Promise(resolve=>setTimeout(resolve,320));await drain()
   const record=f.rows.get(f.entry.protocolId)
   assert.equal(record.turns.filter(turn=>turn.role==='client').length,0)
   assert.ok(record.turns.every(turn=>turn.interrupted===true))
   assert.ok(f.client.sent.some(packet=>packet.serverContent?.inputRejected===true))
  }
  assert.equal(f.rows.get(f.entry.protocolId).reviewedFields.length,0)
 }
})

test('Mini never persists uncaptioned coach echo as a client measurement or stop',async t=>{
 const f=await fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await drain()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'ABA='}}]}}})
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true},outputTranscription:{text:'Please stop'},turnComplete:true}})
 await new Promise(resolve=>setTimeout(resolve,320));await drain()
 const record=f.rows.get(f.entry.protocolId)
 assert.equal(f.provider.readyState,1)
 assert.equal(record.endedAt,null)
 assert.equal(record.turns.filter(x=>x.role==='client').length,0)
 assert.equal(record.reviewedFields.length,0)
 assert.ok(record.turns.length>0&&record.turns.every(x=>x.interrupted===true))
 assert.ok(f.client.sent.some(p=>p.serverContent?.inputRejected===true))
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I can feel my breath.',finished:true},turnComplete:true}})
 await drain()
 assert.deepEqual(f.rows.get(f.entry.protocolId).turns.filter(x=>x.role==='client').map(x=>x.text),['I can feel my breath.'])
 f.client.receive({type:'hh_mini_stop'});await drain()
 assert.equal(f.provider.readyState,3)
 assert.equal(f.client.sent.find(p=>p.type==='hh_mini_ended').reason,'stopped')
})
