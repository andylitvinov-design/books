import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {sendCoachCourseStep,readCoachCourseAnswer,clearCoachCourseAnswers,createCoachDraftQueue,recoverCoachDraftOutbox,coachDraftOutboxIdentity,discardCoachDraftOutbox} from '../lib/personal-coaching/protocol-draft-queue.mjs'
import {coachTranscriptQualityFields,coachTranscriptQualityExtends,pendingCoachSpeechReviewRows} from '../lib/personal-coaching/protocol-quality.mjs'
import {coachProviderHistory} from '../lib/coaching/coach-audible-history.mjs'
import {coachDraftAcknowledgmentFromPage} from '../lib/personal-coaching/protocol-draft-ack.mjs'
import {createEncryptedCoachOutbox} from '../lib/personal-coaching/encrypted-coach-outbox.mjs'
import {deriveCoachDraftReview,processCoachDraftReview,currentCoachDraftReview,normalizeMyCoachDraft,coachConversationReviewMatches,carryAcknowledgedCoachReview,draftTranscriptPrefix} from '../lib/personal-coaching/protocol-draft.mjs'
import {normalizeMyCoachProtocol} from '../lib/personal-coaching/session-protocol.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachCourseProtocolSchema,coachCourseProtocolRows,normalizeCoachCourseFieldReview,coachExpandedGateReadbackMatches} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointQuestionMatches,checkpointClarification,checkpointConfirmation,checkpointConfirmedTranscriptQuestion} from '../lib/coaching/coach-course-question-binding.mjs'
import {THEMATIC_EXPANDED_VERSION,THEMATIC_EXPANDED_REVIEW_VERSION,THEMATIC_TRANSCRIPT_REVIEW_VERSION} from '../lib/coaching/session-blueprint.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'

const owner='synthetic-owner',id='11111111-1111-4111-8111-111111111111'
const snapshot=(count,protocolId=id)=>({courseSessionId:'introductory',protocol:{id:protocolId,personaId:'mira',locale:'en',completedAt:'2026-12-09T00:00:00.000Z',turns:Array.from({length:count},(_,index)=>({role:'user',content:'Synthetic answer '+index}))}})
function fixtureOutbox(){
 const rows=new Map();let sequence=0
 return {rows,
  async stage(account,identity,revision,value){
   const recordKey=JSON.stringify([account,identity,revision]),prior=rows.get(recordKey)
   if(prior){if(JSON.stringify(prior.value)!==JSON.stringify(value))throw Object.assign(Error('conflict'),{code:'COACH_OUTBOX_CONFLICT'});return prior}
   const op={recordKey,identity,revision,operationId:String(++sequence),value:structuredClone(value)};rows.set(recordKey,op);return op
  },
  async list(account){return [...rows.values()].filter(op=>JSON.parse(op.recordKey)[0]===account)},
  async remove(account,op){assert.equal(JSON.parse(op.recordKey)[0],account);rows.delete(op.recordKey)},
 }
}
const microtasks=async()=>{for(let i=0;i<16;i++)await Promise.resolve()}
const noRetry={schedule:()=>1,unschedule:()=>{}}
function retryClock(){
 let now=0,sequence=0
 const tasks=new Map()
 return {now:()=>now,schedule(fn,delay){const token=++sequence;tasks.set(token,{fn,at:now+delay});return token},unschedule(token){tasks.delete(token)},
  delays:()=>[...tasks.values()].map(task=>task.at-now).sort((a,b)=>a-b),
  async advance(ms){
   const end=now+ms
   for(;;){
    const next=[...tasks].filter(([,task])=>task.at<=end).sort((a,b)=>a[1].at-b[1].at)[0]
    if(!next)break
    tasks.delete(next[0]);now=next[1].at;next[1].fn();await new Promise(setImmediate)
   }
   now=end
  },
 }
}
test('rate-limited drafts stage new words immediately and retry in order after the full server window',async()=>{
 const clock=retryClock(),outbox=fixtureOutbox(),sent=[]
 const queue=createCoachDraftQueue(async(revision,value)=>{
  sent.push([clock.now(),revision,value.protocol.turns.length])
  if(clock.now()<60000)throw Object.assign(Error('RATE_LIMITED'),{status:429,code:'RATE_LIMITED'})
  return {saved:true,id:value.protocol.id,revision}
 },()=>{},0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 assert.deepEqual(clock.delays(),[60000]);assert.equal(queue.revision(),0)
 await clock.advance(30000)
 const next=snapshot(2);queue.offer(next);next.protocol.turns[1].content='changed after offer'
 await queue.settleLocal();assert.equal(await queue.flush(),null)
 assert.deepEqual((await outbox.list(owner)).map(op=>[op.revision,op.value.protocol.turns.length]),[[1,1],[2,2]])
 assert.equal((await outbox.list(owner))[1].value.protocol.turns[1].content,'Synthetic answer 1')
 assert.deepEqual(sent,[[0,1,1]]);assert.deepEqual(clock.delays(),[30000])
 await clock.advance(29999);assert.equal(await queue.flush(),null);assert.equal(sent.length,1)
 await clock.advance(1)
 assert.deepEqual(sent,[[0,1,1],[60000,1,1],[60000,2,2]])
 assert.equal(queue.revision(),2);assert.equal(queue.pending(),0);assert.equal(outbox.rows.size,0)
 assert.deepEqual(clock.delays(),[]);queue.stop()
})
test('permanent rate limits exhaust only the bounded automatic budget and new offers cannot reset a cooldown',async()=>{
 const clock=retryClock(),outbox=fixtureOutbox(),sent=[],states=[],acked=[]
 let limited=true
 const queue=createCoachDraftQueue(async(revision,value)=>{
  sent.push(clock.now())
  if(limited)throw Object.assign(Error('RATE_LIMITED'),{status:429})
  acked.push(revision);return {saved:true,id:value.protocol.id,revision}
 },state=>states.push(state),0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 for(let attempt=0;attempt<3;attempt++){
  await clock.advance(30000);queue.offer(snapshot(attempt+2));await queue.settleLocal()
  assert.equal(await queue.flush(),null);assert.deepEqual(clock.delays(),[30000])
  await clock.advance(30000)
 }
 assert.deepEqual(sent,[0,60000,120000,180000])
 queue.offer(snapshot(5));await queue.settleLocal();assert.equal(await queue.flush(),null)
 assert.deepEqual(clock.delays(),[60000])
 await clock.advance(60000)
 assert.deepEqual(sent,[0,60000,120000,180000]);assert.deepEqual(clock.delays(),[])
 assert.equal(queue.revision(),0);assert.equal(queue.pending(),5);assert.equal(outbox.rows.size,5)
 assert.equal(states.at(-1),'error','the manual retry must be available after the final cooldown')
 limited=false;assert.equal(await queue.flush(),5);assert.deepEqual(acked,[1,2,3,4,5])
 assert.equal(outbox.rows.size,0);assert.equal(states.at(-1),'saved')
 queue.stop()
})
test('stopping during a rate cooldown cancels its delayed send while preserving encrypted words',async()=>{
 const clock=retryClock(),outbox=fixtureOutbox();let sends=0
 const queue=createCoachDraftQueue(async()=>{sends++;throw Object.assign(Error('RATE_LIMITED'),{status:429})},()=>{},0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 assert.deepEqual(clock.delays(),[60000]);queue.stop();assert.deepEqual(clock.delays(),[])
 await clock.advance(60000);assert.equal(sends,1);assert.equal(outbox.rows.size,1)
 assert.equal(queue.offer(snapshot(2)),false);assert.equal(await queue.flush(),null)
})
test('new words during an in-flight rate retry cannot renew the automatic retry budget',async()=>{
 const clock=retryClock(),outbox=fixtureOutbox(),sent=[];let rejectRequest
 const queue=createCoachDraftQueue(async()=>{
  sent.push(clock.now());await new Promise((_,reject)=>{rejectRequest=reject})
 },()=>{},0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));await microtasks()
 for(let attempt=0;attempt<4;attempt++){
  queue.offer(snapshot(attempt+2));await queue.settleLocal()
  const waiting=queue.flush()
  rejectRequest(Object.assign(Error('RATE_LIMITED'),{status:429}))
  assert.equal(await waiting,null);assert.deepEqual(clock.delays(),[60000])
  await clock.advance(60000)
 }
 assert.deepEqual(sent,[0,60000,120000,180000]);assert.deepEqual(clock.delays(),[])
 assert.equal(queue.revision(),0);assert.equal(outbox.rows.size,5);queue.stop()
})
test('an access failure, conflict or tombstone after rate cooldown cannot become an automatic save',async()=>{
 for(const [status,code] of [[401,'AUTH_REQUIRED'],[403,'ACCESS_DENIED'],[409,'MY_COACH_DRAFT_CONFLICT'],[410,'JOURNAL_ENTRY_DELETED']]){
  const clock=retryClock(),outbox=fixtureOutbox();let sends=0
  const queue=createCoachDraftQueue(async()=>{
   if(++sends===1)throw Object.assign(Error('RATE_LIMITED'),{status:429})
   throw Object.assign(Error(code),{status,code})
  },()=>{},0,{ownerId:owner,outbox,...clock})
  queue.offer(snapshot(1));assert.equal(await queue.flush(),null);await clock.advance(60000)
  assert.equal(sends,2);assert.equal(queue.revision(),0);assert.deepEqual(clock.delays(),[])
  assert.equal(outbox.rows.size,status===410?0:1);assert.equal(queue.isStopped(),status!==409)
  await clock.advance(60000);assert.equal(sends,2);queue.stop()
 }
})
test('ordinary transient failures retain their existing short bounded retry delays',async()=>{
 const clock=retryClock(),outbox=fixtureOutbox(),sent=[]
 const queue=createCoachDraftQueue(async()=>{sent.push(clock.now());throw Object.assign(Error('SERVICE_UNAVAILABLE'),{status:503})},()=>{},0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 for(const delay of [1500,5000,15000]){assert.deepEqual(clock.delays(),[delay]);await clock.advance(delay)}
 assert.deepEqual(sent,[0,1500,6500,21500]);assert.deepEqual(clock.delays(),[])
 assert.equal(queue.revision(),0);assert.equal(outbox.rows.size,1);queue.stop()
})
test('new finalized words stage independently of a stalled network, survive replacement queue and replay in exact order',async()=>{
 const outbox=fixtureOutbox(),sent=[],states=[];let rejectFirst
 const queue=createCoachDraftQueue(async(revision,value)=>{sent.push([revision,value.protocol.turns.length]);await new Promise((_,reject)=>{rejectFirst=reject})},state=>states.push(state),0,{ownerId:owner,outbox,...noRetry})
 const first=snapshot(1);queue.offer(first);first.protocol.turns[0].content='changed after offer'
 await microtasks()
 queue.offer(snapshot(2));queue.offer(snapshot(3));await queue.settleLocal()
 assert.deepEqual((await outbox.list(owner)).map(op=>[op.revision,op.value.protocol.turns.length]),[[1,1],[2,2],[3,3]])
 assert.equal((await outbox.list(owner))[0].value.protocol.turns[0].content,'Synthetic answer 0')
 assert.deepEqual(sent,[[1,1]])
 rejectFirst(Error('offline'));assert.equal(await queue.flush(),null);queue.stop()
 assert.equal(outbox.rows.size,3)
 assert.deepEqual(await recoverCoachDraftOutbox({ownerId:'other-owner',outbox,send:()=>assert.fail('cross-owner send')}),{recovered:0,blocked:[]})
 const replay=[]
 const result=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async(revision,value)=>{replay.push([revision,value.protocol.turns.length]);return {saved:true,id,revision}}})
 assert.deepEqual(result,{recovered:3,blocked:[]});assert.deepEqual(replay,[[1,1],[2,2],[3,3]])
 assert.equal(outbox.rows.size,0);assert.ok(states.includes('error'))
})
test('bounded request abort releases a hung save for an identical retry without retiring unacknowledged data',async()=>{
 const outbox=fixtureOutbox(),revisions=[];let observedSignal
 const queue=createCoachDraftQueue(async(revision,value,{signal})=>{
  revisions.push(revision);observedSignal=signal
  if(revisions.length===1)return new Promise(()=>{})
  return {saved:true,id:value.protocol.id,revision}
 },()=>{},0,{ownerId:owner,outbox,timeoutMs:5,...noRetry})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 assert.equal(observedSignal.aborted,true);assert.equal(outbox.rows.size,1)
 assert.equal(await queue.flush(),1);assert.deepEqual(revisions,[1,1]);assert.equal(outbox.rows.size,0);queue.stop()
})
test('storage refusal still permits server ACK, but a conflicting local operation cannot be overwritten remotely',async()=>{
 const offlineStorage={stage:async()=>{throw Object.assign(Error('no local storage'),{code:'COACH_OUTBOX_STORAGE'})},remove:async()=>{}}
 const queue=createCoachDraftQueue(async(revision,value)=>({saved:true,id:value.protocol.id,revision}),()=>{},0,{ownerId:owner,outbox:offlineStorage,...noRetry})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),1);queue.stop()
 const outbox=fixtureOutbox(),old=snapshot(1);await outbox.stage(owner,coachDraftOutboxIdentity(old),1,old)
 const conflict=createCoachDraftQueue(()=>assert.fail('conflicting operation must not be sent'),()=>{},0,{ownerId:owner,outbox,...noRetry})
 conflict.offer(snapshot(2));assert.equal(await conflict.flush(),null);assert.equal(outbox.rows.size,1);conflict.stop()
})
test('a hung IndexedDB open cannot strand the server save and a late database handle is closed',async()=>{
 const original=globalThis.indexedDB,opens=[];let closed=0,sent=0
 globalThis.indexedDB={open:()=>{const request={};opens.push(request);return request}}
 try{
  const outbox=createEncryptedCoachOutbox({namespace:'stalled-open-test',storageTimeoutMs:5})
  const queue=createCoachDraftQueue(async(revision,value)=>{sent++;return {saved:true,id:value.protocol.id,revision}},()=>{},0,{ownerId:owner,outbox,...noRetry})
  queue.offer(snapshot(1));assert.equal(await queue.flush(),1)
  assert.equal(sent,1);assert.ok(opens.length>0)
  for(const request of opens){request.result={close:()=>closed++,transaction:()=>assert.fail('a late database open cannot create a transaction')};request.onsuccess()}
  assert.equal(closed,opens.length);assert.deepEqual(await queue.settleLocal(),[]);queue.stop()
 }finally{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original}
})
test('a stalled IndexedDB transaction aborts and permits an exact server acknowledgment',async()=>{
 const original=globalThis.indexedDB;let aborted=0,closed=0,sent=0
 const database={close:()=>closed++,transaction:()=>({objectStore:()=>({get:()=>({})}),abort:()=>aborted++})}
 globalThis.indexedDB={open:()=>{const request={result:database};queueMicrotask(()=>request.onsuccess());return request}}
 try{
  const outbox=createEncryptedCoachOutbox({namespace:'stalled-transaction-test',storageTimeoutMs:5})
  const queue=createCoachDraftQueue(async(revision,value)=>{sent++;return {saved:true,id:value.protocol.id,revision}},()=>{},0,{ownerId:owner,outbox,...noRetry})
  queue.offer(snapshot(1));assert.equal(await queue.flush(),1);assert.equal(sent,1)
  assert.ok(aborted>0);assert.ok(closed>0);queue.stop()
 }finally{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original}
})
test('wrong ACK and normal conflicts retain copies; a verified discard retires every queued revision once',async()=>{
 const outbox=fixtureOutbox(),value=snapshot(1),identity=coachDraftOutboxIdentity(value)
 await outbox.stage(owner,identity,1,value);await outbox.stage(owner,identity,2,snapshot(2))
 let calls=0
 const wrong=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async()=>{calls++;return {saved:true,id:'wrong',revision:1}}})
 assert.equal(wrong.blocked.length,1);assert.equal(outbox.rows.size,2);assert.equal(calls,1)
 const conflict=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async()=>{throw Object.assign(Error('conflict'),{status:409,code:'MY_COACH_DRAFT_CONFLICT'})}})
 assert.equal(conflict.blocked.length,1);assert.equal(outbox.rows.size,2)
 calls=0
 const discarded=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async()=>{calls++;throw Object.assign(Error('discarded'),{status:410,code:'MY_COACH_DRAFT_DISCARDED'})}})
 assert.deepEqual(discarded,{recovered:0,blocked:[]});assert.equal(calls,1);assert.equal(outbox.rows.size,0)
})
test('one conflicting attempt does not prevent a different account-bound attempt from replaying',async()=>{
 const outbox=fixtureOutbox(),first=snapshot(1),second=snapshot(1,'22222222-2222-4222-8222-222222222222')
 for(const value of [first,second])await outbox.stage(owner,coachDraftOutboxIdentity(value),1,value)
 const result=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async(revision,value)=>{
  if(value.protocol.id===id)throw Error('conflict')
  return {saved:true,id:value.protocol.id,revision}
 }})
 assert.equal(result.recovered,1);assert.equal(result.blocked.length,1);assert.equal(outbox.rows.size,1)
})
test('an offer during durable saved notification is part of the same flush receipt',async()=>{
 const outbox=fixtureOutbox(),sent=[];let queue
 queue=createCoachDraftQueue(async(revision,value)=>{sent.push(revision);return {saved:true,id:value.protocol.id,revision}},(state,revision)=>{
  if(state==='saved'&&revision===1)queue.offer(snapshot(2))
 },0,{ownerId:owner,outbox,...noRetry})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),2);assert.deepEqual(sent,[1,2]);queue.stop()
})
test('explicit discard intent survives a failed delete and prevents canceled text replay after reload',async()=>{
 const outbox=fixtureOutbox(),discardOutbox=fixtureOutbox(),value=snapshot(1),identity=coachDraftOutboxIdentity(value)
 await outbox.stage(owner,identity,1,value)
 await assert.rejects(discardCoachDraftOutbox({ownerId:owner,id,outbox,discardOutbox,sendDiscard:async()=>{
  assert.equal(discardOutbox.rows.size,1,'intent is durable before the network request')
  throw Error('offline')
 }}),/offline/u)
 assert.equal(outbox.rows.size,1);assert.equal(discardOutbox.rows.size,1)
 const failed=await recoverCoachDraftOutbox({ownerId:owner,outbox,discardOutbox,
  send:()=>assert.fail('canceled text must not be replayed'),sendDiscard:async()=>{throw Error('offline')}})
 assert.deepEqual(failed,{recovered:0,blocked:['discard:'+id]})
 assert.equal(outbox.rows.size,1);assert.equal(discardOutbox.rows.size,1)
 const wrong=await recoverCoachDraftOutbox({ownerId:owner,outbox,discardOutbox,
  send:()=>assert.fail('canceled text must not be replayed'),sendDiscard:async()=>({deleted:true,id:'different'})})
 assert.equal(wrong.blocked.length,1);assert.equal(discardOutbox.rows.size,1)
 const deleted=await recoverCoachDraftOutbox({ownerId:owner,outbox,discardOutbox,
  send:()=>assert.fail('canceled text must not be replayed'),sendDiscard:async()=>({deleted:true,id})})
 assert.deepEqual(deleted,{recovered:0,blocked:[]});assert.equal(outbox.rows.size,0);assert.equal(discardOutbox.rows.size,0)
})
test('discard acknowledgment waits for old staging before removing pending operations',async()=>{
 const outbox=fixtureOutbox(),discardOutbox=fixtureOutbox(),value=snapshot(1)
 const result=await discardCoachDraftOutbox({ownerId:owner,id,outbox,discardOutbox,sendDiscard:async()=>({deleted:true,id}),
  settleLocal:async()=>{await outbox.stage(owner,coachDraftOutboxIdentity(value),1,value)}})
 assert.equal(result.deleted,true);assert.equal(outbox.rows.size,0);assert.equal(discardOutbox.rows.size,0)
})
test('storage refusal to stage cancellation still permits an exact server discard',async()=>{
 const outbox=fixtureOutbox(),value=snapshot(1)
 await outbox.stage(owner,coachDraftOutboxIdentity(value),1,value)
 const discardOutbox={stage:async()=>{throw Object.assign(Error('quota'),{code:'COACH_OUTBOX_STORAGE'})}}
 const result=await discardCoachDraftOutbox({ownerId:owner,id,outbox,discardOutbox,sendDiscard:async()=>({deleted:true,id})})
 assert.equal(result.deleted,true);assert.equal(outbox.rows.size,0)
})
test('an earlier ciphertext survives failed cleanup and retires from an authenticated later prefix',async()=>{
 const outbox=fixtureOutbox(),realRemove=outbox.remove;let server=null,refuseRemoval=true
 outbox.remove=async(...args)=>{if(refuseRemoval&&args[1].revision===1)throw Error('storage unavailable');return realRemove(...args)}
 const queue=createCoachDraftQueue(async(revision,value)=>{server={...value,id:value.protocol.id,revision};return {saved:true,id:value.protocol.id,revision}},()=>{},0,{ownerId:owner,outbox,...noRetry})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),1)
 queue.offer(snapshot(2));assert.equal(await queue.flush(),2);queue.stop()
 assert.equal(outbox.rows.size,1);assert.equal(server.revision,2);refuseRemoval=false
 const result=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async(revision,value)=>{
  const receipt=coachDraftAcknowledgmentFromPage(revision,value,{kind:'draft',draft:server})
  assert.ok(receipt);return receipt
 }})
 assert.deepEqual(result,{recovered:1,blocked:[]});assert.equal(outbox.rows.size,0)
})
test('prefix receipts preserve owner-requested identity, words, uncertainty and corrections across draft and archive',()=>{
 const value=snapshot(1),protocol=value.protocol
 protocol.courseSessionId=value.courseSessionId
 protocol.methodId='grow';protocol.startedAt='2026-12-09T00:00:00.000Z';protocol.turnLayout='chronological'
 protocol.turns[0].recognitionUncertain=true
 const later={...structuredClone(value),id,revision:3}
 later.protocol.turns.push({role:'assistant',content:'Saved continuation'})
 assert.deepEqual(coachDraftAcknowledgmentFromPage(2,value,{kind:'draft',draft:later}),{saved:true,id,revision:2})
 assert.deepEqual(coachDraftAcknowledgmentFromPage(2,value,{kind:'saved',protocol:later.protocol}),{saved:true,id,revision:2})
 for(const field of ['id','personaId','methodId','locale','courseSessionId','courseScenarioVersion','dialogueRelease','templateVersion','startedAt','turnLayout']){
  const changed=structuredClone(later);changed.protocol[field]='wrong'
  assert.equal(coachDraftAcknowledgmentFromPage(2,value,{kind:'draft',draft:changed}),null,field)
 }
 const lost=structuredClone(later);delete lost.protocol.turns[0].recognitionUncertain
 assert.equal(coachDraftAcknowledgmentFromPage(2,value,{kind:'draft',draft:lost}),null)
 const changedWords=structuredClone(later);changedWords.protocol.turns[0].content='different'
 assert.equal(coachDraftAcknowledgmentFromPage(2,value,{kind:'draft',draft:changedWords}),null)
 assert.equal(coachDraftAcknowledgmentFromPage(4,value,{kind:'draft',draft:later}),null)
 assert.equal(coachDraftAcknowledgmentFromPage(2,value,{error:'MY_COACH_PROTOCOL_NOT_FOUND'}),null)
})
test('authorization loss and tombstones stop automatic retries; ordinary conflicts remain encrypted',async()=>{
 for(const error of [Object.assign(Error('denied'),{status:403}),Object.assign(Error('removed'),{status:410,code:'JOURNAL_ENTRY_DELETED'}),Object.assign(Error('conflict'),{status:409,code:'MY_COACH_DRAFT_CONFLICT'})]){
  const outbox=fixtureOutbox();let scheduled=0,sends=0
  const queue=createCoachDraftQueue(async()=>{sends++;throw error},()=>{},0,{ownerId:owner,outbox,schedule:()=>{scheduled++;return 1},unschedule:()=>{}})
  queue.offer(snapshot(1));assert.equal(await queue.flush(),null);assert.equal(scheduled,0)
  assert.equal(outbox.rows.size,error.status===410?0:1)
  if(error.status!==409){assert.equal(queue.offer(snapshot(2)),false);assert.equal(await queue.flush(),null);assert.equal(sends,1)}
  queue.stop()
 }
})
test('stopping an in-flight queue aborts its request and retains its encrypted operation',async()=>{
 const outbox=fixtureOutbox();let signal
 const queue=createCoachDraftQueue(async(_revision,_value,options)=>{signal=options.signal;return new Promise(()=>{})},()=>{},0,{ownerId:owner,outbox,...noRetry})
 queue.offer(snapshot(1));await microtasks();assert.equal(signal.aborted,false)
 queue.stop();assert.equal(await queue.flush(),null);await microtasks()
 assert.equal(signal.aborted,true);assert.equal(outbox.rows.size,1)
})
test('uncertain originals survive as restricted draft text and rebuild their review after reload',()=>{
 const turn={role:'user',content:'Synthetic uncertain words',recognitionUncertain:true,unanswered:true}
 assert.deepEqual(coachTranscriptQualityFields(turn),{recognitionUncertain:true})
 assert.equal(coachTranscriptQualityExtends(turn,{...turn,recognitionUncertain:undefined}),false)
 const protocol={id,locale:'en',turns:[turn,{role:'assistant',content:'Synthetic reply'}]}
 assert.deepEqual(coachProviderHistory(protocol.turns),[protocol.turns[1]])
 assert.deepEqual(pendingCoachSpeechReviewRows(protocol),[{raw:turn.content,afterTurnCount:1,locale:'en'}])
 const annotation={id:'33333333-3333-4333-8333-333333333333',sessionId:id,afterTurnCount:1,raw:turn.content,text:'Client correction',source:'client_confirmed',locale:'en',confirmedAt:'2026-12-09T00:00:00.000Z'}
 assert.deepEqual(pendingCoachSpeechReviewRows({...protocol,speechAmendments:[annotation]}),[])
 assert.equal(protocol.turns[0].recognitionUncertain,true,'annotation never changes original evidence')
})
test('actual ordinary parent callback captures raw review candidates and lifecycle finals before any next dialogue action',()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const start=source.indexOf('onInputFinal={(text,details)=>{')+'onInputFinal={'.length
 const end=source.indexOf('\n            onOutputInterim',start)
 assert.ok(start>20&&end>start)
 const callback=source.slice(start,end).trim().slice(0,-1)
 const captured=[],reviews=[]
 const context={tarotLivePromptRef:{current:{scope:'prior-voice-attempt'}},acquaintanceEntry:null,appendLiveTranscript:(...args)=>{captured.push(args);return true},coachExplicitNameCorrection:()=>'',coachOpeningFirstNameCandidate:()=>'',
  turnsRef:{current:[]},traversalStart:0,conversationLang:'en',personaId:'mira',localOpeningScope:{},handlePrivateLiveRecall:()=>false,
  shouldReviewSpeech:()=>true,activeSpeechReviewConsent:true,coachingBrainSafety:()=>false,coachingBrainBoundary:()=>false,
  speechReviewSerial:{current:0},protocolIdRef:{current:id},crypto:{randomUUID:()=>id},speechDictionaryRef:{current:null},speechAmendmentsRef:{current:[]},
  archivedSpeechSuggestion:()=>'',protocolOwnerRef:{current:owner},speechReviewProvider:'groq',setSpeechReviews:fn=>reviews.push(...fn([])),setSpeechPreview:()=>{}}
 vm.runInNewContext('globalThis.input='+callback,context)
 assert.deepEqual(JSON.parse(JSON.stringify(context.input('Synthetic final',{source:'speech',reviewAvailable:true}))),{transcriptReview:1})
 assert.deepEqual(JSON.parse(JSON.stringify(captured)),[['user','Synthetic final',{recognitionUncertain:true}]])
 assert.equal(reviews[0].raw,'Synthetic final')
 assert.equal(context.tarotLivePromptRef.current,null,'a new voice answer invalidates the previous card question')
 captured.length=0
 context.tarotLivePromptRef.current={scope:'previous-card-question'}
 context.coachExplicitNameCorrection=()=>assert.fail('lifecycle drain must not advance dialogue')
 assert.equal(context.input('Final on departure',{boundaryOnly:true}),false)
 assert.deepEqual(captured,[['user','Final on departure']])
 assert.equal(context.tarotLivePromptRef.current,null,'lifecycle drainage cannot replay a card question')
})

function naturalConfirmedDraft(locale='en',{clarification=false,template}={}){
 const history={en:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],ru:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],es:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí']}[locale]
 const courseSessionId='business_strategy',courseScenarioVersion=THEMATIC_EXPANDED_VERSION,personaId='mira'
 const field=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:courseScenarioVersion,template}).checkpoints.find(row=>row.id==='strategy_tradeoffs')
 const quote={en:'We need to limit the cost of testing.',ru:'Нужно ограничить стоимость проверки.',es:'Necesitamos limitar el coste de la prueba.'}[locale]
 const prefix={en:'It sounds like this matters to you. ',ru:'Похоже, это для вас важно. ',es:'Parece que esto te importa. '}[locale]
 const canonical=clarification?checkpointClarification(field,locale):field.question
 const yes={en:'Yes',ru:'Да',es:'Sí'}[locale],questionIndex=history.length
 const opening=coachOpeningProgress({turns:history,locale,personaId})
 const turns=[...history.map(content=>({role:'user',content})),{role:'assistant',content:prefix+canonical},
  {role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(canonical,quote,locale)},
  {role:'user',content:yes},{role:'assistant',content:{en:'Thank you.',ru:'Спасибо.',es:'Gracias.'}[locale]}]
 return {courseSessionId,field,quote,canonical,prefix,questionIndex,protocol:{id,personaId,locale,courseSessionId,courseScenarioVersion,
  startedAt:'2026-11-19T20:00:00.000Z',completedAt:'2026-11-19T20:20:00.000Z',durationSeconds:1200,
  goal:'',clientSummary:'',clientNextStep:'',turnLayout:'chronological',opening:coachOpeningProtocolSnapshot(opening),turns}}
}
for(const locale of ['en','ru','es'])for(const clarification of [false,true])test(locale+' confirmed natural '+(clarification?'clarification':'question')+' survives draft, normalized projection and exact readback',()=>{
 const f=naturalConfirmedDraft(locale,{clarification}),literal=structuredClone(f.protocol.turns)
 const draft=normalizeMyCoachDraft({courseSessionId:f.courseSessionId,protocol:f.protocol})
 const processed=processCoachDraftReview({...draft,id,revision:4}),review=processed.draftCourseReview
 assert.equal(review.version,THEMATIC_TRANSCRIPT_REVIEW_VERSION)
 assert.deepEqual(review.events,[{fieldId:f.field.id,status:'confirmed',turnIndex:f.questionIndex+1,quote:f.quote,revision:1,
  binding:{questionTurnIndex:f.questionIndex,confirmationTurnIndex:f.questionIndex+3}}])
 assert.equal(processed.draftReviewProcessing.state,'checked')
 assert.deepEqual(currentCoachDraftReview(processed),review)
 const normalized=normalizeMyCoachProtocol({...processed.protocol,courseFieldReview:review})
 const row=coachCourseProtocolRows(f.courseSessionId,normalized.turns,normalized.courseFieldReview,locale,{scenarioVersion:THEMATIC_EXPANDED_VERSION}).find(row=>row.id===f.field.id)
 assert.equal(row.status,'confirmed');assert.equal(row.source,'client_reviewed_quote')
 assert.equal(row.quote,f.quote);assert.equal(row.question,literal[f.questionIndex].content)
 assert.equal(row.questionTurnIndex,f.questionIndex);assert.equal(row.turnIndex,f.questionIndex+1);assert.equal(row.confirmationTurnIndex,f.questionIndex+3)
 assert.equal(coachConversationReviewMatches(normalized),true)
 assert.deepEqual(carryAcknowledgedCoachReview(processed.protocol,{draft:processed}).courseFieldReview,review)
 assert.deepEqual(coachDraftAcknowledgmentFromPage(4,draft,{kind:'draft',draft:processed}),{saved:true,id,revision:4})
 assert.deepEqual(normalized.turns,literal);assert.deepEqual(f.protocol.turns,literal)
 assert.equal(checkpointQuestionMatches(f.field,locale,literal[f.questionIndex].content),false,'direct question receipts remain exact')
 assert.throws(()=>normalizeCoachCourseFieldReview({...review,version:THEMATIC_EXPANDED_REVIEW_VERSION},f.courseSessionId,normalized.turns),/INVALID/)
 assert.equal(coachExpandedGateReadbackMatches(f.courseSessionId,locale,normalized.turns,{scenarioVersion:THEMATIC_EXPANDED_VERSION,review,total:1,acceptedCount:1,prompt:null,completed:true}),false)
})
for(const locale of ['en','ru','es'])test(locale+' natural transcript binding rejects ambiguous, quoted, hypothetical and nonliteral questions',()=>{
 const f=naturalConfirmedDraft(locale),review=deriveCoachDraftReview(f.protocol,f.courseSessionId)
 const hypothetical={en:'For example. ',ru:'Например. ',es:'Por ejemplo. '}[locale]
 const wrongQuestions=[
  'Really? '+f.canonical,hypothetical+f.canonical,'Example: '+f.canonical,
  '“'+f.prefix+f.canonical+'”',f.prefix+'“'+f.canonical+'”',
  f.prefix+f.canonical+' Another question?',f.prefix+f.canonical.replace(/[?？]$/u,'.'),
  f.prefix+'Unregistered question?',f.prefix.slice(0,-2)+' '+f.canonical,'A'.repeat(501)+'. '+f.canonical,
 ]
 for(const question of wrongQuestions){
  const protocol=structuredClone(f.protocol);protocol.turns[f.questionIndex].content=question
  assert.equal(deriveCoachDraftReview(protocol,f.courseSessionId)?.events.length,0,question)
  assert.throws(()=>normalizeMyCoachProtocol({...protocol,courseFieldReview:review}),/INVALID/,question)
 }
})
test('confirmed natural binding requires the complete original answer, exact canonical echo and actual assent',()=>{
 const f=naturalConfirmedDraft(),q=f.questionIndex,review=deriveCoachDraftReview(f.protocol,f.courseSessionId)
 const cases=[
  ['interrupted question',p=>{p.turns[q].interrupted=true}],
  ['interrupted echo',p=>{p.turns[q+2].interrupted=true}],
  ...['recognitionUncertain','unanswered','interim'].flatMap(flag=>[
   ['restricted answer '+flag,p=>{p.turns[q+1][flag]=true}],
   ['restricted assent '+flag,p=>{p.turns[q+3][flag]=true}],
  ]),
  ['wrong echo',p=>{p.turns[q+2].content='Did I understand correctly?'}],
  ['echo contains invented answer',p=>{p.turns[q+2].content=checkpointConfirmation(f.canonical,'An invented answer','en')}],
  ['echo contains another question',p=>{p.turns[q+2].content=checkpointConfirmation('A different question?',f.quote,'en')}],
  ['assent absent',p=>{p.turns[q+3].content='I am not sure.'}],
  ['assent declined',p=>{p.turns[q+3].content='No.'}],
  ['unsettled final assent',p=>{p.turns.pop()}],
 ]
 for(const [label,mutate] of cases){
  const protocol=structuredClone(f.protocol);mutate(protocol)
  assert.equal(deriveCoachDraftReview(protocol,f.courseSessionId)?.events.length,0,label)
  assert.throws(()=>normalizeCoachCourseFieldReview(review,f.courseSessionId,protocol.turns),/INVALID/,label)
  assert.throws(()=>normalizeMyCoachProtocol({...protocol,courseFieldReview:review}),/INVALID/,label)
 }
 const changedIndices=structuredClone(review);changedIndices.events[0].binding.questionTurnIndex--
 assert.throws(()=>normalizeMyCoachProtocol({...f.protocol,courseFieldReview:changedIndices}),/INVALID/)
})
test('the transcript suffix boundary excludes consent, metrics, review and method-specific field kinds and flags',()=>{
 const f=naturalConfirmedDraft(),text=f.protocol.turns[f.questionIndex].content
 for(const overrides of [{kind:'consent'},{kind:'rating'},{kind:'metric'},{kind:'choice'},{kind:'review'},
  {requiresConsent:'permission'},{requiresSeparateReview:true},{archived:true},{separate:true},{metric:true},
  {methodSpecific:true},{methodId:'practice'},{requiresMethod:true},{progressStage:'method'},{stage:'method'},
  {id:'controls_metrics'},{id:'life_balance'},{id:'meaning_axes'},{scenarioVersion:null}]){
  assert.equal(checkpointConfirmedTranscriptQuestion({...f.field,...overrides},'en',text),null,JSON.stringify(overrides))
 }
})
test('normalization rejects same-language and cross-language field ambiguity in a registered template',()=>{
 for(const collisionLocale of ['en','ru']){
  const template=structuredClone(authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='business_strategy').template)
  const first=template.fields.find(row=>row.id==='strategy_tradeoffs'),second=template.fields.find(row=>row.id==='strategy_resources')
  second.question[collisionLocale]=first.question.en
  const f=naturalConfirmedDraft('en',{template}),q=f.questionIndex
  const forged={version:THEMATIC_TRANSCRIPT_REVIEW_VERSION,courseSessionId:f.courseSessionId,events:[{
   fieldId:f.field.id,status:'confirmed',turnIndex:q+1,quote:f.quote,revision:1,binding:{questionTurnIndex:q,confirmationTurnIndex:q+3},
  }]}
  assert.equal(deriveCoachDraftReview(f.protocol,f.courseSessionId,template)?.events.length,0,collisionLocale)
  assert.throws(()=>normalizeMyCoachProtocol({...f.protocol,courseFieldReview:forged},template),/INVALID/,collisionLocale)
 }
})
test('an exact question cannot bypass a competing informational suffix binding in transcript normalization',()=>{
 const template=structuredClone(authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='business_strategy').template)
 const first=template.fields.find(row=>row.id==='strategy_tradeoffs'),second=template.fields.find(row=>row.id==='strategy_resources')
 second.question.en='It sounds like this matters to you. '+first.question.en
 const f=naturalConfirmedDraft('en',{template}),q=f.questionIndex
 f.protocol.turns[q+2].content=checkpointConfirmation(second.question.en,f.quote,'en')
 const forged={version:THEMATIC_TRANSCRIPT_REVIEW_VERSION,courseSessionId:f.courseSessionId,events:[{
  fieldId:second.id,status:'confirmed',turnIndex:q+1,quote:f.quote,revision:1,binding:{questionTurnIndex:q,confirmationTurnIndex:q+3},
 }]}
 assert.equal(deriveCoachDraftReview(f.protocol,f.courseSessionId,template)?.events.length,0)
 assert.throws(()=>normalizeMyCoachProtocol({...f.protocol,courseFieldReview:forged},template),/INVALID/)
 assert.equal(coachConversationReviewMatches({...f.protocol,courseFieldReview:forged},template),false)
})
function appendConfirmedExchange(protocol,field,quote){
 const locale=protocol.locale,q=protocol.turns.length
 protocol.turns.push({role:'assistant',content:field.question},{role:'user',content:quote},
  {role:'assistant',content:checkpointConfirmation(field.question,quote,locale)},
  {role:'user',content:{en:'Yes',ru:'Да',es:'Sí'}[locale]},{role:'assistant',content:{en:'Thank you.',ru:'Спасибо.',es:'Gracias.'}[locale]})
 return q
}
test('interim restrictions survive normalized draft reload and only a new finalized exchange can provide evidence',()=>{
 const f=naturalConfirmedDraft(),q=f.questionIndex
 f.protocol.turns[q+1].interim=true
 const saved=normalizeMyCoachDraft({courseSessionId:f.courseSessionId,protocol:f.protocol})
 assert.equal(saved.protocol.turns[q+1].interim,true)
 assert.deepEqual(coachTranscriptQualityFields(saved.protocol.turns[q+1]),{interim:true})
 assert.equal(coachTranscriptQualityExtends(saved.protocol.turns[q+1],{...saved.protocol.turns[q+1],interim:undefined}),false)
 assert.equal(processCoachDraftReview(saved).draftCourseReview.events.length,0)
 const later=structuredClone(saved.protocol),newQuestion=appendConfirmedExchange(later,f.field,'A finalized answer in a later exchange.')
 const normalized=normalizeMyCoachProtocol(later),review=deriveCoachDraftReview(normalized,f.courseSessionId)
 assert.equal(normalized.turns[q+1].interim,true)
 assert.equal(review.events.length,1);assert.equal(review.events[0].turnIndex,newQuestion+1)
 assert.equal(draftTranscriptPrefix(saved.protocol,normalized),true)
 const dropped=structuredClone(normalized);delete dropped.turns[q+1].interim
 assert.equal(draftTranscriptPrefix(saved.protocol,dropped),false)
})
test('an interim opening agreement cannot regain authority when recovery projects user turns into opening text',()=>{
 const f=naturalConfirmedDraft(),review=deriveCoachDraftReview(f.protocol,f.courseSessionId)
 f.protocol.turns[0].interim=true
 const draft=normalizeMyCoachDraft({courseSessionId:f.courseSessionId,protocol:f.protocol})
 assert.equal(draft.protocol.turns[0].interim,true)
 assert.equal(deriveCoachDraftReview(draft.protocol,f.courseSessionId),null)
 assert.equal(currentCoachDraftReview(draft),null)
 assert.equal(coachConversationReviewMatches({...draft.protocol,courseFieldReview:review}),false)
})
test('recovering an earlier natural answer appends to validated acknowledgments without rewriting revisions',()=>{
 const f=naturalConfirmedDraft(),second=coachCourseProtocolSchema(f.courseSessionId,'en',{scenarioVersion:THEMATIC_EXPANDED_VERSION}).checkpoints.find(row=>row.id==='strategy_resources')
 const q2=appendConfirmedExchange(f.protocol,second,'Two people can support the test.')
 const derived=deriveCoachDraftReview(f.protocol,f.courseSessionId)
 assert.equal(derived.events.length,2)
 const prior={...derived,events:[{...derived.events[1],revision:1}]}
 assert.deepEqual(normalizeCoachCourseFieldReview(prior,f.courseSessionId,f.protocol.turns),prior)
 const literal=structuredClone(f.protocol.turns)
 const saved={...normalizeMyCoachDraft({courseSessionId:f.courseSessionId,protocol:f.protocol}),id,revision:5,draftCourseReview:prior}
 const processed=processCoachDraftReview(saved),review=processed.draftCourseReview
 assert.equal(processed.draftReviewProcessing.state,'checked')
 assert.deepEqual(review.events[0],prior.events[0])
 assert.deepEqual(review.events.map(event=>[event.fieldId,event.revision,event.binding.questionTurnIndex]),[[second.id,1,q2],[f.field.id,2,f.questionIndex]])
 assert.deepEqual(currentCoachDraftReview(processed),review)
 assert.deepEqual(processCoachDraftReview(processed).draftCourseReview,review)
 const archive=carryAcknowledgedCoachReview(processed.protocol,{draft:processed})
 assert.equal(coachConversationReviewMatches(archive),true)
 assert.deepEqual(archive.courseFieldReview,review);assert.deepEqual(archive.turns,literal)
 const invalidPrior=structuredClone(saved);invalidPrior.draftCourseReview.events[0].quote='Invented prior evidence'
 const blocked=processCoachDraftReview(invalidPrior)
 assert.equal(blocked.draftReviewProcessing.state,'pending')
 assert.equal(coachConversationReviewMatches({...f.protocol,courseFieldReview:invalidPrior.draftCourseReview}),false)
})
test('an acknowledged later correction wins over an earlier newly recognized natural answer to the same field',()=>{
 const f=naturalConfirmedDraft(),corrected='We will limit the test to a single week.'
 const laterQuestion=appendConfirmedExchange(f.protocol,f.field,corrected)
 const derived=deriveCoachDraftReview(f.protocol,f.courseSessionId)
 const prior={...derived,events:[{...derived.events[1],revision:1}]}
 const saved={...normalizeMyCoachDraft({courseSessionId:f.courseSessionId,protocol:f.protocol}),id,revision:5,draftCourseReview:prior}
 const processed=processCoachDraftReview(saved)
 assert.equal(processed.draftReviewProcessing.state,'checked')
 assert.deepEqual(processed.draftCourseReview,prior)
 assert.equal(prior.events[0].binding.questionTurnIndex,laterQuestion)
 assert.equal(coachConversationReviewMatches(carryAcknowledgedCoachReview(processed.protocol,{draft:processed})),true)
 const reordered={...derived,events:[{...derived.events[1],revision:1},{...derived.events[0],revision:2}]}
 assert.equal(coachConversationReviewMatches({...f.protocol,courseFieldReview:reordered}),false,'a forged seed cannot replace a later correction with older source evidence')
 assert.deepEqual(processed.protocol.turns,f.protocol.turns)
})
test('an exact finalized archive omission retry carries its acknowledged review without parser enrichment',()=>{
 const f=naturalConfirmedDraft(),second=coachCourseProtocolSchema(f.courseSessionId,'en',{scenarioVersion:THEMATIC_EXPANDED_VERSION}).checkpoints.find(row=>row.id==='strategy_resources')
 appendConfirmedExchange(f.protocol,second,'Two people can support the test.')
 const derived=deriveCoachDraftReview(f.protocol,f.courseSessionId),prior={...derived,events:[{...derived.events[1],revision:1}]}
 const archive=normalizeMyCoachProtocol({...f.protocol,courseFieldReview:prior}),retry=structuredClone(archive)
 delete retry.courseFieldReview
 const carried=carryAcknowledgedCoachReview(retry,{existing:archive})
 assert.deepEqual(carried,archive,'a new parser cannot enrich an immutable archived receipt')
 assert.deepEqual(carried.courseFieldReview,prior)
 assert.equal(deriveCoachDraftReview(retry,f.courseSessionId).events.length,2,'the new earlier evidence is recoverable in an active draft')
 for(const mutate of [
  p=>{p.turns[f.questionIndex+1].content='Changed archived answer'},
  p=>{p.turns.push({role:'assistant',content:'A later appended turn.'})},
  p=>{p.turns.pop()},p=>{p.courseScenarioVersion='different-release'},
  p=>{p.turns[f.questionIndex+1].recognitionUncertain=true},
 ]){
  const changed=structuredClone(retry);mutate(changed)
  assert.throws(()=>carryAcknowledgedCoachReview(changed,{existing:archive}),/CONFLICT|INVALID/)
 }
})

test('in-session Save draft captures the pending reply and retries its original revision without closing the call',async()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const checkpoint=ui.slice(ui.indexOf('  checkpointNowRef.current=({'),ui.indexOf('  useEffect(()=>{',ui.indexOf('  checkpointNowRef.current=({')))
 const button=ui.slice(ui.indexOf('  const manualDraftOwner='),ui.indexOf('  const keepCoachTab='))
 assert.match(ui,/data-coach-save-draft disabled=\{draftDisplayStatus==='pending'\} onClick=\{savePrivateDraftNow\}/)
 const ref=current=>({current}),events=[],requests=[],base=snapshot(1),outbox=fixtureOutbox()
 let offers=0
 const queue=createCoachDraftQueue(async(revision,value)=>{
   requests.push({revision,value})
   if(requests.length===1)throw new TypeError('offline')
   return {id,revision,saved:true}
 },state=>events.push(state),0,{ownerId:owner,outbox,...noRetry})
 const context={
  protocolOwnerReady:true,protocolOwnerRef:ref(owner),protocolIdRef:ref(id),protocolDisplayTurns:base.protocol.turns,
  autoSaveEnabled:true,autoSaveRef:ref(true),draftMountedRef:ref(true),autoSaveQueueRef:ref(queue),
  draftDisplayStatus:'idle',manualDraftSaveRef:ref(false),protocolOpen:false,protocolSaved:false,protocolSaving:false,
  protocolSaveInFlightRef:ref(false),protocolSaveSnapshotRef:ref(null),protocolSaveLocked:false,resumePending:false,
  earlyExit:false,courseGate:null,courseGateBusy:false,courseGateAttemptRef:ref(null),profileV3Active:false,profileV3Busy:false,profileV3Fault:false,
  checkpointNowRef:ref(null),turnsRef:ref(base.protocol.turns),inFlightClientRef:ref({message:'Pending reply'}),
  queuePrivateDraft:turns=>{offers++;return queue.offer({...base,protocol:{...base.protocol,turns}})},setAutoSaveStatus:state=>events.push(state)
 }
 const render=()=>vm.runInNewContext(checkpoint+'\n'+button+'\nsavePrivateDraftNow',{...context})
 const save=render()
 await Promise.all([save(),save()])
 assert.equal(requests.length,1)
 assert.equal(events.at(-1),'error')
 assert.equal(outbox.rows.size,1)
 assert.deepEqual(requests[0].value.protocol.turns.at(-1),{role:'user',content:'Pending reply',unanswered:true})
 context.draftDisplayStatus='error'
 const retry=render()
 for(const [key,other] of [['protocolOwnerRef','another-owner'],['protocolIdRef','another-session'],['autoSaveRef',false],['protocolSaveInFlightRef',true]]){
   const original=context[key].current;context[key].current=other;await retry();context[key].current=original
 }
 for(const override of [{resumePending:true},{courseGateBusy:true},{profileV3Active:true},{draftDisplayStatus:'pending'}]){
   await vm.runInNewContext(button+'\nsavePrivateDraftNow()', {...context,...override})
 }
 assert.equal(requests.length,1)
 await retry()
 assert.equal(requests.length,2)
 assert.deepEqual(requests[1],requests[0])
 assert.equal(offers,1)
 assert.equal(outbox.rows.size,0)
 assert.equal(events.at(-1),'saved')
})

test('a transient local failure during a server cooldown does not strand the next revision on reload',async()=>{
 const outbox=fixtureOutbox(),clock=retryClock(),stage=outbox.stage
 let unavailable=true,sends=0
 outbox.stage=async(...args)=>{if(unavailable)throw Object.assign(Error('offline'),{code:'COACH_OUTBOX_STORAGE'});return stage(...args)}
 const queue=createCoachDraftQueue(async()=>{sends++;throw Object.assign(Error('limit'),{status:429})},()=>{},0,{ownerId:owner,outbox,...clock})
 queue.offer(snapshot(1));assert.equal(await queue.flush(),null)
 unavailable=false;queue.offer(snapshot(2));await new Promise(setImmediate)
 assert.equal(sends,1);queue.stop()
 const revisions=[]
 const result=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async(revision,value)=>{
  revisions.push(revision);return {saved:true,id:value.protocol.id,revision}
 }})
 assert.deepEqual(result.blocked,[]);assert.deepEqual(revisions,[1,2])
})

test('switching to typing before a coach reply preserves both user turns through draft and archive',()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const pending=source.slice(source.indexOf('    if(!coachProtocolRoomForExchange(turnsRef.current,message))',source.indexOf('  async function sendMessage(')),
   source.indexOf('    if(message.length>1200){',source.indexOf('  async function sendMessage(')))
 const completed=source.slice(source.indexOf('  function commitCompletedClientTurn('),source.indexOf('  async function discardPrivateDraft('))
 const body=source.slice(source.indexOf('  function appendLiveTranscript('),source.indexOf('  function markCoachSpeechInterrupted('))
 for(const locale of ['ru','en','es'])for(const fallback of [false,true]){
  const empty={current:null},turnsRef={current:[{role:'assistant',content:'Synthetic opening'}]},snapshots=[]
  const base={id,personaId:'mira',locale,startedAt:'2026-01-01T00:00:00Z',completedAt:'2026-01-01T00:00:04Z',turnLayout:'chronological'}
  const {append,typed}=vm.runInNewContext(body+'\n'+completed+'\n({append:appendLiveTranscript,typed(message){'+pending+
   '\nreturn commitCompletedClientTurn(requestId,message,{role:"assistant",content:"Synthetic reply"})}})',{
   requestId:1,turnRequestRef:{current:1},responseLocale:locale,inFlightClientRef:{current:null},coachProtocolRoomForExchange:()=>true,
   turnsRef,courseGateRef:empty,courseGateAttemptRef:empty,courseGateBusyRef:empty,
   acquaintanceEntry:null,selectedCourseId:'introductory',conversationLang:locale,personaId:'mira',traversalStart:0,selectedClarityTemplate:null,
   clarityCourseDay:()=>false,coachProtocolCanAppend:()=>true,setTurns(){},setSessionClockStarted(){},setIntroComplete(){},setSpeechPreview(){},setStreamingPreview(){},
   MY_COACH_PROTOCOL_MAX_TURNS:160,MY_COACH_PROTOCOL_MAX_CHARS:90000,MY_COACH_PROTOCOL_MAX_TURN_CHARS:4000,
   queuePrivateDraft:turns=>snapshots.push(normalizeMyCoachDraft({courseSessionId:'introductory',protocol:{...base,turns:structuredClone(turns)}}).protocol)})
  append('user','Spoken before disconnect')
  if(fallback)assert.equal(typed('Typed addition'),true)
  else{append('user','Typed addition');append('assistant','Synthetic reply')}
  const archive=normalizeMyCoachProtocol({...base,turns:structuredClone(turnsRef.current)})
  assert.equal(snapshots.length,3)
  assert.equal(draftTranscriptPrefix(snapshots[0],snapshots[1]),true)
  assert.equal(draftTranscriptPrefix(snapshots[1],snapshots[2]),true)
  assert.equal(draftTranscriptPrefix(snapshots[2],archive),true)
  assert.equal(archive.turns[1].unanswered,true);assert.equal(archive.turns[2].unanswered,undefined)
 }
})

test('a timed-out structured answer survives reload only for the same verified owner, visit and question',async()=>{
 const outbox=fixtureOutbox(),coachId='mira',content='Synthetic answer',prompt={kind:'answer',fieldId:'goal',id:'prompt:3:0',turnIndex:0,text:'Synthetic question?'}
 const protocol={id,startedAt:'2026-01-01T00:00:00Z',personaId:coachId,locale:'ru',courseSessionId:'business_strategy',turns:[{role:'assistant',content:prompt.text}]}
 const gate={revision:3,protocol,step:{prompt,paused:false,completed:false}}
 const request={action:'course-gate-answer',consent:true,id,requestId:crypto.randomUUID(),revision:3,promptId:prompt.id,content}
 const context={ownerId:owner,gate,coachId,traversalStart:0,outbox}
 let sent=0,signal
 await assert.rejects(sendCoachCourseStep({...context,request,timeoutMs:5,send:async(value,options)=>{
  assert.equal(outbox.rows.size,1);sent++;signal=options.signal;return new Promise(()=>{})
 }}),/DRAFT_REQUEST_ABORTED/)
 assert.ok(signal.aborted);assert.equal(sent,1)
 const saved=(await outbox.list(owner))[0];assert.deepEqual(Object.keys(saved.value).sort(),['content','source'])
 assert.equal(await readCoachCourseAnswer({...context,gate:{...gate,revision:4}}),content)
 for(const change of [{ownerId:'other'},{coachId:'alex'},{traversalStart:1},{gate:{...gate,revision:2}},
   {gate:{...gate,protocol:{...protocol,locale:'es'}}},{gate:{...gate,step:{prompt:{...prompt,id:'prompt:4:0'}}}},
   {gate:{...gate,step:{prompt:{...prompt,fieldId:'context'}}}},{gate:{...gate,step:{...gate.step,paused:true}}}]){
  assert.equal(await readCoachCourseAnswer({...context,...change}),'')
 }
 assert.equal(sent,1,'reading an answer never replays it')
 await sendCoachCourseStep({...context,request,send:async value=>{assert.deepEqual(value,request);sent++}})
 assert.equal(outbox.rows.size,1,'no retirement before validated readback')
 await clearCoachCourseAnswers(owner,id,2,outbox);assert.equal(outbox.rows.size,1)
 await clearCoachCourseAnswers(owner,id,3,outbox);assert.equal(await readCoachCourseAnswer(context),'')
})
