import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeProgressSnapshot,normalizeNativeProgressSnapshot,nativeContinuationCue,nativeContinuationInstruction} from '../lib/coaching/native-session-continuity.mjs'
import {createNativeRehearsalCapture,nativeRehearsalProtocolSpec,nativeRehearsalStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {geminiLiveNativeResumeMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {expressRelaxResumeReadiness} from '../lib/coaching/express-relax-resume.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario,attunedOpeningStatement} from '../lib/coaching/coach-attuned-session-20261205.mjs'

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
  assert.equal(cap.checkpointCursor(),'f1')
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
