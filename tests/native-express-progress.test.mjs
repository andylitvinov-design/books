import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeProgressSnapshot,normalizeNativeProgressSnapshot,nativeContinuationCue,nativeContinuationInstruction} from '../lib/coaching/native-session-continuity.mjs'
import {createNativeRehearsalCapture,nativeRehearsalProtocolSpec,nativeRehearsalStageRail,nativeRequiredProtocolFields,nativeVisibleProtocolFields,nativeRehearsalJournalDraft,nativeRehearsalCaptureInstruction,NATIVE_CLARITY_REHEARSAL_RELEASE} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {geminiLiveNativeResumeMessage,geminiOwnerPracticeWindow} from '../lib/coaching/gemini-live-transport.mjs'
import {expressRelaxResumeReadiness} from '../lib/coaching/express-relax-resume.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario,attunedOpeningStatement} from '../lib/coaching/coach-attuned-session-20261205.mjs'
import {clarityReleaseScenario} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {nativeCheckpointClosed,readNativeCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeElapsedTag} from '../lib/coaching/native-attempt-clock.mjs'

const id='00000000-0000-4000-8000-000000000001'
const secret='PRIVATE_PRIOR_ANSWER_DO_NOT_SEND'
const fixture={program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'progress-test-v1',resumeCoachId:'mira',activeCoachId:'caesar',
 stages:[{id:'contact'},{id:'situation'},{id:'support'}],
 fields:[
  {id:'topic',stage:'situation',label:'Topic',kind:'text',question:'Which general topic could be explored?'},
  {id:'gap',stage:'situation',label:'Unfilled detail',kind:'text',question:'What general detail might be useful?'},
  {id:'optional',stage:'situation',label:'Optional aspect',kind:'text',question:'What optional aspect might be considered?'},
  {id:'support',stage:'support',label:'Support',kind:'text',question:'What neutral support might help?'},
  {id:'reflection',stage:'support',label:'Reflection',kind:'text',question:'What general reflection could follow?'}]}
const saved=[{fieldId:'topic',label:'Old private label',status:'candidate',value:secret},{fieldId:'optional',label:'Optional aspect',status:'skipped',value:''}]
function driver(capture){
 let atMs=0
 return {coach:text=>capture.observe({outputTranscription:{text},turnComplete:true},++atMs),
  human:text=>capture.observe({inputTranscription:{text},turnComplete:true},++atMs),
  rejected:()=>capture.observe({inputRejected:true,turnComplete:true},++atMs),
  interrupted:()=>capture.observe({interrupted:true,turnComplete:true},++atMs)}
}

test('reviewed answers produce only field status; actual pending point precedes earlier gaps',()=>{
 const progress=nativeProgressSnapshot(fixture,saved,'f3')
 assert.deepEqual(progress,{completedFieldIds:['topic'],skippedFieldIds:['optional'],remainingFieldIds:['gap','support','reflection'],pendingFieldId:'support',stageId:'support'})
 assert.equal(nativeProgressSnapshot(fixture,saved,'f0').pendingFieldId,'gap')
 assert.equal(nativeProgressSnapshot(fixture,saved,'f2').pendingFieldId,'gap')
 assert.equal(nativeProgressSnapshot(fixture,saved,'intro').pendingFieldId,'gap')
 assert.equal(nativeProgressSnapshot(fixture,[],'f3').completedFieldIds.length,0,'cursor is not a completed answer')
 assert.deepEqual(normalizeNativeProgressSnapshot(fixture,'f3',progress),progress)
 assert.doesNotMatch(JSON.stringify(progress),/PRIVATE_PRIOR|Old private label|value|label|coach|account/)
 assert.equal(Object.isFrozen(progress.completedFieldIds),true)
})

test('all three lessons and registered coaches share the structural progress contract',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const session of ['clarity_day_1','clarity_day_2','clarity_day_3']){
  const spec=nativeRehearsalProtocolSpec('clarity',session,locale,{personaId})
  const rows=spec.fields.slice(0,3).map((field,index)=>({fieldId:field.id,status:index===1?'skipped':'candidate',value:secret,label:secret}))
  const progress=nativeProgressSnapshot(spec,rows,'f3')
  assert.deepEqual(progress.completedFieldIds,[spec.fields[0].id,spec.fields[2].id])
  assert.deepEqual(progress.skippedFieldIds,[spec.fields[1].id])
  assert.equal(progress.pendingFieldId,spec.fields[3].id)
  const packet=geminiLiveNativeResumeMessage(spec,'f3',progress)
  assert.equal(packet.clientContent.turnComplete,true)
  assert.match(packet.clientContent.turns[0].parts[0].text,/INFORMATION_PROGRESS=/)
  assert.doesNotMatch(JSON.stringify(packet),/PRIVATE_PRIOR_ANSWER_DO_NOT_SEND/)
 }
})

test('provider cue and capture reject unknown, contradictory or text-bearing progress',()=>{
 const progress=nativeProgressSnapshot(fixture,saved,'f3')
 for(const bad of [
  {...progress,answers:[secret]},
  {...progress,completedFieldIds:['topic','unknown']},
  {...progress,skippedFieldIds:['topic','optional']},
  {...progress,remainingFieldIds:['support','reflection']},
  {...progress,pendingFieldId:'gap'},
  {...progress,stageId:'situation'},
  {...progress,pendingFieldId:secret},
  {...progress,completedFieldIds:['topic','topic']},
 ]){
  assert.throws(()=>nativeContinuationCue(fixture,'f3',bad),/NATIVE_PROGRESS_INVALID/)
  assert.throws(()=>createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress:bad}),/NATIVE_PROGRESS_INVALID/)
 }
 for(const rows of [[...saved,saved[0]],[{fieldId:'unknown',status:'candidate'}],[{fieldId:'topic',status:'confirmed'}],null]){
  assert.throws(()=>nativeProgressSnapshot(fixture,rows,'f3'),/NATIVE_PROGRESS_INVALID/)
 }
 assert.throws(()=>nativeProgressSnapshot({...fixture,program:'anti-stress'},saved,'f3'),/NATIVE_PROGRESS_INVALID/)
 assert.throws(()=>nativeProgressSnapshot({...fixture,fields:[fixture.fields[0],fixture.fields[0]]},saved,'f1'),/NATIVE_PROGRESS_INVALID/)
 assert.throws(()=>nativeProgressSnapshot(fixture,saved,'f99'),/NATIVE_PROGRESS_INVALID/)
 assert.throws(()=>createNativeRehearsalCapture(id,fixture,{progress}),/NATIVE_PROGRESS_INVALID/)
 const message=geminiLiveNativeResumeMessage(fixture,'f3',progress).clientContent.turns[0].parts[0].text
 assert.match(message,/CONTINUE_AT=f3/)
 assert.match(message,/NOT HUMAN SPEECH OR CONSENT/)
 assert.match(message,/actual fresh affirmative reply/)
 assert.doesNotMatch(message,/PRIVATE_PRIOR|Old private label|Which general topic/)
})

test('resumed capture keeps gaps and skips recorded fields after every answer without replaying values',()=>{
 const progress=nativeProgressSnapshot(fixture,saved,'f3')
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress}),d=driver(cap)
 assert.deepEqual(cap.snapshot().rows,[])
 assert.equal(cap.snapshot().resumeCoachId,'mira','origin remains immutable')
 assert.equal(cap.snapshot().activeCoachId,'caesar','performing coach is separate metadata')
 assert.equal(cap.stageId(),'support')
 assert.equal(cap.canPractice(),false)
 d.coach(fixture.fields[3].question);d.human('A neutral chair could offer support')
 assert.deepEqual(cap.snapshot().rows,[],'old progress does not replace fresh readiness')
 assert.match(cap.nextCorrection().realtimeInput.text,/resume_readiness/)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 d.coach(fixture.fields[0].question)
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: support/)
 d.human('This answer followed an already recorded question')
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(fixture.fields[3].question);d.human('A neutral chair could offer support')
 assert.equal(cap.checkpointCursor(),'f1','earlier unresolved gap remains')
 assert.equal(cap.stageId(),'situation')
 d.coach('That example offers a calm and concrete point of support.')
 assert.equal(cap.nextCorrection(),null,'a separate empathic reaction is not an order failure')
 d.coach(fixture.fields[4].question)
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: gap/)
 d.coach(fixture.fields[1].question);d.human('The pace could be a useful general detail')
 assert.equal(cap.checkpointCursor(),'f4','skipped and already answered fields stay skipped')
 d.coach(fixture.fields[2].question)
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: reflection/)
 d.coach(fixture.fields[4].question);d.human('Skip')
 assert.equal(cap.checkpointCursor(),'complete')
 assert.deepEqual(cap.snapshot().rows.map(row=>[row.fieldId,row.status]),[['gap','candidate'],['support','candidate'],['reflection','skipped']])
 assert.doesNotMatch(JSON.stringify(cap.snapshot()),/PRIVATE_PRIOR|Old private label/)
 d.coach(fixture.fields[3].question)
 assert.match(cap.nextCorrection().realtimeInput.text,/No informational fields remain/)
})

test('all-filled and declined recovery never infer answers, consent, exercise or course completion',()=>{
 const rows=fixture.fields.map(field=>({fieldId:field.id,status:'candidate',value:secret}))
 const progress=nativeProgressSnapshot(fixture,rows,'f4')
 assert.deepEqual(progress.remainingFieldIds,[])
 assert.equal(progress.pendingFieldId,null)
 assert.equal(progress.stageId,null)
 const message=nativeContinuationCue(fixture,'f4',progress)
 assert.match(message,/CONTINUE_AT=none/)
 assert.match(message,/offer to finish without recapping unknown answers/)
 assert.match(message,/do not establish present consent, performed practice, results or completed course/)
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f4',progress}),d=driver(cap)
 assert.equal(cap.canPractice(),false)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 assert.equal(cap.canPractice(),false,'recorded information cannot authorize a practice')
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach('Would you like to finish here?')
 assert.equal(cap.nextCorrection(),null,'a closing invitation does not invent a missing field')
 d.coach(fixture.fields[4].question);d.human('A new detail that should not overwrite earlier work')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.match(cap.nextCorrection().realtimeInput.text,/No informational fields remain/)
 const declined=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress:nativeProgressSnapshot(fixture,saved,'f3')}),no=driver(declined)
 no.coach(expressRelaxResumeReadiness('en'));no.human('No')
 no.coach(fixture.fields[3].question);no.human('A neutral chair could offer support')
 assert.deepEqual(declined.snapshot().rows,[])
 assert.equal(declined.canPractice(),false)
 assert.equal(declined.nextCorrection(),null)
})

test('rejected or interrupted input does not advance the restored queue',()=>{
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress:nativeProgressSnapshot(fixture,saved,'f3')}),d=driver(cap)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 d.coach(fixture.fields[3].question);d.rejected()
 assert.equal(cap.checkpointCursor(),'f3')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: support/)
 d.coach(fixture.fields[3].question);d.interrupted();d.human('A neutral chair could offer support')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.equal(cap.checkpointCursor(),'f3')
 d.coach(fixture.fields[3].question);d.human('A neutral chair could offer support')
 assert.equal(cap.checkpointCursor(),'f1')
})

test('resumed mismatched answer repairs the actual pending field while earlier stage stays open',()=>{
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress:nativeProgressSnapshot(fixture,saved,'f3')}),d=driver(cap)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 d.coach(fixture.fields[3].question);d.human('My goal: to achieve a concrete outcome')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.equal(cap.checkpointCursor(),'f3')
 const repair=cap.nextCorrection().realtimeInput.text
 assert.match(repair,/Field: support/);assert.match(repair,/mismatch/)
 const rail=nativeRehearsalStageRail(fixture,{...cap.snapshot(),rows:[...saved,...cap.snapshot().rows]},cap.stageId())
 assert.equal(rail.position,2);assert.equal(rail.blockedByProtocol,true)
 d.coach(fixture.fields[3].question);d.human('A neutral chair could offer support')
 assert.equal(cap.snapshot().rows[0].fieldId,'support')
 assert.equal(cap.checkpointCursor(),'f1');assert.equal(cap.stageId(),'situation')
 d.coach('That is a concrete and useful point of support.')
 assert.equal(cap.nextCorrection(),null)
 d.coach(fixture.fields[4].question)
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: gap/)
 assert.doesNotMatch(JSON.stringify(cap.snapshot()),/PRIVATE_PRIOR_ANSWER_DO_NOT_SEND/)
})

test('protocol rail preserves invalidated saved history without counting it or passing its reopened stage',()=>{
 for(const status of ['candidate','skipped']){
  const rows=fixture.fields.map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:'A reviewed neutral example'}))
  rows[0]={...rows[0],status,value:status==='skipped'?'':'A previously saved neutral topic'}
  const snapshot={...createNativeRehearsalCapture(id,fixture).snapshot(),rows}
  const complete=nativeRehearsalStageRail(fixture,snapshot,'support')
  assert.equal(complete.position,3)
  assert.equal(complete.blockedByProtocol,undefined)
  const unresolved={...snapshot,invalidatedFieldIds:['topic','topic']},before=structuredClone(unresolved)
  const rail=nativeRehearsalStageRail(fixture,unresolved,'support')
  assert.equal(rail.position,2,'the unanswered current point keeps its earlier stage open')
  assert.equal(rail.blockedByProtocol,true)
  assert.equal(rail.observedPosition,3,'observed dialogue progress is retained separately')
  assert.equal(rail.recorded,fixture.fields.length-1,'only current answers count as captured')
  assert.equal(rail.rows.find(stage=>stage.id==='situation').skipped,0,'invalidation cannot become an artificial skip')
  assert.equal(rail.total,complete.total,'the published fields remain present')
  assert.ok(rail.rows.every(stage=>stage.confirmed===0),'the rail never grants verification')
  assert.deepEqual(unresolved,before,'the previous saved value remains available as history')
  assert.deepEqual(nativeRehearsalStageRail(fixture,{...unresolved,invalidatedFieldIds:[]},'support'),complete,
   'clearing the unresolved state restores ordinary coverage')
 }
})

test('unfinished attuned opening uses the performing coach, one work invitation and original record identity',()=>{
 const spec={...nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'mira',dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION}),activeCoachId:'caesar'}
 const progress=nativeProgressSnapshot(spec,[],'intro')
 const active=attunedCoachingScenario('caesar','ru','nonpersonal'),origin=attunedCoachingScenario('mira','ru','nonpersonal')
 const instruction=nativeContinuationInstruction(spec)
 assert.ok(instruction.includes(attunedOpeningStatement(active.perspective)))
 assert.ok(!instruction.includes(attunedOpeningStatement(origin.perspective)))
 assert.ok(!instruction.includes(active.perspective),'no separate worldview question')
 for(const navigationConfirmed of [false,true]){
  const cap=createNativeRehearsalCapture(id,spec,{resumeCursor:'intro',progress,navigationConfirmed}),d=driver(cap)
  if(!navigationConfirmed){d.coach(expressRelaxResumeReadiness('ru'));d.human('Да')}
  d.coach(spec.fields[0].question);d.human('Общие способы поддержки в такой ситуации')
  assert.deepEqual(cap.snapshot().rows,[],'navigation is not work consent')
  d.coach(active.permission);d.human('Да')
  d.coach(spec.fields[0].question);d.human('Общие способы поддержки в такой ситуации')
  assert.equal(cap.snapshot().rows.length,1,'one actual work permission is sufficient')
  assert.equal(cap.snapshot().resumeCoachId,'mira')
  assert.equal(cap.snapshot().activeCoachId,'caesar')
  const authored=clarityReleaseScenario('clarity_day_1',NATIVE_CLARITY_REHEARSAL_RELEASE,'ru')
  const nextRequired=spec.fields.findIndex((field,index)=>index>0&&!['P2','optional'].includes(authored.fields.find(item=>item.id===field.id)?.priority))
  assert.equal(cap.checkpointCursor(),'f'+nextRequired,'the authored optional feelings question does not become a compulsory next checkpoint')
 }
})

test('legacy callers retain cursor-only packets and capture without new progress metadata',()=>{
 const packet=geminiLiveNativeResumeMessage(fixture,'f3')
 assert.doesNotMatch(JSON.stringify(packet),/INFORMATION_PROGRESS/)
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3'}),d=driver(cap)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 d.coach(fixture.fields[3].question);d.human('A neutral chair could offer support')
 assert.equal(cap.checkpointCursor(),'f4')
 assert.equal(cap.snapshot().rows.length,1)
})


test('client correction and listening preserve the resumed pending field without importing earlier answers',()=>{
 const cap=createNativeRehearsalCapture(id,fixture,{resumeCursor:'f3',progress:nativeProgressSnapshot(fixture,saved,'f3')}),d=driver(cap)
 d.coach(expressRelaxResumeReadiness('en'));d.human('Yes')
 d.coach(fixture.fields[3].question)
 for(const boundary of ['Just listen to me.',"That's not what I meant."]){
  assert.equal(d.human(boundary),null)
  assert.deepEqual(cap.snapshot().rows,[])
  assert.equal(cap.checkpointCursor(),'f3');assert.equal(cap.canPractice(),false)
  assert.equal(cap.nextCorrection(),null)
 }
 assert.ok(d.human('A neutral chair could offer support'))
 assert.equal(cap.checkpointCursor(),'f1')
 assert.deepEqual(cap.snapshot().rows.map(row=>row.fieldId),['support'])
 assert.doesNotMatch(JSON.stringify(cap.snapshot()),/PRIVATE_PRIOR_ANSWER_DO_NOT_SEND/)
})

function* optionalClarityCases(){
 for(const locale of ['ru','en'])for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3'])for(const dialogueEdition of [null,NATIVE_ATTUNED_CLARITY_EDITION]){
  const authored=clarityReleaseScenario(courseSessionId,NATIVE_CLARITY_REHEARSAL_RELEASE,locale)
  const priorities=new Map(authored.fields.map(field=>[field.id,field.priority]))
  const spec=nativeRehearsalProtocolSpec('clarity',courseSessionId,locale,{personaId:'max',dialogueEdition})
  const optional=spec.fields.filter(field=>['P2','optional'].includes(priorities.get(field.id)))
  const required=spec.fields.filter(field=>!['P2','optional'].includes(priorities.get(field.id)))
  const rows=required.map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:field.kind==='rating'?'4':locale==='ru'?'Нейтральный учебный пример':'A neutral learning example'}))
  yield {spec,priorities,optional,required,rows,label:[locale,courseSessionId,dialogueEdition||'standard'].join(' / ')}
 }
}

test('native Clarity retains authored priority and excludes only declared optional fields from required coverage',()=>{
 for(const {spec,priorities,optional,required,label} of optionalClarityCases()){
  assert.ok(optional.length>0,label)
  for(const field of spec.fields)assert.equal(field.priority,priorities.get(field.id),label+' / '+field.id)
  assert.deepEqual(nativeRequiredProtocolFields(spec).map(field=>field.id),required.map(field=>field.id),label)
 }
 const spec={...fixture,fields:fixture.fields.map((field,index)=>({...field,priority:index===0?'P2':index===1?'P0':index===2?'P1':index===3?'future-priority':undefined}))}
 assert.deepEqual(nativeRequiredProtocolFields(spec).map(field=>field.id),fixture.fields.slice(1).map(field=>field.id),'unknown and missing priority remain required')
 const relax={...spec,program:'anti-stress'}
 assert.equal(nativeRequiredProtocolFields(relax).length,relax.fields.length,'Clarity priority does not change Relax practice gates')
})

test('authored optional Clarity fields do not hold the rail in an earlier stage while required gaps still do',()=>{
 for(const {spec,required,rows,label} of optionalClarityCases()){
  const last=spec.stages.at(-1)
  const rail=nativeRehearsalStageRail(spec,{...spec,rows},last.id)
  assert.equal(rail.blockedByProtocol,undefined,label)
  assert.equal(rail.position,spec.stages.length,label)
  assert.equal(rail.rows.reduce((total,stage)=>total+stage.confirmed,0),0,'sample candidates are never verified results')
  const missing=required.find(field=>field.stage!==last.id)
  const blocked=nativeRehearsalStageRail(spec,{...spec,rows:rows.filter(row=>row.fieldId!==missing.id)},last.id)
  assert.equal(blocked.blockedByProtocol,true,label)
  assert.equal(blocked.position,spec.stages.findIndex(stage=>stage.id===missing.stage)+1,label)
 }
})

test('unanswered optional Clarity points stay visible for review without becoming required or answered',()=>{
 for(const {spec,required,rows,label} of optionalClarityCases()){
  assert.deepEqual(nativeVisibleProtocolFields(spec).map(field=>field.id),spec.fields.map(field=>field.id),label+' / empty protocol')
  assert.deepEqual(nativeVisibleProtocolFields(spec,rows).map(field=>field.id),spec.fields.map(field=>field.id),label+' / required points recorded')
  assert.equal(nativeRequiredProtocolFields(spec).length,required.length,label)
  if(spec.courseSessionId==='clarity_day_1'){assert.equal(spec.fields.length,17);assert.equal(required.length,12)}
  const rail=nativeRehearsalStageRail(spec,{...spec,rows},spec.stages.at(-1).id)
  assert.equal(rail.total,spec.fields.length,label)
  assert.equal(rail.recorded,required.length,label+' / optional points have no invented answers')
  assert.equal(rail.blockedByProtocol,undefined,label)
 }
})

test('Clarity recovery omits unasked optional fields without inventing skips or discarding reviewed optional answers',()=>{
 for(const {spec,optional,rows,label} of optionalClarityCases()){
  const progress=nativeProgressSnapshot(spec,rows,'complete')
  assert.deepEqual(progress.remainingFieldIds,[],label)
  assert.equal(progress.pendingFieldId,null,label)
  assert.equal(progress.stageId,null,label)
  assert.deepEqual(progress.skippedFieldIds,[],label+' has no fabricated skips')
  assert.deepEqual(normalizeNativeProgressSnapshot(spec,'complete',progress),progress,label)
  const optionalCursor='f'+spec.fields.indexOf(optional[0])
  assert.equal(nativeProgressSnapshot(spec,rows,optionalCursor).pendingFieldId,null,'an old optional cursor is not a mandatory gap')
  const reviewed=[...rows,{fieldId:optional[0].id,status:'candidate',value:secret},{fieldId:optional.at(-1).id,status:'skipped',value:''}]
  const withOptional=nativeProgressSnapshot(spec,reviewed,'complete')
  assert.ok(withOptional.completedFieldIds.includes(optional[0].id),label)
  assert.deepEqual(withOptional.skippedFieldIds,[optional.at(-1).id],label)
  assert.deepEqual(withOptional.remainingFieldIds,[],label)
  assert.equal(withOptional.pendingFieldId,null,label)
  assert.doesNotMatch(JSON.stringify(withOptional),/PRIVATE_PRIOR_ANSWER_DO_NOT_SEND/)
  assert.ok(nativeVisibleProtocolFields(spec,reviewed).some(field=>field.id===optional[0].id),label)
  assert.ok(nativeVisibleProtocolFields(spec,reviewed).some(field=>field.id===optional.at(-1).id),label)
 }
})

test('canonical Clarity checkpoints close with required evidence only and retain the exact stored rows',()=>{
 for(const {spec,rows,label} of optionalClarityCases()){
  const snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows,resumeCursor:'complete'}
  const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'America/Toronto',localDay:'2026-12-09'})
  const entry={...draft,revision:1,tags:[...draft.tags,nativeElapsedTag(30,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId))]}
  const checkpoint=readNativeCheckpoint(entry,spec)
  assert.ok(checkpoint,label)
  assert.deepEqual(checkpoint.rows,rows,label)
  assert.equal(nativeCheckpointClosed(entry,spec),true,label)
 }
})

const optionalCaptureFixture={...fixture,version:'optional-progress-test-v1',activeCoachId:undefined,
 stages:[{id:'contact'},{id:'explore'},{id:'integrate'}],fields:[
  {id:'point_a',stage:'explore',label:'Required example',kind:'text',priority:'P0',question:'What general example could be considered?'},
  {id:'point_optional',stage:'explore',label:'Optional detail',kind:'text',priority:'P2',question:'What optional detail could be useful?'},
  {id:'point_b',stage:'integrate',label:'Required reflection',kind:'text',priority:'P1',question:'What general reflection might follow?'},
  {id:'point_extra',stage:'integrate',label:'Optional conclusion',kind:'text',priority:'P2',question:'What optional conclusion could be added?'}]}
const optionalFirstAnswer='A neutral example could be considered.'
function optionalCapture(resumed){
 const spec=optionalCaptureFixture
 const rows=[{fieldId:spec.fields[0].id,status:'candidate',value:secret}]
 const cap=createNativeRehearsalCapture(id,spec,resumed?{resumeCursor:'f2',progress:nativeProgressSnapshot(spec,rows,'f2'),navigationConfirmed:true}:{})
 const d=driver(cap)
 if(!resumed){d.coach(spec.fields[0].question);d.human(optionalFirstAnswer)}
 return {cap,d,spec}
}

test('fresh native capture advances over unasked optional points without fabricating protocol rows',()=>{
 const {cap,d,spec}=optionalCapture(false)
 assert.equal(cap.checkpointCursor(),'f2')
 d.coach(spec.fields[2].question);d.human('A general reflection could be useful.')
 assert.equal(cap.checkpointCursor(),'complete')
 assert.deepEqual(cap.snapshot().rows.map(row=>row.fieldId),['point_a','point_b'])
 assert.equal(cap.nextCorrection(),null)
})

test('fresh and resumed capture retain a deliberately answered or skipped optional point without an order lock',()=>{
 for(const resumed of [false,true])for(const skipped of [false,true]){
  const {cap,d,spec}=optionalCapture(resumed)
  d.coach(spec.fields[1].question);d.human(skipped?'Skip this question':'An optional neutral detail could be useful.')
  const optional=cap.snapshot().rows.find(row=>row.fieldId==='point_optional')
  assert.ok(optional,'optional evidence retained; resumed='+resumed+' skipped='+skipped)
  assert.equal(optional.status,skipped?'skipped':'candidate')
  assert.equal(cap.checkpointCursor(),'f2')
  assert.equal(cap.nextCorrection(),null)
  d.coach(spec.fields[2].question);d.human('A general reflection could be useful.')
  assert.equal(cap.checkpointCursor(),'complete')
  assert.equal(cap.snapshot().rows.some(row=>row.fieldId==='point_extra'),false)
  assert.doesNotMatch(JSON.stringify(cap.snapshot()),/PRIVATE_PRIOR_ANSWER_DO_NOT_SEND/)
 }
})

test('an unclear optional answer cannot trap fresh or resumed capture before the next required point',()=>{
 for(const resumed of [false,true]){
  const {cap,d,spec}=optionalCapture(resumed)
  d.coach(spec.fields[1].question);d.human('Maybe')
  assert.equal(cap.snapshot().rows.some(row=>row.fieldId==='point_optional'),false,'uncertainty is not evidence or a skip')
  d.coach(spec.fields[2].question);d.human('A general reflection could be useful.')
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='point_b')?.status,'candidate','required answer retained; resumed='+resumed)
  assert.equal(cap.checkpointCursor(),'complete')
  assert.equal(cap.nextCorrection(),null)
  assert.equal(cap.snapshot().rows.some(row=>row.fieldId==='point_optional'||row.fieldId==='point_extra'),false)
 }
})

test('an explicit client request to revise an optional point keeps clarification in that point',()=>{
 for(const resumed of [false,true]){
  const {cap,d,spec}=optionalCapture(resumed)
  d.human('Go back to field Optional detail')
  assert.match(cap.nextCorrection().realtimeInput.text,/Field: point_optional/)
  d.coach(spec.fields[1].question);d.human('Maybe')
  assert.equal(cap.snapshot().rows.some(row=>row.fieldId==='point_optional'),false)
  const clarification=cap.nextCorrection().realtimeInput.text
  assert.match(clarification,/Field: point_optional/)
  assert.match(clarification,/client explicitly requested this point/)
  d.coach(spec.fields[1].question);d.human('A revised neutral detail could be useful.')
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='point_optional')?.status,'candidate')
  assert.equal(cap.checkpointCursor(),'f2')
  d.coach(spec.fields[2].question);d.human('A general reflection could be useful.')
  assert.equal(cap.checkpointCursor(),'complete')
 }
})


test('optional Clarity prompt and resume cues preserve authored closing without compulsory optional questions',()=>{
 for(const {spec,optional,rows,label} of optionalClarityCases()){
  const captureInstruction=nativeRehearsalCaptureInstruction(spec)
  assert.match(captureInstruction,/Optional informational fields:/,label)
  for(const field of optional)assert.ok(captureInstruction.includes(field.id),label+' / '+field.id)
  assert.match(captureInstruction,/an unasked or unclear optional point does not block required coverage or require a skip/,label)
  assert.match(captureInstruction,/closing, practice, consent and safety gates still apply/,label)
  const progress=nativeProgressSnapshot(spec,rows,'complete')
  const cue=nativeContinuationCue(spec,'complete',progress,{navigationConfirmed:true})
  assert.match(cue,/CONTINUE_AT=none/,label)
  assert.match(cue,/Optional authored points may be discussed when welcomed/,label)
  assert.match(cue,/continue the authored closing and safety gates/,label)
  assert.match(cue,/do not establish present consent, performed practice, results or completed course/,label)
 }
})

test('native host displays observed dialogue while preserving the protocol gap and evidence',async()=>{
 const {readFile}=await import('node:fs/promises')
 const host=await readFile(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=host.indexOf(' const observedStage=')
 const end=host.indexOf(' const sessionName=',start)
 assert.ok(start>=0&&end>start,'native host separates observed stage from the protocol cursor')
 const view=Function('stageRail',host.slice(start,end)+'\nreturn {observedStage,observedDescription,observedRows}')
 const snapshot=createNativeRehearsalCapture(id,fixture).snapshot()
 const viewSpec={...fixture,stages:fixture.stages.map((stage,i)=>({...stage,label:'Example step '+(i+1)}))}
 const rail=nativeRehearsalStageRail(viewSpec,snapshot,'support')
 const shown=view(rail)
 assert.ok(rail.blockedByProtocol)
 assert.ok(rail.observedPosition>rail.position)
 assert.equal(shown.observedStage,rail.observedPosition)
 assert.equal(shown.observedDescription,rail.rows[rail.observedPosition-1].label)
 assert.equal(shown.observedRows.filter(row=>row.active).length,1)
 assert.equal(shown.observedRows.findIndex(row=>row.active),rail.observedPosition-1)
 assert.ok(rail.rows[rail.position-1].active,'the protocol still marks its missing step')
 assert.deepEqual(shown.observedRows.map(({active,...row})=>row),rail.rows.map(({active,...row})=>row))
 assert.equal(view({...rail,observedPosition:1000}).observedStage,rail.position)
 assert.match(host,/data-native-protocol-gap role="status"[^\n]*stageRail\.position/)
 assert.match(host,/stages=\{observedRows\} position=\{observedStage\} description=\{observedDescription\} dialogueProgress/)
})
