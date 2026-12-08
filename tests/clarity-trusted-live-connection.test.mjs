import test from 'node:test'
import './clarity-resume-progress.test.mjs'
import assert from 'node:assert/strict'
import {EventEmitter,once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import WebSocket,{WebSocketServer} from 'ws'
import {createClarityRun,advanceClarityRun,clarityRunSummary,clarityRunCredentialWindow} from '../lib/coaching/clarity-course-runs.mjs'
import {clarityReleaseTimeGuidance} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {geminiLiveDirectorMessage,geminiLiveStartMessage,geminiLiveContinueMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {clarityRelayRecoveryProof} from '../lib/coaching/clarity-relay-entry.mjs'
import {geminiLiveTokenQuota} from '../lib/coaching/gemini-live-quota.mjs'
import {bindClarityTrustedLiveConnection} from '../lib/coaching/clarity-trusted-live-connection.mjs'
import {createClarityResumeProgress} from '../lib/coaching/clarity-resume-progress.mjs'
import {coachCourseProtocolRows} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {clarityPlaybackRelease} from '../lib/coaching/clarity-dialogue-scope.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
test('stalled provider close is terminated while durable stop is still pending', {timeout:5000}, async()=>{
 let releaseStop
 const stopPending=new Promise(resolve=>{releaseStop=resolve})
 const f=fixture({beforePersist:async e=>{if(e.type==='pause')await stopPending}})
 f.ready();f.consent();await f.relay.settled()
 f.provider.close=()=>{f.provider.readyState=2}
 let terminated=false
 f.provider.terminate=()=>{terminated=true;f.provider.readyState=3;f.provider.emit('close',1006)}
 try{
  f.client.input({type:'hh_clarity_pause'})
  assert.equal(f.provider.readyState,2)
  await new Promise(resolve=>setTimeout(resolve,1650))
  assert.equal(terminated,true)
  assert.equal(f.client.readyState,1)
  assert.equal(f.retirements.length,0)
 }finally{releaseStop();await f.relay.settled()}
 assert.equal(f.client.messages.at(-1).status,'paused')
 assert.equal(f.retirements.length,0)
})
class Socket extends EventEmitter{
 constructor(){super();this.readyState=1;this.bufferedAmount=0;this.messages=[];this.pings=[]}
 send(value){this.messages.push(JSON.parse(value))}
 ping(value){this.pings.push(value)}
 close(code=1000){if(this.readyState===3)return;this.readyState=3;this.emit('close',code)}
 input(value){this.emit('message',JSON.stringify(value))}
 pong(){this.emit('pong',Buffer.from(this.pings.at(-1)))}
}
function fixture({beforePersist=async()=>{},segmentBudgetMs=null,dailyBudgetMs=null,previousRun=null,loadOpeningNote,restartOpening=false,awaitClientTurn=false,resumeProgress=null,coachId='mira',reconnectDelayMs=1000}={}){
 const visits=previousRun?.clock.days[0].segments.length||0
 const base=previousRun?previousRun.clock.lastEventAt+reconnectDelayMs:1795100000000,client=new Socket(),provider=new Socket(),protocolId=id(2)
 let run=previousRun||createClarityRun({id:id(1),ordinal:1,access:'free',protocolIds:[protocolId,id(3),id(4)],createdAt:base})
 const previousCredentialExpiresAt=previousRun?base:null
 const lease={leaseId:id(10+visits),run,day:1,protocolId,now:base,previousCredentialExpiresAt,
  dailyAllowanceDeadlineAtMs:dailyBudgetMs===null?null:base+dailyBudgetMs,
  ...clarityRunCredentialWindow(run,{day:1,protocolId,now:base,previousCredentialExpiresAt,allowanceExpiresAtMs:dailyBudgetMs===null?null:base+dailyBudgetMs})}
 let now=base,seq=20+visits*1000,tid=0;const timers=new Map(),events=[],retirements=[]
 const relay=bindClarityTrustedLiveConnection({client,provider,lease,coachId,setup:{setup:{model:'synthetic'}},loadOpeningNote,restartOpening,awaitClientTurn,resumeProgress,segmentDeadlineMs:segmentBudgetMs===null?null:base+segmentBudgetMs,clock:()=>now,uuid:()=>id(++seq),
  schedule:(fn,ms)=>{timers.set(++tid,{fn,at:now+ms});return tid},cancel:key=>timers.delete(key),
  retireLease:async binding=>{retirements.push({binding,status:run.clock.days[0].status,elapsed:run.clock.days[0].elapsedMs})},
  persist:async e=>{events.push(e);await beforePersist(e);run=advanceClarityRun(run,e);return clarityRunSummary(run)}})
 function advance(ms){now+=ms;for(const [key,t] of [...timers])if(t.at<=now){timers.delete(key);t.fn()}}
 const ready=()=>provider.input({setupComplete:{}})
 const consent=()=>client.input({type:'hh_clarity_consent',decision:previousRun?'continue':'start'})
 return {client,provider,relay,events,retirements,advance,ready,consent,base,get run(){return run}}
}
test('server provider setup and explicit client consent are both required; paired real socket pongs alone credit time',async()=>{
 const f=fixture()
 assert.equal(f.provider.messages.length,1)
 f.client.input({setupComplete:{}});f.consent();await f.relay.settled()
 assert.equal(f.events.length,0)
 f.ready();await f.relay.settled()
 assert.equal(f.events.length,1);assert.equal(f.events[0].type,'begin')
 assert.equal(f.run.clock.days[0].elapsedMs,0)
 f.advance(5000);assert.equal(f.provider.pings.length,1)
 f.client.input({type:'observe',atMs:f.base+5000}) // arbitrary messages cannot write the ledger
 await f.relay.settled()
 assert.equal(f.run.clock.days[0].elapsedMs,0)
 assert.equal(f.run.clock.days[0].status,'paused')
})
test('resumed relay selects the recorded release time cue and keeps untagged runs untagged',async()=>{
 const first=fixture()
 first.ready();first.consent();await first.relay.settled()
 first.advance(5000);first.client.pong();first.provider.pong();await first.relay.settled()
 first.client.input({type:'hh_clarity_pause'});await first.relay.settled()
 for(const pinned of ['clarity-20261128-contact','clarity-20261128-topic',null]){
  const previous={...first.run}
  if(pinned)previous.dialogueRelease=pinned
  else delete previous.dialogueRelease
  const resumed=fixture({previousRun:previous})
  resumed.ready();resumed.consent();await resumed.relay.settled()
  const expected=clarityReleaseTimeGuidance('clarity_day_1',pinned??'clarity-20261128-topic',5)
  const cue=resumed.provider.messages.find(packet=>packet.clientContent?.turnComplete===false)
  assert.deepEqual(cue,geminiLiveDirectorMessage(expected.trim()))
  assert.equal(resumed.run.dialogueRelease,pinned??undefined)
  resumed.client.input({type:'hh_clarity_pause'});await resumed.relay.settled()
 }
})
test('Free relay never loads an archived note even with historical sharing options',async()=>{
 let reads=0
 const secret='Synthetic private prior quote'
 const f=fixture({loadOpeningNote:async()=>{reads++;return secret}})
 f.ready();f.consent();await f.relay.settled()
 const requests=f.provider.messages.filter(packet=>packet.clientContent?.turnComplete)
 assert.equal(requests.length,1)
 assert.equal(reads,0)
 assert.ok(!JSON.stringify(f.provider.messages).includes(secret))
 assert.deepEqual(f.events.map(event=>event.type),['begin'])
})
test('real pongs credit only the observed interval; pause closes upstream before persisting stop',async()=>{
 const f=fixture();f.ready();f.consent();await f.relay.settled()
 f.advance(5000);f.client.pong();await f.relay.settled()
 assert.equal(f.events.length,1)
 f.provider.pong();await f.relay.settled()
 assert.equal(f.run.clock.days[0].elapsedMs,5000)
 assert.equal(f.events[1].type,'observe')
 f.advance(1000);f.client.input({type:'hh_clarity_pause'})
 assert.equal(f.provider.readyState,3)
 await f.relay.settled()
 assert.equal(f.run.clock.days[0].status,'paused')
 assert.equal(f.run.clock.days[0].elapsedMs,5000)
 assert.equal(f.events.at(-1).type,'pause')
})
test('unobserved gap or provider disconnect cannot become credited minutes',async()=>{
 const f=fixture();f.ready();f.consent();await f.relay.settled()
 f.advance(5000);f.client.pong();f.advance(5000);await f.relay.settled()
 assert.equal(f.run.clock.days[0].elapsedMs,0);assert.equal(f.run.clock.days[0].status,'paused')
 assert.equal(f.events.at(-1).type,'lost_observation')
 const g=fixture();g.ready();g.consent();await g.relay.settled()
 g.advance(5000);g.client.pong();g.provider.close();await g.relay.settled()
 assert.equal(g.run.clock.days[0].elapsedMs,0);assert.equal(g.run.clock.days[0].status,'paused')
})
test('no audio before durable consent, only bounded PCM after; never pass provider resume handle',async()=>{
 const f=fixture(),audio={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
 f.ready();f.client.input(audio);assert.equal(f.provider.messages.length,1)
 f.consent();await f.relay.settled()
 f.client.input(audio);assert.deepEqual(f.provider.messages.at(-1),audio)
 f.provider.input({sessionResumptionUpdate:{newHandle:'private'}})
 assert.ok(!f.client.messages.some(x=>x.sessionResumptionUpdate))
 f.provider.input({serverContent:{turnComplete:true}})
 assert.deepEqual(f.client.messages.at(-1),{serverContent:{turnComplete:true}})
 f.client.input({setup:{model:'wrong'}});await f.relay.settled()
 assert.equal(f.provider.readyState,3)
 assert.equal(f.run.clock.days[0].status,'paused')
})
test('provider is closed on credential expiry without claiming logical completion',async()=>{
 const f=fixture();f.ready();f.consent();await f.relay.settled()
 f.advance(1200000);await f.relay.settled()
 assert.equal(f.run.clock.days[0].status,'paused');assert.equal(f.run.clock.days[0].elapsedMs,0)
 assert.equal(f.provider.readyState,3)
})


test('unconsented connection closes at its short start deadline without creating a run',async()=>{
 const f=fixture();f.ready();f.advance(45000);await f.relay.settled()
 assert.equal(f.events.length,0);assert.equal(f.run.clock.revision,0)
 assert.equal(f.provider.readyState,3);assert.equal(f.client.readyState,3)
})
test('client disconnect during first durable begin closes upstream and records pause without credit',async()=>{
 let release,entered;const blocked=new Promise(resolve=>{release=resolve}),start=new Promise(resolve=>{entered=resolve})
 const f=fixture({beforePersist:async e=>{if(e.type==='begin'){entered();await blocked}}})
 f.ready();f.consent();await start
 f.client.close();assert.equal(f.provider.readyState,3)
 release();await f.relay.settled()
 assert.equal(f.events.length,2);assert.equal(f.events[0].type,'begin');assert.equal(f.events[1].type,'disconnect')
 assert.equal(f.run.clock.days[0].status,'paused');assert.equal(f.run.clock.days[0].elapsedMs,0)
})


test('only a normal provider close after durable pause releases the credential; abnormal close keeps expiry',async()=>{
 const f=fixture();f.ready();f.consent();await f.relay.settled()
 f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()
 f.client.input({type:'hh_clarity_change_coach'});await f.relay.settled()
 assert.equal(f.retirements.length,1)
 assert.equal(f.retirements[0].status,'paused')
 assert.equal(f.retirements[0].elapsed,5000)
 assert.equal(f.retirements[0].binding.leaseId,id(10))
 await f.relay.close();await f.relay.settled();assert.equal(f.retirements.length,1)
 const g=fixture();g.ready();g.consent();await g.relay.settled()
 g.provider.close(1006);await g.relay.settled()
 assert.equal(g.run.clock.days[0].status,'paused');assert.equal(g.retirements.length,0)
 const h=fixture();h.client.close();await h.relay.settled()
 assert.equal(h.retirements.length,0,'setup never acknowledged; issuance is ambiguous')
})
test('failed durable pause never retires the credential',async()=>{
 const f=fixture({beforePersist:async e=>{if(e.type==='pause')throw Error('synthetic write failure')}})
 f.ready();f.consent();await f.relay.settled()
 f.client.input({type:'hh_clarity_pause'});await f.relay.settled()
 assert.equal(f.retirements.length,0)
 assert.equal(f.provider.readyState,3)
 assert.equal(f.run.clock.days[0].status,'active')
})

test('trusted course cues use durable time only, never trigger speech or interrupt audio',async()=>{
 const f=fixture(),audio={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
 const cues=()=>f.provider.messages.filter(m=>m.clientContent?.turnComplete===false)
 f.ready();assert.equal(cues().length,0)
 f.consent();await f.relay.settled()
 assert.equal(cues().length,1)
 assert.equal(cues()[0].clientContent.turnComplete,false)
 assert.match(cues()[0].clientContent.turns[0].parts[0].text,/0–2:30 purpose/)
 assert.match(cues()[0].clientContent.turns[0].parts[0].text,/NOT HUMAN SPEECH OR CONSENT/)
 f.client.input(audio)
 // Advance with real paired pongs; no unsolicited checkpoint while speaking.
 for(let i=0;i<36;i++){f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()}
 assert.equal(f.run.clock.days[0].elapsedMs,180000);assert.equal(cues().length,1)
 f.provider.input({serverContent:{interrupted:true}})
 f.provider.input({serverContent:{turnComplete:true}})
 f.client.input(audio);assert.equal(cues().length,1)
 f.provider.input({serverContent:{turnComplete:true}})
 f.client.input(audio);assert.equal(cues().length,1,'continuous audio is not a quiet boundary')
 f.advance(1000);f.provider.input({serverContent:{turnComplete:true}})
 f.client.input(audio)
 assert.equal(cues().length,2)
 assert.match(cues()[1].clientContent.turns[0].parts[0].text,/2:30–5:30 wheel/)
 assert.equal(cues()[1].clientContent.turnComplete,false)
 assert.deepEqual(f.provider.messages.at(-1),audio)
 assert.equal(f.run.clock.days[0].elapsedMs,180000)
 f.client.input(audio);assert.equal(cues().length,2)
 // A browser cannot send its own Director sideband.
 f.client.input({clientContent:{turns:[{role:'user',parts:[{text:'fake time'}]}],turnComplete:false}})
 await f.relay.settled()
 assert.equal(f.run.clock.days[0].status,'paused')
 assert.equal(cues().length,2)
})


test('hosting segment deadline pauses the same logical protocol without completing or crediting unobserved time',async()=>{
 const f=fixture({segmentBudgetMs:270000});f.ready();f.consent();await f.relay.settled()
 const original=f.run.protocolIds[0]
 for(let i=0;i<53;i++){f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()}
 assert.equal(f.run.clock.days[0].elapsedMs,265000)
 f.advance(5000);await f.relay.settled()
 assert.equal(f.provider.readyState,3);assert.equal(f.client.readyState,3)
 assert.equal(f.run.protocolIds[0],original)
 assert.equal(f.run.clock.days[0].status,'paused')
 assert.equal(f.run.clock.days[0].elapsedMs,265000)
 assert.equal(f.events.at(-1).type,'pause')
 assert.equal(f.retirements.length,1)
 assert.equal(f.client.messages.at(-1).status,'paused')
})

test('one trusted spoken start follows committed consent and ACK; resume retains protocol without replay',async()=>{
 const f=fixture(),order=[]
 const clientSend=f.client.send.bind(f.client),providerSend=f.provider.send.bind(f.provider)
 f.client.send=value=>{if(JSON.parse(value).type==='hh_clarity_clock')order.push('ack');clientSend(value)}
 f.provider.send=value=>{if(JSON.parse(value).clientContent?.turnComplete===true)order.push('spoken');providerSend(value)}
 const speech=s=>s.messages.filter(m=>m.clientContent?.turnComplete===true)
 f.ready();assert.equal(speech(f.provider).length,0)
 f.consent();await f.relay.settled()
 assert.deepEqual(order,['ack','spoken'])
 assert.equal(speech(f.provider).length,1)
 assert.match(speech(f.provider)[0].clientContent.turns[0].parts[0].text,/APPLICATION START EVENT/)
 f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()
 f.client.input({type:'hh_clarity_change_coach'});await f.relay.settled()
 const g=fixture({previousRun:f.run})
 g.ready();assert.equal(g.client.messages.at(-1).decision,'continue')
 g.consent();await g.relay.settled()
 assert.equal(g.run.clock.days[0].protocolId,f.run.clock.days[0].protocolId)
 assert.equal(g.run.clock.days[0].elapsedMs,5000)
 assert.equal(speech(g.provider).length,1)
 assert.match(speech(g.provider)[0].clientContent.turns[0].parts[0].text,/APPLICATION CONTINUATION EVENT/)
 assert.match(speech(g.provider)[0].clientContent.turns[0].parts[0].text,/Never claim to remember facts you cannot access/)
 g.consent();await g.relay.settled()
 assert.equal(speech(g.provider).length,1)
 assert.equal(g.run.clock.days[0].status,'paused')
})
test('approved restart speaks the first invitation, continues the observed clock and never replays evidence',async()=>{
 const first=fixture()
 first.ready();first.consent();await first.relay.settled()
 first.advance(5000);first.client.pong();first.provider.pong();await first.relay.settled()
 first.client.input({type:'hh_clarity_pause'});await first.relay.settled()
 const next=fixture({previousRun:first.run,restartOpening:true})
 next.ready()
 assert.equal(next.client.messages.at(-1).decision,'continue')
 next.consent();await next.relay.settled()
 assert.equal(next.events[0].consent.decision,'continue')
 assert.equal(next.run.protocolIds[0],first.run.protocolIds[0])
 assert.equal(next.run.clock.days[0].elapsedMs,5000)
 const generations=next.provider.messages.filter(msg=>msg.clientContent?.turnComplete)
 assert.equal(generations.length,1)
 assert.match(generations[0].clientContent.turns[0].parts[0].text,/first invitation question/)
 await next.relay.close()
})
test('cross-coach progress is sent only after durable Continue, without replay, and excluded from Restart',async()=>{
 const first=fixture()
 first.ready();first.consent();await first.relay.settled()
 first.advance(5000);first.client.pong();first.provider.pong();await first.relay.settled()
 first.client.input({type:'hh_clarity_change_coach'});await first.relay.settled()
 const courseSessionId='clarity_day_1',release=clarityPlaybackRelease(courseSessionId,first.run.dialogueRelease)
 const rows=coachCourseProtocolRows(courseSessionId,[],null,'en',{scenarioVersion:release.scenarioVersion,dialogueRelease:release.id})
 rows[0]={...rows[0],status:'confirmed',quote:'PRIVATE_OLD_ANSWER',question:'PRIVATE_OLD_QUESTION'}
 const resumeProgress=createClarityResumeProgress({courseSessionId,dialogueRelease:release.id,rows,pendingFieldId:rows[1].id})
 for(const [coachId,awaitClientTurn,restartOpening] of [['max',false,false],['mira',true,false],['max',false,true]]){
  const next=fixture({previousRun:first.run,coachId,awaitClientTurn,restartOpening,resumeProgress})
  const progressPackets=()=>next.provider.messages.filter(message=>JSON.stringify(message).includes('EXPRESS COACHING PROGRESS'))
  const order=[]
  const clientSend=next.client.send.bind(next.client),providerSend=next.provider.send.bind(next.provider)
  next.client.send=value=>{if(JSON.parse(value).type==='hh_clarity_clock')order.push('ack');clientSend(value)}
  next.provider.send=value=>{const message=JSON.parse(value);if(value.includes('EXPRESS COACHING PROGRESS'))order.push('progress');if(message.clientContent?.turnComplete)order.push('spoken');providerSend(value)}
  next.ready();assert.equal(progressPackets().length,0)
  next.consent();await next.relay.settled()
  assert.equal(progressPackets().length,restartOpening?0:1)
  assert.deepEqual(order,restartOpening?['ack','spoken']:awaitClientTurn?['ack','progress']:['ack','progress','spoken'])
  assert.equal(next.run.protocolIds[0],first.run.protocolIds[0])
  assert.equal(next.run.clock.days[0].elapsedMs,5000)
  assert.doesNotMatch(JSON.stringify(next.provider.messages),/PRIVATE_OLD_/)
  if(!restartOpening){
   assert.equal(progressPackets()[0].clientContent.turnComplete,false)
   assert.ok(JSON.stringify(progressPackets()).includes(rows[0].id+'|'+rows[0].progressStage+'|filled'))
  }
  await next.relay.close()
 }
 assert.throws(()=>fixture({previousRun:first.run,resumeProgress:{...resumeProgress,turns:[{content:'PRIVATE_OLD_ANSWER'}]}}),/CLARITY_RELAY_INVALID/)
})
test('failed delivery of start ACK stops without opening speech or adding time',async()=>{
 const f=fixture();f.ready()
 f.client.send=()=>{throw Error('synthetic closed client')}
 f.consent();await f.relay.settled()
 assert.equal(f.provider.messages.filter(m=>m.clientContent?.turnComplete===true).length,0)
 assert.equal(f.run.clock.days[0].status,'paused')
 assert.equal(f.run.clock.days[0].elapsedMs,0)
 assert.equal(f.provider.readyState,3)
})


test('relay backpressure stops both sockets and preserves only durably observed time',async()=>{
 const audio={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
 for(const side of ['client','provider']){
  const f=fixture();f.ready();f.consent();await f.relay.settled()
  f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()
  assert.equal(f.run.clock.days[0].elapsedMs,5000)
  f.advance(5000);f.client.pong();f[side].bufferedAmount=200001;f.provider.pong();await f.relay.settled()
  assert.equal(f.run.clock.days[0].elapsedMs,5000);assert.equal(f.run.clock.days[0].status,'paused')
  assert.equal(f.client.readyState,3);assert.equal(f.provider.readyState,3)
 }
 const g=fixture();g.ready();g.consent();await g.relay.settled()
 const before=g.provider.messages.length;g.provider.bufferedAmount=200001;g.client.input(audio);await g.relay.settled()
 assert.equal(g.provider.messages.length,before);assert.equal(g.run.clock.days[0].status,'paused')
 const h=fixture();h.ready();h.consent();await h.relay.settled()
 const delivered=h.client.messages.length;h.client.bufferedAmount=200001;h.provider.input({serverContent:{turnComplete:true}});await h.relay.settled()
 assert.equal(h.client.messages.length,delivered);assert.equal(h.run.clock.days[0].status,'paused')
})


test('Clarity hands off 420/780 next day and rolls Max across the host deadline under the ordinary two-token allowance',async()=>{
 const actor={id:id(100),claims:{session_id:'next-day-login'}}
 const key=Buffer.alloc(32,7),handoff={request:'same authorized Max continue',restartAfterVisitId:null}
 const credit=async(relay,seconds)=>{
  for(let i=0;i<seconds;i+=5){relay.advance(5000);relay.client.pong();relay.provider.pong();await relay.relay.settled()}
 }
 const mira=fixture({segmentBudgetMs:770000})
 mira.ready();mira.consent();await mira.relay.settled()
 await credit(mira,420)
 mira.client.input({type:'hh_clarity_change_coach'});await mira.relay.settled()
 assert.equal(mira.run.clock.days[0].elapsedMs,420000)
 const nextGrants=[]
 async function nextVisit(previous,reconnectDelayMs,oldProof){
  const run=previous.run,now=run.clock.lastEventAt+reconnectDelayMs
  const scope={runId:run.id,day:1,personaId:'max',dialogueRelease:run.dialogueRelease,confirmed:true}
  const context={actor,key,now,readRun:()=>run,readHandoff:()=>handoff}
  if(oldProof)await assert.rejects(clarityRelayRecoveryProof({...scope,recoveryProof:oldProof},{...context,verify:true}))
  const prepared=await clarityRelayRecoveryProof(scope,context)
  assert.equal(prepared.protocolId,mira.run.protocolIds[0])
  const accepted=await clarityRelayRecoveryProof({...scope,recoveryProof:prepared.recoveryProof},{...context,verify:true})
  assert.deepEqual(accepted,oldProof?{restartOpening:false,awaitClientTurn:true}:{restartOpening:false})
  assert.equal(prepared.awaitClientTurn,accepted.awaitClientTurn)
  nextGrants.push(prepared.recoveryProof)
  const session=fixture({previousRun:run,reconnectDelayMs,segmentBudgetMs:770000,coachId:'max',restartOpening:accepted.restartOpening,awaitClientTurn:accepted.awaitClientTurn})
  session.ready();session.consent();await session.relay.settled()
  return session
 }
 const max=await nextVisit(mira,86400000)
 assert.equal(1200000-max.run.clock.days[0].elapsedMs,780000)
 // The 770 seconds are wall time. At the cutoff only the previous paired pongs count.
 await credit(max,765)
 max.advance(5000);await max.relay.settled()
 assert.equal(max.run.clock.days[0].status,'paused')
 assert.equal(max.retirements.length,1)
 assert.equal(max.run.clock.days[0].elapsedMs,1185000)
 const rollover=await nextVisit(max,1000,nextGrants[0])
 assert.equal(rollover.run.clock.days[0].elapsedMs,1185000)
 await credit(rollover,15)
 const finished=rollover.run.clock.days[0]
 assert.equal(finished.status,'time_limit')
 assert.equal(finished.elapsedMs,1200000)
 assert.equal(finished.protocolId,mira.run.protocolIds[0])
 assert.deepEqual(finished.segments.map(s=>[s.coachId,s.elapsedMs]),[['mira',420000],['max',765000],['max',15000]])
 const spoken=[mira,max,rollover].flatMap(s=>s.provider.messages.filter(msg=>msg.clientContent?.turnComplete===true))
 assert.deepEqual(spoken,[geminiLiveStartMessage(),geminiLiveContinueMessage()])
 assert.equal(rollover.provider.messages.filter(msg=>msg.clientContent?.turnComplete).length,0)
 const ordinary=geminiLiveTokenQuota(actor.id).successful
 assert.equal(nextGrants.length,new Set(nextGrants).size)
 assert.equal(nextGrants.length,ordinary.find(row=>row.bucket.op==='my-coach-live-free-actor-hour').limit)
 assert.ok(ordinary.filter(row=>row.seconds===86400).every(row=>nextGrants.length<=row.limit))
})
test('two host segments reach exactly 20 active minutes despite setup and consent delays',async()=>{
 const f=fixture({segmentBudgetMs:770000});f.advance(20000);f.ready();f.consent();await f.relay.settled()
 for(let i=0;i<149;i++){f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()}
 f.advance(5000);await f.relay.settled()
 assert.equal(f.run.clock.days[0].status,'paused');assert.equal(f.run.clock.days[0].elapsedMs,745000)
 const g=fixture({previousRun:f.run,segmentBudgetMs:770000})
 g.advance(20000);g.ready();g.consent();await g.relay.settled()
 assert.equal(g.run.clock.days[0].elapsedMs,745000,'setup must not count as coaching')
 for(let i=0;i<91;i++){g.advance(5000);g.client.pong();g.provider.pong();await g.relay.settled()}
 assert.equal(g.run.clock.days[0].elapsedMs,1200000)
 assert.equal(g.run.clock.days[0].status,'time_limit')
 assert.equal(g.run.protocolIds[0],f.run.protocolIds[0])
 assert.equal(g.provider.readyState,3);assert.equal(g.client.readyState,3)
 assert.equal(g.client.messages.at(-1).status,'time_limit')
 assert.equal(g.retirements.length,1)
})


test('real loopback ws: paired pongs, durable stop, upstream close and retirement precede terminal receipt', {timeout:10000},async()=>{
 const server=new WebSocketServer({host:'127.0.0.1',port:0})
 const sockets=[]
 const until=async(predicate)=>{
  const deadline=Date.now()+2500
  while(!predicate()){
   if(Date.now()>=deadline)throw Error('loopback relay timeout')
   await delay(10)
  }
 }
 try{
  await once(server,'listening')
  const endpoint='ws://127.0.0.1:'+server.address().port
  const connect=async()=>{
   const accepted=once(server,'connection')
   const peer=new WebSocket(endpoint);sockets.push(peer)
   const [side]=await accepted;sockets.push(side)
   if(peer.readyState!==WebSocket.OPEN)await once(peer,'open')
   return {peer,side}
  }
  const browser=await connect(),upstream=await connect()
  const received=[],providerFrames=[],events=[],retired=[],order=[]
  browser.peer.on('message',raw=>{const m=JSON.parse(raw.toString());received.push(m);if(m.status==='paused')order.push('terminal')})
  upstream.peer.on('message',raw=>{const m=JSON.parse(raw.toString());providerFrames.push(m);if(m.setup)upstream.peer.send(JSON.stringify({setupComplete:{}}))})
  const base=1795100000000,protocolId=id(2)
  let now=base,seq=30,tid=0,run=createClarityRun({id:id(1),ordinal:1,access:'free',protocolIds:[protocolId,id(3),id(4)],createdAt:base})
  const timers=new Map(),lease={leaseId:id(10),run,day:1,protocolId,now:base,previousCredentialExpiresAt:null,...clarityRunCredentialWindow(run,{day:1,protocolId,now:base,previousCredentialExpiresAt:null})}
  const relay=bindClarityTrustedLiveConnection({client:browser.side,provider:upstream.side,lease,coachId:'mira',setup:{setup:{model:'synthetic'}},clock:()=>now,uuid:()=>id(++seq),
   schedule:(fn,ms)=>{timers.set(++tid,{fn,at:now+ms});return tid},cancel:key=>timers.delete(key),
   persist:async e=>{events.push(e);run=advanceClarityRun(run,e);if(e.type==='pause')order.push('durable');return clarityRunSummary(run)},
   retireLease:async binding=>{assert.equal(upstream.side.readyState,WebSocket.CLOSED);assert.equal(run.clock.days[0].status,'paused');retired.push(binding);order.push('retired')}})
  const send=(peer,value)=>peer.send(JSON.stringify(value))
  await until(()=>received.some(m=>m.type==='hh_clarity_ready'))
  assert.equal(events.length,0)
  send(browser.peer,{type:'hh_clarity_consent',decision:'start'})
  await until(()=>received.some(m=>m.status==='active'&&m.elapsedMs===0))
  await until(()=>providerFrames.some(m=>m.clientContent?.turnComplete===true))
  assert.equal(events.length,1)
  now+=5000;for(const [key,t] of [...timers])if(t.at<=now){timers.delete(key);t.fn()}
  await until(()=>received.some(m=>m.status==='active'&&m.elapsedMs===5000))
  assert.equal(run.clock.days[0].elapsedMs,5000)
  const pcm={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
  send(browser.peer,pcm)
  await until(()=>providerFrames.some(m=>m.realtimeInput?.audio?.data==='AAAAAA=='))
  send(upstream.peer,{serverContent:{turnComplete:true},sessionResumptionUpdate:{newHandle:'must-not-leak'}})
  await until(()=>received.some(m=>m.serverContent?.turnComplete))
  assert.ok(received.every(m=>!m.sessionResumptionUpdate))
  send(browser.peer,{type:'hh_clarity_pause'})
  await until(()=>received.some(m=>m.status==='paused'))
  await relay.settled()
  assert.deepEqual(order,['durable','retired','terminal'])
  assert.equal(retired.length,1);assert.equal(retired[0].leaseId,lease.leaseId)
  assert.equal(run.clock.days[0].elapsedMs,5000)
  assert.equal(run.protocolIds[0],protocolId)
  await until(()=>browser.peer.readyState===WebSocket.CLOSED)
 }finally{
  for(const socket of sockets)socket.terminate()
  await new Promise(resolve=>server.close(()=>resolve()))
 }
})


test('pause racing the last observation cannot retire twice or overwrite terminal completion',async()=>{
 const f=fixture({segmentBudgetMs:770000});f.advance(20000);f.ready();f.consent();await f.relay.settled()
 for(let i=0;i<149;i++){f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()}
 f.advance(5000);await f.relay.settled()
 let entered,release
 const pending=new Promise(resolve=>{entered=resolve}),gate=new Promise(resolve=>{release=resolve})
 let observations=0
 const g=fixture({previousRun:f.run,segmentBudgetMs:770000,beforePersist:async e=>{if(e.type==='observe'&&++observations===91){entered();await gate}}})
 g.advance(20000);g.ready();g.consent();await g.relay.settled()
 for(let i=0;i<90;i++){g.advance(5000);g.client.pong();g.provider.pong();await g.relay.settled()}
 g.advance(5000);g.client.pong();g.provider.pong();await pending
 g.client.input({type:'hh_clarity_pause'});release();await g.relay.settled()
 assert.equal(g.run.clock.days[0].status,'time_limit')
 assert.equal(g.run.clock.days[0].elapsedMs,1200000)
 assert.equal(g.retirements.length,1)
 assert.equal(g.client.messages.filter(m=>m.status==='time_limit').length,1)
 assert.equal(g.events.filter(e=>e.type==='pause').length,0)
})

test('the verified daily cutoff warns twice and pauses without completing Clarity',async()=>{
 const f=fixture({dailyBudgetMs:325000})
 f.ready();f.consent();await f.relay.settled()
 for(let step=0;step<64;step++){
  f.advance(5000);f.client.pong();f.provider.pong();await f.relay.settled()
 }
 f.advance(5000);await f.relay.settled()
 assert.deepEqual(f.client.messages.filter(packet=>packet.type==='hh_coaching_allowance').map(packet=>packet.level),['low','critical','empty'])
 assert.equal(f.client.messages.at(-1).status,'paused')
 assert.equal(f.run.clock.days[0].elapsedMs,320000)
})

test('a shorter platform segment does not issue daily exhaustion notices',async()=>{
 const f=fixture({dailyBudgetMs:55000,segmentBudgetMs:20000})
 f.ready();f.consent();await f.relay.settled()
 f.advance(20000);await f.relay.settled()
 assert.deepEqual(f.client.messages.filter(packet=>packet.type==='hh_coaching_allowance'),[])
 assert.equal(f.client.messages.at(-1).status,'paused')
})
