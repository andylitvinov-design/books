import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft,nativeRequiredProtocolFields,nativeVisibleProtocolFields,nativeRehearsalStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {browserNativeJournalOutbox,recoverNativeJournalOutbox,createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {createNativeReviewedAutosave,nativeReviewedSaveSession,flushNativeReviewedScope,clearNativeReviewedSaveSessions,nativeAutoSaveNeutralProtocol,nativeAutoSaveVerifiedProtocol,nativeProtocolReviewState,nativeProtocolNavigationBlock,nativeRecoveryProtocolPreview,readNativeCheckpoint,nativeReviewedPresentation} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {createNativeDraftRecorder,recheckNativeDraftHistory} from '../lib/coaching/native-draft-journal.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {nativeVerifiedInformationalField} from '../lib/coaching/native-verified-promotion.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClaritySupported} from '../lib/coaching/native-attuned-clarity.mjs'
import './native-resume-voice-choice.test.mjs'
import './native-protocol-client-review.test.mjs'
import './native-coach-input-gate.test.mjs'
import './native-draft-journal.test.mjs'
import './native-informational-dialogue-binding.test.mjs'
import './native-consent-caption.test.mjs'
const id='11111111-1111-4111-8111-111111111111',other='33333333-3333-4333-8333-333333333333'
const owner='deletion-fixture-owner',opts={timezone:'UTC',localDay:'2026-12-08'}
const failure=(code,status)=>Object.assign(Error(code),{code,status})
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}}
function fixture(locale='en',personaId='mira'){
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
 const scope=JSON.stringify([owner,spec.program,spec.courseSessionId,spec.coachId,spec.locale,spec.version,spec.releaseId??null])
 const snapshot=createNativeRehearsalCapture(id,spec).snapshot()
 const draft=(entryId=id,revision=0)=>({...nativeRehearsalJournalDraft({...snapshot,id:entryId,resumeCursor:'start_permission'},opts),revision})
 let sequence=0
 const records=new Map()
 const outbox={
  async stage(given,d){assert.equal(given,scope);const recordKey=JSON.stringify([scope,d.id,d.revision]);if(records.has(recordKey)){assert.deepEqual(records.get(recordKey).draft,d);return records.get(recordKey)}const operationId='22222222-2222-4222-8222-'+String(++sequence).padStart(12,'0');const op={draft:structuredClone(d),recordKey,operationId};records.set(recordKey,op);return op},
  async list(given){assert.equal(given,scope);return [...records.values()]},
  async remove(given,op){assert.equal(given,scope);assert.equal(records.get(op.recordKey)?.operationId,op.operationId);records.delete(op.recordKey)},
 }
 return {spec,scope,snapshot,draft,outbox,records}
}
function manualTimers(){
 let sequence=0
 const tasks=new Map()
 return {schedule(fn,delay){const id=++sequence;tasks.set(id,{fn,delay});return id},cancel(id){tasks.delete(id)},
  delays:()=>[...tasks.values()].map(task=>task.delay),
  run(delay){const entry=[...tasks].find(([,task])=>task.delay===delay);assert.ok(entry,'expected timer '+delay);tasks.delete(entry[0]);entry[1].fn()},
 }
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))

test('lost native write and readback responses time out and retry the same exact staged operation',async()=>{
 for(const locale of ['ru','en'])for(const stalledMethod of ['POST','GET']){
  const f=fixture(locale),clock=manualTimers(),lost=deferred(),draft=f.draft(),writes=[]
  let remote=null,stalled=false,stalledSignal=null,reads=0
  const fetcher=async(_path,body,method,options)=>{
   assert.equal(options.accountId,owner)
   if(method!=='GET'){
    writes.push(body.operationId)
    if(!remote){remote={...body,revision:body.revision+1};delete remote.operationId}
   }else reads++
   if(!stalled&&method===stalledMethod){stalled=true;stalledSignal=options.signal;return lost.promise}
   return method==='GET'?{entry:remote}:{saved:true,entry:remote}
  }
  const saver=createNativeJournalSaver(fetcher,owner,f.spec,{outbox:f.outbox,timeoutMs:25,...clock})
  const operation=await saver.stage(draft),attempt=saver.save(draft,operation)
  await settle();assert.deepEqual(clock.delays(),[25]);clock.run(25)
  await assert.rejects(attempt,error=>error.code==='NATIVE_JOURNAL_TIMEOUT'&&error.status===408)
  assert.equal(stalledSignal.aborted,true);assert.equal(f.records.size,1);assert.deepEqual(clock.delays(),[])
  const previousReads=reads
  lost.resolve(stalledMethod==='GET'?{entry:remote}:{saved:true,entry:remote});await settle()
  assert.equal(reads,previousReads,'a late write ACK cannot start a readback after the timeout')
  assert.equal(f.records.size,1,'a late reply cannot remove the retry operation')
  const saved=await saver.save(draft,operation)
  assert.equal(saved.revision,1);assert.equal(f.records.size,0);assert.equal(writes.length,2)
  assert.equal(new Set(writes).size,1);assert.equal(writes[0],operation.operationId);assert.deepEqual(clock.delays(),[])
 }
})

test('native autosave retries transient failures automatically with a bounded budget for all coaches and RU/EN',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  if(!nativeMiniScenarioSupported(personaId,locale)){
   assert.throws(()=>fixture(locale,personaId),/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
   continue
  }
  const f=fixture(locale,personaId),clock=manualTimers(),writes=[]
  let online=false,remote=null
  const fetcher=async(_path,body,method)=>{
   if(method==='GET')return {entry:remote}
   writes.push(body.operationId)
   if(!online)throw failure('SERVICE_UNAVAILABLE',503)
   remote={...body,revision:body.revision+1};delete remote.operationId
   return {saved:true,entry:remote}
  }
  const transport=createNativeJournalSaver(fetcher,owner,f.spec,{outbox:f.outbox})
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
  assert.equal(controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),false);assert.equal(f.records.size,1)
  for(const delay of [1000,3000,10000]){
   assert.deepEqual(clock.delays(),[delay]);clock.run(delay);await settle()
   assert.equal(controller.status().state,'error');assert.equal(f.records.size,1)
  }
  assert.deepEqual(clock.delays(),[]);assert.equal(writes.length,4,'three retries after the first failure')
  assert.equal(new Set(writes).size,1,'each retry keeps the immutable durable operation ID')
  online=true;assert.equal(await controller.flush(),true,'manual/online recovery remains possible after the bounded budget')
  assert.equal(controller.status().revision,1);assert.equal(controller.status().state,'saved')
  assert.equal(f.records.size,0);assert.deepEqual(clock.delays(),[])
  controller.close()
 }
})

test('native reviewed answers survive a full journal rate window while newer progress stages without early retries',async()=>{
 for(const locale of ['ru','en']){
  const f=fixture(locale),clock=manualTimers(),writes=[]
  let now=0,remote=null,limited=false
  const transport=createNativeJournalSaver(async(_path,body,method)=>{
   if(method==='GET')return {entry:remote}
   writes.push({at:now,id:body.operationId,revision:body.revision})
   if(limited&&now<60000)throw failure('RATE_LIMITED',429)
   assert.equal(body.revision,remote?.revision??0)
   const {operationId,...draft}=body
   assert.ok(operationId)
   remote={...draft,revision:draft.revision+1}
   return {saved:true,entry:remote}
  },owner,f.spec,{outbox:f.outbox})
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
  controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
  assert.equal(await controller.flush(),true)
  const field=f.spec.fields.find(row=>row.id==='opening_preference')
  const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}
  const raw=acknowledgedRaw(f.spec,[{coach:field.question},{client:row.value,inputFinal:true},{client:row.value}])
  limited=true
  assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[row]},controller,true,raw,new Map()),true)
  assert.equal(await controller.flush(),false)
  assert.deepEqual(clock.delays(),[60000])
  assert.equal(controller.status().saved.length,0,'a pending write must not appear saved')
  assert.equal(writes.length,2)
  assert.equal(f.records.size,1)
  now=20000
  assert.equal(controller.setElapsed(f.snapshot,20),true)
  assert.equal(await controller.flush(),false)
  await settle()
  assert.equal(writes.length,2,'new progress and explicit flush cannot defeat the rate window')
  assert.equal(f.records.size,2,'both immutable revisions stage while HTTP is deferred')
  assert.deepEqual(clock.delays(),[60000])
  now=60000;clock.run(60000);await settle()
  assert.equal(controller.status().state,'saved')
  assert.deepEqual(controller.status().saved,[row])
  assert.equal(controller.status().savedElapsed,20)
  assert.equal(controller.status().revision,3)
  assert.deepEqual(writes.map(write=>[write.at,write.revision]),[[0,0],[0,1],[60000,1],[60000,2]])
  assert.equal(writes[1].id,writes[2].id,'a rate-limit retry preserves the original idempotency key')
  assert.equal(f.records.size,0)
  assert.deepEqual(readNativeCheckpoint(remote,f.spec).rows,[row])
  assert.deepEqual(clock.delays(),[])
  controller.close()
 }
})

test('native rate-limit retries remain bounded and closing the account cancels the cooldown',async()=>{
 for(const close of [false,true]){
  const f=fixture(),clock=manualTimers();let calls=0,online=false,remote=null
  const transport=createNativeJournalSaver(async(_path,body,method)=>{
   if(method==='GET')return {entry:remote}
   calls++
   if(!online)throw failure('RATE_LIMITED',429)
   const {operationId,...draft}=body;assert.ok(operationId);remote={...draft,revision:draft.revision+1}
   return {saved:true,entry:remote}
  },owner,f.spec,{outbox:f.outbox})
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
  controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
  assert.equal(await controller.flush(),false)
  if(close){
   controller.close()
   assert.deepEqual(clock.delays(),[])
   assert.equal(await controller.flush(),false)
   assert.equal(calls,1)
   assert.equal(f.records.size,1,'close retains the encrypted original operation for scoped recovery')
   continue
  }
  for(let retry=0;retry<3;retry++){
   assert.deepEqual(clock.delays(),[60000]);clock.run(60000);await settle()
  }
  assert.equal(calls,4)
  assert.equal(controller.setElapsed(f.snapshot,20),true)
  assert.equal(await controller.flush(),false,'the last 429 still enforces its own cooldown')
  assert.equal(calls,4)
  clock.run(60000);await settle()
  assert.equal(calls,4,'the final cooldown expiry cannot send a fourth automatic retry')
  assert.deepEqual(clock.delays(),[])
  assert.equal(f.records.size,2)
  assert.equal(controller.status().state,'error','the user can retry after the final cooldown')
  online=true
  assert.equal(await controller.flush(),true)
  assert.equal(controller.status().revision,2);assert.equal(controller.status().savedElapsed,20)
  assert.equal(f.records.size,0)
  controller.close()
 }
})

test('a transient native staging failure retries without losing the reviewed snapshot',async()=>{
 const f=fixture(),clock=manualTimers(),stage=f.outbox.stage
 let staged=0,remote=null
 f.outbox.stage=async(...args)=>{if(++staged===1)throw failure('NATIVE_OUTBOX_STORAGE');return stage(...args)}
 const transport=createNativeJournalSaver(async(_path,body,method)=>{
  if(method==='GET')return {entry:remote}
  remote={...body,revision:body.revision+1};delete remote.operationId
  return {saved:true,entry:remote}
 },owner,f.spec,{outbox:f.outbox})
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
 controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
 assert.equal(await controller.flush(),false);assert.deepEqual(clock.delays(),[1000])
 clock.run(1000);await settle()
 assert.equal(controller.status().state,'saved');assert.equal(controller.status().revision,1)
 assert.equal(remote.id,id);assert.equal(f.records.size,0);assert.deepEqual(clock.delays(),[])
 controller.close()
})

test('native retry stops on authoritative access failures, conflicts and tombstones',async()=>{
 for(const [code,status] of [['ACCOUNT_CHANGED',409],['UNAUTHORIZED',401],['FORBIDDEN',403],['CONSENT_REQUIRED',403],['JOURNAL_REVISION_CONFLICT',409],['JOURNAL_ENTRY_DELETED',410]]){
  const f=fixture(),clock=manualTimers()
  let requests=0
  const transport=createNativeJournalSaver(async()=>{requests++;throw failure(code,status)},owner,f.spec,{outbox:f.outbox})
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
  controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
  assert.equal(await controller.flush(),false);assert.equal(requests,1);assert.deepEqual(clock.delays(),[],code)
  assert.equal(f.records.size,code==='JOURNAL_ENTRY_DELETED'?0:1)
  assert.equal(controller.status().state,code==='JOURNAL_ENTRY_DELETED'?'deleted':'error')
  controller.close()
 }
})

test('closing or clearing an account cancels scheduled native retries',async()=>{
 for(const accountChange of [false,true]){
  const f=fixture(),clock=manualTimers()
  let requests=0
  const transport=createNativeJournalSaver(async()=>{requests++;throw new TypeError('Synthetic network failure')},owner,f.spec,{outbox:f.outbox})
  clearNativeReviewedSaveSessions(owner)
  const controller=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec:f.spec,create:()=>createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})})
  controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
  assert.equal(await controller.flush(),false);assert.deepEqual(clock.delays(),[1000])
  if(accountChange)clearNativeReviewedSaveSessions(owner);else controller.close()
  assert.deepEqual(clock.delays(),[]);assert.equal(await controller.flush(),false);assert.equal(requests,1)
  assert.equal(f.records.size,1,'the exact encrypted operation remains recoverable for its original account')
  clearNativeReviewedSaveSessions(owner)
 }
})

test('closing a native writer aborts a hung request without acknowledging or retrying its operation',async()=>{
 const f=fixture(),clock=manualTimers(),lost=deferred()
 let signal=null,requests=0
 const transport=createNativeJournalSaver(async(_path,_body,_method,options)=>{requests++;signal=options.signal;return lost.promise},owner,f.spec,{outbox:f.outbox,...clock})
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,stage:transport.stage,save:transport.save})
 controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
 const writing=controller.flush();await settle();assert.equal(signal.aborted,false)
 controller.close();assert.equal(await writing,false);assert.equal(signal.aborted,true)
 assert.deepEqual(clock.delays(),[]);assert.equal(requests,1);assert.equal(controller.status().revision,0);assert.equal(f.records.size,1)
 lost.resolve({saved:true,entry:{id,revision:1}});await settle()
 assert.equal(controller.status().revision,0);assert.equal(f.records.size,1)
})

test('native outbox recovery bounds hung requests and honors cancellation during a request',async()=>{
 for(const action of ['timeout','abort']){
  const f=fixture(),clock=manualTimers(),abort=new AbortController()
  await f.outbox.stage(f.scope,f.draft())
  let signal=null
  const recovering=recoverNativeJournalOutbox({accountId:owner,spec:f.spec,outbox:f.outbox,signal:abort.signal,timeoutMs:25,...clock,
   fetcher:async(_path,_body,_method,options)=>{signal=options.signal;return new Promise(()=>{})}})
  await settle()
  if(action==='timeout')clock.run(25);else abort.abort()
  await assert.rejects(recovering,error=>error.code===(action==='timeout'?'NATIVE_JOURNAL_TIMEOUT':'NATIVE_OUTBOX_CANCELLED'))
  assert.equal(signal.aborted,true);assert.equal(f.records.size,1);assert.deepEqual(clock.delays(),[])
 }
})
test('reload retires only confirmed deleted-note operations and drains unrelated valid writes',async()=>{
 for(const locale of ['ru','en']){
  const f=fixture(locale),remote=new Map(),calls=[]
  await f.outbox.stage(f.scope,f.draft(id,0));await f.outbox.stage(f.scope,f.draft(id,1));await f.outbox.stage(f.scope,f.draft(other,0))
  const fetcher=async(path,body,method,options)=>{
   assert.equal(options.accountId,owner)
   if(method==='GET')return {entry:remote.get(new URLSearchParams(path.split('?')[1]).get('id'))}
   calls.push(body.id)
   if(body.id===id)throw failure('JOURNAL_ENTRY_DELETED',410)
   const entry={...body,revision:body.revision+1};delete entry.operationId;remote.set(body.id,entry);return {saved:true,entry}
  }
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:owner,spec:f.spec,outbox:f.outbox}),3)
  assert.equal(f.records.size,0)
  assert.equal(remote.has(id),false,'a server deletion must never recreate its entry')
  assert.equal(remote.get(other).revision,1)
  assert.deepEqual(calls,[id,id,other])
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:owner,spec:f.spec,outbox:f.outbox}),0)
 }
})
test('same-document deletion stops its writer, waits for encryption, permits scope recovery and never says saved',async()=>{
 const f=fixture(),remote=new Map(),saveStarted=deferred(),deleteReply=deferred(),stageStarted=deferred(),finishStage=deferred()
 let deleted=false,stageBlocked=false,writeCalls=0
 const originalStage=f.outbox.stage
 f.outbox.stage=async(scope,draft)=>{
  if(stageBlocked){stageBlocked=false;stageStarted.resolve();await finishStage.promise}
  return originalStage(scope,draft)
 }
 const fetcher=async(path,body,method,options)=>{
  assert.equal(options.accountId,owner)
  if(method==='GET')return {entry:remote.get(new URLSearchParams(path.split('?')[1]).get('id'))}
  writeCalls++
  if(body.id===id&&body.revision===1&&!deleted){saveStarted.resolve();await deleteReply.promise}
  if(body.id===id&&deleted)throw failure('JOURNAL_ENTRY_DELETED',410)
  const entry={...body,revision:body.revision+1};delete entry.operationId;remote.set(body.id,entry);return {saved:true,entry}
 }
 const transport=createNativeJournalSaver(fetcher,owner,f.spec,{outbox:f.outbox})
 clearNativeReviewedSaveSessions(owner)
 const controller=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec:f.spec,create:()=>createNativeReviewedAutosave({accountId:owner,sessionId:id,spec:f.spec,...opts,stage:transport.stage,save:transport.save})})
 assert.equal(controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'}),true)
 assert.equal(await controller.flush(),true)
 const field=f.spec.fields[0],row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value},snapshot={...f.snapshot,rows:[row]}
 assert.equal(controller.approve(snapshot,row.fieldId,row.value,row.status),true)
 await saveStarted.promise
 stageBlocked=true;assert.equal(controller.setElapsed(snapshot,15),true);await stageStarted.promise
 deleted=true;remote.delete(id);deleteReply.resolve()
 assert.equal(await controller.flush(),false,'a tombstone is cancellation, never a save acknowledgement')
 assert.equal(controller.status().state,'deleted');assert.deepEqual(controller.status().saved,[]);assert.equal(controller.status().savedEntryCheck,null)
 const before=writeCalls
 assert.equal(controller.approve(snapshot,row.fieldId,row.value,row.status),false)
 assert.equal(controller.setCursor(snapshot,'neutral_anchor',16),false)
 assert.equal(controller.setElapsed(snapshot,16),false)
 assert.equal(controller.setCoachRating(snapshot,5),false)
 assert.equal(await controller.flush(),false);assert.equal(writeCalls,before)
 let scopeFinished=false
 const scopeFlushed=flushNativeReviewedScope(owner,f.spec).then(value=>{scopeFinished=true;return value})
 await new Promise(resolve=>setImmediate(resolve));assert.equal(scopeFinished,false,'recovery waits for the already started encryption')
 finishStage.resolve();assert.equal(await scopeFlushed,true)
 assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:owner,spec:f.spec,outbox:f.outbox}),1)
 assert.equal(f.records.size,0);assert.equal(remote.has(id),false);assert.equal(controller.status().state,'deleted')
 const fresh=nativeReviewedSaveSession({accountId:owner,sessionId:other,spec:f.spec,create:()=>createNativeReviewedAutosave({accountId:owner,sessionId:other,spec:f.spec,...opts,stage:transport.stage,save:transport.save})})
 assert.equal(fresh.setEntryCheck({...f.snapshot,id:other},{action:'new',source:'automatic'}),true)
 assert.equal(await fresh.flush(),true);assert.equal(remote.get(other).revision,1)
 clearNativeReviewedSaveSessions(owner)
})
test('conflicts, access failures, not-found and non-authoritative deletion errors retain the operation',async()=>{
 for(const [code,status] of [['JOURNAL_REVISION_CONFLICT',409],['ACCOUNT_CHANGED',409],['FORBIDDEN',403],['NOT_FOUND',404],['JOURNAL_ENTRY_DELETED',409],['JOURNAL_ENTRY_DELETED',undefined],['SERVICE_UNAVAILABLE',503]]){
  const f=fixture(),error=failure(code,status),fetcher=async()=>{throw error}
  await f.outbox.stage(f.scope,f.draft())
  await assert.rejects(recoverNativeJournalOutbox({fetcher,accountId:owner,spec:f.spec,outbox:f.outbox}),error)
  assert.equal(f.records.size,1,code)
  const controller=createNativeReviewedAutosave({accountId:owner,sessionId:id,spec:f.spec,...opts,save:async()=>{throw error}})
  assert.equal(controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),false);assert.equal(controller.status().state,'error');assert.equal(await controller.settleDeleted?.()??false,false)
  controller.close()
 }
})


test('excluded neutral answers survive panel remount and cannot be autosaved without a new explicit choice',async()=>{
 for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max','caesar'])for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const accountId='excluded-'+personaId+'-'+locale,field=spec.fields.find(field=>field.id==='opening_preference')
  const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}
  const snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows:[row]}
  let note=null,writes=0
  const create=()=>createNativeReviewedAutosave({sessionId:id,accountId,spec,...opts,save:async draft=>{writes++;note={...draft,revision:draft.revision+1};return note}})
  const controller=nativeReviewedSaveSession({accountId,sessionId:id,spec,create})
  assert.equal(controller.exclude({...snapshot,id:other},row.fieldId,row.value,row.status),false)
  assert.equal(controller.exclude(snapshot,row.fieldId,row.value,row.status),true)
  const remounted=nativeReviewedSaveSession({accountId,sessionId:id,spec,create})
  assert.equal(remounted,controller)
  assert.equal(nativeAutoSaveNeutralProtocol(spec,snapshot,remounted,true),true)
  await remounted.flush()
  assert.equal(writes,0,'a rejected candidate never becomes a storage write')
  assert.equal(nativeProtocolReviewState(snapshot,remounted.status()).pending,0)
  const next={...row,value:field.options[1].value},changed={...snapshot,rows:[next]}
  assert.equal(nativeAutoSaveNeutralProtocol(spec,changed,remounted,true),true)
  assert.equal(await remounted.flush(),true)
  assert.equal(remounted.status().saved[0].value,next.value)
  assert.ok(note.text.includes(next.value))
  const count=writes
  assert.equal(nativeAutoSaveNeutralProtocol(spec,snapshot,remounted,true),true)
  await remounted.flush();assert.equal(writes,count,'a later callback cannot resurrect the rejected variant')
  assert.equal(remounted.approve(snapshot,row.fieldId,row.value,row.status),true,'a new explicit confirmation can replace it')
  assert.equal(await remounted.flush(),true)
  assert.equal(remounted.status().saved[0].value,row.value)
  assert.equal(remounted.status().excluded.length,0)
  clearNativeReviewedSaveSessions(accountId)
 }
})

test('current Express coverage counts executable questions and preserves optional historical answers',()=>{
 for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max','caesar'])for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const deep=personaId!=='caesar'&&release===ACTIVE_EXPRESS_SCENARIO_RELEASE
  const expected=deep?6:personaId==='genie'?5:6
  assert.equal(spec.fields.length,deep?7:6,'only the new edition adds explicit readiness to finish')
  const required=nativeRequiredProtocolFields(spec)
  assert.equal(required.length,expected)
  const rows=required.map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}))
  const snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows,resumeCursor:'neutral_anchor'}
  assert.equal(nativeRehearsalStageRail(spec,snapshot).recorded,expected)
  assert.equal(nativeRehearsalStageRail(spec,snapshot).total,expected)
  const note={...nativeRehearsalJournalDraft(snapshot,opts),revision:2}
  const preview=nativeRecoveryProtocolPreview({kind:'resume',entry:note,cursor:'neutral_anchor',elapsed:null},spec)
  assert.equal(preview.fields.length,expected)
  if(deep||expected===5){
   const reflection=spec.fields.find(field=>field.id==='coach_reflection')
   const history=[...rows,{fieldId:reflection.id,label:reflection.label,status:'candidate',value:reflection.options[0].value}]
   assert.equal(nativeVisibleProtocolFields(spec,history).length,expected+1,'an explicitly reviewed optional answer remains visible')
  }
 }
})

test('deleted protocol permits leaving without claiming that cancelled answers were saved',()=>{
 const snapshot={id,rows:[{fieldId:'start_permission',label:'Readiness',status:'candidate',value:'Yes'}]}
 const state=nativeProtocolReviewState(snapshot,{state:'deleted',deleted:true,reviewed:snapshot.rows,saved:[],pendingOperations:2})
 assert.deepEqual(state,{sessionId:id,pending:0,unresolved:0,unsaved:0,writePending:false})
 assert.equal(nativeProtocolNavigationBlock(snapshot,owner,{...state,accountId:owner},{requireSaved:true}),null)
 assert.equal(nativeProtocolNavigationBlock(snapshot,'other',{...state,accountId:owner},{requireSaved:true}),'review')
})

test('restored protocol view keeps the runtime writer, pinned edition and original coach',async()=>{
 const {readFileSync}=await import('node:fs')
 const {default:vm}=await import('node:vm')
 const protocol=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const saved=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const editions=await import('../lib/coaching/express-scenario-releases.mjs')
 const clarity=await import('../lib/coaching/native-attuned-clarity.mjs')
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const start=source.indexOf(' const activeExpressRelease='),end=source.indexOf(' const nextLessonCoachId=',start)
assert.ok(start>=0&&end>start,'native protocol selection must precede completion navigation')
const expression=source.slice(start,end)+'\nspec'
const presentation=(runtime,snapshot,personaId,closedDraftReview=null)=>vm.runInNewContext(expression,{...protocol,...saved,...clarity,...editions,ru:runtime.locale==='ru',t:{},ids:[runtime.courseSessionId],topic:runtime.courseSessionId,program:runtime.program,locale:runtime.locale,personaId,mini:runtime.mode==='relax-preferences',sampleProtocol:snapshot,closedDraftReview,accountId:owner,useMemo:f=>f()})
for(const locale of ['ru','en']){
 const personaId='caesar'
 const legacy=protocol.nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{personaId,compactExpress:true,relaxPreferences:true})
 const runtime=presentation(legacy,null,personaId)
 assert.equal(runtime.releaseId,editions.FRESH_EXPRESS_SCENARIO_RELEASE)
 assert.equal(runtime.protocolSessionId,'express_relax_caesar')
 assert.equal(runtime.voicePlan.durationSeconds,480)
 const attunedScope={sessionId:id,attemptId:'caesar-fresh',revision:1,releaseId:runtime.releaseId,coachId:personaId,locale,readinessVerified:true}
 const capture=protocol.createNativeRehearsalCapture(id,runtime,{attunedScope})
 assert.ok(capture.startCue().realtimeInput.text.includes(runtime.fields[0].question))
 capture.noteAudio();capture.playbackStart()
 capture.observe({outputTranscription:{text:runtime.fields[0].question},turnComplete:true},100)
 capture.playbackEnd()
 const shot=capture.observe({inputTranscription:{text:locale==='ru'?'устал':'tired',finished:true},turnComplete:true},200,{humanSpeech:true})
 const ui=presentation(runtime,shot,personaId)
 assert.equal(ui.releaseId,runtime.releaseId)
 assert.equal(protocol.nativeRehearsalStageRail(ui,shot).recorded,1)
 const cfg={sessionId:id,accountId:owner,spec:runtime,...opts,save:async d=>({...d,revision:d.revision+1})}
 try{
  const writer=saved.nativeReviewedSaveSession({...cfg,create:()=>saved.createNativeReviewedAutosave(cfg)})
  assert.ok(writer.setEntryCheck(shot,{action:'new',source:'automatic'}))
  assert.ok(writer.approveMany(shot,shot.rows))
  assert.ok(await writer.flush())
  const panel=saved.nativeReviewedSaveSession({...cfg,spec:ui,create:()=>assert.fail('expected the existing Caesar protocol writer')})
  assert.equal(panel,writer)
  assert.deepEqual(panel.status().saved,shot.rows)
 }finally{saved.clearNativeReviewedSaveSessions(owner)}
 const historical=presentation(runtime,protocol.createNativeRehearsalCapture(id,legacy).snapshot(),personaId)
 assert.equal(historical.protocolSessionId,'anti_stress_mini_caesar')
 assert.equal(historical.voicePlan.durationSeconds,180)
 assert.equal(historical.releaseId,undefined)
}
for(const coachId of ['mira','harry','sofia','alex','merlin','genie','max'])for(const locale of ['ru','en'])for(const edition of [editions.ACTIVE_EXPRESS_SCENARIO_RELEASE,editions.PREVIOUS_EXPRESS_SCENARIO_RELEASE,undefined]){
 const owner=coachId+locale+String(edition)
 const options={personaId:coachId,compactExpress:true,relaxPreferences:true}
 const runtime=edition?protocol.nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:edition}):protocol.nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,options)
 const row={fieldId:runtime.fields[0].id,label:runtime.fields[0].label,status:'candidate',value:runtime.fields[0].options[0].value}
 const snapshot={...protocol.createNativeRehearsalCapture(id,runtime).snapshot(),rows:[row],resumeCursor:'opening_preference'}
 const note={...protocol.nativeRehearsalJournalDraft(snapshot,{timezone:'UTC',localDay:'2026-12-08'}),revision:3}
 const cfg={sessionId:id,accountId:owner,timezone:'UTC',localDay:'2026-12-08',save:async d=>({id:d.id,revision:d.revision+1})}
 const controller=saved.nativeReviewedSaveSession({...cfg,spec:runtime,create:()=>saved.createNativeReviewedAutosave({...cfg,spec:runtime,restored:note})})
 try {
  const ui=presentation(runtime,snapshot,coachId)
  assert.equal(ui.releaseId,runtime.releaseId)
  assert.equal(protocol.nativeRehearsalStageRail(ui,snapshot).recorded,1)
  const panel=saved.nativeReviewedSaveSession({...cfg,spec:ui,create:()=>saved.createNativeReviewedAutosave({...cfg,spec:ui})})
  assert.equal(panel,controller)
  assert.equal(panel.status().saved.length,1)
 }finally{saved.clearNativeReviewedSaveSessions(owner)}
}
for(const locale of ['ru','en'])for(const performer of ['mira','max'])for(const edition of [null,clarity.NATIVE_ATTUNED_CLARITY_EDITION]){
 const runtime={...protocol.nativeRuntimeScenarioSpec('clarity','clarity_day_1',locale,{personaId:'mira',compactExpress:true,dialogueEdition:edition}),activeCoachId:performer}
 const snapshot={...protocol.createNativeRehearsalCapture(id,runtime).snapshot(),activeCoachId:performer}
 const ui=presentation(runtime,snapshot,performer)
 assert.equal(ui.releaseId,runtime.releaseId)
 assert.equal(ui.resumeCoachId,'mira')
 assert.equal(ui.activeCoachId,performer)
 const review={accountId:owner,personaId:performer,spec:runtime}
 assert.equal(presentation(runtime,snapshot,performer,review),runtime,'closed review retains its exact pinned specification')
 assert.notEqual(presentation(runtime,snapshot,performer,{...review,accountId:'another-owner'}),runtime,'another account cannot supply the review specification')
}

})


test('verified informational promotion requires exact saved raw evidence and never approves consent or replaces a manual correction',async()=>{
 for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max','caesar'])for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const field=spec.fields.find(f=>f.id==='opening_preference'),permission=spec.fields.find(f=>f.id==='start_permission')
  const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}
  const gate={fieldId:permission.id,label:permission.label,status:'candidate',value:permission.options[0].value}
  const base=createNativeRehearsalCapture(id,spec).snapshot(),snapshot={...base,rows:[row,gate]}
  let note=null
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...opts,save:async draft=>(note={...draft,revision:draft.revision+1})})
  assert.equal(controller.setEntryCheck(base,{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),true)
  const applied=new Map(),raw={state:'saved',fullyRetained:true,eventCount:4,recheck:{scope:recheckNativeDraftHistory(id,spec,[]).scope,events:4,rows:[row,gate],fieldEvidence:{[row.fieldId]:{sequence:3},[gate.fieldId]:{sequence:1}},attempts:[{fieldId:row.fieldId,sequence:3,state:'candidate',settled:true},{fieldId:gate.fieldId,sequence:1,state:'candidate',settled:true}]}}
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,true,{...raw,state:'pending'},applied),true)
  assert.equal(controller.status().reviewed.length,0)
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,false,raw,applied),true)
  assert.equal(controller.status().reviewed.length,0)
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,true,raw,applied),true)
  assert.equal(await controller.flush(),true)
  assert.deepEqual(controller.status().saved,[row])
  const corrected={...row,value:field.options[1].value},next={...base,rows:[corrected]}
  const later={...raw,eventCount:6,recheck:{scope:raw.recheck.scope,events:6,rows:[corrected],fieldEvidence:{[row.fieldId]:{sequence:5}},attempts:[{fieldId:row.fieldId,sequence:5,state:'candidate',settled:true}]}}
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,next,controller,true,later,applied),true)
  assert.equal(await controller.flush(),true)
  assert.deepEqual(controller.status().saved,[corrected])
  assert.equal(controller.approve(snapshot,row.fieldId,row.value,row.status),true)
  assert.equal(await controller.flush(),true)
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,next,controller,true,later,applied),true)
  assert.equal(await controller.flush(),true)
  assert.deepEqual(controller.status().saved,[row])
  assert.ok(note)
  controller.close()
 }
})

function acknowledgedRaw(spec,events,history=null){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex:0,
  events:events.map((event,index)=>({sequence:index+1,atMs:Date.parse('2026-12-08T12:00:00Z')+index,...event}))})
 const entry={id:other,revision:1,kind:'note',goalId:null,locale:spec.locale,...opts,tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}
 history?.push(entry)
 return {state:'saved',fullyRetained:true,eventCount:events.length,recheck:recheckNativeDraftHistory(id,spec,[entry])}
}

test('all native coaches save the same reviewed wording from live capture through acknowledged raw to the canonical protocol',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const program of ['clarity','anti-stress']){
  const build=()=>program==='clarity'
   ?nativeRehearsalProtocolSpec(program,'clarity_day_1',locale,{personaId,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
   :nativeRuntimeScenarioSpec(program,'anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const supported=program==='clarity'?nativeAttunedClaritySupported(program,'clarity_day_1',personaId,locale,NATIVE_ATTUNED_CLARITY_EDITION):nativeMiniScenarioSupported(personaId,locale)
  if(!supported){
   assert.throws(build,program==='clarity'?/NATIVE_ATTUNED_CLARITY_INVALID/:/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
   continue
  }
  const spec=build()
  const field=spec.fields.find(value=>value.id===(program==='clarity'?'situation':'opening_preference'))
  const question=program==='clarity'?(locale==='ru'?'Какую часть этой темы можно рассмотреть подробнее?':'What part of this topic could we explore in more detail?'):
   (locale==='ru'?'Как вы себя сейчас чувствуете?':'How are you feeling right now?')
  const answer=program==='clarity'?(locale==='ru'?'Распределение времени в нейтральном примере':'Time management in a neutral example'):field.options[0].value
  const cursor=program==='clarity'?'f'+spec.fields.indexOf(field):field.id
  const capture=createNativeRehearsalCapture(id,spec,{resumeCursor:cursor,navigationConfirmed:true}),base=capture.snapshot()
  capture.observe({outputTranscription:{text:question},turnComplete:true},1)
  capture.observe({inputTranscription:{text:answer,finished:true},turnComplete:true},2)
  const live=capture.snapshot(),row=live.rows.find(value=>value.fieldId===field.id)
  assert.equal(row?.value,answer,personaId+' '+locale+' '+program)
  let note=null
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...opts,save:async draft=>(note={...draft,revision:draft.revision+1})})
  assert.equal(controller.setEntryCheck(base,{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),true)
  const before=controller.status(),events=[{coach:question},{client:answer,inputFinal:true}],provisional=acknowledgedRaw(spec,events)
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,live,controller,true,provisional,new Map()),true)
  assert.deepEqual(controller.status().saved,[],'a final caption alone is not a completed reply')
  const complete=acknowledgedRaw(spec,[...events,{client:answer}])
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,live,controller,true,{...complete,state:'pending'},new Map()),true)
  assert.deepEqual(controller.status().saved,[],'raw storage must acknowledge before canonical storage')
  assert.equal(nativeAutoSaveVerifiedProtocol(spec,live,controller,true,complete,new Map()),true)
  assert.equal(await controller.flush(),true)
  assert.deepEqual(controller.status().saved,[row])
  assert.deepEqual(readNativeCheckpoint(note,spec).rows,[row],'a reload sees the same canonical field and literal value')
  assert.equal(controller.status().savedCursor,before.savedCursor,'saving a response cannot fabricate session progression')
  assert.equal(controller.status().savedEntryCheck,before.savedEntryCheck)
  assert.ok(controller.status().saved.every(value=>nativeVerifiedInformationalField(spec,spec.fields.find(field=>field.id===value.fieldId))))
  controller.close()
 }
})

async function automaticFixture(){
 const f=fixture(),writes=[],applied=new Map();let note=null,hold=null
 const saver=createNativeJournalSaver(async(_path,body,method,scope)=>{
  assert.equal(scope.accountId,owner)
  if(method==='GET')return {entry:note}
  if(hold){const wait=hold;hold=null;await wait.promise}
  assert.equal(body.revision,note?.revision??0,'automatic updates and retractions retain the existing CAS sequence')
  const {operationId,...value}=body;assert.ok(operationId)
  note={...value,revision:body.revision+1};writes.push(structuredClone(note))
  return {saved:true,entry:note}
 },owner,f.spec,{outbox:f.outbox})
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,stage:saver.stage,save:saver.save})
 assert.equal(controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'}),true)
 assert.equal(await controller.flush(),true)
 const field=f.spec.fields.find(field=>field.id==='opening_preference')
 const row=index=>({fieldId:field.id,label:field.label,status:'candidate',value:field.options[index].value})
 const turn=index=>[{coach:field.question},{client:field.options[index].value,inputFinal:true},{client:field.options[index].value}]
 const promote=(events,rows=[row(0)],rawPatch={})=>nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows},controller,true,{...acknowledgedRaw(f.spec,events),...rawPatch},applied)
 return {...f,controller,applied,row,turn,promote,writes,note:()=>note,holdNext:()=>{hold=deferred();return hold}}
}

test('resuming preserves a declined candidate in the draft without automatically approving it',async()=>{
 const f=await automaticFixture(),history=[],initial=f.turn(0)
 const raw=acknowledgedRaw(f.spec,initial,history),row=f.row(0)
 assert.equal(f.controller.exclude({...f.snapshot,rows:[row]},row.fieldId,row.value,row.status),true)
 assert.equal(f.promote(initial),true)
 assert.equal(await f.controller.flush(),true)
 const restored=f.note()
 f.controller.close()
 const recorder=createNativeDraftRecorder({accountId:owner,sessionId:id,spec:f.spec,history,...opts})
 const controller=createNativeReviewedAutosave({accountId:owner,sessionId:id,spec:f.spec,restored,...opts,
  save:async draft=>({...draft,revision:draft.revision+1})})
 assert.deepEqual(recorder.state().recheck.rows,raw.recheck.rows)
 assert.equal(recorder.state().historicalEventCount,initial.length)
 assert.ok(controller.status().savedEntryCheck)
 const save=(state,rows)=>nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows},controller,true,state,new Map())
 assert.equal(save(recorder.state(),[row]),true)
 assert.equal(await controller.flush(),true)
 assert.deepEqual(controller.status().saved,[])
 const next=acknowledgedRaw(f.spec,[...initial,...f.turn(1)])
 assert.equal(save({...next,historicalEventCount:recorder.state().historicalEventCount},[f.row(1)]),true)
 assert.equal(await controller.flush(),true)
 assert.deepEqual(controller.status().saved,[f.row(1)])
 controller.close()
})

test('a late recheck cannot insert or retract an answer in a different session or scenario',async()=>{
 const f=await automaticFixture(),{controller}=f
 const first=acknowledgedRaw(f.spec,f.turn(0))
 const later=acknowledgedRaw(f.spec,[...f.turn(0),{inputRejected:true}])
 const send=(source,scope)=>nativeAutoSaveVerifiedProtocol(f.spec,f.snapshot,controller,true,
  {...source,recheck:{...source.recheck,scope}},f.applied)
 const exact=first.recheck.scope
 for(const scope of [undefined,...Object.keys(exact).map(k=>({...exact,[k]:k==='sessionId'?other:'mismatched'}))]){
  assert.equal(send(first,scope),false)
  assert.equal(send(later,scope),false)
 }
 assert.deepEqual(controller.status().reviewed,[])
 assert.equal(f.promote(f.turn(0)),true)
 assert.equal(await controller.flush(),true)
 const writes=f.writes.length
 assert.equal(send(later,{...exact,sessionId:other}),false)
 assert.equal(await controller.flush(),true)
 assert.equal(f.writes.length,writes)
 assert.deepEqual(controller.status().saved,[f.row(0)])
 controller.close()
})

test('acknowledged raw invalidation retracts only automatic information through the existing durable CAS queue',async()=>{
 const f=await automaticFixture(),{controller}=f
 const gateField=f.spec.fields.find(field=>field.id==='start_permission'),gate={fieldId:gateField.id,label:gateField.label,status:'candidate',value:gateField.options[0].value}
 assert.equal(controller.approve({...f.snapshot,rows:[gate]},gate.fieldId,gate.value,gate.status),true)
 assert.equal(controller.setTension(f.snapshot,'before',6,'general'),true)
 assert.equal(controller.setCoachRating(f.snapshot,4),true)
 assert.equal(controller.setCursor(f.snapshot,'opening_preference',12),true)
 await controller.flush()
 const initial=f.turn(0),invalid=[...initial,{inputRejected:true}]
 assert.equal(f.promote(initial),true);await controller.flush()
 const before=controller.status(),count=f.writes.length
 for(const patch of [{state:'pending'},{fullyRetained:false},{eventCount:invalid.length+1}]){
  assert.equal(f.promote(invalid,[],patch),true);await controller.flush()
  assert.ok(controller.status().saved.some(row=>row.fieldId===f.row(0).fieldId))
 }
 assert.equal(f.writes.length,count,'no mutation from incomplete or stale recheck evidence')
 assert.equal(f.promote(invalid,[]),true);assert.equal(await controller.flush(),true)
 const status=controller.status(),checkpoint=readNativeCheckpoint(f.note(),f.spec)
 assert.deepEqual(status.saved,[gate]);assert.deepEqual(checkpoint.rows,[gate]);assert.deepEqual(status.excluded,[])
 assert.deepEqual(status.savedTension,before.savedTension);assert.equal(status.savedCoachRating,before.savedCoachRating)
 assert.equal(status.savedCursor,before.savedCursor);assert.equal(status.savedElapsed,before.savedElapsed)
 assert.equal(status.savedEntryCheck,before.savedEntryCheck)
 assert.equal(status.automatic[0].revoked,true);assert.equal(f.applied.size,0)
 assert.equal(f.records.size,0,'all acknowledged canonical operations retire exactly')
 assert.equal(f.promote(initial),true);await controller.flush()
 assert.deepEqual(controller.status().saved,[gate],'an old raw acknowledgement cannot restore the revoked source')
 controller.close()
})

test('manual same-value approval and restored history cannot be replaced or revoked by automatic provenance',async()=>{
 const f=await automaticFixture(),{controller}=f,initial=f.turn(0),later=[...initial,...f.turn(1)]
 assert.equal(f.promote(initial),true);await controller.flush()
 const automatic=controller.status().automatic[0]
 assert.equal(controller.approve({...f.snapshot,rows:[f.row(0)]},f.row(0).fieldId,f.row(0).value,'candidate'),true)
 assert.equal(controller.status().automatic.length,0,'even unchanged manual approval takes ownership')
 assert.ok(controller.status().manualFields.includes(f.row(0).fieldId))
 f.applied.set(f.row(0).fieldId,automatic)
 assert.equal(f.promote(later,[f.row(1)]),true);await controller.flush()
 assert.deepEqual(controller.status().saved,[f.row(0)])
 assert.equal(f.promote([...later,{inputRejected:true}],[]),true);await controller.flush()
 assert.deepEqual(controller.status().saved,[f.row(0)])
 const saved=f.note();controller.close()
 let written=0
 const restored=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,restored:saved,save:async draft=>{written++;return {...draft,revision:draft.revision+1}}})
 const forged=new Map([[f.row(0).fieldId,automatic]])
 assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[f.row(1)]},restored,true,acknowledgedRaw(f.spec,later),forged),true)
 assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[]},restored,true,acknowledgedRaw(f.spec,[...later,{inputRejected:true}]),forged),true)
 await restored.flush();assert.equal(written,0);assert.deepEqual(restored.status().saved,[f.row(0)])
 restored.close()
})

test('a newer wording variant revokes stale automatic evidence while manual and historical ownership survives',async()=>{
 const f=await automaticFixture(),initial=f.turn(0),question='How are you feeling right now?'
 const later=[...initial,{coach:question},{client:f.row(1).value,inputFinal:true},{client:f.row(1).value}]
 assert.equal(f.promote(initial),true);await f.controller.flush()
 assert.equal(f.promote(later,[f.row(0)]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[],'an older live value cannot keep obsolete automatic verification')
 assert.equal(f.controller.status().automatic[0].revoked,true)
 assert.equal(f.promote(later,[f.row(1)]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[f.row(1)],'the live agreed, settled wording variant becomes the corrected canonical answer')
 assert.equal(f.controller.approve({...f.snapshot,rows:[f.row(1)]},f.row(1).fieldId,f.row(1).value,'candidate'),true)
 await f.controller.flush()
 const invalid=[...later,{coach:question},{client:'Not sure'}]
 assert.equal(f.promote(invalid,[]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[f.row(1)],'an unresolved automated correction cannot delete a manual decision')
 const historical=f.note();f.controller.close()
 let writes=0
 const restored=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,restored:historical,save:async draft=>{writes++;return {...draft,revision:draft.revision+1}}})
 assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[]},restored,true,acknowledgedRaw(f.spec,invalid),new Map()),true)
 await restored.flush()
 assert.deepEqual(restored.status().saved,[f.row(1)])
 assert.equal(writes,0,'historical approval has no current-runtime automatic provenance')
 restored.close()
})

test('cancelled review restores the displayed answer without silently re-promoting revoked automatic provenance',async()=>{
 const f=await automaticFixture(),initial=f.turn(0)
 assert.equal(f.promote(initial),true);await f.controller.flush()
 const original=f.row(0),fieldIndex=f.spec.fields.findIndex(field=>field.id===original.fieldId)
 const reviewing=[...initial,{client:'Please return to field '+(fieldIndex+1)}]
 assert.equal(f.promote(reviewing,[]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[])
 const cancelled=[...reviewing,{client:'Never mind'}],raw=acknowledgedRaw(f.spec,cancelled)
 assert.deepEqual(raw.recheck.rows,[original])
 assert.deepEqual(raw.recheck.invalidatedFieldIds,[])
 assert.equal(f.promote(cancelled,[original]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[],'cancellation is not new verified evidence for an already revoked automatic source')
 assert.equal(f.controller.status().automatic[0].revoked,true)
 assert.equal(f.controller.approve({...f.snapshot,rows:[original]},original.fieldId,original.value,original.status),true)
 await f.controller.flush()
 const saved=f.note()
 assert.equal(f.promote(reviewing,[]),true);await f.controller.flush()
 assert.equal(f.promote(cancelled,[original]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[original],'the explicit manual decision remains owned by the user')
 assert.deepEqual(nativeReviewedPresentation({...f.snapshot,rows:[],invalidatedFieldIds:[]},f.controller.status().saved).rows,[original])
 f.controller.close()
 const restored=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,restored:saved,save:async()=>assert.fail('review cancellation must not rewrite a historical approved answer')})
 assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[]},restored,true,acknowledgedRaw(f.spec,reviewing),new Map()),true)
 assert.equal(nativeAutoSaveVerifiedProtocol(f.spec,{...f.snapshot,rows:[original]},restored,true,raw,new Map()),true)
 await restored.flush()
 assert.deepEqual(nativeReviewedPresentation({...f.snapshot,rows:[],invalidatedFieldIds:[]},restored.status().saved).rows,[original])
 restored.close()
})

test('unresolved fields remain visible for clarification without trapping exit when no candidate can be acted on',()=>{
 const f=fixture(),field=f.spec.fields.find(row=>row.id==='opening_preference')
 const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}
 const status={state:'saved',reviewed:[row],saved:[row],excluded:[],pendingOperations:0}
 const empty={...f.snapshot,rows:[],invalidatedFieldIds:[field.id,field.id]}
 const invalid=nativeProtocolReviewState(empty,status)
 assert.equal(invalid.pending,0)
 assert.equal(invalid.unresolved,1)
 assert.equal(invalid.unsaved,0)
 assert.equal(nativeProtocolNavigationBlock(empty,owner,{...invalid,accountId:owner}),null,'no displayed answer means no confirm/skip action is possible')
 assert.equal(nativeProtocolNavigationBlock(empty,owner,null),null,'unresolved-only state cannot trap exit before the review panel mounts')
 assert.equal(nativeProtocolNavigationBlock(empty,owner,{...invalid,accountId:owner,writePending:true},{requireSaved:true}),'save','a real write still needs acknowledgement even without an actionable answer')
 const withPrevious=nativeReviewedPresentation(empty,[row])
 assert.deepEqual(withPrevious.rows,[row],'the prior saved value remains available separately from the current unresolved answer')
 const priorReview=nativeProtocolReviewState(withPrevious,status)
 assert.equal(priorReview.unresolved,1)
 assert.equal(priorReview.pending,0)
 assert.equal(nativeProtocolNavigationBlock(withPrevious,owner,{...priorReview,accountId:owner}),null)
 assert.equal(nativeProtocolNavigationBlock(withPrevious,owner,{...priorReview,accountId:owner,writePending:true},{requireSaved:true}),'save','ordinary durable-write gates remain active')
 const fresh={...row,value:field.options[1].value},corrected={...f.snapshot,rows:[fresh],invalidatedFieldIds:[]}
 const pending=nativeProtocolReviewState(corrected,status)
 assert.equal(pending.pending,1)
 assert.equal(pending.unresolved,0)
 assert.equal(nativeProtocolNavigationBlock(corrected,owner,{...pending,accountId:owner}),'review','a real new candidate still needs confirmation or explicit exclusion')
 const resolved={...f.snapshot,rows:[row],invalidatedFieldIds:[]},review=nativeProtocolReviewState(resolved,status)
 assert.equal(review.pending,0)
 assert.equal(review.unresolved,0)
 assert.equal(nativeProtocolNavigationBlock(resolved,owner,{...review,accountId:owner}),null)
 assert.equal(nativeProtocolReviewState(empty,{...status,deleted:true}).unresolved,0)
})

test('disputed automatic correction stays pending after retraction until live capture independently agrees',async()=>{
 const f=await automaticFixture(),initial=f.turn(0),later=[...initial,...f.turn(1)]
 f.promote(initial);await f.controller.flush()
 assert.equal(f.promote(later,[f.row(0)]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[])
 assert.equal(f.promote(later,[f.row(0)]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[],'a repeated ACK cannot bypass the correction agreement gate')
 assert.equal(f.promote(later,[f.row(1)]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[f.row(1)])
 assert.equal(f.promote([...initial,{inputRejected:true}],[]),true);await f.controller.flush()
 assert.deepEqual(f.controller.status().saved,[f.row(1)],'older invalidation cannot retract a newer settled source')
 f.controller.close()
})

test('retraction while automatic storage is in flight remains ordered and cannot erase a later manual takeover',async()=>{
 const f=await automaticFixture(),initial=f.turn(0),pending=f.holdNext()
 f.promote(initial);await settle()
 assert.equal(f.controller.status().state,'saving')
 f.promote([...initial,{inputRejected:true}],[])
 const manual=f.row(1)
 assert.equal(f.controller.approve({...f.snapshot,rows:[manual]},manual.fieldId,manual.value,manual.status),true)
 pending.resolve();assert.equal(await f.controller.flush(),true)
 assert.deepEqual(readNativeCheckpoint(f.note(),f.spec).rows,[manual])
 assert.deepEqual(f.controller.status().saved,[manual]);assert.equal(f.controller.status().automatic.length,0)
 assert.equal(f.records.size,0)
 f.controller.close()
})

test('automatic information excludes Deep Rest finish consent and every protected field across editions',()=>{
 for(const mode of [undefined,'relax-preferences'])for(const id of ['start_permission','practice_permission','resume_readiness','completion_readiness',
  'practice_followup','practice_credit','reviewed_summary','comfort_rating','safety_risk','tension_score'])
  assert.equal(nativeVerifiedInformationalField({mode},{id,kind:'text',options:['Yes','No']}),false,id+' '+mode)
 assert.equal(nativeVerifiedInformationalField({}, {id:'situation',kind:'text'}),true)
 assert.equal(nativeVerifiedInformationalField({mode:'relax-preferences'},{id:'opening_preference',options:['Calm']}),true)
})

test('Deep Rest readiness to finish is not an automatically approved informational answer',async()=>{
 const {nativeVerifiedInformationalField}=await import('../lib/coaching/native-verified-promotion.mjs')
 for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max'])for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const field=spec.fields.find(f=>f.id==='practice_followup')
  assert.ok(field);assert.equal(nativeVerifiedInformationalField(spec,field),false)
 }
})

test('stalled reviewed journal storage times out on open and transaction, closing late handles',async()=>{
 const original=globalThis.indexedDB
 try{
  const outbox=browserNativeJournalOutbox({storageTimeoutMs:5})
  let opened,closed=0,aborts=0
  const db={close:()=>closed++,transaction:()=>({objectStore:()=>({index:()=>({getAll:()=>({})})}),abort:()=>aborts++})}
  globalThis.indexedDB={open:()=>{opened={result:db};return opened}}
  await assert.rejects(outbox.list('synthetic'),/NATIVE_OUTBOX_STORAGE/)
  opened.onsuccess();assert.equal(closed,1)
  globalThis.indexedDB={open:()=>{const r={result:db};queueMicrotask(()=>r.onsuccess());return r}}
  await assert.rejects(outbox.list('synthetic'),/NATIVE_OUTBOX_STORAGE/)
  assert.equal(aborts,1);assert.equal(closed,2)
 }finally{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original}
})

test('offline flush waits for the latest local write even when the first server retry fails immediately',async()=>{
 const f=fixture(),clock=manualTimers(),later=deferred()
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec:f.spec,...opts,...clock,
  stage:async draft=>draft.revision===0?{draft}:later.promise,save:async()=>{throw new TypeError('offline')}})
 controller.setEntryCheck(f.snapshot,{action:'new',source:'automatic'})
 assert.equal(await controller.flush(),false)
 controller.setElapsed(f.snapshot,12)
 let finished=false
 const saved=controller.flush().then(ok=>{finished=true;return ok})
 await settle();assert.equal(finished,false);assert.equal(controller.status().locallyStaged,1)
 later.resolve({operationId:id})
 assert.equal(await saved,false);assert.equal(controller.status().locallyStaged,2)
 assert.equal(controller.status().savedElapsed,null);controller.close()
})
