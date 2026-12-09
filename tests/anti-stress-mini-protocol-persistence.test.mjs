import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft,nativeRequiredProtocolFields,nativeVisibleProtocolFields,nativeRehearsalStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {recoverNativeJournalOutbox,createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {createNativeReviewedAutosave,nativeReviewedSaveSession,flushNativeReviewedScope,clearNativeReviewedSaveSessions,nativeAutoSaveNeutralProtocol,nativeProtocolReviewState,nativeProtocolNavigationBlock,nativeRecoveryProtocolPreview,findNativeSessionCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import './native-resume-voice-choice.test.mjs'
import './native-protocol-client-review.test.mjs'
import './native-coach-input-gate.test.mjs'
const id='11111111-1111-4111-8111-111111111111',other='33333333-3333-4333-8333-333333333333'
const owner='deletion-fixture-owner',opts={timezone:'UTC',localDay:'2026-12-08'}
const failure=(code,status)=>Object.assign(Error(code),{code,status})
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}}
function fixture(locale='en'){
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:true})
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
 assert.deepEqual(state,{sessionId:id,pending:0,unsaved:0,writePending:false})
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
const expression=source.slice(source.indexOf(' const waitLabel='),source.indexOf(' // Only a genuinely ended canonical seven-lesson'))+'\nspec'
const presentation=(runtime,snapshot,personaId)=>vm.runInNewContext(expression,{...protocol,...saved,...clarity,ru:runtime.locale==='ru',t:{},ids:[runtime.courseSessionId],topic:runtime.courseSessionId,program:runtime.program,locale:runtime.locale,personaId,mini:runtime.mode==='relax-preferences',sampleProtocol:snapshot,useMemo:f=>f()})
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
}

})
