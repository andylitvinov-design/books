import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import test from 'node:test'
import './owner-native-direct-token.test.mjs'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {PUBLIC_COACH_PERSONA_IDS as PUBLIC_COACH_PERSONA_IDS_FOR_NATIVE_TEST} from '../lib/coaching/public-persona-ids.mjs'
import {normalizeClarityRelayEntry,resolveClarityRelaySelection,attachClarityRelayEntry,clarityRelayRecoveryProof} from '../lib/coaching/clarity-relay-entry.mjs'
import {createClarityRun,advanceClarityRun} from '../lib/coaching/clarity-course-runs.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const owner=id(100),body={courseSessionId:'clarity_day_1',personaId:'mira',locale:'ru',consent:true,voiceConsent:true,trainingUseConsent:true}
const frame=extra=>JSON.stringify({type:'hh_clarity_enter',accountId:owner,runId:null,day:1,body,...extra})
const invalid=/CLARITY_RELAY_ENTRY_INVALID/
test('relay entry accepts only owner-bound selection, not caller protocol, payment or time proof',()=>{
 assert.deepEqual(normalizeClarityRelayEntry(frame(),owner),{runId:null,day:1,body})
 for(const extra of [{accountId:id(101)},{runId:'other'},{day:2},{protocolId:id(7)},{elapsedMs:600000},{token:'bad'},{body:{...body,voiceConsent:false}},{body:{...body,courseSessionId:'clarity_day_2'}}])
  assert.throws(()=>normalizeClarityRelayEntry(frame(extra),owner),invalid)
 assert.throws(()=>normalizeClarityRelayEntry('x'.repeat(4097),owner),invalid)
})
test('server allocates immutable new identity and reads only the selected existing run',async()=>{
 let seq=1,reads=0
 const candidate=await resolveClarityRelaySelection(normalizeClarityRelayEntry(frame(),owner),{uuid:()=>id(seq++),readRun:()=>{reads++;throw Error('unexpected')}})
 assert.deepEqual(candidate,{runId:id(1),day:1,protocolId:id(2),firstProtocolIds:[id(2),id(3),id(4)],dialogueRelease:ACTIVE_CLARITY_DIALOGUE_RELEASE});assert.equal(reads,0)
 const run=createClarityRun({id:id(10),ordinal:1,access:'free',protocolIds:[id(11),id(12),id(13)],createdAt:0})
 const request=normalizeClarityRelayEntry(frame({runId:run.id}),owner)
 assert.deepEqual(await resolveClarityRelaySelection(request,{uuid:()=>{throw Error('unexpected')},readRun:async x=>{assert.equal(x,run.id);return run}}),{runId:run.id,day:1,protocolId:id(11),firstProtocolIds:null,dialogueRelease:run.dialogueRelease})
 await assert.rejects(resolveClarityRelaySelection({...request,day:2},{readRun:async()=>run}),invalid)
 await assert.rejects(resolveClarityRelaySelection({...request,runId:id(20)},{readRun:async()=>run}),invalid)
 const active=advanceClarityRun(run,{type:'begin',courseRunId:run.id,expectedRevision:0,day:1,protocolId:id(11),segmentId:id(14),connectionId:id(15),coachId:'mira',atMs:0,consent:{kind:'explicit_client_session_consent',decision:'start',protocolId:id(11),connectionId:id(15),coachId:'mira',atMs:0,turnId:'t:1'}})
 await assert.rejects(resolveClarityRelaySelection(request,{readRun:async()=>active}),invalid)
})
test('relay checks an explicit dialogue release against the actual course before reserving provider time',async()=>{
 const run=createClarityRun({id:id(40),ordinal:1,access:'free',protocolIds:[id(41),id(42),id(43)],createdAt:0})
 const request=(runId,dialogueRelease)=>normalizeClarityRelayEntry(frame({runId,body:{...body,dialogueRelease}}),owner)
 const historical={...run,dialogueRelease:'clarity-20261128-topic'},legacy={...run}
 delete legacy.dialogueRelease
 let n=50
 const allocate={uuid:()=>id(n++),readRun:()=>assert.fail()}
 assert.ok(await resolveClarityRelaySelection(request(null,ACTIVE_CLARITY_DIALOGUE_RELEASE),allocate))
 await assert.rejects(resolveClarityRelaySelection(request(null,null),allocate),invalid)
 const different=ACTIVE_CLARITY_DIALOGUE_RELEASE===historical.dialogueRelease?'clarity-20261128-contact':ACTIVE_CLARITY_DIALOGUE_RELEASE
 await assert.rejects(resolveClarityRelaySelection(request(run.id,different),{readRun:async()=>historical}),invalid)
 assert.ok(await resolveClarityRelaySelection(request(run.id,historical.dialogueRelease),{readRun:async()=>historical}))
 assert.equal((await resolveClarityRelaySelection(request(run.id,null),{readRun:async()=>legacy})).dialogueRelease,null)
 assert.equal((await resolveClarityRelaySelection(request(run.id,undefined),{readRun:async()=>historical})).dialogueRelease,historical.dialogueRelease)
 await assert.rejects(resolveClarityRelaySelection(request(run.id,ACTIVE_CLARITY_DIALOGUE_RELEASE),{readRun:async()=>legacy}),invalid)
})
class Socket extends EventEmitter{
 constructor(){super();this.readyState=1;this.sent=[]}
 send(text){this.sent.push(JSON.parse(text))}
 close(){if(this.readyState===3)return;this.readyState=3;this.emit('close')}
}
function fixture({prepareBody=async b=>({body:b,session:null}),authorizeRecovery=async()=>{},open=async()=>({close:async()=>{}})}={}){
 const client=new Socket();let seq=1,opens=0,timer=null
 const relay=attachClarityRelayEntry(client,{owner,uuid:()=>id(seq++),readRun:()=>{throw Error('unexpected')},
  authorizeRecovery,prepareBody,open:async v=>{opens++;return open(v)},schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null}})
 return {client,relay,expire:()=>timer?.(),get opens(){return opens}}
}
test('relay never opens or exposes selection when S00 confirmation is rejected',async()=>{
 let requested
 const x=fixture({authorizeRecovery:async entry=>{requested=entry;throw Error('S00 required')}})
 x.client.emit('message',frame())
 await x.relay.settled()
 assert.equal(requested?.runId,null)
 assert.equal(x.opens,0)
 assert.deepEqual(x.client.sent,[{type:'hh_clarity_unavailable'}])
})
test('relay consumes the S00 proof before forwarding the existing provider body',async()=>{
 const observed=[]
 const x=fixture({authorizeRecovery:async entry=>{observed.push('recovery');assert.equal(entry.body.recoveryProof,'proof')},
  open:async ({body:opening})=>{observed.push('open');assert.deepEqual(opening,body);return {close:async()=>{}}}})
 x.client.emit('message',frame({body:{...body,recoveryProof:'proof'}}))
 await x.relay.settled()
 assert.deepEqual(observed,['recovery','open'])
})
test('fresh Clarity S00 requires an explicit choice and signs the account, login, coach and release',async()=>{
 const input={runId:null,day:1,personaId:'mira',dialogueRelease:ACTIVE_CLARITY_DIALOGUE_RELEASE}
 const context={actor:{id:owner,claims:{session_id:'login-1'}},key:Buffer.alloc(32,4),now:1000000,
  readRun:()=>assert.fail(),readHandoff:()=>assert.fail()}
 await assert.rejects(clarityRelayRecoveryProof(input,context),invalid)
 const recovery=await clarityRelayRecoveryProof({...input,confirmed:true},context)
 assert.equal(recovery.mode,'start')
 assert.equal(recovery.protocolId,null)
 const proof={...input,recoveryProof:recovery.recoveryProof}
 await clarityRelayRecoveryProof(proof,{...context,verify:true})
 await assert.rejects(clarityRelayRecoveryProof({...proof,personaId:'max'},{...context,verify:true}),invalid)
 await assert.rejects(clarityRelayRecoveryProof({...proof,dialogueRelease:null},{...context,verify:true}),invalid)
 for(const actor of [{id:id(101),claims:{session_id:'login-1'}},{id:owner,claims:{session_id:'login-2'}}])
  await assert.rejects(clarityRelayRecoveryProof(proof,{...context,actor,verify:true}),invalid)
})
test('existing Clarity S00 keeps the pinned protocol and requires a current handoff receipt for a different coach',async()=>{
 const runId=id(20),protocolId=id(21),connectionId=id(26)
 const run=createClarityRun({id:runId,ordinal:1,access:'free',protocolIds:[protocolId,id(22),id(23)],createdAt:0})
 const active=advanceClarityRun(run,{type:'begin',courseRunId:runId,expectedRevision:0,day:1,protocolId,
  segmentId:id(25),connectionId,coachId:'mira',atMs:0,
  consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs:0,turnId:'t:1'}})
 const input={runId,day:1,personaId:'mira',dialogueRelease:active.dialogueRelease,confirmed:true}
 const context={actor:{id:owner,claims:{session_id:'login-1'}},key:Buffer.alloc(32,9),now:1000000,
  readRun:async requested=>{assert.equal(requested,runId);return active},readHandoff:async()=>null}
 const resumed=await clarityRelayRecoveryProof(input,context)
 assert.equal(resumed.protocolId,protocolId)
 assert.equal(resumed.mode,'continue')
 const handoff={...input,personaId:'max'}
 await assert.rejects(clarityRelayRecoveryProof(handoff,context),invalid)
 let receipt='approved-original'
 const approved={...context,readHandoff:async (id,coach)=>{assert.equal(id,protocolId);assert.equal(coach,'max');return receipt}}
 const recovery=await clarityRelayRecoveryProof(handoff,approved)
 await clarityRelayRecoveryProof({...handoff,recoveryProof:recovery.recoveryProof},{...approved,verify:true})
 receipt='subsequent-decision'
 await assert.rejects(clarityRelayRecoveryProof({...handoff,recoveryProof:recovery.recoveryProof},{...approved,verify:true}),invalid)
})
test('replacing a same-coach decision invalidates old Play and bounds a restarted opening to the prior visit',async()=>{
 const runId=id(30),protocolId=id(31),connectionId=id(36),segmentId=id(35)
 const run=createClarityRun({id:runId,ordinal:1,access:'free',protocolIds:[protocolId,id(32),id(33)],createdAt:0})
 const active=advanceClarityRun(run,{type:'begin',courseRunId:runId,expectedRevision:0,day:1,protocolId,segmentId,connectionId,coachId:'mira',atMs:0,
  consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs:0,turnId:'consent:1'}})
 const input={runId,day:1,personaId:'mira',dialogueRelease:active.dialogueRelease,confirmed:true}
 let handoff={request:'continue',restartAfterVisitId:null}
 const context={actor:{id:owner,claims:{session_id:'my-login'}},key:Buffer.alloc(32,6),now:1000000,readRun:()=>active,readHandoff:()=>handoff}
 const original=await clarityRelayRecoveryProof(input,context)
 handoff={request:'new-restart',restartAfterVisitId:segmentId}
 await assert.rejects(clarityRelayRecoveryProof({...input,recoveryProof:original.recoveryProof},{...context,verify:true}),invalid)
 const prepared=await clarityRelayRecoveryProof(input,context)
 const verified=await clarityRelayRecoveryProof({...input,recoveryProof:prepared.recoveryProof},{...context,verify:true})
 assert.equal(verified.restartOpening,true)
})
test('initial listener attaches synchronously; one accepted frame opens relay once without exposing token',async()=>{
 const x=fixture({open:async ({selection})=>{assert.equal(selection.protocolId,id(2));return {close:async()=>{}}}})
 x.client.emit('message',Buffer.from(frame()));await x.relay.settled()
 assert.equal(x.opens,1)
 assert.deepEqual(x.client.sent,[{type:'hh_clarity_selection',runId:id(1),day:1,protocolId:id(2)}])
 assert.equal(x.client.listenerCount('message'),0)
})
test('malformed, repeated, disconnected and timed-out entry cannot open provider',async()=>{
 const bad=fixture();bad.client.emit('message',frame({accountId:id(101)}));await bad.relay.settled();assert.equal(bad.opens,0);assert.equal(bad.client.readyState,3)
 const idle=fixture();idle.expire();assert.equal(idle.opens,0);assert.equal(idle.client.readyState,3)
 let release;const block=new Promise(r=>{release=r})
 const dup=fixture({prepareBody:async b=>{await block;return {body:b,session:null}}})
 dup.client.emit('message',frame());dup.client.emit('message',frame());release();await dup.relay.settled();assert.equal(dup.opens,0);assert.equal(dup.client.readyState,3)
 let unblock;const wait=new Promise(r=>{unblock=r})
 const gone=fixture({prepareBody:async b=>{await wait;return {body:b,session:null}}})
 gone.client.emit('message',frame());gone.client.close();unblock();await gone.relay.settled();assert.equal(gone.opens,0)
})
test('upgrade preserves same-origin auth and shared provider quota; direct token route cannot bypass relay',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const upgrade=read('lib/app/clarity-live-upgrade.js'),relay=read('lib/app/clarity-live-relay.js'),route=read('app/api/app/[...path]/route.js')
 assert.ok(upgrade.indexOf('requireSameOrigin(request,config)')<upgrade.indexOf('await auth.verified()'))
 assert.match(upgrade,/owner:actor\.id/)
 assert.match(upgrade,/readRun:id=>readClarityRunForRelay\(config,actor,id\)/)
 assert.ok(relay.indexOf('await consumeRateBatch(config,quota.attempts)')<relay.indexOf('await issueGeminiFreeLiveToken'))
 assert.ok(relay.indexOf('await consumeRateBatch(config,quota.successful)')<relay.indexOf('const provider=createProviderSocket'))
 const section=route.slice(route.indexOf("if (joined === 'my-coach/live-token')"),route.indexOf("if (joined === 'my-coach/live-checkpoint')"))
 assert.ok(section.indexOf("throw new AppError('CLARITY_RELAY_REQUIRED',409)")<section.indexOf('await consumeRateBatch(config,liveQuota.attempts)'))
})


test('shared Vercel deadline shortens the authenticated relay segment and an upgrade failure is private',async()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/live-relay/route.js',import.meta.url),'utf8')
 const run=new Function('Date','getDeadline','prepareClarityLiveUpgrade','getAppConfig','experimental_upgradeWebSocket','AppError','NextResponse','PRIVATE_HEADERS',
  route.slice(route.indexOf('export const maxDuration')).replaceAll('export ','')+'\nreturn GET')
 const now=2_000_000
 const headers={'Cache-Control':'private, no-store'}
 for(const [platformDuration,expected] of [[undefined,770000],[300000,270000],[900000,770000],[20000,-10000]]){
  let deadline=null,upgrades=0
  class SafeAppError extends Error{}
  const GET=run({now:()=>now},()=>platformDuration===undefined?undefined:new Date(now+platformDuration),
   async(_req,_config,options)=>{
    deadline=options.segmentDeadlineMs
    if(deadline<=now)throw new SafeAppError()
    return {attach(){}}
   },()=>({}),async()=>{upgrades++;throw Error('upstream handshake detail')},SafeAppError,
   {json:(body,options)=>({body,...options})},headers)
  const response=await GET({})
  assert.equal(deadline,now+expected)
  assert.equal(upgrades,expected>0?1:0)
  if(upgrades)assert.deepEqual(response,{body:{error:'CLARITY_COURSE_UNAVAILABLE'},status:503,headers})
 }
})
test('Vercel SDK route verifies identity before upgrade and attaches synchronously, with bounded segments',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/api/app/my-coach/live-relay/route.js'),upgrade=read('lib/app/clarity-live-upgrade.js')
 const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'))
 for(const key of ['@vercel/functions','ws']){
  assert.match(pkg.dependencies[key],/^\d+\.\d+\.\d+$/)
  assert.equal(lock.packages['node_modules/'+key].version,pkg.dependencies[key])
  assert.ok(lock.packages['node_modules/'+key].integrity)
 }
 assert.match(route,/export const maxDuration=800/)
 assert.match(upgrade,/createProviderSocket,segmentDeadlineMs,selection/)
 const relay=read('lib/app/clarity-live-relay.js')
 assert.match(relay,/setup,segmentDeadlineMs,/)
 assert.match(relay,/segmentDeadlineMs<=Date\.now\(\)\+15000/)
 assert.ok(route.indexOf('await prepareClarityLiveUpgrade(')<route.indexOf('await experimental_upgradeWebSocket('))
 assert.match(route,/experimental_upgradeWebSocket\(client=>\{[\s\S]*?prepared\.attach\(client\)/)
 assert.match(route,/perMessageDeflate:false,followRedirects:false/)
 assert.match(upgrade,/await consumeRate\(config,\{op:'clarity-live-upgrade',actor:actor\.id\},12,3600\)/)
 assert.doesNotMatch(route,/console\.|token:|access_token/)
})

test('relay restart recovers only an exact expired credential and keeps credited time',async()=>{
 const source=readFileSync(new URL('../lib/app/clarity-course-runs.js',import.meta.url),'utf8')
 const start=source.indexOf('async function prepareClarityRunRecoveryInTransaction('),end=source.indexOf('export async function listClarityRuns(',start)
 assert.ok(start>=0&&end>start)
 const original={id:id(10),clock:{days:[{status:'active',day:1,protocolId:id(11),elapsedMs:5000,segments:[{connectionId:id(15),startedAt:1000,observedAt:6000}]}]}}
 const row={lease_id:id(15),course_run_id:id(10),course_day:1,protocol_id:id(11),reserved_at_ms:0,possible_expires_at_ms:30000,provider_closed_at_ms:null,program_kind:'clarity'}
 let now=30001,credential=row,writes=0,locked=false,liveEnabled=true,transactions=0,queries=0,directActive=false
 const after={...original,clock:{days:[{...original.clock.days[0],status:'paused'}]}}
 const db={query:async(sql,params)=>{queries++;assert.equal(locked,true);assert.match(sql,/for update/);assert.deepEqual(params,[owner]);return {rows:credential?[credential]:[]}}}
 const f=new Function('requireEnabled','requireLiveEnabled','transaction','lockCourseOwner','read','serverStamp','conflict','unavailable','directCoachingWindowActive','operationHash','expireClarityRunObservation','writeClock',
  source.slice(start,end).replace('export async function','async function')+'\nreturn readClarityRunForRelay')(
  ()=>{},()=>{if(!liveEnabled)throw Error('live unavailable')},async(config,actor,fn)=>{transactions++;assert.equal(actor.id,owner);locked=false;return fn(db)},
  async()=>{locked=true},async(_db,actor,_config,runId,lock)=>{assert.equal(actor.id,owner);assert.equal(runId,original.id);assert.equal(lock,true);return original},
  async()=>now,()=>Error('conflict'),()=>Error('unavailable'),async()=>directActive,()=> 'synthetic-recovery-proof',(run,t)=>{assert.equal(run,original);assert.equal(t,now);return after},
  async(_db,actor,_config,before,next)=>{assert.equal(actor.id,owner);assert.equal(before,original);assert.equal(next,after);writes++})
 assert.equal(await f({}, {id:owner},original.id),after)
 assert.equal(writes,1);assert.equal(after.clock.days[0].elapsedMs,5000)
 now=29999;await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 now=30001;credential={...row,lease_id:id(99)};await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 credential=null;await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 credential={...row,provider_closed_at_ms:5000};await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 for(const altered of [
  {...row,program_kind:'therapy'}, {...row,course_run_id:id(90)},
  {...row,course_day:2}, {...row,protocol_id:id(91)},
 ]){
  credential=altered;await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 }
 credential=row;directActive=true
 await assert.rejects(f({}, {id:owner},original.id),/conflict/)
 directActive=false
 assert.equal(writes,1)
 // Storage recovery does not grant private Live admission: the actual wrapper
 // must reject before opening its transaction or examining owner credentials.
 const beforeGate={transactions,queries,writes}
 liveEnabled=false
 await assert.rejects(f({}, {id:owner},original.id),/live unavailable/)
 assert.deepEqual({transactions,queries,writes},beforeGate)
 assert.equal(after.clock.days[0].elapsedMs,5000)
})

test('browser relay resumes the same exact protocol only after foreground Play and durable clock ACK',async()=>{
 const {createClarityRelayClient}=await import('../lib/coaching/clarity-relay-client.mjs')
 const runId=id(10),protocolId=id(11)
 const h=createClarityRelayClient({accountId:owner,runId,protocolId,day:1,body,minimumElapsedMs:5000})
 const wire=v=>JSON.stringify(v)
 const select={type:'hh_clarity_selection',runId,protocolId,day:1}
 const ack=(elapsedMs,status)=>wire({type:'hh_clarity_clock',day:1,elapsedMs,status})
 assert.equal(JSON.parse(h.entry).runId,runId)
 assert.throws(()=>h.receive(wire({...select,protocolId:id(99)})),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(h.receive(wire(select)).kind,'selection')
 assert.equal(h.snapshot().committed,false)
 assert.throws(()=>h.receive(wire({type:'hh_clarity_ready',decision:'start'})),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(h.receive(wire({type:'hh_clarity_ready',decision:'continue'})).decision,'continue')
 assert.throws(()=>h.consent({foreground:false,explicitPlay:true}),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.throws(()=>h.consent({foreground:true,explicitPlay:false}),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(JSON.parse(h.consent({foreground:true,explicitPlay:true})).decision,'continue')
 assert.equal(h.snapshot().canSendAudio,false)
 assert.throws(()=>h.receive(wire({serverContent:{}})),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.throws(()=>h.receive(ack(4999,'active')),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(h.receive(ack(10000,'active')).elapsedMs,10000)
 assert.equal(h.snapshot().canSendAudio,true)
 assert.equal(h.receive(wire({serverContent:{turnComplete:true}})).kind,'provider')
 assert.throws(()=>h.receive(wire({sessionResumptionUpdate:{newHandle:'never'}})),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(JSON.parse(h.pause()).type,'hh_clarity_pause')
 assert.equal(h.snapshot().canSendAudio,false)
 assert.equal(h.receive(ack(10000,'paused')).status,'paused')
 assert.equal(h.snapshot().binding.protocolId,protocolId)
 assert.throws(()=>h.receive(ack(15000,'active')),/CLARITY_RELAY_CLIENT_INVALID/)
})
test('late durable begin acknowledgement never reopens audio after pause',async()=>{
 const {createClarityRelayClient}=await import('../lib/coaching/clarity-relay-client.mjs')
 const h=createClarityRelayClient({accountId:owner,day:1,body})
 h.receive(JSON.stringify({type:'hh_clarity_selection',runId:id(10),protocolId:id(11),day:1}))
 h.receive(JSON.stringify({type:'hh_clarity_ready',decision:'start'}))
 h.consent({foreground:true,explicitPlay:true})
 h.pause()
 assert.equal(h.receive(JSON.stringify({type:'hh_clarity_clock',day:1,elapsedMs:0,status:'active'})).status,'pausing')
 assert.equal(h.snapshot().canSendAudio,false)
 assert.equal(h.receive(JSON.stringify({type:'hh_clarity_clock',day:1,elapsedMs:0,status:'paused'})).status,'paused')
 assert.equal(h.snapshot().committed,true)
 h.close()
 assert.equal(h.snapshot().canSendAudio,false)
})

test('coach switch stops local capture, drains late packets without playback, and preserves the same protocol',async()=>{
 const {createClarityRelayClient}=await import('../lib/coaching/clarity-relay-client.mjs')
 const runId=id(10),protocolId=id(11),wire=JSON.stringify
 const select={type:'hh_clarity_selection',runId,protocolId,day:1}
 const ack=(elapsedMs,status)=>wire({type:'hh_clarity_clock',day:1,elapsedMs,status})
 const packet=wire({serverContent:{inputTranscription:{text:'last observed client words'},modelTurn:{parts:[{text:'late reply'}]}}})
 for(const action of ['pause','changeCoach']){
  const h=createClarityRelayClient({accountId:owner,runId,protocolId,day:1,body,minimumElapsedMs:5000})
  assert.throws(()=>h.changeCoach(),/CLARITY_RELAY_CLIENT_INVALID/)
  h.receive(wire(select))
  h.receive(wire({type:'hh_clarity_ready',decision:'continue'}))
  h.consent({foreground:true,explicitPlay:true})
  h.receive(ack(6000,'active'))
  assert.equal(h.receive(packet).kind,'provider')
  assert.equal(JSON.parse(h[action]()).type,action==='pause'?'hh_clarity_pause':'hh_clarity_change_coach')
  assert.equal(h.snapshot().canSendAudio,false)
  assert.deepEqual(h.receive(packet),{kind:'draining-provider',packet,playAudio:false})
  assert.equal(h.receive(ack(6500,'active')).status,'pausing')
  assert.equal(h.snapshot().canSendAudio,false)
  assert.throws(()=>h.changeCoach(),/CLARITY_RELAY_CLIENT_INVALID/)
  assert.throws(()=>h.receive(wire({sessionResumptionUpdate:{newHandle:'private'}})),/CLARITY_RELAY_CLIENT_INVALID/)
  assert.equal(h.receive(ack(6500,'paused')).binding.protocolId,protocolId)
  assert.equal(h.snapshot().elapsedMs,6500)
  assert.throws(()=>h.receive(packet),/CLARITY_RELAY_CLIENT_INVALID/)
 }
 const fresh=createClarityRelayClient({accountId:owner,day:1,body})
 fresh.receive(wire(select));fresh.receive(wire({type:'hh_clarity_ready',decision:'start'}))
 fresh.consent({foreground:true,explicitPlay:true})
 assert.equal(JSON.parse(fresh.changeCoach()).type,'hh_clarity_change_coach')
 assert.equal(fresh.receive(ack(0,'active')).status,'pausing')
 assert.equal(fresh.snapshot().canSendAudio,false)
 assert.equal(fresh.receive(ack(0,'paused')).status,'paused')
 assert.equal(fresh.snapshot().committed,true)
 const next=createClarityRelayClient({accountId:owner,runId,protocolId,day:1,body:{...body,personaId:'genie'},minimumElapsedMs:0})
 assert.throws(()=>next.receive(wire({...select,protocolId:id(99)})),/CLARITY_RELAY_CLIENT_INVALID/)
 assert.equal(next.receive(wire(select)).binding.protocolId,protocolId)
 assert.equal(next.receive(wire({type:'hh_clarity_ready',decision:'continue'})).kind,'ready')
 assert.equal(next.snapshot().canSendAudio,false)
})

test('an impossible fresh logical session cannot burn a provider slot',async()=>{
 const {canFitNewLogicalSession}=await import('../lib/coaching/relay-session-capacity.mjs')
 const {geminiLiveTokenQuota}=await import('../lib/coaching/gemini-live-quota.mjs')
 const quota=geminiLiveTokenQuota(owner)
 for(const remainingMs of [900000,1200000]){
  assert.equal(canFitNewLogicalSession({remainingMs,segmentMs:270000,quota}),false)
  assert.equal(canFitNewLogicalSession({remainingMs,segmentMs:770000,quota}),true)
 }
 assert.equal(canFitNewLogicalSession({remainingMs:1200000,segmentMs:600000,quota}),true)
 assert.equal(canFitNewLogicalSession({remainingMs:1200000,segmentMs:599999,quota}),false)
 assert.equal(canFitNewLogicalSession({remainingMs:900000,segmentMs:450000,quota}),true)
 assert.equal(canFitNewLogicalSession({remainingMs:900000,segmentMs:450000,quota:geminiLiveTokenQuota(owner,{ownerTrial:true})}),false)
 for(const segmentMs of [0,-1,NaN,Infinity,1.5])assert.equal(canFitNewLogicalSession({remainingMs:900000,segmentMs,quota}),false)
 assert.equal(canFitNewLogicalSession({remainingMs:900000,segmentMs:450000,quota:null}),false)
 const relay=readFileSync(new URL('../lib/app/clarity-live-relay.js',import.meta.url),'utf8')
 const guard=relay.indexOf('if(selection.firstProtocolIds!=null&&!canFitNewLogicalSession(')
 assert.ok(guard>=0&&guard<relay.indexOf('await consumeRateBatch(config,quota.attempts)'))
 assert.ok(guard<relay.indexOf('await reserveClarityRunCredential(')&&guard<relay.indexOf('await issueGeminiFreeLiveToken('))
})


test('browser WebSocket relay opens same-origin only and releases microphone after committed binding',async()=>{
 const {connectClarityBrowserRelay}=await import('../lib/coaching/clarity-relay-client.mjs')
 const runId=id(10),protocolId=id(11),wire=JSON.stringify
 let socket,visible=true,timerId=0
 const captureSocket=value=>{socket=value}
 const timers=new Map(),clocks=[],selectionFrames=[],played=[],drained=[],closed=[],notices=[]
 class BrowserSocket {
  constructor(url){this.url=url;this.readyState=0;this.bufferedAmount=0;this.sent=[];captureSocket(this)}
  send(raw){this.sent.push(JSON.parse(raw))}
  open(){this.readyState=1;this.onopen()}
  receive(value){this.onmessage({data:wire(value)})}
  close(){if(this.readyState===3)return;this.readyState=3;this.onclose?.()}
 }
 const events=new Map(),target={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:(name,fn)=>{if(events.get(name)===fn)events.delete(name)}}
 const opts={selection:{accountId:owner,day:1,body,runId,protocolId,minimumElapsedMs:5000},explicitPlay:true,
  isForeground:()=>visible,origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,
  onSelection:x=>selectionFrames.push(x),onClock:x=>{clocks.push(x);return true},onProvider:x=>played.push(x),
  onDrainingProvider:x=>drained.push(x),onClosed:x=>closed.push(x),onAllowance:level=>notices.push(level),
  schedule:fn=>{timers.set(++timerId,fn);return timerId},cancel:id=>timers.delete(id),documentTarget:target,windowTarget:target}
 assert.throws(()=>connectClarityBrowserRelay({...opts,explicitPlay:false}),/INVALID/)
 assert.throws(()=>connectClarityBrowserRelay({...opts,origin:'https://holistichouse.vercel.app/elsewhere'}),/INVALID/)
 const h=connectClarityBrowserRelay(opts)
 const audio={realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}
 const select={type:'hh_clarity_selection',day:1,runId,protocolId}
 const clock=(elapsedMs,status)=>({type:'hh_clarity_clock',day:1,elapsedMs,status})
 const packet={serverContent:{outputTranscription:{text:'late reply'}}}
 assert.equal(socket.url,'wss://holistichouse.vercel.app/api/app/my-coach/live-relay')
 assert.equal(h.sendAudio(audio),false)
 socket.open()
 assert.equal(socket.sent[0].runId,runId)
 socket.receive(select);assert.equal(selectionFrames.length,1);assert.equal(h.snapshot().committed,false)
 socket.receive({type:'hh_clarity_ready',decision:'continue'})
 assert.deepEqual(socket.sent.at(-1),{type:'hh_clarity_consent',decision:'continue'})
 assert.equal(h.sendAudio(audio),false)
 socket.receive(clock(5000,'active'))
 assert.equal(clocks[0].binding.protocolId,protocolId);assert.equal(h.sendAudio(audio),true)
 socket.receive({type:'hh_coaching_allowance',level:'critical'});assert.deepEqual(notices,['critical'])
 assert.equal(h.sendAudio(audio),true)
 assert.equal(h.sendAudio({type:'observe'}),false)
 assert.equal(h.sendAudio({clientContent:{turns:[]}}),false)
 assert.equal(h.sendAudio({realtimeInput:{audio:{data:'AAAA',mimeType:'audio/pcm;rate=16000'}}}),false)
 socket.receive(packet);assert.equal(played.length,1)
 assert.equal(h.changeCoach(),true);assert.equal(socket.sent.at(-1).type,'hh_clarity_change_coach')
 assert.equal(h.sendAudio(audio),false)
 socket.receive(packet);assert.equal(played.length,1);assert.equal(drained.length,1)
 socket.receive(clock(6000,'active'));assert.equal(clocks.at(-1).status,'pausing')
 socket.receive(clock(6000,'paused'))
 assert.equal(closed.length,1);assert.equal(closed[0].terminalVerified,true);assert.equal(closed[0].binding.protocolId,protocolId);assert.equal(closed[0].elapsedMs,6000)
 assert.equal(h.snapshot().closed,true);assert.equal(events.size,0);assert.equal(timers.size,0)
 connectClarityBrowserRelay(opts);socket.open();socket.receive(select)
 visible=false;events.get('visibilitychange')()
 assert.equal(closed.at(-1).status,'not_started');assert.equal(socket.sent.length,1)
 visible=true
 const j=connectClarityBrowserRelay(opts);socket.open();socket.receive(select);socket.receive({type:'hh_clarity_ready',decision:'continue'})
 socket.close();assert.equal(closed.at(-1).status,'unverified');assert.equal(closed.at(-1).binding,null)
 assert.equal(j.snapshot().closed,true);assert.equal(events.size,0)
 const k=connectClarityBrowserRelay(opts);socket.open();socket.receive(select);socket.receive({type:'hh_clarity_ready',decision:'continue'})
 socket.receive(clock(5000,'active'));socket.close()
 assert.equal(closed.at(-1).status,'unverified');assert.equal(closed.at(-1).elapsedMs,5000);assert.equal(closed.at(-1).terminalVerified,false)
 assert.equal(k.sendAudio(audio),false)
 const l=connectClarityBrowserRelay(opts);socket.open();socket.receive(select);socket.receive({type:'hh_clarity_ready',decision:'continue'})
 socket.receive(clock(5000,'active'));socket.bufferedAmount=200001
 const before=socket.sent.length
 assert.equal(l.sendAudio(audio),false);assert.equal(socket.sent.length,before)
 assert.equal(closed.at(-1).reason,'audio_backpressure_unverified');assert.equal(closed.at(-1).status,'unverified')
 assert.equal(closed.at(-1).elapsedMs,5000);assert.equal(closed.at(-1).terminalVerified,false)
 assert.equal(l.snapshot().closed,true);assert.equal(events.size,0);assert.equal(timers.size,0)
})

test('live panel consumes only exact committed owner/run/protocol clock receipts',async()=>{
 const {projectClarityPanelClock}=await import('../lib/coaching/clarity-relay-client.mjs')
 const runId=id(10),protocolId=id(11),selection={accountId:owner,day:1,runId:null,protocolId:null,minimumElapsedMs:0}
 const ack={kind:'clock',binding:{runId,protocolId,day:1},status:'active',elapsedMs:0}
 const first=projectClarityPanelClock({selection,owner,ack})
 assert.equal(first.protocolId,protocolId);assert.equal(first.runId,runId)
 const next=projectClarityPanelClock({previous:first,selection,owner,ack:{...ack,elapsedMs:5000}})
 assert.equal(next.elapsedMs,5000)
 for(const bad of [{...ack,kind:'selection'},{...ack,status:'time_limit'},{...ack,elapsedMs:1200000},{...ack,binding:{...ack.binding,protocolId:id(99)}},{...ack,binding:{...ack.binding,runId:id(99)}},{...ack,binding:{...ack.binding,day:2}}]){
  assert.equal(projectClarityPanelClock({previous:next,selection,owner,ack:bad}),null)
 }
 assert.equal(projectClarityPanelClock({previous:next,selection,owner:id(98),ack}),null)
 assert.equal(projectClarityPanelClock({previous:next,selection,owner,ack}),null)
 const paused=projectClarityPanelClock({previous:next,selection,owner,ack:{...ack,status:'paused',elapsedMs:5000}})
 assert.equal(paused.status,'paused')
 const resumed=projectClarityPanelClock({previous:paused,selection:{...selection,runId,protocolId,minimumElapsedMs:5000},owner,ack:{...ack,elapsedMs:5000}})
 assert.equal(resumed.status,'active')
 const done=projectClarityPanelClock({previous:resumed,selection,owner,ack:{...ack,status:'time_limit',elapsedMs:1200000}})
 assert.equal(done.status,'time_limit')
 assert.equal(projectClarityPanelClock({previous:done,selection,owner,ack}),null)
})
test('existing voice panel routes Clarity through the trusted relay and binds the draft before saving',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const voice=read('components/my-coach-gemini-live.jsx'),page=read('components/my-coach-live-dialogue.jsx')
 const begin=voice.slice(voice.indexOf('  async function begin('),voice.indexOf('  function startSession('))
 assert.ok(begin.indexOf('connectCourseRelay(r);return')<begin.indexOf('const token=await getToken(r)'))
 assert.match(voice,/const callback=r\.therapyMode\?propsRef\.current\.onTherapyRelayClock:propsRef\.current\.onClarityRelayClock\s+if\(callback\?\.\(ack,selected\)!==true\)return false/)
 assert.match(voice,/r\.ready=true[\s\S]*?server sends the opening/)
 assert.match(voice,/if\(r\.claritySelection\)return !r\.ended&&!r\.paused&&r\.clarityRelay\?\.sendAudio/)
 assert.match(page,/projectClarityPanelClock\(\{previous:relayClockRef\.current,selection,owner,ack\}\)/)
 assert.match(page,/relayClockRef\.current=next;protocolIdRef\.current=next\.protocolId/)
 assert.match(page,/if\(clarityCourseActive\|\|draftClockEligible\)\{clock\.setRunning\(window.performance.now\(\),false\);return\}/)
 assert.match(page,/if\(clarityCourseDay\(selectedCourseId\)&&!restoredDraft&&\(!relayClockRef\.current/)
 assert.match(page,/next\.status==='time_limit'/)
 assert.match(page,/finishCourseSegment\(choice==='switch'\)/)
})

test('exact paused restored course can continue by voice only with fresh Play and an exact trusted binding',async()=>{
 const {restoredClarityRelayBinding}=await import('../lib/coaching/clarity-relay-client.mjs')
 const protocol={id:id(11),personaId:'mira',courseSessionId:'clarity_day_1',turns:[{role:'user',content:'PRIVATE'}]}
 const input={owner,runId:id(10),protocol,courseSessionId:protocol.courseSessionId,time:{status:'paused',elapsedSeconds:7,remainingSeconds:1193},personaId:'mira'}
 const b=restoredClarityRelayBinding(input)
 assert.deepEqual(b,{accountId:owner,runId:id(10),protocolId:id(11),day:1,elapsedMs:7000,status:'paused'})
 assert.equal(JSON.stringify(b).includes('PRIVATE'),false)
 for(const bad of [{owner:null},{runId:null},{runId:protocol.id},{personaId:'alex'},{structured:true},{courseSessionId:'clarity_day_2'},{time:{...input.time,status:'active'}},{time:{...input.time,remainingSeconds:1192}},{time:{status:'time_limit',elapsedSeconds:1200,remainingSeconds:0}}])
  assert.equal(restoredClarityRelayBinding({...input,...bad}),null)
 const page=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const voice=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(page,/relayClockRef\.current=relay;setRestoredRelay\(Boolean\(relay\)\)/)
 assert.match(page,/setCoachEngine\(!writtenChatEntry&&\(relay\|\|standardVoice\|\|\(ordinaryVoice&&geminiCapabilities\.gemini_live_free===true\)\)\?'gemini_live_free':'groq_stream'\)/)
 assert.match(page,/const ordinaryVoice=Boolean\(approvedHandoff&&item\.privateHandoff&&!isClarity/)
 assert.match(page,/if\(!restoredRelay&&!restoredStandardVoice\)toggleComposer\(\)/)
 assert.match(page,/restoredDraft&&!restoredRelay/)
 assert.match(page,/if\(restoredDraft&&!restoredGeminiChatAuthorized\)forceLocal=true/)
 assert.match(page,/const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3/)
 assert.match(voice,/if\(!verified\)relayStopUnverified\.current=true/)
 assert.match(voice,/relayClosing\.current\|\|relayStopUnverified\.current/)
})

test('committed relay visits preserve authorship across the same protocol and reject forged attribution',async()=>{
 const {createClarityRelayClient,projectClarityPanelClock,restoredClarityRelayBinding}=await import('../lib/coaching/clarity-relay-client.mjs')
 const {clarityRelayArchiveMatches,clarityRelayHandoffEligible}=await import('../lib/coaching/clarity-course-runs.mjs')
 const runId=id(10),protocolId=id(11),v1=id(21),v2=id(22)
 const selection={accountId:owner,runId,protocolId,day:1,personaId:'genie',minimumElapsedMs:5000}
 const h=createClarityRelayClient({...selection,body:{...body,personaId:'genie'}})
 h.receive(JSON.stringify({type:'hh_clarity_selection',runId,day:1,protocolId}))
 h.receive(JSON.stringify({type:'hh_clarity_ready',decision:'continue'}))
 h.consent({foreground:true,explicitPlay:true})
 const frame={type:'hh_clarity_clock',day:1,elapsedMs:5000,status:'active',visitId:v2,coachId:'genie'}
 assert.throws(()=>h.receive(JSON.stringify({...frame,coachId:'mira'})),/INVALID/)
 const ack=h.receive(JSON.stringify(frame))
 assert.equal(ack.visitId,v2);assert.equal(ack.coachId,'genie')
 const projected=projectClarityPanelClock({selection,owner,ack})
 assert.equal(projected.visitId,v2);assert.equal(projected.protocolId,protocolId)
 assert.equal(projectClarityPanelClock({selection,owner,ack:{...ack,visitId:undefined}}),null)
 assert.throws(()=>h.receive(JSON.stringify({...frame,visitId:v1})),/INVALID/)
 const binding={day:1,protocolId,clarityTime:{status:'paused',elapsedSeconds:5,remainingSeconds:1195},relayVisits:[{visitId:v1,coachId:'mira'},{visitId:v2,coachId:'genie'}]}
 const first={role:'assistant',content:'First',coachId:'mira',visitId:v1,authorPersonaId:'mira',inference:{provider:'gemini_live_free'}}
 const second={role:'assistant',content:'Second',coachId:'genie',visitId:v2,authorPersonaId:'genie',inference:{provider:'gemini_live_free'}}
 const protocol={id:protocolId,courseSessionId:'clarity_day_1',personaId:'mira',turns:[first,second]}
 assert.equal(clarityRelayArchiveMatches(binding,protocol),true)
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,turns:[first,{...second,authorPersonaId:'mira'}]}),false)
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,turns:[first,{...second,visitId:id(99)}]}),false)
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,turns:[second,first]}),false)
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,id:id(99)}),false)
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,personaId:'genie'}),false)
 const untagged={role:'assistant',content:'New',inference:{provider:'gemini_live_free'}}
 assert.equal(clarityRelayArchiveMatches(binding,{...protocol,turns:[first,untagged]},{from:1}),false)
 assert.equal(clarityRelayHandoffEligible({protocol},binding),true)
 assert.equal(clarityRelayHandoffEligible({protocol,courseGate:{}},binding),false)
 assert.equal(clarityRelayHandoffEligible({protocol},{...binding,clarityTime:{status:'active'}}),false)
 const restored={owner,runId,protocol,courseSessionId:protocol.courseSessionId,time:binding.clarityTime,personaId:'genie'}
 assert.equal(restoredClarityRelayBinding(restored),null)
 assert.equal(restoredClarityRelayBinding({...restored,handoff:true}).protocolId,protocolId)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(ui,/protocolOriginPersonaRef\.current=p\.personaId/)
 assert.match(ui,/personaId:protocolOriginPersonaRef\.current\|\|personaId/)
 assert.match(ui,/item\.relayHandoff===true&&result\?\.relayHandoff===true/)
 assert.match(store,/clarityRelayArchiveMatches\(relayBinding,value\.protocol,\{from:old\.protocol\.turns\.length\}\)/)
})

test('an old cross-mode selection cannot authorize archive transfer to Gemini Free',()=>{
 const memorySelection={provider:'gemini_live_free',consent:true,fingerprint:'a'.repeat(64)}
 assert.throws(()=>normalizeClarityRelayEntry(frame({runId:id(10),memorySelection}),owner),invalid)
 assert.throws(()=>normalizeClarityRelayEntry(frame({memorySelection}),owner),invalid)
})

test('relay initialization times out before provider allocation and disposes a late controller',async()=>{
 let release;const pending=new Promise(resolve=>{release=resolve})
 const a=fixture({prepareBody:async b=>{await pending;return {body:b,session:null}}})
 a.client.emit('message',frame());a.expire();release();await a.relay.settled()
 assert.equal(a.opens,0);assert.equal(a.client.readyState,3)
 assert.deepEqual(a.client.sent,[{type:'hh_clarity_unavailable'}])
 let resolveOpen,entered,closes=0
 const enteredOpen=new Promise(resolve=>{entered=resolve}),waitOpen=new Promise(resolve=>{resolveOpen=resolve})
 const b=fixture({open:async()=>{entered();await waitOpen;return {close:async()=>{closes++}}}})
 b.client.emit('message',frame());await enteredOpen;b.expire();resolveOpen();await b.relay.settled()
 assert.equal(b.client.readyState,3);assert.equal(closes,1)
 assert.equal(b.client.sent.at(-1).type,'hh_clarity_unavailable')
})


test('Clarity browser relay stops capture after missing trusted clock observations, not a fake completion',async()=>{
 const {connectClarityBrowserRelay}=await import('../lib/coaching/clarity-relay-client.mjs')
 let socket;const tasks=new Map(),closed=[];let seq=0
 const captureSocket=value=>{socket=value}
 class BrowserSocket{
  constructor(){captureSocket(this);this.readyState=0;this.bufferedAmount=0;this.sent=[]}
  send(raw){this.sent.push(JSON.parse(raw))}
  close(){this.readyState=3;this.onclose?.()}
  receive(value){this.onmessage({data:JSON.stringify(value)})}
 }
 const accountId='00000000-0000-4000-8000-000000000100',runId='00000000-0000-4000-8000-000000000101',protocolId='00000000-0000-4000-8000-000000000102',visitId='00000000-0000-4000-8000-000000000103'
 const selection={accountId,runId,protocolId,day:1,body:{courseSessionId:'clarity_day_1',personaId:'mira',consent:true,voiceConsent:true,trainingUseConsent:true}}
 const h=connectClarityBrowserRelay({selection,explicitPlay:true,isForeground:()=>true,onClock:()=>true,onProvider:()=>{},onClosed:x=>closed.push(x),origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,schedule:(fn,ms)=>{tasks.set(++seq,{fn,ms});return seq},cancel:k=>tasks.delete(k)})
 const initial=tasks.get(seq);assert.equal(initial.ms,20000)
 socket.readyState=1;socket.onopen()
 const entry=tasks.get(seq);assert.equal(entry.ms,35000)
 initial.fn();assert.equal(closed.length,0)
 socket.receive({type:'hh_clarity_selection',runId,protocolId,day:1})
 const setup=tasks.get(seq);assert.equal(setup.ms,80000)
 entry.fn();assert.equal(closed.length,0)
 socket.receive({type:'hh_clarity_ready',decision:'start'})
 const consent=tasks.get(seq);assert.equal(consent.ms,20000)
 setup.fn();assert.equal(closed.length,0)
 const receipt=elapsedMs=>({type:'hh_clarity_clock',day:1,elapsedMs,status:'active',visitId,coachId:'mira'})
 socket.receive(receipt(0));assert.equal(h.snapshot().canSendAudio,true)
 const first=tasks.get(seq);assert.equal(first.ms,20000)
 consent.fn();assert.equal(closed.length,0)
 socket.receive(receipt(5000));const latest=tasks.get(seq)
 assert.notEqual(first,latest);first.fn();assert.equal(closed.length,0)
 latest.fn();assert.equal(h.snapshot().canSendAudio,false)
 assert.equal(socket.readyState,3);assert.equal(closed.length,1)
 assert.equal(closed[0].reason,'observation_unverified');assert.equal(closed[0].terminalVerified,false)
 assert.equal(closed[0].status,'unverified');assert.equal(closed[0].elapsedMs,5000)
 assert.equal(closed[0].binding.protocolId,protocolId)
 assert.equal(h.sendAudio({realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}),false)
})


test('startup watchdogs close the right phase without a fabricated enrollment or completion',async()=>{
 const {connectClarityBrowserRelay}=await import('../lib/coaching/clarity-relay-client.mjs')
 for(const [phase,reason,status] of [
  ['connect','startup_unverified','not_started'],['entry','entry_unverified','not_started'],
  ['setup','provider_setup_unverified','not_started'],['consent','consent_unverified','unverified']
 ]){
  let socket,watchdog;const closed=[],clocks=[]
  const captureSocket=value=>{socket=value}
  class BrowserSocket{
   constructor(){captureSocket(this);this.readyState=0;this.bufferedAmount=0;this.sent=[]}
   send(raw){this.sent.push(JSON.parse(raw))}
   close(){this.readyState=3;this.onclose?.()}
   receive(value){this.onmessage({data:JSON.stringify(value)})}
  }
  const selection={accountId:owner,runId:null,day:1,body:{courseSessionId:'clarity_day_1',personaId:'mira',consent:true,voiceConsent:true,trainingUseConsent:true}}
  const relay=connectClarityBrowserRelay({selection,explicitPlay:true,isForeground:()=>true,
   onClock:x=>{clocks.push(x);return true},onProvider:()=>{},onClosed:x=>closed.push(x),
   origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket,
   schedule:fn=>{watchdog=fn;return 1},cancel:()=>{}})
  if(phase!=='connect'){socket.readyState=1;socket.onopen()}
  if(phase==='setup'||phase==='consent')socket.receive({type:'hh_clarity_selection',runId:id(10),protocolId:id(11),day:1})
  if(phase==='consent')socket.receive({type:'hh_clarity_ready',decision:'start'})
  watchdog()
  assert.equal(socket.readyState,3);assert.equal(closed.length,1)
  assert.equal(closed[0].reason,reason);assert.equal(closed[0].status,status)
  assert.equal(closed[0].binding,null);assert.equal(closed[0].elapsedMs,null)
  assert.equal(closed[0].committed,false);assert.equal(closed[0].terminalVerified,false)
  assert.equal(clocks.length,0);assert.equal(relay.snapshot().canSendAudio,false)
  assert.equal(relay.sendAudio({realtimeInput:{audio:{data:'AAAAAA==',mimeType:'audio/pcm;rate=16000'}}}),false)
 }
})


test('retired grant and clock stores cannot be activated by cumulative relay environment flags',async()=>{
 const {readFileSync}=await import('node:fs')
 const grant=readFileSync(new URL('../lib/app/clarity-course-access.js',import.meta.url),'utf8')
 const clock=readFileSync(new URL('../lib/app/clarity-course-clock-store.js',import.meta.url),'utf8')
 assert.match(grant,/const LEGACY_CLARITY_GRANT_ADAPTER_READY=false/)
 assert.match(grant,/const legacyGrantEnabled=\(\)=>LEGACY_CLARITY_GRANT_ADAPTER_READY&&clarityCourseEnabled\(\)/)
 assert.match(grant,/if\(!day\|\|!legacyGrantEnabled\(\)\)throw unavailable\(\)/)
 assert.equal((grant.match(/if\(!legacyGrantEnabled\(\)\)throw unavailable\(\)/g)||[]).length,2)
 assert.match(grant,/if\(!legacyGrantEnabled\(\)\)return \{enabled:false,usedDays:\[\],busyDays:\[\]\}/)
 assert.match(clock,/const LEGACY_CLARITY_CLOCK_ADAPTER_READY=false/)
 assert.match(clock,/clarityClockStorageEnabled=\(\)=>LEGACY_CLARITY_CLOCK_ADAPTER_READY&&process\.env\.HH_CLARITY_CUMULATIVE_CLOCK_ENABLED==='true'/)
 assert.equal((clock.match(/if\(!clarityClockStorageEnabled\(\)\)return null/g)||[]).length,2)
 assert.match(clock,/if\(!clarityClockStorageEnabled\(\)\)throw new AppError/)
})


test('returning client starts fresh Clarity with server-allocated protocol, without changing ordinary coaching',async()=>{
 const {createClarityRelayClient,projectClarityPanelClock}=await import('../lib/coaching/clarity-relay-client.mjs')
 const page=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const start=page.slice(page.indexOf('  function enterCoachingFromGreeting('),page.indexOf('  const motionPhase='))
 const allocate=start.match(/if\(!clarityCourseDay\(id\)&&saveToAccount&&greetingIdentity\.hasPreviousProtocol&&!protocolIdRef\.current\)\s+protocolIdRef\.current=crypto\.randomUUID\(\)/)?.[0]
 assert.ok(allocate)
 assert.equal((start.match(/protocolIdRef\.current=crypto\.randomUUID\(\)/g)||[]).length,1)
 const apply=new Function('id','clarityCourseDay','saveToAccount','greetingIdentity','protocolIdRef','crypto',allocate)
 const ref={current:null},localId=id(91),runId=id(92),protocolId=id(93),visitId=id(94)
 const day=topic=>/^clarity_day_[123]$/.test(topic)?Number(topic.slice(-1)):null
 apply('clarity_day_1',day,true,{hasPreviousProtocol:true},ref,{randomUUID:()=>localId})
 assert.equal(ref.current,null)
 const selection={accountId:owner,runId:null,protocolId:ref.current,day:1,personaId:'mira',minimumElapsedMs:0}
 const client=createClarityRelayClient({...selection,body})
 client.receive(JSON.stringify({type:'hh_clarity_selection',runId,day:1,protocolId}))
 client.receive(JSON.stringify({type:'hh_clarity_ready',decision:'start'}))
 client.consent({foreground:true,explicitPlay:true})
 const ack=client.receive(JSON.stringify({type:'hh_clarity_clock',day:1,elapsedMs:0,status:'active',visitId,coachId:'mira'}))
 assert.equal(projectClarityPanelClock({selection,owner,ack}).protocolId,protocolId)
 apply('introductory',day,true,{hasPreviousProtocol:true},ref,{randomUUID:()=>localId})
 assert.equal(ref.current,localId)
})

test('native rehearsal capability and all three modes retain a single authenticated WebSocket upgrade',async()=>{
 const source=readFileSync(new URL('../app/api/app/my-coach/live-relay/route.js',import.meta.url),'utf8')
 const run=new Function('Date','getDeadline','prepareClarityLiveUpgrade','prepareCoachNativeRehearsal','getAppConfig','experimental_upgradeWebSocket','AppError','NextResponse','PRIVATE_HEADERS','URL',
  source.slice(source.indexOf('export const maxDuration')).replaceAll('export ','')+'\nreturn GET')
 const now=2_000_000,headers={'Cache-Control':'private, no-store'}
 class SafeAppError extends Error{}
 for(const mode of ['clarity','anti-stress','acquaintance'])for(const upgrade of [false,true]){
  const calls=[]
  const GET=run({now:()=>now},()=>new Date(now+300000),async()=>assert.fail('wrong private entry'),
   async(_request,_config,options)=>{
    calls.push(['auth',options.program,options.segmentDeadlineMs,options.upgrade])
    return {auth:{apply:value=>value},capability:{available:true},attach:client=>calls.push(['attach',client])}
   },()=>({}),async attach=>{calls.push(['upgrade']);attach('socket');return 'upgraded'},SafeAppError,
   {json:(body,options)=>({body,...options})},headers,URL)
  const response=await GET({url:'https://example.test/api/app/my-coach/live-relay?mode='+mode+'-native',headers:{get:()=>upgrade?'websocket':null}})
  assert.deepEqual(calls,upgrade?[['auth',mode,now+270000,true],['upgrade'],['attach','socket']]:[['auth',mode,now+270000,false]])
  assert.deepEqual(response,upgrade?'upgraded':{body:{available:true},headers})
 }
})


test('owner greeting actions enter the actual native microphone panel before any dormant private or text route',async()=>{
 const source=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length))
 const createFixture=new Function('owner','pending','nativeMiniScenarioSupported','FRESH_EXPRESS_SCENARIO_RELEASE','fixturePersona','fixtureLocale',[
  "const calls=[],nativeOwner=owner,nativeOwnerPending=pending,nativeClarityEntry=owner,modularScenario=null,greetingStarted=true,entryPending=false,primaryDisabled=pending;",
  "const accountSaving=true,accountId='test-account',personaId=fixturePersona,lang=fixtureLocale,selectedTopic='clarity_day_1',launchIntent={kind:'session'},mainEntry={kind:'new'},clarityPreparationFailed=false;",
  "const chosen={current:false},switching={current:false},audioRun={current:0},detachAudio={current:()=>{}},player={current:null},topicDialog={current:null},relaxRequest={current:null},gate={busy:false,begin:()=>calls.push('login')};",
  "const starts=[],nativeStartRef={current:{start:trusted=>starts.push(trusted)}},flushSync=fn=>fn();const setAudioActive=()=>{},setPhase=()=>{},setPrimaryNotice=()=>{},setSheetOpen=()=>{},setRelaxBusy=()=>{},setNativeRequest=request=>calls.push(request),chooseSession=()=>calls.push('legacy-clarity');",
  "const enterOrNavigateAcquaintance=()=>calls.push('legacy-acquaintance'),onRelaxStart=async()=>{calls.push('legacy-mini');return true},showMiniUnavailable=()=>calls.push('unavailable');",
  "const ANTI_STRESS_MINI_SESSION_ID='anti_stress_mini',ANTI_STRESS_MINI_VERSION='fixture',ANTI_STRESS_MINI_SECONDS=180;",
  section('function openNativeVoice(','function chooseSession('),
  section('function choosePrimarySession(','function showTopics('),
  // Execute the real admission handlers, not the later JSX render declarations.
  section('async function openRelax(',' function authorizeDirectCoaching('),
  "return {calls,starts,primary:choosePrimarySession,mini:openRelax,meet:openAcquaintance}"
 ].join('\n'))
 const factory=(owner,pending,personaId='mira',locale='ru')=>createFixture(owner,pending,nativeMiniScenarioSupported,FRESH_EXPRESS_SCENARIO_RELEASE,personaId,locale)
 for(const [owner,pending] of [[true,false],[false,true],[false,false]]){
  const expected=owner?['clarity','anti-stress','acquaintance']:pending?[]:['legacy-clarity','legacy-mini','legacy-acquaintance']
  const primary=factory(owner,pending),mini=factory(owner,pending),meet=factory(owner,pending)
  primary.primary(true);await mini.mini(true);meet.meet(true)
  const calls=[...primary.calls,...mini.calls,...meet.calls].map(x=>typeof x==='string'?x:x.program)
  assert.deepEqual(calls,expected)
  for(const fixture of [primary,mini,meet])assert.deepEqual(fixture.starts,owner?[true]:[])
 }
 const restored=factory(true,false);restored.meet(false);assert.equal(restored.calls[0].program,'acquaintance');assert.deepEqual(restored.starts,[])
 // Voice-only admission is not permission to substitute another coach's Mini.
 for(const personaId of PUBLIC_COACH_PERSONA_IDS_FOR_NATIVE_TEST)for(const locale of ['ru','en']){
  const fixture=factory(true,false,personaId,locale)
  await fixture.mini(true)
  if(nativeMiniScenarioSupported(personaId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)){
   assert.deepEqual(fixture.calls,[{program:'anti-stress',topic:'anti_stress_mini',accountId:'test-account',personaId,locale,handoff:null}])
   assert.deepEqual(fixture.starts,[true])
  }else{
   assert.deepEqual(fixture.calls,['unavailable'],personaId+' '+locale)
   assert.deepEqual(fixture.starts,[])
  }
 }
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(panel,/setAgree\(|!agree/)
 assert.equal((panel.match(/type="checkbox"/g)||[]).length,1)
 assert.match(panel,/ongoing&&!choice&&sampleProtocol\?\.id&&active\.current\?\.draftRecorder&&<label[^>]+data-native-neutral-autosave>[\s\S]*?<input type="checkbox" checked=\{autoSaveProtocol\} onChange=\{toggleAutoSaveProtocol\} disabled=\{!active\.current\?\.entryReady\|\|!active\.current\?\.reviewedSave\}/)
 const optIn=panel.slice(panel.indexOf('function toggleAutoSaveProtocol('),panel.indexOf('r.autoSaveProtocol=e.target.checked===true'))
 assert.match(panel,/r\.entryReady=true;r\.autoSaveProtocol=Boolean\(r\.draftRecorder&&r\.reviewedSave\)/)
 assert.match(panel,/nativeAutoSaveVerifiedProtocol\(r\.captureSpec,snapshot,r\.reviewedSave,true,r\.draftRecorder\?\.state\(\),r\.autoSaveApplied\)/)
 assert.match(panel,/data-native-protocol-storage-notice/)
 assert.match(optIn,/!e\.nativeEvent\.isTrusted/)
 assert.match(optIn,/!r\.entryReady/)
 assert.match(optIn,/!r\.draftRecorder/,'automatic saving requires the same active raw writer')
 assert.match(panel,/r\.autoSaveProtocol=false;r\.presentation\.autoSaveProtocol=false/)
 assert.match(panel,/trusted!==true/)
 assert.match(panel,/data-native-session-progress/)
 assert.match(panel,/SessionProgressRail className=\{dialogue.sessionProgressSegments\}/)
 assert.match(panel,/const displayElapsed=selecting\?navigationElapsed:elapsed/)
 assert.match(panel,/coachMinuteRuler\(displayElapsed,seconds\)/)
 assert.ok(panel.indexOf('data-coach-progress-ruler')<panel.indexOf('data-coach-minute-ruler'))
 assert.ok(panel.indexOf('data-coach-minute-ruler')<panel.indexOf('<ChevronDown className={dialogue.sessionProgressChevron}'))
 assert.ok(panel.indexOf('data-native-session-progress')<panel.indexOf('data-coach-live-transcript'))
 assert.match(panel,/voiceConsent:true/)
 assert.match(source,/selectedNative&&<div ref=\{nativePanel\} data-coach-native-entry-panel>/)
 assert.match(source,/data-coach-greeting-relax[\s\S]*?aria-describedby=\{nativeOwner\?'hh-greeting-native-voice':undefined\}/)
 assert.doesNotMatch(source,/<AntiStressMiniPreview\b/)
 const engines=readFileSync(new URL('../app/api/app/my-coach/engines/route.js',import.meta.url),'utf8')
 assert.match(engines,/native_free_owner:practitionerEmailAllowed\(actor\)/)
 assert.match(engines,/gemini_live_free:false/)
})


test('registered native relay retains account binding, consent, allowance and real provider admission',async()=>{
 const source=readFileSync(new URL('../lib/app/anti-stress-native-upgrade.js',import.meta.url),'utf8')
 assert.doesNotMatch(source,/nativeGoogleOAuthReader|googleFreeProjectReaderForRequest|validGoogleProjectIdentity|authorizedCoachNativeFreeProject/)
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(panel,/google-free-proof|google_read_authorization_required|project_reader_unavailable/)
 assert.match(panel,/getUserMedia/)
 const admission=readFileSync(new URL('../lib/app/native-coach-admission.js',import.meta.url),'utf8')
 const load=new Function('process','requireSameOrigin','createRequestAuth','verifiedCoachingQuotaOwner','registeredCoachAccount','acquaintanceCountry','sharedFreeCoachingAllowanceEnabled','createAcquaintanceFreeAllowance','consumeRate','consumeRateBatch','AppError','GEMINI_FREE_LIVE_MODEL','nativeFreeProjectUnavailableReason','authorizeNativeOwnerDirectFreeProject','geminiLiveTokenQuota','openGeminiLiveUpstream','attachAntiStressNative','CLARITY_NATIVE_SEGMENT_SECONDS','readClarityNativeProgress','randomUUID',(admission+'\n'+source).replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')+'\nreturn prepareCoachNativeRehearsal')
 class ErrorStub extends Error{}
 const env={HH_GEMINI_FREE_API_KEY:'fixture-only'},config={},programs=['anti-stress','clarity','acquaintance'],model='gemini-3.1-flash-live-preview'
 for(const program of programs){
  for(const role of ['owner','member','anonymous']){
   let admitted=0,reserved=0,provider=0,attached=null
   const actor={id:role,isAnonymous:role==='anonymous',claims:{sub:role,role:'authenticated',session_id:'fixture-session'}}
   const prepare=load({env},()=>{},()=>({verified:async()=>actor}),()=>role==='owner',registeredCoachAccount,()=> 'CA',()=>true,
    (_config,actual,options)=>{assert.equal(actual,actor);assert.deepEqual(options,{nativeClarity:program==='clarity',nativeProgram:program});return {reserveConnection:()=>{reserved++},settleConnection:()=>{}}},
    async()=>{},async()=>{},ErrorStub,model,()=>null,
    input=>{assert.deepEqual({owner:input.owner,program:input.program,country:input.country,env:input.env},{owner:actor.id,program,country:'CA',env});admitted++;return {model,apiKey:'fixture-only'}},
    ()=>({attempts:[],successful:[]}),()=>{provider++},(_client,options)=>{attached=options},600,async()=>({activeSessionId:'clarity_day_1'}),()=> 'fixture-uuid')
   const request={headers:{get:key=>key==='upgrade'?'websocket':null}}
   const readiness=await prepare(request,config,{program})
   assert.equal(readiness.capability.available,role!=='anonymous')
   assert.equal(admitted,0);assert.equal(reserved,0);assert.equal(provider,0)
   if(role==='anonymous'){await assert.rejects(prepare(request,config,{program,upgrade:true,segmentDeadlineMs:Date.now()+60000}),/ANTI_STRESS_NATIVE_UNAVAILABLE/);continue}
   assert.equal(readiness.capability.reason,'configured_pending_provider')
   const prepared=await prepare(request,config,{program,upgrade:true,segmentDeadlineMs:Date.now()+60000})
   prepared.attach('socket');assert.ok(attached)
   assert.equal(admitted,0);assert.equal(reserved,0);assert.equal(provider,0)
   await attached.attempt();await attached.delivered()
   assert.equal(reserved,0);assert.equal(provider,0)
   assert.equal((await attached.verifyProject({signal:new AbortController().signal})).apiKey,'fixture-only')
   assert.equal(admitted,1);assert.equal(provider,0)
  }
 }
})

test('one trusted tap unlocks audio but denied native readiness never requests microphone',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=panel.slice(panel.indexOf('async function start(trusted'),panel.indexOf('activateCoachIos27LiveDuplex(navigator)',panel.indexOf('async function start(trusted')))
 const unlock=start.indexOf('r.context.resume()'),admission=start.indexOf('const verified=await readiness'),denial=start.indexOf("if(verified?.available!==true"),mic=start.indexOf('await navigator.mediaDevices.getUserMedia')
 assert.ok(unlock>=0&&admission>unlock&&denial>admission&&mic>denial)
 assert.ok(start.includes('if(!current())return'))
})

test('native voice rail is visible independent of the collapsible protocol body',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(panel,/<section className=\{styles\.nativeSessionProgress\} data-native-session-progress/)
 assert.match(panel,/aria-expanded=\{protocolOpen\} aria-controls="native-live-protocol"/)
 assert.match(panel,/onClick=\{\(\)=>setProtocolOpen\(v=>!v\)\}/)
 assert.match(panel,/id="native-live-protocol" className=\{styles\.nativeProgressDetails\} hidden=\{!protocolOpen\}/)
 assert.ok(panel.indexOf('data-coach-minute-ruler')<panel.indexOf('hidden={!protocolOpen}'))
 assert.ok(panel.indexOf('hidden={!protocolOpen}')<panel.indexOf('data-coach-live-transcript'))
 assert.match(css,/\.nativeSessionProgress\{display:block/)
 assert.match(css,/\.nativeProgressDetails\[hidden\]\{display:none\}/)
 assert.match(css,/\.nativeProgressDetails:not\(\[hidden\]\)\{display:grid/)
})
