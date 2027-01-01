import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {recheckNativeDraftHistory,nativeDraftMatchesSelection} from '../lib/coaching/native-draft-journal.mjs'
import {createNativeReviewedAutosave,nativeAutoSaveVerifiedProtocol,nativeReviewedSaveSession,clearNativeReviewedSaveSessions,nativeCheckpointClosed} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeVerifiedRawReady} from '../lib/coaching/native-verified-promotion.mjs'

const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const pending=source.slice(source.indexOf('const pendingDraftWriters=new Set()'),source.indexOf('const interruptedAttempts='))
const cleanup=source.slice(source.indexOf(' function clean(r){'),source.indexOf(' function stop(r,'))
const notificationStart=source.indexOf('     notify:status=>{')
const notification=source.slice(notificationStart+'     notify:status=>{'.length,source.indexOf('\n     }})',notificationStart))
assert.ok(pending.includes('function finishDraftWriter(')&&pending.includes('function flushPendingDraftWriter('))
assert.ok(cleanup.includes('finishDraftWriter(r)'))
const id='11111111-1111-4111-8111-111111111111',partId='22222222-2222-4222-8222-222222222222'
const owner='synthetic-finalization-owner',context={timezone:'UTC',localDay:'2026-12-09'}
const later=()=>new Promise(resolve=>setImmediate(resolve))
function deferred(){let resolve;const promise=new Promise(done=>{resolve=done});return {promise,resolve}}
function host(r){
 // The original view no longer owns this writer. Its real ACK bridge must run
 // before the presentation guard without reviving the closed live callback.
 const env={r,writer:r.draftRecorder,accountId:r.accountId,draftRecorderRef:{current:null},queueMicrotask,nativeAutoSaveVerifiedProtocol,nativeVerifiedRawReady,clearTimeout:()=>{},clearInterval:()=>{},navigator:{},restoreCoachIos27LiveDuplex:()=>{}}
 vm.runInNewContext(pending+'\n'+cleanup+'\nglobalThis.api={clean,finishDraftWriter,flushPendingDraftWriter,retirePendingDraftWriter,tasks:pendingDraftWriters,notify:status=>{'+notification+'}}',env)
 return env.api
}
function retryClock(){
 let sequence=0
 const timers=new Map()
 return {schedule(fn,delay){const id=++sequence;timers.set(id,{fn,delay});return id},cancel:id=>timers.delete(id),
  async retry(){assert.ok(timers.size>0,'only an existing queue retry may resume');const [id,timer]=timers.entries().next().value;timers.delete(id);timer.fn();await later();await later()},
  get pending(){return timers.size}}
}
function makeHistory(spec,events,{chunkIndex=0,firstSequence=1}={}){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex,
  events:events.map((event,index)=>({sequence:firstSequence+index,atMs:1000+index,...event}))})
 return {meta,entry:{id:partId,revision:1,kind:'note',goalId:null,locale:spec.locale,...context,tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}}
}
async function fixture({spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'}),events,authorize=true,timer=null,historyOptions}={}){
 const field=spec.fields.find(item=>spec.mode==='relax-preferences'?item.id==='opening_preference':item.kind==='text')
 const value=field.options?.[0].value??(spec.locale==='ru'?'Обычное распределение времени':'An ordinary neutral routine')
 events??=[{coach:field.question},{client:value}]
 const raw=events.length?makeHistory(spec,events,historyOptions):null,history=raw?[raw.entry]:[],eventCount=raw?.meta.events.at(-1)?.sequence??0
 let checked=recheckNativeDraftHistory(id,spec,history),acknowledged=false,rawFlush=async()=>true,staging=async()=>[],stopped=false,transferable=false,rawState=null,fullyRetained=true,saveFailure=false,saveWait=null,stored=null
 const calls={raw:0,recheck:0,close:0,microphone:0,socket:0,subscriptions:0,unsubscribed:0},writes=[]
 const base=createNativeRehearsalCapture(id,spec).snapshot(),snapshot={...base,rows:checked.rows.map(row=>({...row}))}
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...context,schedule:timer?.schedule??(()=>0),cancel:timer?.cancel??(()=>{}),save:async(draft,_operation,{signal})=>{
  writes.push(structuredClone(draft))
  if(saveFailure)throw saveFailure===true?Object.assign(Error('NETWORK_ERROR'),{code:'NETWORK_ERROR'}):saveFailure
  if(saveWait)await saveWait()
  if(signal.aborted)throw Object.assign(Error('Aborted'),{name:'AbortError'})
  stored={...draft,revision:draft.revision+1};return stored
 }})
 assert.equal(controller.setEntryCheck(base,{action:'new',source:'automatic'}),true)
 assert.equal(await controller.flush(),true)
 writes.length=0
 const subscribe=controller.subscribe
 controller.subscribe=listener=>{calls.subscriptions++;const remove=subscribe(listener);return()=>{calls.unsubscribed++;remove()}}
 let api=null
 const writer={
  settleLocal:()=>staging(),
  async flush(){calls.raw++;const saved=await rawFlush();if(saved)acknowledged=true;api?.notify(writer.state());return saved},
  state:()=>({state:rawState??(acknowledged?(events.length?'saved':'idle'):'pending'),fullyRetained,eventCount,recheck:checked}),
  recheck(){calls.recheck++;checked=recheckNativeDraftHistory(id,spec,history);api?.notify(writer.state());return checked},
  matches:(selection,sessionId)=>nativeDraftMatchesSelection(raw?.meta??{sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null},selection,sessionId),
  isStopped:()=>stopped,canTransfer:()=>transferable,close(){calls.close++},
 }
 const r={accountId:owner,entryReady:true,pendingRecovery:null,closed:false,autoSaveProtocol:authorize,autoSaveApplied:new Map(),captureSpec:spec,reviewedSave:controller,draftRecorder:writer,
  protocolCapture:{snapshot:()=>snapshot,resetBoundary:()=>{}},socket:{close:()=>{calls.socket++}},stream:{getTracks:()=>[{stop:()=>{calls.microphone++}}]}}
 api=host(r)
 return {api,r,spec,field,value,snapshot,controller,writer,writes,calls,
  get stored(){return stored},setRawFlush:fn=>{rawFlush=fn},setStaging:fn=>{staging=fn},setStopped:(stop,transfer)=>{stopped=stop;transferable=transfer},setRawState:value=>{rawState=value},setFullyRetained:value=>{fullyRetained=value},setSaveFailure:value=>{saveFailure=value},setSaveWait:fn=>{saveWait=fn},
  acknowledgeRaw(){acknowledged=true;rawState=null;api.notify(writer.state())},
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
  const build=()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true})
  if(!nativeMiniScenarioSupported(personaId,locale)){
   assert.throws(build,/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
   continue
  }
  const spec=build()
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

test('late acknowledged known wording corrections supersede an earlier exact answer for every coach and RU/EN',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId}),field=spec.fields.find(item=>item.id==='situation')
  const question=locale==='ru'?'Какую часть этой темы можно рассмотреть подробнее?':'What part of this topic could we explore in more detail?'
  const first=locale==='ru'?'Пример обычного распорядка':'An ordinary routine example'
  const value=locale==='ru'?'Обычное распределение времени':'Everyday time management'
  const f=await fixture({spec,events:[{coach:field.question},{client:first},{coach:question},{client:value}]}),ack=deferred()
  const evidence=f.writer.state().recheck.fieldEvidence[field.id]
  assert.equal(evidence.binding,'wording_variant');assert.equal(evidence.sequence,4)
  f.setRawFlush(()=>ack.promise);f.api.clean(f.r);const task=taskFor(f)
  await later()
  assert.deepEqual(f.controller.status().saved,[],'recognized wording does not bypass pending raw storage')
  assert.equal(f.writes.length,0)
  ack.resolve(true);assert.equal(await task.promise,true)
  assert.deepEqual(f.controller.status().saved.map(row=>row.value),[value],personaId+' '+locale)
  assert.equal(f.controller.status().automatic[0].sequence,4,'the final save owns the latest literal source')
  assert.equal(f.api.tasks.size,0);f.close()
 }
})

test('unrecognized, quoted or unsettled original replies remain drafts at finalization',async()=>{
 const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'}),field=spec.fields.find(item=>item.kind==='text')
 for(const events of [
  [{coach:'What might this general conversation be about?'},{client:'An ordinary neutral routine'}],
  [{coach:'She asked. What part of this topic could we explore in more detail?'},{client:'An ordinary neutral routine'}],
  [{coach:'If someone asked. What part of this topic could we explore in more detail?'},{client:'An ordinary neutral routine'}],
  [{coach:'"What part of this topic could we explore in more detail?"'},{client:'An ordinary neutral routine'}],
  [{coach:'What part of this topic could we explore in more detail?'},{client:'An ordinary neutral routine',inputFinal:true}],
  [{coach:'What part of this topic could we explore in more detail?'},{client:'An ordinary neutral routine',inputFinal:true},{inputRejected:true}],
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

test('a later raw retry ACK resumes the same pending task before the obsolete view guard and coalesces duplicate notifications',async()=>{
 const f=await fixture()
 f.setRawFlush(async()=>false);f.setRawState('error')
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 const first=task.promise,calls=f.calls.raw
 assert.equal(f.calls.subscriptions,1);assert.equal(f.calls.unsubscribed,0)
 f.setRawFlush(async()=>true);f.acknowledgeRaw()
 for(let i=0;i<5;i++)f.api.notify(f.writer.state())
 assert.equal(task.promise,first,'the ACK resumes off the notification stack')
 await later();assert.equal(await task.promise,true)
 assert.notEqual(task.promise,first)
 assert.equal(f.calls.raw,calls+1,'one ACK transition schedules one resume')
 assert.deepEqual(f.controller.status().saved.map(row=>row.value),[f.value])
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.unsubscribed,1)
 const finished=f.calls.raw
 f.api.notify(f.writer.state());await later()
 assert.equal(f.calls.raw,finished,'a retired task cannot be woken')
 f.close()
})

test('the existing canonical retry ACK resumes failed technical or clean finalization without manual retry',async()=>{
 for(const boundary of ['technical','clean']){
  const timer=retryClock(),f=await fixture({timer})
  f.setSaveFailure(true)
  if(boundary==='technical'){
   assert.equal(f.controller.setCursor(f.snapshot,'f0',1),true)
   assert.equal(await f.controller.flush(),false)
  }
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,false)
  assert.equal(f.api.tasks.has(task),true)
  const first=task.promise,failedWrites=f.writes.length
  f.setSaveFailure(false)
  await timer.retry()
  assert.notEqual(task.promise,first,boundary)
  assert.equal(await task.promise,true)
  assert.deepEqual(f.controller.status().saved.map(row=>row.value),[f.value])
  assert.equal(f.writes.length,failedWrites+(boundary==='technical'?2:1),'only queue recovery and the missing answer may write')
  assert.equal(f.api.tasks.size,0);assert.equal(f.calls.unsubscribed,1)
  assert.equal(timer.pending,0);f.close()
 }
})

test('a canonical retry tombstone wakes the pending raw task only to settle deletion and unsubscribe',async()=>{
 const timer=retryClock(),f=await fixture({timer})
 f.setSaveFailure(true);f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 const rechecks=f.calls.recheck,writes=f.writes.length
 f.setSaveFailure(Object.assign(Error('JOURNAL_ENTRY_DELETED'),{code:'JOURNAL_ENTRY_DELETED',status:410}))
 await timer.retry()
 assert.equal(await task.promise,true)
 assert.equal(f.controller.status().deleted,true)
 assert.deepEqual(f.controller.status().saved,[])
 assert.equal(f.calls.recheck,rechecks,'deleted notification never replays candidates')
 assert.equal(f.writes.length,writes+1)
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.unsubscribed,1);f.close()
})

test('canonical notifications cannot bypass a raw retry delay or repeat a failed finalization without a new ACK',async()=>{
 const f=await fixture()
 f.setRawFlush(async()=>false);f.setRawState('error')
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 const before=f.calls.raw
 assert.equal(f.controller.setCursor(f.snapshot,'f0',1),true)
 assert.equal(await f.controller.flush(),true)
 await later()
 assert.equal(f.calls.raw,before,'canonical success cannot send a pending raw write early')
 f.setRawFlush(async()=>true);f.setSaveFailure(true);f.acknowledgeRaw()
 await later();assert.equal(await task.promise,false)
 const after=f.calls.raw,writes=f.writes.length
 for(let i=0;i<5;i++)f.api.notify(f.writer.state())
 await later()
 assert.equal(f.calls.raw,after);assert.equal(f.writes.length,writes,'duplicate saved notifications are not another retry policy')
 f.api.retirePendingDraftWriter(task)
 assert.equal(f.calls.unsubscribed,1);f.close()
})

test('account-switch retirement unsubscribes and cancels an already queued ACK wake',async()=>{
 const f=await fixture()
 f.setRawFlush(async()=>false);f.setRawState('error')
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,false)
 f.setRawFlush(async()=>true);f.acknowledgeRaw()
 f.api.retirePendingDraftWriter(task)
 const before=f.calls.raw
 assert.equal(f.calls.unsubscribed,1)
 await later()
 assert.equal(f.calls.raw,before)
 assert.deepEqual(f.controller.status().saved,[])
 assert.equal(f.writes.length,0)
 f.api.notify(f.writer.state());await later()
 assert.equal(f.calls.raw,before);f.close()
})

test('an immutable saved replay with missing earlier sequences retires for manual review without admitting incomplete evidence',async()=>{
 const f=await fixture({historyOptions:{chunkIndex:1,firstSequence:4}})
 assert.equal(f.writer.state().eventCount,5)
 assert.equal(f.writer.state().recheck.events,2)
 f.api.clean(f.r);const task=taskFor(f)
 assert.equal(await task.promise,true)
 const raw=f.writer.state()
 assert.equal(raw.state,'saved');assert.equal(raw.fullyRetained,true)
 assert.equal(nativeVerifiedRawReady(f.controller.status(),raw),false,'a missing prefix remains ineligible for automatic evidence')
 assert.equal(raw.recheck.attempts[0].text,f.value,'original text remains available to manual review')
 assert.deepEqual(f.controller.status().saved,[])
 assert.equal(f.writes.length,0)
 assert.equal(f.api.tasks.size,0);assert.equal(f.calls.close,1);assert.equal(f.calls.unsubscribed,1)
 f.close()
})

test('replay evidence gaps cannot retire pending, errored, unretained or unacknowledged raw work',async()=>{
 for(const boundary of ['pending','error','unretained','failed_flush']){
  const f=await fixture({historyOptions:{chunkIndex:1,firstSequence:4}})
  if(boundary==='pending'||boundary==='error')f.setRawState(boundary)
  if(boundary==='unretained')f.setFullyRetained(false)
  if(boundary==='failed_flush')f.setRawFlush(async()=>false)
  f.api.clean(f.r);const task=taskFor(f)
  assert.equal(await task.promise,false,boundary)
  assert.equal(f.api.tasks.has(task),true);assert.equal(f.calls.close,0)
  assert.deepEqual(f.controller.status().saved,[]);assert.equal(f.writes.length,0)
  f.api.retirePendingDraftWriter(task);f.close()
 }
})
