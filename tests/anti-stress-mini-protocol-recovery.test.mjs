import {DEEP_REST_RELEASE,isDeepRestRelease} from '../lib/coaching/express-deep-rest.mjs'
import {TRUST_FIRST_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeRequiredProtocolFields,createNativeRehearsalCapture,nativeRehearsalJournalDraft} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave,readNativeCheckpoint,findNativeSessionCheckpoint,nativeCheckpointClosed,nativeRecoveryCursor} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {expressRelaxResumeReadiness,expressRelaxResumeField} from '../lib/coaching/express-relax-resume.mjs'
import {geminiOwnerPracticeWindow,geminiLiveNativeResumeMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {nativeElapsedTag} from '../lib/coaching/native-attempt-clock.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import './native-closed-draft-review.test.mjs'
import {readFileSync} from 'node:fs'
const id='12345678-1234-4234-8234-123456789abc',accountId='recovery-fixture'
function scopes(){
 const result=[]
 for(const locale of ['ru','en'])for(const coach of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const releaseId of coach==='caesar'?[undefined]:[undefined,ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const options={personaId:coach,relaxPreferences:true,compactExpress:true}
  result.push(releaseId?nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:releaseId}):nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,options))
 }
 return result
}
const row=(spec,id,index=0,status='candidate')=>{const field=spec.fields.find(field=>field.id===id);return {fieldId:id,label:field.label,status,value:status==='skipped'?'':field.options[index].value}}
function note(spec,rows,cursor,elapsed=30){
 const snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows,resumeCursor:cursor}
 const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'UTC',localDay:'2026-12-08'})
 return {...draft,tags:[...draft.tags,nativeElapsedTag(elapsed,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId))],revision:3}
}
const find=(spec,entry)=>findNativeSessionCheckpoint({accountId,spec,fetcher:async(_path,_body,_method,scope)=>{assert.equal(scope.accountId,accountId);return {entries:[entry],nextCursor:null}}})

test('all Mini editions resume unsaved earlier fields while preserving the stored checkpoint, revision and time',async()=>{
 for(const spec of scopes()){
  const entry=note(spec,[row(spec,'start_permission')],'practice_permission')
  const recovery=await find(spec,entry)
  const target=nativeRequiredProtocolFields(spec).find(field=>field.id!=='start_permission').id
  assert.equal(recovery.kind,'resume')
  assert.equal(recovery.entry.id,id);assert.equal(recovery.entry.revision,3)
  assert.equal(recovery.cursor,'practice_permission');assert.equal(recovery.elapsed,30)
  assert.equal(recovery.remaining,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId)-30)
  assert.equal(nativeRecoveryCursor(recovery,spec),target)
  assert.equal(recovery.continueAt,expressRelaxResumeField(target,{compactExpress:true}))
  const capture=createNativeRehearsalCapture(id,spec,{resumeCursor:nativeRecoveryCursor(recovery,spec)})
  const cue=JSON.stringify(geminiLiveNativeResumeMessage(spec,target))
  assert.ok(cue.includes('CONTINUE_AT='+target));assert.ok(!cue.includes(id))
  let at=1
  assert.equal(capture.canPractice(),false)
  capture.observe({outputTranscription:{text:expressRelaxResumeReadiness(spec.locale)},turnComplete:true},at++)
  const readiness=capture.observe({inputTranscription:{text:spec.locale==='ru'?'Да':'Yes'},turnComplete:true},at++)
  assert.equal(readiness.rows[0].fieldId,'start_permission')
  assert.equal(capture.canPractice(),false)
  const field=spec.fields.find(field=>field.id===target)
  capture.observe({outputTranscription:{text:field.question},turnComplete:true},at++)
  const answer=capture.observe({inputTranscription:{text:field.options[0].value},turnComplete:true},at++)
  assert.ok(answer.rows.some(row=>row.fieldId===target))
  assert.equal(capture.canPractice(),false)
 }
})

test('an empty completed cursor remains recoverable without inventing answers or changing original metadata',async()=>{
 for(const spec of scopes()){
  const entry=note(spec,[],'complete')
  assert.ok(readNativeCheckpoint(entry,spec))
  assert.equal(nativeCheckpointClosed(entry,spec),false)
  const recovery=await find(spec,entry)
  assert.equal(recovery.kind,'resume');assert.equal(recovery.cursor,'complete')
  const target=nativeRequiredProtocolFields(spec).find(field=>field.id!=='start_permission').id
  assert.equal(nativeRecoveryCursor(recovery,spec),target)
  let wire=null
  const controller=createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone:'UTC',localDay:'2026-12-08',restored:entry,save:async draft=>{wire={...draft,revision:draft.revision+1};return {id,revision:wire.revision}}})
  const snapshot=createNativeRehearsalCapture(id,spec,{resumeCursor:target}).snapshot()
  assert.equal(controller.setEntryCheck(snapshot,{action:'continue',source:'voice',checkpoint:recovery}),true)
  assert.equal(await controller.flush(),true)
  const stored=readNativeCheckpoint(wire,spec)
  assert.equal(stored.cursor,'complete');assert.equal(stored.elapsed,30)
  assert.deepEqual(stored.rows,[])
  assert.equal(stored.entryCheck.previousCursor,'complete')
  assert.equal(stored.entryCheck.previousRevision,3)
  assert.equal(stored.entryCheck.previousElapsed,30)
  controller.close()
  const expired=await find(spec,note(spec,[],'complete',geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId)))
  assert.equal(expired.kind,'resume');assert.equal(expired.remaining,0)
 }
})

test('saved refusals and fully covered Mini attempts remain closed, including historical Samir',async()=>{
 for(const spec of scopes()){
  for(const rows of [[row(spec,'start_permission',1)],[row(spec,'start_permission',0,'skipped')],[row(spec,'start_permission'),row(spec,'neutral_anchor',0,'skipped')],[row(spec,'start_permission'),row(spec,'practice_permission',1)],[row(spec,'start_permission'),row(spec,'practice_permission',0,'skipped')],nativeRequiredProtocolFields(spec).map(field=>row(spec,field.id))]){
   const entry=note(spec,rows,'complete')
   assert.equal(nativeCheckpointClosed(entry,spec),true)
   assert.equal((await find(spec,entry)).kind,'new')
  }
  if(isDeepRestRelease(spec.releaseId)){
   const required=nativeRequiredProtocolFields(spec).map(field=>row(spec,field.id));const unfinished=required.filter(r=>r.fieldId!=='practice_followup');
   for(const rows of [unfinished,[...unfinished,row(spec,'practice_followup',1)],[...unfinished,row(spec,'practice_followup',0,'skipped')]]){
    const entry=note(spec,rows,'complete');assert.equal(nativeCheckpointClosed(entry,spec),false);assert.equal((await find(spec,entry)).kind,'resume')
   }
  }
  const partial=note(spec,[row(spec,'practice_feedback')],'complete')
  assert.equal(nativeCheckpointClosed(partial,spec),false)
  assert.equal((await find(spec,partial)).kind,'resume')
 }
})

test('recovery target rejects altered evidence and keeps generic Clarity progress unchanged',async()=>{
 const spec=scopes()[0],entry=note(spec,[],'complete'),recovery=await find(spec,entry)
 for(const patch of [{cursor:'opening_preference'},{elapsed:31},{entry:{...entry,text:entry.text+' altered'}}])assert.throws(()=>nativeRecoveryCursor({...recovery,...patch},spec),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
 for(const locale of ['ru','en']){
  const generic=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const old=note(generic,[],'f2'),found=await find(generic,old)
  assert.equal(nativeRecoveryCursor(found,generic),'f2')
 }
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(host.includes('r.resumeCursor=nativeRecoveryCursor(recovery,captureSpec)'))
 assert.ok(host.includes("r.entryData={action:action??'new',source,checkpoint:action?recovery:null}"))
 assert.ok(host.includes("action==='continue'&&r.pendingRecovery.remaining===0"))
})

test('fresh readiness does not hide a later missing field or restart already saved earlier questions',async()=>{
 for(const spec of scopes()){
  const rows=nativeRequiredProtocolFields(spec).filter(field=>!['start_permission','practice_feedback'].includes(field.id)).map(field=>row(spec,field.id))
  const recovery=await find(spec,note(spec,rows,'complete'))
  assert.equal(recovery.kind,'resume')
  assert.equal(recovery.cursor,'complete')
  assert.equal(nativeRecoveryCursor(recovery,spec),'practice_feedback')
  assert.equal(recovery.continueAt,'practice_feedback')
  const capture=createNativeRehearsalCapture(id,spec,{resumeCursor:nativeRecoveryCursor(recovery,spec)})
  capture.observe({outputTranscription:{text:expressRelaxResumeReadiness(spec.locale)},turnComplete:true},1)
  capture.observe({inputTranscription:{text:spec.locale==='ru'?'Да':'Yes'},turnComplete:true},2)
  assert.equal(capture.canPractice(),false)
  assert.equal(capture.checkpointCursor(),'practice_feedback')
  const field=spec.fields.find(field=>field.id==='practice_feedback')
  capture.observe({outputTranscription:{text:field.question},turnComplete:true},3)
  const answer=capture.observe({inputTranscription:{text:field.options[0].value},turnComplete:true},4)
  assert.deepEqual(answer.rows.map(row=>row.fieldId),['start_permission','practice_feedback'])
  assert.equal(capture.canPractice(),false)
  const onlyReadiness=await find(spec,note(spec,[...rows,row(spec,'practice_feedback')],'complete'))
  assert.equal(nativeRecoveryCursor(onlyReadiness,spec),'complete')
  assert.equal(onlyReadiness.continueAt,isDeepRestRelease(spec.releaseId)?'practice_followup':'practice_feedback')
 }
})

test('adjusted performing coach keeps the original Clarity checkpoint scope and recovery cursor',async()=>{
 const {nativeRecoverySpec}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {NATIVE_ATTUNED_CLARITY_EDITION}=await import('../lib/coaching/native-attuned-clarity.mjs')
 for(const locale of ['ru','en'])for(const dialogueEdition of [null,NATIVE_ATTUNED_CLARITY_EDITION]){
  const original=nativeRuntimeScenarioSpec('clarity','clarity_day_1',locale,{personaId:'mira',dialogueEdition})
  const selected=nativeRuntimeScenarioSpec('clarity','clarity_day_1',locale,{personaId:'max',dialogueEdition})
  const recovery=await find(selected,note(original,[],'f2'))
  const bound=nativeRecoverySpec(recovery,selected)
  assert.equal(bound.resumeCoachId,'mira')
  assert.equal(bound.activeCoachId,'max')
  assert.equal(nativeRecoveryCursor(recovery,bound),'f2')
  assert.equal(recovery.entry.id,id)
 }
})

test('every generic coach and RU/EN program reopens unsaved completed fields with the original checkpoint metadata',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const [program,lesson] of [
  ['anti-stress','anti_stress_ground'],['anti-stress','anti_stress_calm'],['anti-stress','anti_stress_resource'],['acquaintance','acquaintance_public'],
 ]){
  const spec=nativeRehearsalProtocolSpec(program,lesson,locale,{personaId})
  const covered=spec.fields.map((field,index)=>({fieldId:field.id,label:field.label,status:index%2?'skipped':'candidate',value:index%2?'':field.kind==='rating'?'4':'Synthetic saved example'}))
  for(const rows of [[],covered.slice(1),covered.filter((_,index)=>index!==Math.min(1,covered.length-1))]){
   const entry=note(spec,rows,'complete'),missing=spec.fields.findIndex(field=>!rows.some(row=>row.fieldId===field.id)),target='f'+missing
   assert.ok(readNativeCheckpoint(entry,spec),personaId+' / '+locale+' / '+lesson)
   assert.equal(nativeCheckpointClosed(entry,spec),false)
   const recovery=await find(spec,entry)
   assert.equal(recovery.kind,'resume');assert.equal(recovery.cursor,'complete')
   assert.equal(recovery.entry.id,id);assert.equal(recovery.entry.revision,3);assert.equal(recovery.elapsed,30)
   assert.equal(nativeRecoveryCursor(recovery,spec),target);assert.equal(recovery.continueAt,target)
   const cue=JSON.stringify(geminiLiveNativeResumeMessage(spec,target))
   assert.ok(cue.includes('CONTINUE_AT='+target))
   assert.ok(!cue.includes('Synthetic saved example'));assert.ok(!cue.includes(id))
   let stored=null
   const writer=createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone:'UTC',localDay:'2026-12-08',restored:entry,
    save:async draft=>{stored={...draft,revision:draft.revision+1};return {id,revision:stored.revision}}})
   const snapshot=createNativeRehearsalCapture(id,spec,{resumeCursor:target}).snapshot()
   assert.equal(writer.setEntryCheck(snapshot,{action:'continue',source:'voice',checkpoint:recovery}),true)
   assert.equal(await writer.flush(),true)
   const restored=readNativeCheckpoint(stored,spec)
   assert.equal(restored.cursor,'complete');assert.equal(restored.elapsed,30);assert.deepEqual(restored.rows,rows)
   assert.equal(restored.entryCheck.previousCursor,'complete');assert.equal(restored.entryCheck.previousRevision,3)
   assert.equal(restored.entryCheck.previousElapsed,30);assert.equal(stored.localDay,entry.localDay)
   writer.close()
  }
  const full=note(spec,covered,'complete')
  assert.equal(nativeCheckpointClosed(full,spec),true);assert.equal((await find(spec,full)).kind,'new')
  const intro=await find(spec,note(spec,[],'intro'))
  assert.equal(nativeRecoveryCursor(intro,spec),'intro','an unfinished opening remains required')
  const advanced=await find(spec,note(spec,covered.slice(1),'f'+(spec.fields.length-1)))
  assert.equal(nativeRecoveryCursor(advanced,spec),'f0');assert.equal(advanced.cursor,'f'+(spec.fields.length-1))
  const budget=geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId)
  const expired=await find(spec,note(spec,[],'complete',budget))
  assert.equal(expired.kind,'resume');assert.equal(expired.remaining,0,'repairing coverage never grants extra live time')
 }
})


test('all historical Express releases recover with exact original anchors under the new default',async()=>{
 for(const locale of ['ru','en'])for(const coach of ['harry','sofia']){
  const opts={personaId:coach,relaxPreferences:true,compactExpress:true}
  const current=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,opts)
  const previous=[DEEP_REST_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE].map(scenarioReleaseId=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...opts,scenarioReleaseId}))
  for(const old of previous){
   const entry=note(old,[row(old,'start_permission'),row(old,'neutral_anchor')],'practice_permission')
   const found=await findNativeSessionCheckpoint({accountId,spec:current,previousSpec:previous[0],olderSpecs:previous.slice(1),fetcher:async()=>({entries:[entry],nextCursor:null})})
   assert.equal(found.kind,'resume');assert.equal(found.scenarioReleaseId,old.releaseId);assert.equal(found.releaseId,old.releaseId)
   assert.equal(readNativeCheckpoint(entry,old).rows.find(r=>r.fieldId==='neutral_anchor').value,old.fields.find(f=>f.id==='neutral_anchor').options[0].value)
   assert.equal(readNativeCheckpoint(entry,current),null)
  }
 }
})
