import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {createAntiStressRun,advanceAntiStressRun} from '../lib/coaching/anti-stress-runs.mjs'
import {normalizeAntiStressRelayEntry,resolveAntiStressRelaySelection,attachAntiStressRelayEntry,resolveAntiStressFreeAccess} from '../lib/coaching/anti-stress-relay-entry.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const owner=id(100),sessionId='anti_stress_ground',body={personaId:'mira',locale:'en',courseSessionId:sessionId,consent:true,voiceConsent:true,trainingUseConsent:false},base=1795100000000
const recoveryFixture=(runId=null)=>({request:{runId,candidateRunId:runId??id(20),protocolIds:runId?[id(2),id(3),id(4)]:[id(21),id(22),id(23)],
 sessionId,personaId:'mira',locale:'en',templateVersion:'test',storageConsent:false},snapshot:[0,0,null,null,null,'not_started',0],mode:'start',proof:'test-proof'})
const wire=(overrides={})=>JSON.stringify({type:'hh_anti_stress_enter',accountId:owner,runId:null,sessionId,body,recovery:recoveryFixture(overrides.runId??null),...overrides})
// The socket unit fixture injects the server authorization boundary. Actual
// HMAC, login, consent, replay and stale-state rejection are tested separately.
const authorizeRecovery=async entry=>({runId:entry.recovery.request.candidateRunId,
 protocolIds:entry.recovery.request.protocolIds,existingRun:entry.runId?fixture().run:null,
 verifyLocked:async()=>{},applyLocked:async(_db,run)=>run})
const entitlement=({owner,runId,existingRun})=>({accountId:owner,courseRunId:runId,programId:'anti-stress-three-session',verified:true,access:existingRun?.access||'free'})
function fixture(){
 let run=createAntiStressRun({id:id(1),protocolIds:[id(2),id(3),id(4)],createdAt:base,access:'free'})
 const event={courseRunId:run.id,sessionId,day:1,protocolId:id(2),connectionId:id(10),segmentId:id(11),coachId:'mira'}
 const active=advanceAntiStressRun(run,{...event,type:'begin',expectedRevision:0,atMs:base,consent:{kind:'explicit_client_session_consent',decision:'start',protocolId:id(2),connectionId:id(10),coachId:'mira',atMs:base,turnId:'start'}})
 run=advanceAntiStressRun(active,{...event,type:'pause',expectedRevision:1,atMs:base+5000,evidence:'server_observed_stop'})
 return {run,active}
}
test('Therapy initial frame cannot supply entitlement, protocol, clock, another owner or program',()=>{
 assert.equal(normalizeAntiStressRelayEntry(wire(),owner).sessionId,sessionId)
 for(const bad of [{accountId:id(99)},{protocolId:id(2)},{entitlement:{verified:true}},{elapsedMs:100},{sessionId:'clarity_day_1'},{sessionId:'anti_stress_calm'},{body:{...body,trainingUseConsent:true}},{body:{...body,programType:'therapy'}},{body:{...body,entitlement:true}}])assert.throws(()=>normalizeAntiStressRelayEntry(wire(bad),owner),/INVALID/)
})
test('selection resolves only exact persisted current day and trusted access decision',async()=>{
 const {run,active}=fixture()
 let n=20
 const args={owner,readRun:async()=>run,uuid:()=>id(++n),resolveEntitlement:entitlement}
 const first=await resolveAntiStressRelaySelection(normalizeAntiStressRelayEntry(wire(),owner),args)
 assert.equal(first.firstProtocolIds.length,3);assert.equal(first.protocolId,first.firstProtocolIds[0])
 const existing=normalizeAntiStressRelayEntry(wire({runId:run.id}),owner)
 const next=await resolveAntiStressRelaySelection(existing,args)
 assert.equal(next.protocolId,id(2));assert.equal(next.firstProtocolIds,null)
 await assert.rejects(resolveAntiStressRelaySelection(existing,{...args,readRun:async()=>active}),/INVALID/)
 await assert.rejects(resolveAntiStressRelaySelection({...existing,runId:id(99)},args),/INVALID/)
 await assert.rejects(resolveAntiStressRelaySelection({...existing,sessionId:'anti_stress_calm'},args),/INVALID/)
 for(const wrong of [{verified:false},{accountId:id(99)},{courseRunId:id(99)},{programId:'clarity'},{access:'paid'}])await assert.rejects(resolveAntiStressRelaySelection(existing,{...args,resolveEntitlement:v=>({...entitlement(v),...wrong})}),/INVALID/)
 await assert.rejects(resolveAntiStressRelaySelection(existing,{...args,resolveEntitlement:async()=>null}),/INVALID/)
})
test('the approved free offer starts only on day one and cannot convert an existing paid run',async()=>{
 const {run}=fixture()
 let n=20
 const args={owner,readRun:async()=>run,uuid:()=>id(++n),resolveEntitlement:resolveAntiStressFreeAccess}
 const first=await resolveAntiStressRelaySelection(normalizeAntiStressRelayEntry(wire(),owner),args)
 assert.deepEqual(first.entitlement,{accountId:owner,courseRunId:first.runId,programId:'anti-stress-three-session',verified:true,access:'free'})
 assert.equal(first.firstProtocolIds.length,3)
 const next=await resolveAntiStressRelaySelection(normalizeAntiStressRelayEntry(wire({runId:run.id}),owner),args)
 assert.equal(next.entitlement.access,'free')
 assert.equal(resolveAntiStressFreeAccess({owner,runId:run.id,sessionId:'anti_stress_calm',existingRun:null}),null)
 assert.equal(resolveAntiStressFreeAccess({owner:null,runId:run.id,sessionId,existingRun:null}),null)
 assert.equal(resolveAntiStressFreeAccess({owner,runId:run.id,sessionId,existingRun:{...run,access:'paid'}}),null)
 assert.equal(resolveAntiStressFreeAccess({owner,runId:id(99),sessionId,existingRun:run}),null)
})
class Socket extends EventEmitter{constructor(){super();this.readyState=1;this.messages=[]}send(raw){this.messages.push(JSON.parse(raw))}close(){if(this.readyState===3)return;this.readyState=3;this.emit('close')}input(raw){this.emit('message',raw)}}
test('entry attaches synchronously and does not mint while entitlement is pending or rejected',async()=>{
 const {run}=fixture();let release;const blocked=new Promise(r=>release=r),socket=new Socket();let opens=0,n=40
 const args={owner,authorizeRecovery,readRun:async()=>run,uuid:()=>id(++n),resolveEntitlement:async v=>{await blocked;return entitlement(v)},prepareBody:async b=>({body:b,session:null}),open:async()=>{opens++;return {close:async()=>{}}},schedule:()=>1,cancel:()=>{}}
 const h=attachAntiStressRelayEntry(socket,args);socket.input(wire({runId:run.id}));socket.input(wire());release();await h.settled()
 assert.equal(opens,0);assert.equal(socket.readyState,3);assert.equal(socket.messages[0].type,'hh_anti_stress_unavailable')
 const s=new Socket(),g=attachAntiStressRelayEntry(s,{...args,resolveEntitlement:entitlement});s.input(wire({runId:run.id}));await g.settled()
 assert.equal(opens,1);assert.deepEqual(s.messages[0],{type:'hh_anti_stress_selection',runId:run.id,sessionId,day:1,protocolId:id(2)})
 const x=new Socket(),k=attachAntiStressRelayEntry(x,{...args,resolveEntitlement:()=>null});x.input(wire());await k.settled()
 assert.equal(opens,1);assert.equal(x.readyState,3)
})

test('Therapy browser transport uses exact run, session and server visit, never direct provider credentials',async()=>{
 const {createAntiStressRelayClient,connectAntiStressBrowserRelay}=await import('../lib/coaching/anti-stress-relay-client.mjs')
 const selection={accountId:owner,runId:id(1),protocolId:id(2),sessionId,body,minimumElapsedMs:5000}
 const selected={type:'hh_anti_stress_selection',runId:id(1),protocolId:id(2),sessionId,day:1}
 const ready={type:'hh_anti_stress_ready',decision:'continue'}
 const frame={type:'hh_anti_stress_clock',day:1,elapsedMs:5000,status:'active',visitId:id(11),coachId:'mira'}
 const control=createAntiStressRelayClient(selection)
 assert.equal(JSON.parse(control.entry).sessionId,sessionId)
 assert.equal(JSON.parse(control.entry).protocolId,undefined)
 assert.throws(()=>control.receive(JSON.stringify({...selected,sessionId:'anti_stress_calm'})),/INVALID/)
 control.receive(JSON.stringify(selected));control.receive(JSON.stringify(ready))
 assert.equal(control.snapshot().canSendAudio,false)
 assert.throws(()=>control.consent({foreground:true,explicitPlay:false}),/INVALID/)
 control.consent({foreground:true,explicitPlay:true})
 assert.throws(()=>control.receive(JSON.stringify({...frame,coachId:'alex'})),/INVALID/)
 assert.throws(()=>control.receive(JSON.stringify({...frame,visitId:undefined})),/INVALID/)
 assert.equal(control.receive(JSON.stringify(frame)).visitId,id(11))
 assert.equal(control.snapshot().canSendAudio,true)
 assert.equal(control.receive(JSON.stringify({...frame,reviewRevision:4})).reviewRevision,4)
 assert.throws(()=>control.receive(JSON.stringify({...frame,reviewRevision:3})),/INVALID/)
 assert.throws(()=>control.receive(JSON.stringify({...frame,reviewRevision:4,visitId:id(12)})),/INVALID/)
 assert.throws(()=>control.receive(JSON.stringify({...frame,elapsedMs:4999})),/INVALID/)
 assert.equal(JSON.parse(control.changeCoach()).type,'hh_anti_stress_change_coach')
 assert.equal(control.snapshot().canSendAudio,false)
 assert.equal(control.receive(JSON.stringify({serverContent:{turnComplete:true}})).playAudio,false)
 assert.equal(control.receive(JSON.stringify({...frame,status:'paused'})).elapsedMs,5000)
 const sockets=[],closed=[],clocks=[],played=[]
 class BrowserSocket{
  constructor(url){this.url=url;this.readyState=0;this.bufferedAmount=0;this.sent=[];sockets.push(this)}
  send(raw){this.sent.push(JSON.parse(raw))}
  close(){this.readyState=3;this.onclose?.()}
  receive(value){this.onmessage({data:JSON.stringify(value)})}
 }
 const h=connectAntiStressBrowserRelay({selection,explicitPlay:true,isForeground:()=>true,onClock:x=>{clocks.push(x);return true},onProvider:x=>played.push(x),onClosed:x=>closed.push(x),origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,schedule:()=>1,cancel:()=>{}})
 const [socket]=sockets
 assert.equal(socket.url,'wss://holistichouse.vercel.app/api/app/anti-stress/live-relay')
 socket.readyState=1;socket.onopen();socket.receive(selected);socket.receive(ready)
 const audio={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
 assert.equal(h.sendAudio(audio),false)
 socket.receive(frame)
 assert.equal(h.sendAudio(audio),true)
 assert.equal(h.sendAudio({clientContent:{turns:[]}}),false)
 assert.equal(h.sendAudio({type:'observe'}),false)
 socket.receive({serverContent:{turnComplete:true}});assert.equal(played.length,1)
 assert.equal(h.pause(),true)
 socket.receive({...frame,status:'paused'})
 assert.equal(closed[0].terminalVerified,true);assert.equal(closed[0].elapsedMs,5000)
 assert.equal(closed[0].binding.sessionId,sessionId)
 assert.equal(clocks.length,2)
})

test('Therapy panel binds real clock receipts to its own session and shares the existing PCM runner without direct fallback',async()=>{
 const {projectAntiStressPanelClock}=await import('../lib/coaching/anti-stress-relay-client.mjs')
 const selection={accountId:owner,runId:id(1),protocolId:id(2),sessionId,personaId:'mira',minimumElapsedMs:5000}
 const ack={kind:'clock',binding:{runId:id(1),protocolId:id(2),sessionId,day:1},status:'active',elapsedMs:5000,visitId:id(11),coachId:'mira'}
 const first=projectAntiStressPanelClock({selection,owner,ack})
 assert.equal(first.elapsedMs,5000);assert.equal(first.protocolId,id(2))
 for(const bad of [{...ack,coachId:'alex'},{...ack,elapsedMs:4999},{...ack,status:'time_limit'},{...ack,binding:{...ack.binding,protocolId:id(3)}},{...ack,binding:{...ack.binding,sessionId:'anti_stress_calm'}}])
  assert.equal(projectAntiStressPanelClock({selection,owner,ack:bad}),null)
 assert.equal(projectAntiStressPanelClock({selection,owner:id(99),ack}),null)
 const paused=projectAntiStressPanelClock({previous:first,selection,owner,ack:{...ack,status:'paused',elapsedMs:6000}})
 assert.equal(paused.elapsedMs,6000)
 assert.equal(projectAntiStressPanelClock({previous:paused,selection,owner,ack}),null)
 const done=projectAntiStressPanelClock({previous:paused,selection,owner,ack:{...ack,status:'time_limit',elapsedMs:900000}})
 assert.equal(done.status,'time_limit')
 const {readFileSync}=await import('node:fs')
 const voice=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../components/app/anti-stress-live-panel.jsx',import.meta.url),'utf8')
 assert.match(voice,/const connect=r\.therapyMode\?connectAntiStressBrowserRelay:connectClarityBrowserRelay/)
 assert.match(voice,/if\(\(therapyMode\|\|clarityDay\)&&\(!selected/)
 assert.match(voice,/audioGate:new GeminiLiveBargeGate\(\),claritySelection:selected,therapyMode/)
 assert.match(panel,/therapyRelaySelection=\{selection\} onTherapyRelayClock=\{onClock\}/)
 assert.match(panel,/await speech\.current\?\.finishCourseSegment/)
 assert.doesNotMatch(panel,/localStorage|sessionStorage|liveContextAccess=|live-token/)
})

test('private transcript storage is independent of voice consent and defaults to off',()=>{
 assert.equal(normalizeAntiStressRelayEntry(wire(),owner).storageConsent,false)
 assert.equal(normalizeAntiStressRelayEntry(wire({storageConsent:true}),owner).storageConsent,true)
 assert.equal(normalizeAntiStressRelayEntry(wire({storageConsent:false}),owner).storageConsent,false)
 assert.throws(()=>normalizeAntiStressRelayEntry(wire({storageConsent:'true'}),owner),/INVALID/)
})

test('Therapy locks approved coach voice, verifies owner before greeting and exposes unverified stop',async()=>{
 const {readFileSync}=await import('node:fs')
 const panel=readFileSync(new URL('../components/app/anti-stress-live-panel.jsx',import.meta.url),'utf8')
 const relay=readFileSync(new URL('../lib/app/anti-stress-live-relay.js',import.meta.url),'utf8')
 const voice=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(panel,/lockedCoachSessionVoice\(coach,lang\)/)
 assert.match(panel,/identity\.status==='ready'&&voiceName/)
 assert.match(panel,/verified\?\.account\?\.id!==accountId/)
 assert.match(panel,/privateGreetingText=\{privateSalutation\}/)
 assert.match(relay,/if\(!approved\|\|body\.voiceName!==approved\)/)
 assert.match(voice,/onTherapyRelayClosed\?\.\(receipt\)/)
})

test('Therapy initialization timeout rejects stalled authorization and disposes late open',async()=>{
 let release,entered
 const wait=new Promise(r=>release=r),enteredOpen=new Promise(r=>entered=r)
 const s=new Socket();let timer,closes=0,n=50
 const h=attachAntiStressRelayEntry(s,{owner,authorizeRecovery,readRun:async()=>fixture().run,uuid:()=>id(++n),resolveEntitlement:entitlement,prepareBody:async b=>({body:b,session:null}),open:async()=>{entered();await wait;return {close:async()=>{closes++}}},schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null}})
 s.input(wire());await enteredOpen;timer();release();await h.settled()
 assert.equal(s.readyState,3);assert.equal(closes,1);assert.equal(s.messages.at(-1).type,'hh_anti_stress_unavailable')
})


test('Therapy carries one scoped material selection without note text or unrelated memory',async()=>{
 const {createAntiStressRelayClient}=await import('../lib/coaching/anti-stress-relay-client.mjs')
 const materialSelection={itemId:id(70),topicKey:'body_health',
  sourceRevision:'journal:2:1:body_health:0:10:'+('a'.repeat(24)),
  contextSessionToken:id(71)+'.1795100000000.'+'b'.repeat(64)}
 const control=createAntiStressRelayClient({accountId:owner,sessionId,body,materialSelection})
 assert.deepEqual(normalizeAntiStressRelayEntry(control.entry,owner).materialSelection,materialSelection)
 const memorySelection={provider:'gemini_live_free',consent:true,fingerprint:'c'.repeat(64)}
 for(const bad of [{...materialSelection,text:'raw'}, {...materialSelection,sourceRevision:'journal:1:1:body_health:0:10'},
  {...materialSelection,topicKey:'finance'},{...materialSelection,contextSessionToken:'invalid'}])
  assert.throws(()=>normalizeAntiStressRelayEntry(wire({materialSelection:bad}),owner),/INVALID/)
 assert.throws(()=>normalizeAntiStressRelayEntry(wire({runId:id(1),materialSelection,memorySelection}),owner),/INVALID/)
})


test('AntiStress browser relay stops capture after missing trusted clock observations, not a fake completion',async()=>{
 const {connectAntiStressBrowserRelay}=await import('../lib/coaching/anti-stress-relay-client.mjs')
 const sockets=[],tasks=new Map(),closed=[];let seq=0
 class BrowserSocket{
  constructor(){sockets.push(this);this.readyState=0;this.bufferedAmount=0;this.sent=[]}
  send(raw){this.sent.push(JSON.parse(raw))}
  close(){this.readyState=3;this.onclose?.()}
  receive(value){this.onmessage({data:JSON.stringify(value)})}
 }
 const accountId='00000000-0000-4000-8000-000000000100',runId='00000000-0000-4000-8000-000000000101',protocolId='00000000-0000-4000-8000-000000000102',visitId='00000000-0000-4000-8000-000000000103'
 const selection={accountId,runId,protocolId,sessionId:'anti_stress_ground',body:{courseSessionId:'anti_stress_ground',personaId:'mira',consent:true,voiceConsent:true,trainingUseConsent:false}}
 const h=connectAntiStressBrowserRelay({selection,explicitPlay:true,isForeground:()=>true,onClock:()=>true,onProvider:()=>{},onClosed:x=>closed.push(x),origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,schedule:(fn,ms)=>{tasks.set(++seq,{fn,ms});return seq},cancel:k=>tasks.delete(k)})
 const [socket]=sockets
 const initial=tasks.get(seq)
 socket.readyState=1;socket.onopen()
 socket.receive({type:'hh_anti_stress_selection',runId,protocolId,sessionId:'anti_stress_ground',day:1})
 socket.receive({type:'hh_anti_stress_ready',decision:'start'})
 const receipt=elapsedMs=>({type:'hh_anti_stress_clock',day:1,elapsedMs,status:'active',visitId,coachId:'mira'})
 socket.receive(receipt(0));assert.equal(h.snapshot().canSendAudio,true)
 const first=tasks.get(seq);assert.equal(first.ms,20000)
 initial.fn();assert.equal(closed.length,0)
 socket.receive(receipt(5000));const latest=tasks.get(seq)
 assert.notEqual(first,latest);first.fn();assert.equal(closed.length,0)
 latest.fn();assert.equal(h.snapshot().canSendAudio,false)
 assert.equal(socket.readyState,3);assert.equal(closed.length,1)
 assert.equal(closed[0].reason,'observation_unverified');assert.equal(closed[0].terminalVerified,false)
 assert.equal(closed[0].status,'unverified');assert.equal(closed[0].elapsedMs,5000)
 assert.equal(closed[0].binding.protocolId,protocolId)
 assert.equal(h.sendAudio({realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}),false)
})

test('first My Ground start adopts only an authenticated durable zero-time run receipt',async()=>{
 const {createAntiStressRelayClient,projectAntiStressPanelClock}=await import('../lib/coaching/anti-stress-relay-client.mjs')
 const selection={accountId:owner,runId:null,protocolId:null,sessionId,personaId:'mira',minimumElapsedMs:0}
 const binding={runId:id(1),protocolId:id(2),sessionId,day:1}
 const active={kind:'clock',binding,status:'active',elapsedMs:0,visitId:id(11),coachId:'mira'}
 const project=(ack,previous=null)=>projectAntiStressPanelClock({selection,owner,ack,previous})
 assert.equal(project({kind:'selection',binding}),null)
 assert.equal(project({...active,elapsedMs:1}),null)
 assert.equal(project({...active,status:'paused'}),null)
 const control=createAntiStressRelayClient({...selection,body})
 const frame=v=>control.receive(JSON.stringify(v))
 frame({type:'hh_anti_stress_selection',...binding})
 frame({type:'hh_anti_stress_ready',decision:'start'})
 control.consent({foreground:true,explicitPlay:true})
 control.pause()
 const tick={type:'hh_anti_stress_clock',day:1,status:'active',elapsedMs:0,visitId:id(11),coachId:'mira'}
 assert.throws(()=>frame({...tick,elapsedMs:1}),/INVALID/)
 const racing=project(frame(tick))
 assert.equal(racing.status,'pausing')
 assert.equal(project(frame({...tick,status:'paused'}),racing).runId,id(1))
 const started=project(active)
 assert.equal(started.runId,id(1))
 assert.equal(started.protocolId,id(2))
 assert.equal(project({...active,elapsedMs:5000},started).elapsedMs,5000)
 assert.equal(project({...active,elapsedMs:5000,binding:{...binding,runId:id(5)}},started),null)
 assert.equal(project({...active,status:'paused',elapsedMs:5000},started).status,'paused')
})

test('cabinet first entry displays the pinned therapy template and does not request Clarity recovery',async()=>{
 const {readFileSync}=await import('node:fs')
 const {antiStressProgressProjection}=await import('../lib/coaching/anti-stress-progress.mjs')
 const {MY_GROUND_TEMPLATE_VERSION}=await import('../lib/coaching/anti-stress-course.mjs')
 const preview=antiStressProgressProjection({selection:{runId:null,protocolId:null,sessionId,scenarioVersion:MY_GROUND_TEMPLATE_VERSION}})
 assert.equal(preview.available,false)
 assert.equal(preview.groups.length,6)
 assert.ok(preview.groups[0].children.some(f=>f.fieldId==='name'))
 const archive=readFileSync(new URL('../components/app/anti-stress-archive.jsx',import.meta.url),'utf8')
 const voice=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(archive,/<AntiStressLivePanel[^>]+run=\{null\}/)
 assert.match(voice,/trainingUseConsent:!r\.therapyMode/)
 assert.doesNotMatch(voice,/action:'clarity-recovery'/)
})

test('private Therapy enters without a Clarity proof and Clarity requires its exact protocol',async()=>{
 const {courseRelayRecoveryFields}=await import('../lib/coaching/clarity-relay-recovery-client.mjs')
 const args={selection:{accountId:id(1),runId:id(2),day:1,protocolId:id(3)},personaId:'mira',dialogueRelease:'fixed'}
 let requests=0
 const fetcher=async (path,init)=>{
  requests++
  assert.equal(path,'/api/app/my-coach/draft')
  assert.equal(init.headers['X-HH-Account-ID'],id(1))
  assert.equal(JSON.parse(init.body).runId,id(2))
  return {ok:true,json:async()=>({recoveryProof:'s00-proof',protocolId:id(3)})}
 }
 assert.deepEqual(await courseRelayRecoveryFields({...args,therapyMode:true},fetcher),{})
 assert.equal(requests,0)
 assert.deepEqual(await courseRelayRecoveryFields({...args,therapyMode:false},fetcher),{recoveryProof:'s00-proof',dialogueRelease:'fixed'})
 await assert.rejects(courseRelayRecoveryFields({...args,selection:{...args.selection,protocolId:id(9)}},fetcher),/UNAVAILABLE/)
})

test('missing or rejected S00 closes the private entry before method, entitlement or provider work',async()=>{
 const socket=new Socket(),calls=[]
 const options={owner,readRun:async()=>{calls.push('read');return fixture().run},uuid:()=>id(99),
  resolveEntitlement:async()=>{calls.push('entitlement');return null},
  prepareBody:async()=>{calls.push('prepare');return {}},open:async()=>{calls.push('provider');return {}},
  schedule:()=>1,cancel:()=>{}}
 assert.throws(()=>attachAntiStressRelayEntry(socket,options),/INVALID/)
 const controller=attachAntiStressRelayEntry(socket,{...options,authorizeRecovery:async()=>{calls.push('s00');throw Error('COACH_RECOVERY_REQUIRED')}})
 socket.input(wire());await controller.settled()
 assert.deepEqual(calls,['s00'])
 assert.equal(socket.readyState,3)
 assert.equal(socket.messages[0].type,'hh_anti_stress_unavailable')
})
