import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createCoachDraftQueue,recoverCoachDraftOutbox,coachDraftOutboxIdentity,discardCoachDraftOutbox} from '../lib/personal-coaching/protocol-draft-queue.mjs'
import {coachTranscriptQualityFields,coachTranscriptQualityExtends,pendingCoachSpeechReviewRows} from '../lib/personal-coaching/protocol-quality.mjs'
import {coachProviderHistory} from '../lib/coaching/coach-audible-history.mjs'
import {coachDraftAcknowledgmentFromPage} from '../lib/personal-coaching/protocol-draft-ack.mjs'
import {createEncryptedCoachOutbox} from '../lib/personal-coaching/encrypted-coach-outbox.mjs'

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
 const context={acquaintanceEntry:null,appendLiveTranscript:(...args)=>{captured.push(args);return true},coachExplicitNameCorrection:()=>'',coachOpeningFirstNameCandidate:()=>'',
  turnsRef:{current:[]},traversalStart:0,conversationLang:'en',personaId:'mira',localOpeningScope:{},handlePrivateLiveRecall:()=>false,
  shouldReviewSpeech:()=>true,activeSpeechReviewConsent:true,coachingBrainSafety:()=>false,coachingBrainBoundary:()=>false,
  speechReviewSerial:{current:0},protocolIdRef:{current:id},crypto:{randomUUID:()=>id},speechDictionaryRef:{current:null},speechAmendmentsRef:{current:[]},
  archivedSpeechSuggestion:()=>'',protocolOwnerRef:{current:owner},speechReviewProvider:'groq',setSpeechReviews:fn=>reviews.push(...fn([])),setSpeechPreview:()=>{}}
 vm.runInNewContext('globalThis.input='+callback,context)
 assert.deepEqual(JSON.parse(JSON.stringify(context.input('Synthetic final',{source:'speech',reviewAvailable:true}))),{transcriptReview:1})
 assert.deepEqual(JSON.parse(JSON.stringify(captured)),[['user','Synthetic final',{recognitionUncertain:true}]])
 assert.equal(reviews[0].raw,'Synthetic final')
 captured.length=0
 context.coachExplicitNameCorrection=()=>assert.fail('lifecycle drain must not advance dialogue')
 assert.equal(context.input('Final on departure',{boundaryOnly:true}),false)
 assert.deepEqual(captured,[['user','Final on departure']])
})
