import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {recheckNativeDraftHistory,nativeDraftMatchesSelection} from '../lib/coaching/native-draft-journal.mjs'
import {createNativeReviewedAutosave,nativeAutoSaveVerifiedProtocol,nativeReviewedSaveSession,clearNativeReviewedSaveSessions,nativeCheckpointClosed} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeVerifiedRawReady} from '../lib/coaching/native-verified-promotion.mjs'

const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const pending=source.slice(source.indexOf('const pendingDraftWriters=new Set()'),source.indexOf('const interruptedAttempts='))
const cleanup=source.slice(source.indexOf(' function clean(r){'),source.indexOf(' function stop(r,'))
assert.ok(pending.includes('function finishDraftWriter(')&&pending.includes('function flushPendingDraftWriter('))
assert.ok(cleanup.includes('finishDraftWriter(r)'))
const id='11111111-1111-4111-8111-111111111111',partId='22222222-2222-4222-8222-222222222222'
const owner='synthetic-finalization-owner',context={timezone:'UTC',localDay:'2026-12-09'}
const later=()=>new Promise(resolve=>setImmediate(resolve))
function deferred(){let resolve;const promise=new Promise(done=>{resolve=done});return {promise,resolve}}
function host(){
 const env={nativeAutoSaveVerifiedProtocol,nativeVerifiedRawReady,clearTimeout:()=>{},clearInterval:()=>{},navigator:{},restoreCoachIos27LiveDuplex:()=>{}}
 vm.runInNewContext(pending+'\n'+cleanup+'\nglobalThis.api={clean,finishDraftWriter,flushPendingDraftWriter,tasks:pendingDraftWriters}',env)
 return env.api
}
function makeHistory(spec,events){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex:0,
  events:events.map((event,index)=>({sequence:index+1,atMs:1000+index,...event}))})
 return {meta,entry:{id:partId,revision:1,kind:'note',goalId:null,locale:spec.locale,...context,tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}}
}
async function fixture({spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'}),events,authorize=true}={}){
 const field=spec.fields.find(item=>spec.mode==='relax-preferences'?item.id==='opening_preference':item.kind==='text')
 const value=field.options?.[0].value??(spec.locale==='ru'?'Обычное распределение времени':'An ordinary neutral routine')
 events??=[{coach:field.question},{client:value}]
 const raw=events.length?makeHistory(spec,events):null,history=raw?[raw.entry]:[]
 let checked=recheckNativeDraftHistory(id,spec,history),acknowledged=false,rawFlush=async()=>true,staging=async()=>[],stopped=false,transferable=false,rawState=null,saveFailure=false,saveWait=null,stored=null
 const calls={raw:0,recheck:0,close:0,microphone:0,socket:0},writes=[]
 const base=createNativeRehearsalCapture(id,spec).snapshot(),snapshot={...base,rows:checked.rows.map(row=>({...row}))}
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...context,schedule:()=>0,cancel:()=>{},save:async(draft,_operation,{signal})=>{
  writes.push(structuredClone(draft))
  if(saveFailure)throw saveFailure===true?Object.assign(Error('NETWORK_ERROR'),{code:'NETWORK_ERROR'}):saveFailure
  if(saveWait)await saveWait()
  if(signal.aborted)throw Object.assign(Error('Aborted'),{name:'AbortError'})
  stored={...draft,revision:draft.revision+1};return stored
 }})
 assert.equal(controller.setEntryCheck(base,{action:'new',source:'automatic'}),true)
 assert.equal(await controller.flush(),true)
 writes.length=0
 const writer={
  settleLocal:()=>staging(),
  async flush(){calls.raw++;const saved=await rawFlush();if(saved)acknowledged=true;return saved},
  state:()=>({state:rawState??(acknowledged?(events.length?'saved':'idle'):'pending'),fullyRetained:true,eventCount:events.length,recheck:checked}),
  recheck(){calls.recheck++;checked=recheckNativeDraftHistory(id,spec,history);return checked},
  matches:(selection,sessionId)=>nativeDraftMatchesSelection(raw?.meta??{sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null},selection,sessionId),
  isStopped:()=>stopped,canTransfer:()=>transferable,close(){calls.close++},
 }
 const r={accountId:owner,entryReady:true,pendingRecovery:null,closed:false,autoSaveProtocol:authorize,autoSaveApplied:new Map(),captureSpec:spec,reviewedSave:controller,draftRecorder:writer,
  protocolCapture:{snapshot:()=>snapshot,resetBoundary:()=>{}},socket:{close:()=>{calls.socket++}},stream:{getTracks:()=>[{stop:()=>{calls.microphone++}}]}}
 const api=host()
 return {api,r,spec,field,value,snapshot,controller,writer,writes,calls,
  get stored(){return stored},setRawFlush:fn=>{rawFlush=fn},setStaging:fn=>{staging=fn},setStopped:(stop,transfer)=>{stopped=stop;transferable=transfer},setRawState:value=>{rawState=value},setSaveFailure:value=>{saveFailure=value},setSaveWait:fn=>{saveWait=fn},
  close(){controller.close()}}
}
const taskFor=f=>{const tasks=[...f.api.tasks];assert.equal(tasks.length,1);return tasks[0]}

test('actual cleanup preserves the authorized final attempt and finishes its clean save after a late raw ACK without delaying audio teardown',async()=>{
 const f=await fixture(),ack=deferred()
 f.setRawFlush(()=>ack.promise)
 f.api.clean(f.r)
 const task=taskFor(f)
 assert.equal(f.r.closed,true);assert.equal(f.r.autoSaveProtocol,false)
 assert.equal(f.calls.microphone,1);assert.equal(f.calls.socket,1)
 assert.deepEqual(f.controller.status().saved,[])
 assert.ok(Object.isFrozen(task.finalization));assert.ok(Object.isFrozen(task.finalization.spec))
 assert.ok(Object.isFrozen(task.finalization.snapshot.rows[0]))
 // A later view/runtime replacement cannot redirect the captured write.
 f.r.captureSpec={...f.spec,locale:'ru'}
 f.r.reviewedSave={flush:()=>assert.fail('a replacement controller must not receive the old final answer')}
 f.snapshot.rows[0].value='Changed presentation after teardown'
 await later();assert.equal(f.calls.raw,1);assert.equal(f.writes.length,0)
 ack.resolve(true)
 assert.equal(await task.promise,true)
 assert.deepEqual(f.controller.status().saved.map(row=>row.value),[f.value])
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1)
 assert.equal(f.writes.length,1)
 assert.ok(!Object.hasOwn(f.stored,'draftAttempts'))
 f.close()
})

test('late exact informational answers finish for every public coach and RU/EN native program',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const [program,session] of [
  ['clarity','clarity_day_1'],['clarity','clarity_day_2'],['clarity','clarity_day_3'],
  ['anti-stress','anti_stress_ground'],['anti-stress','anti_stress_calm'],['anti-stress','anti_stress_resource'],['acquaintance','acquaintance_public'],
 ]){
  const spec=nativeRehearsalProtocolSpec(program,session,locale,{personaId}),f=await fixture({spec})
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,true,personaId+' '+locale+' '+session)
  assert.deepEqual(f.controller.status().saved.map(row=>row.fieldId),[f.field.id])
  assert.equal(f.controller.status().saved[0].value,f.value)
  assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('opt-out, pre-entry, recovery and already-closed attempts only drain raw storage',async()=>{
 for(const boundary of ['opt_out','pre_entry','pending_recovery','closed']){
  const f=await fixture()
  if(boundary==='opt_out')f.r.autoSaveProtocol=false
  if(boundary==='pre_entry')f.r.entryReady=false
  if(boundary==='pending_recovery')f.r.pendingRecovery={remaining:30}
  if(boundary==='closed')f.r.closed=true
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(task.finalization,null,boundary)
  assert.equal(await task.promise,true)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.calls.recheck,0);assert.equal(f.writes.length,0)
  assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('removing an account task during staging or raw ACK prevents any later promotion',async()=>{
 for(const boundary of ['staging','raw_ack']){
  const f=await fixture(),gate=deferred()
  if(boundary==='staging')f.setStaging(()=>gate.promise)
  else f.setRawFlush(()=>gate.promise)
  f.api.clean(f.r);const task=taskFor(f)
  await later()
  f.writer.close();f.api.tasks.delete(task)
  gate.resolve(boundary==='staging'?[]:true)
  assert.equal(await task.promise,false,boundary)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.writes.length,0);assert.equal(f.calls.recheck,0)
  assert.equal(f.calls.raw,boundary==='staging'?0:1)
  assert.equal(await f.api.flushPendingDraftWriter(task),false,'a removed task cannot be restarted')
  f.close()
 }
})

test('wrong writer scope or changed task owner cannot receive final automatic approval',async()=>{
 for(const mismatch of ['writer','owner','controller']){
  const f=await fixture(),ack=deferred()
  f.setRawFlush(()=>ack.promise);f.api.clean(f.r);const task=taskFor(f)
  if(mismatch==='writer')f.writer.matches=()=>false
  if(mismatch==='owner')task.accountId='another-account'
  if(mismatch==='controller')f.controller.matchesScope=()=>false
  ack.resolve(true)
  assert.equal(await task.promise,false,mismatch)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.writes.length,0);assert.equal(f.api.tasks.has(task),true)
  f.api.tasks.delete(task);f.close()
 }
})

test('failed raw storage remains retryable and cannot promote until an actual saved recheck exists',async()=>{
 const f=await fixture()
 f.setRawFlush(async()=>false);f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 assert.equal(f.api.tasks.has(task),true);assert.equal(f.calls.close,0)
 assert.deepEqual(f.controller.status().saved,[]);assert.equal(f.calls.recheck,0)
 f.setRawFlush(async()=>true);f.setRawState('pending')
 assert.equal(await f.api.flushPendingDraftWriter(task),false,'a flush response without saved raw state is not evidence')
 assert.equal(f.writes.length,0);assert.equal(f.api.tasks.has(task),true)
 f.setRawState(null)
 assert.equal(await f.api.flushPendingDraftWriter(task),true)
 assert.deepEqual(f.controller.status().saved.map(row=>row.value),[f.value])
 assert.equal(f.api.tasks.size,0);f.close()
})

test('expired authorization transfers staged raw work without automatic clean promotion',async()=>{
 const f=await fixture()
 f.setRawFlush(async()=>false);f.setStopped(true,true)
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,true)
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1)
 assert.equal(f.calls.recheck,0);assert.equal(f.writes.length,0)
 assert.deepEqual(f.controller.status().saved,[]);f.close()
})

test('a failed clean write retains the finalization task until canonical retry succeeds',async()=>{
 const f=await fixture()
 f.setSaveFailure(true);f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 assert.equal(f.api.tasks.has(task),true);assert.equal(f.calls.close,0)
 assert.equal(f.controller.status().state,'error');assert.deepEqual(f.controller.status().saved,[])
 f.setSaveFailure(false)
 assert.equal(await f.api.flushPendingDraftWriter(task),true)
 assert.deepEqual(f.controller.status().saved.map(row=>row.value),[f.value])
 assert.equal(f.controller.status().automatic.length,1)
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1);f.close()
})

test('a verified canonical tombstone retires only the acknowledged raw task and cannot recreate a deleted protocol',async()=>{
 for(const boundary of ['before_finalization','during_promotion']){
  const f=await fixture(),deleted=Object.assign(Error('JOURNAL_ENTRY_DELETED'),{code:'JOURNAL_ENTRY_DELETED',status:410})
  f.setSaveFailure(deleted)
  if(boundary==='before_finalization'){
   assert.equal(f.controller.setCursor(f.snapshot,'f0',1),true)
   assert.equal(await f.controller.flush(),false)
   assert.equal(f.controller.status().deleted,true)
  }
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,true,boundary)
  assert.equal(f.controller.status().deleted,true)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1)
  if(boundary==='before_finalization')assert.equal(f.calls.recheck,0,'a deleted canonical entry is not reconciled')
  assert.equal(f.writes.length,1,'the terminal tombstone cannot trigger another journal write')
  f.close()
 }
})

test('account removal while awaiting canonical flush or deleted staging cannot resume the finalizer',async()=>{
 for(const boundary of ['flush','deleted_staging']){
  const f=await fixture(),gate=deferred(),waiting=deferred()
  if(boundary==='deleted_staging'){
   f.setSaveFailure(Object.assign(Error('JOURNAL_ENTRY_DELETED'),{code:'JOURNAL_ENTRY_DELETED',status:410}))
   assert.equal(f.controller.setCursor(f.snapshot,'f0',1),true)
   assert.equal(await f.controller.flush(),false)
   const settle=f.controller.settleDeleted
   f.controller.settleDeleted=async()=>{waiting.resolve();await gate.promise;return settle()}
  }else f.controller.flush=async()=>{waiting.resolve();await gate.promise;return true}
  const priorWrites=f.writes.length
  f.api.clean(f.r);const task=taskFor(f)
  await waiting.promise
  f.writer.close();f.api.tasks.delete(task);gate.resolve()
  assert.equal(await task.promise,false)
  assert.equal(f.writes.length,priorWrites);assert.equal(f.calls.recheck,0)
  assert.deepEqual(f.controller.status().saved,[])
  f.close()
 }
})

test('explicitly closed controllers retire acknowledged raw work before or during its ACK without a new clean write',async()=>{
 for(const boundary of ['before_raw','during_raw']){
  const f=await fixture(),ack=deferred()
  assert.equal(f.controller.status().closed,false)
  f.setRawFlush(()=>ack.promise)
  if(boundary==='before_raw')f.controller.close()
  f.api.clean(f.r);const task=taskFor(f)
  await later()
  if(boundary==='during_raw')f.controller.close()
  assert.equal(f.controller.status().closed,true)
  ack.resolve(true)
  assert.equal(await task.promise,true,boundary)
  assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1)
  assert.equal(f.calls.recheck,0);assert.equal(f.writes.length,0)
  assert.deepEqual(f.controller.status().saved,[])
 }
})

test('closing the real controller during a technical or final clean flush cannot deadlock or claim a saved answer',async()=>{
 for(const boundary of ['technical_flush','clean_flush']){
  const f=await fixture(),gate=deferred(),waiting=deferred(),before=f.stored
  f.setSaveWait(async()=>{waiting.resolve();await gate.promise})
  if(boundary==='technical_flush')assert.equal(f.controller.setCursor(f.snapshot,'f0',1),true)
  f.api.clean(f.r);const task=taskFor(f)
  await waiting.promise
  assert.equal(f.api.tasks.has(task),true)
  f.controller.close();gate.resolve()
  assert.equal(await task.promise,true,boundary)
  assert.equal(f.controller.status().closed,true)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.stored,before,'the aborted transport never acknowledges the pending write')
  assert.equal(f.writes.length,1)
  assert.equal(f.calls.recheck,boundary==='technical_flush'?0:1)
  assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1)
 }
})

test('a real review-only cache replacement keeps authority while the previous raw finalization retires',async()=>{
 clearNativeReviewedSaveSessions(owner)
 const f=await fixture(),rows=f.spec.fields.map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:field.kind==='rating'?'4':'A confirmed neutral example'}))
 const canonical={...f.snapshot,rows}
 assert.equal(f.controller.approveMany(canonical,rows.map(({fieldId,status,value})=>({fieldId,status,value}))),true)
 assert.equal(f.controller.setCursor(canonical,'complete',30),true)
 assert.equal(await f.controller.flush(),true)
 assert.equal(nativeCheckpointClosed(f.stored,f.spec),true)
 const prior=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec:f.spec,create:()=>f.controller})
 assert.equal(prior,f.controller)
 const ack=deferred(),writeCount=f.writes.length
 f.setRawFlush(()=>ack.promise);f.api.clean(f.r);const task=taskFor(f)
 await later()
 const replacement=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec:f.spec,reviewOnly:true,minimumRevision:f.stored.revision,
  create:()=>createNativeReviewedAutosave({accountId:owner,sessionId:id,spec:f.spec,...context,restored:f.stored,reviewOnly:true,
   save:async()=>assert.fail('the retired automatic writer cannot use the review-only replacement')})})
 assert.notEqual(replacement,prior)
 assert.equal(prior.status().closed,true);assert.equal(replacement.status().closed,false)
 assert.equal(replacement.status().reviewOnly,true)
 ack.resolve(true)
 assert.equal(await task.promise,true)
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.recheck,0)
 assert.equal(f.writes.length,writeCount)
 assert.deepEqual(replacement.status().saved,rows)
 clearNativeReviewedSaveSessions(owner)
})

test('manual correction or exclusion during the raw ACK wait is never overwritten',async()=>{
 for(const decision of ['correct','exclude']){
  const f=await fixture(),ack=deferred()
  f.setRawFlush(()=>ack.promise);f.api.clean(f.r);const task=taskFor(f)
  const manual={...f.snapshot.rows[0],value:'A manually confirmed neutral revision'},manualSnapshot={...f.snapshot,rows:[manual]}
  if(decision==='correct')assert.equal(f.controller.approve(manualSnapshot,manual.fieldId,manual.value,manual.status),true)
  else assert.equal(f.controller.exclude(f.snapshot,f.field.id,f.value,'candidate'),true)
  assert.equal(await f.controller.flush(),true)
  ack.resolve(true);assert.equal(await task.promise,true)
  assert.deepEqual(f.controller.status().saved.map(row=>row.value),decision==='correct'?[manual.value]:[])
  assert.equal(f.controller.status().automatic.length,0)
  assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('final Relax reconciliation never promotes consent for any coach or locale',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true})
  const selected=['start_permission',...(personaId==='caesar'?['coach_reflection']:[]),'opening_preference']
  const events=selected.flatMap(id=>{const field=spec.fields.find(item=>item.id===id);return [{coach:field.question},{client:field.options[0].value}]})
  const f=await fixture({spec,events})
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,true)
  const saved=f.controller.status().saved
  assert.ok(saved.some(row=>row.fieldId==='opening_preference'),personaId+' '+locale)
  assert.ok(saved.every(row=>!row.fieldId.includes('permission')))
  assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('paraphrased or unsettled original replies remain drafts at finalization',async()=>{
 const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'}),field=spec.fields.find(item=>item.kind==='text')
 for(const events of [
  [{coach:'What part of this topic could we explore in more detail?'},{client:'An ordinary neutral routine'}],
  [{coach:field.question},{client:'An ordinary neutral routine',inputFinal:true}],
  [{coach:field.question},{client:'An ordinary neutral routine',inputFinal:true},{inputRejected:true}],
 ]){
  const f=await fixture({spec,events})
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,true)
  assert.deepEqual(f.controller.status().saved,[])
  assert.equal(f.writes.length,0);assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('an authorized attempt with no raw speech drains without inventing a candidate or leaving a permanent task',async()=>{
 const f=await fixture({events:[]})
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,true)
 assert.deepEqual(f.controller.status().saved,[])
 assert.equal(f.writes.length,0);assert.equal(f.api.tasks.size,0);f.close()
})
