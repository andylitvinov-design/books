import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GUIDED_IMMERSION_RELEASE as edition,GUIDED_IMMERSION_EXISTING_COURSE_IDS as coaches} from '../lib/coaching/express-relax-guided-immersion.mjs'
import {ATTUNED_DEPTH_RELEASE,attunedRestScenario} from '../lib/coaching/express-relax-attuned-depth.mjs'
import {createNativeRehearsalCapture,nativeAttunedRelaxReviewSpec,nativeRuntimeScenarioSpec,nativeDraftReviewCandidate} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave,findNativeSessionCheckpoint,readNativeCheckpoint,nativeCheckpointClosed,
 nativeRecoveryCursor,nativeRecoveryProtocolPreview,nativeAttunedResume} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs'
import {nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'

const find=(spec,entry)=>findNativeSessionCheckpoint({accountId:'test',spec,includeClosed:true,
 fetcher:async()=>({entries:[entry],nextCursor:null})})
const line=step=>[step.lead,step.question].filter(Boolean).join(' ')
async function visit(coachId='mira',locale='ru',recovery=null){
 const s=attunedRestScenario(coachId,locale,'express'),spec=nativeAttunedRelaxReviewSpec(coachId,locale,edition)
 const id=recovery?.entry.id??crypto.randomUUID(),resume=recovery?nativeAttunedResume(recovery,spec):null
 const scope={sessionId:id,attemptId:crypto.randomUUID(),coachId,locale,releaseId:edition,revision:resume?resume.revision+1:1,readinessVerified:true}
 const options={attunedScope:scope,attunedResume:resume,resumeCursor:nativeRecoveryCursor(recovery,spec),navigationConfirmed:!!resume}
 const cap=createNativeRehearsalCapture(id,spec,options)
 const saver=createNativeJournalSaver(null,'test',spec,{outbox:{async stage(scope,draft){return {scope,draft}}}})
 let latest=recovery?.entry,now=0
 const save=createNativeReviewedAutosave({sessionId:id,accountId:'test',spec,timezone:'UTC',localDay:'2026-12-13',
  restored:latest,stage:saver.stage,save:async draft=>{assert.equal(draft.revision,latest?.revision??0);latest={...draft,revision:draft.revision+1};return latest}})
 const entry=async()=>{assert.ok(await save.flush());return latest}
 assert.ok(save.setEntryCheck(cap.snapshot(),resume?{action:'continue',source:'manual',checkpoint:recovery}:{action:'new',source:'automatic'}))
 await entry()
 const speak=text=>{
  cap.noteAudio();cap.playbackStart()
  cap.observe({outputTranscription:{text,finished:true},turnComplete:true},++now)
  cap.playbackEnd()
 }
 const say=text=>cap.observe({inputTranscription:{text,finished:true},turnComplete:true},++now,{humanSpeech:true})
 const answer=(q,text)=>{speak(q);assert.ok(say(text),q)}
 const yes=locale==='ru'?'да':'yes'
 const opening=()=>{
  for(const [i,v] of [locale==='ru'?'устал':'tired',yes,yes,s.choices[0].label].entries())answer(line(s.opening[i]),v)
  speak(line(s.opening[4]))
 }
 const rate=value=>{
  const assessment=cap.assessmentCheckpoint()
  assert.ok(submitAttunedRating({spec,snapshot:cap.snapshot(),assessment,when:assessment.when,value,skip:value===null,
   controller:save,onDecision:row=>cap.submitAssessmentDecision(row)}))
 }
 const delivery=complete=>{
  if(complete){assert.ok(cap.beginPracticeCheckIn());answer(s.checkIn.question,locale==='ru'?'продолжим':'continue')}
  assert.ok(cap.recordPracticeDelivery(complete?
   {...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,checkInContinued:true,
    completedBeatIds:s.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:s.timing.minPracticeSeconds*1000,
    actualQuietMs:s.beats.reduce((a,b)=>a+b.quietAfterMs,0)}:
   {...scope,verified:true,interrupted:true,incompleteAcknowledged:true}))
 }
 const persist=async used=>{
  const shot=cap.snapshot()
  if(shot.rows.length)assert.ok(save.approveMany(shot,shot.rows))
  if(cap.checkpointCursor())assert.ok(save.setCursor(shot,cap.checkpointCursor(),used))
  else assert.ok(save.setElapsed(shot,used))
  return entry()
 }
 return {spec,s,cap,save,scope,options,entry,speak,say,answer,yes,opening,rate,delivery,persist}
}

test('all guided lessons resume the same reviewed note with its remaining time and completely fresh authorization',async()=>{
 for(const id of coaches)for(const locale of ['ru','en']){
  const v=await visit(id,locale)
  v.opening();v.rate(7)
  const previous=await v.persist(43),r=await find(v.spec,previous)
  assert.equal(r.kind,'resume');assert.equal(r.remaining,437);assert.equal(r.continueAt,'current_state')
  assert.equal(nativeRecoveryCursor(r,v.spec),'start_permission')
  assert.equal(nativeRecoveryProtocolPreview(r,v.spec).rows.length,5)
  const next=await visit(id,locale,r)
  const recovered=readNativeCheckpoint(await next.entry(),v.spec)
  assert.equal(recovered.id,previous.id);assert.equal(recovered.elapsed,43)
  assert.deepEqual(recovered.rows,readNativeCheckpoint(previous,v.spec).rows)
  assert.deepEqual(recovered.tension,{before:7,after:null})
  assert.equal(recovered.entryCheck.previousRevision,previous.revision)
  assert.equal(next.cap.canPractice(),false)
  assert.deepEqual(next.cap.snapshot().rows,[])
  assert.equal(next.cap.assessmentCheckpoint(),null)
  const cue=next.cap.startCue().realtimeInput.text
  assert.ok(cue.includes(v.s.opening[0].question))
  assert.ok(!cue.includes(previous.id)&&!cue.includes('7/10')&&!cue.includes(v.s.choices[0].label))
  next.speak(line(v.s.opening[2]));next.say(v.yes)
  assert.equal(next.cap.currentCheckpoint(),'current_state')
  next.opening()
  assert.equal(next.cap.canPractice(),false)
  next.rate(null)
  assert.ok(next.cap.canPractice())
  next.delivery(true);next.speak(v.s.closure.returnText);next.speak(v.s.closure.ratingInvitation);next.rate(0)
  assert.deepEqual(next.cap.privateResult(),{before:null,after:0,delta:null})
  assert.deepEqual(readNativeCheckpoint(await next.persist(224),next.spec).tension,{before:null,after:0})
 }
})

test('only confirmed delivery offers a feedback checkpoint, and a resumed closing never repeats the exercise or reuses an answer',async()=>{
 for(const locale of ['ru','en']){
  const v=await visit('max',locale),ru=locale==='ru'
  v.opening();v.rate(6);v.delivery(true)
  assert.equal(v.cap.checkpointCursor(),'practice_feedback')
  const first=await find(v.spec,await v.persist(207))
  assert.equal(first.continueAt,'return')
  const back=await visit('max',locale,first)
  assert.ok(back.cap.startCue().realtimeInput.text.includes(v.s.closure.returnText))
  assert.equal(back.cap.canPractice(),false)
  back.speak(v.s.closure.returnText)
  assert.equal(back.cap.currentCheckpoint(),'change_observation')
  assert.equal(back.cap.assessmentCheckpoint(),null)
  assert.equal(back.cap.privateResult(),null)
  v.speak(v.s.closure.returnText);v.speak(v.s.closure.ratingInvitation);v.rate(0)
  v.answer(v.s.closure.feedbackQuestion,ru?'без изменений':'no change')
  const r=await find(v.spec,await v.persist(231))
  assert.equal(r.cursor,'practice_feedback');assert.equal(r.continueAt,'final_state')
  const n=await visit('max',locale,r)
  assert.deepEqual(n.options.attunedResume.closing,['final_state','feedback','finish'])
  assert.equal(n.cap.stageId(),'integration')
  assert.equal(n.cap.canPractice(),false)
  assert.equal(n.cap.practicePacer.nextCue(1000,231,69),null)
  assert.ok(n.cap.startCue().realtimeInput.text.includes(v.s.closure.finalStateQuestion))
  n.answer(v.s.closure.finalStateQuestion,ru?'спокойно':'calmer')
  n.answer(v.s.closure.processFeedbackQuestion,ru?'удобный темп':'comfortable pace')
  assert.equal(n.cap.currentCheckpoint(),'finish')
  assert.equal(n.cap.checkpointCursor(),null)
  n.answer(v.s.closure.finishQuestion,n.yes)
  assert.equal(nativeCompletionCheckpoint(n.spec,n.cap.snapshot(),n.cap.checkpointCursor(),false),null)
  assert.equal(n.cap.checkpointCursor(),'complete')
  const closed=await n.persist(277)
  assert.equal(nativeCheckpointClosed(closed,n.spec),true)
  assert.equal((await find(n.spec,closed)).kind,'closed')
  assert.deepEqual(readNativeCheckpoint(closed,n.spec).tension,{before:6,after:0})
  assert.throws(()=>nativeAttunedResume({...r,entry:closed},n.spec))
 }
})

test('interrupted practice with reviewed closing answers can be discussed but never turned into completion',async()=>{
 const v=await visit()
 v.opening();v.rate(8);v.delivery(false)
 assert.equal(v.cap.checkpointCursor(),null)
 v.cap.resetBoundary({preserveQuestion:true})
 const back=v.cap.takeContinuation().realtimeInput.text
 assert.ok(back.includes(v.s.closure.returnText))
 assert.equal(v.cap.takeContinuation(),null)
 assert.equal(v.cap.resumeCue(),null)
 v.speak(back.split('slowly: ')[1].split(' Wait for the application')[0])
 v.speak(v.s.closure.ratingInvitation);v.rate(null)
 v.answer(v.s.closure.feedbackQuestion,'без изменений')
 const r=await find(v.spec,await v.persist(124))
 assert.equal(r.cursor,'start_permission')
 const n=await visit('mira','ru',r)
 assert.equal(n.cap.currentCheckpoint(),'final_state')
 assert.equal(n.cap.snapshot().incompletePractice,true)
 n.answer(n.s.closure.finalStateQuestion,'спокойно')
 n.answer(n.s.closure.processFeedbackQuestion,'удобный темп')
 n.answer(n.s.closure.finishQuestion,n.yes)
 assert.equal(n.cap.checkpointCursor(),null)
 assert.equal(n.save.setCursor(n.cap.snapshot(),'complete',170),false)
 assert.equal(n.save.setCursor(n.cap.snapshot(),'practice_feedback',170),false)
 assert.equal(nativeCheckpointClosed(await n.persist(170),n.spec),false)
})

test('a resumed socket asks only the pending question and ignores late replies, stale ratings and refusals',async()=>{
 const v=await visit()
 v.answer(line(v.s.opening[0]),'устал');v.answer(line(v.s.opening[1]),'да')
 const q=line(v.s.opening[2])
 v.speak(q);v.cap.resetBoundary({preserveQuestion:true})
 assert.ok(v.cap.resumeCue().realtimeInput.text.includes(q))
 assert.equal(v.cap.resumeCue(),null)
 assert.equal(v.say('да'),null)
 assert.equal(v.cap.currentCheckpoint(),'practice_permission')
 v.answer(q,'да');v.answer(line(v.s.opening[3]),'стул');v.speak(line(v.s.opening[4]))
 const stale=v.cap.assessmentCheckpoint()
 v.cap.resetBoundary();assert.ok(v.cap.resumeCue());v.speak(line(v.s.opening[4]))
 assert.notEqual(stale.sequence,v.cap.assessmentCheckpoint().sequence)
 assert.equal(v.cap.submitAssessmentDecision({...v.scope,fieldId:'baseline_tension',source:'private-ui',verified:true,finalInput:true,
  sequence:stale.sequence,outcome:'skipped'}),false)
 v.rate(null)
 v.cap.practicePacer.reset();v.cap.resetBoundary()
 assert.ok(v.cap.resumeCue().realtimeInput.text.includes(v.s.closure.returnText))
 assert.equal(v.cap.canPractice(),false)
 const no=await visit()
 no.answer(line(no.s.opening[0]),'устал');no.answer(line(no.s.opening[1]),'да')
 no.speak(q);no.say('нет');no.cap.resetBoundary()
 assert.equal(no.cap.resumeCue(),null)
 assert.equal(no.cap.canPractice(),false)
})

test('the read-only resume route rejects stale, forged, expired and mismatched scopes and does not admit depth',async()=>{
 const v=await visit(),r=await find(v.spec,await v.persist(21))
 const n=await visit('mira','ru',r)
 for(const patch of [{cursor:'complete'},{remaining:300},{elapsed:0},{scenarioReleaseId:ATTUNED_DEPTH_RELEASE},
  {entry:{...r.entry,text:r.entry.text+' extra'}}])assert.throws(()=>nativeAttunedResume({...r,...patch},v.spec))
 for(const patch of [{navigationConfirmed:false},{attunedResume:null},{resumeCursor:'practice_permission'},
  {attunedScope:{...n.scope,revision:1}},{attunedScope:{...n.scope,attemptId:''}},
  {attunedScope:{...n.scope,readinessVerified:false}}])assert.throws(()=>createNativeRehearsalCapture(n.scope.sessionId,n.spec,{...n.options,...patch}))
 const expired=await find(v.spec,await v.persist(480))
 assert.equal(expired.remaining,0)
 assert.throws(()=>nativeAttunedResume(expired,v.spec))
 assert.throws(()=>nativeAttunedResume(r,nativeAttunedRelaxReviewSpec('mira','ru',ATTUNED_DEPTH_RELEASE)))
 const active=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{compactExpress:true,relaxPreferences:true,personaId:'mira'})
 if(active.releaseId!==edition)assert.equal((await find(active,r.entry)).kind,'new')
})

test('voice boundaries receive one listening cue and never become a state, permission or automatic next question',async()=>{
 for(const [locale,request,blocked] of [['ru','Без советов',false],['ru','Просто выслушай меня',true],['ru','Никаких вопросов',true],
  ['ru','Вы меня не слышите',false],['en','Just listen to me',true],['en','No questions please',true],['en','No advice',false]]){
  const v=await visit('mira',locale),ru=locale==='ru',q=v.s.opening[0].question
  v.speak(q)
  assert.equal(v.say(request),null)
  assert.equal(nativeDraftReviewCandidate(v.spec,q,request),null)
  assert.equal(v.cap.currentCheckpoint(),'current_state')
  assert.deepEqual(v.cap.snapshot().rows,[])
  assert.equal(v.cap.nextCorrection(),null)
  assert.equal(v.cap.takeContinuation(),null)
  const cue=v.cap.takeBoundaryCue()?.realtimeInput.text
  assert.ok(cue,request)
  assert.match(cue,/APPLICATION LISTENING RESPONSE/)
  assert.doesNotMatch(cue,/[?？¿]/u)
  assert.equal(v.cap.takeBoundaryCue(),null)
  v.speak(cue.split('automatic follow-up. ')[1])
  if(blocked){
   assert.equal(v.say(ru?'мне тяжело':'I feel tired'),null)
   assert.equal(v.cap.currentCheckpoint(),'current_state')
   assert.equal(v.cap.takeContinuation(),null)
   v.cap.resetBoundary()
   assert.equal(v.cap.resumeCue(),null)
   assert.equal(v.say(ru?'Теперь можете задавать вопросы':'You may ask questions'),null)
   assert.ok(v.cap.takeContinuation()?.realtimeInput.text.includes(q))
   assert.deepEqual(v.cap.snapshot().rows,[])
   v.speak(q)
  }
  assert.ok(v.say(ru?'мне тяжело':'I feel tired'))
  assert.equal(v.cap.currentCheckpoint(),'method_resonance')
  assert.ok(v.cap.takeContinuation()?.realtimeInput.text.includes(v.s.opening[1].question))
  v.answer(line(v.s.opening[1]),v.yes)
  const offer=line(v.s.opening[2])
  v.speak(offer);v.say(request)
  assert.ok(v.cap.takeBoundaryCue())
  assert.equal(v.say(v.yes),null)
  assert.equal(v.cap.currentCheckpoint(),'practice_permission')
  assert.equal(v.cap.canPractice(),false)
  assert.equal(v.cap.snapshot().rows.length,2)
  assert.equal(v.say(ru?'Теперь можете задавать вопросы':'You may ask questions'),null)
  assert.ok(v.cap.takeContinuation()?.realtimeInput.text.includes(offer))
  v.answer(offer,v.yes)
  assert.equal(v.cap.currentCheckpoint(),'practice_focus')
 }
})

test('question-mark omission is tolerated only on the exact opening state question',async()=>{
 for(const locale of ['ru','en']){
  const v=await visit('harry',locale)
  v.answer(line(v.s.opening[0]).replace(/\?$/u,''),locale==='ru'?'устал':'tired')
  for(const i of [1,2]){
   const q=line(v.s.opening[i])
   v.speak(q.replace(/\?$/u,''));assert.equal(v.say(v.yes),null)
   assert.equal(v.cap.currentCheckpoint(),v.s.opening[i].id)
   v.answer(q,v.yes)
  }
  v.answer(line(v.s.opening[3]),v.s.choices[0].label)
  v.speak(line(v.s.opening[4]));v.rate(null);v.delivery(true)
  v.speak(v.s.closure.returnText);v.speak(v.s.closure.ratingInvitation);v.rate(null)
  for(const q of [v.s.closure.feedbackQuestion,v.s.closure.finalStateQuestion,v.s.closure.processFeedbackQuestion])v.answer(q,locale==='ru'?'спокойно':'calm')
  v.speak(v.s.closure.finishQuestion.replace(/\?$/u,''));assert.equal(v.say(v.yes),null)
  assert.equal(v.cap.currentCheckpoint(),'finish')
  assert.notEqual(v.cap.checkpointCursor(),'complete')
 }
})

test('return at the playback boundary closes without inventing a missing second score or asking again',async()=>{
 for(const locale of ['ru','en']){
  const v=await visit('mira',locale),ru=locale==='ru'
  v.opening();v.rate(5);v.delivery(true)
  const resume=await find(v.spec,await v.persist(205))
  const n=await visit('mira',locale,resume)
  n.speak(n.s.closure.returnText)
  n.answer(n.s.closure.feedbackQuestion,ru?'без изменений':'no change')
  n.answer(n.s.closure.finalStateQuestion,ru?'спокойно':'calmer')
  n.answer(n.s.closure.processFeedbackQuestion,ru?'удобный темп':'comfortable pace')
  n.answer(n.s.closure.finishQuestion,n.yes)
  const final=await n.persist(273),note=readNativeCheckpoint(final,n.spec)
  assert.deepEqual(note.tension,{before:5,after:null})
  assert.ok(!note.rows.some(r=>r.fieldId==='post_rating'))
  assert.equal(nativeCheckpointClosed(final,n.spec),true)
  assert.equal((await find(n.spec,final)).kind,'closed')
 }
})

test('skipping both measurements in a resumed exercise leaves no stale number in the reviewed record',async()=>{
 const v=await visit()
 v.opening();v.rate(9)
 const r=await find(v.spec,await v.persist(52))
 const n=await visit('mira','ru',r)
 n.opening();n.rate(null);n.delivery(true)
 n.speak(n.s.closure.returnText);n.speak(n.s.closure.ratingInvitation);n.rate(null)
 n.answer(n.s.closure.feedbackQuestion,'без изменений')
 n.answer(n.s.closure.finalStateQuestion,'спокойно')
 n.answer(n.s.closure.processFeedbackQuestion,'удобный темп')
 n.answer(n.s.closure.finishQuestion,n.yes)
 const final=await n.persist(281)
 assert.deepEqual(readNativeCheckpoint(final,n.spec).tension,{before:null,after:null})
 assert.equal(nativeCheckpointClosed(final,n.spec),true)
 assert.doesNotMatch(final.text,/9\/10/u)
})

test('a fresh Caesar call finds a legacy Mini without changing its identity, cursor or clock',async()=>{
 const {nativeEditionChoiceRequired}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 const {nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['en','ru']){
  const resolve=scenarioReleaseId=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,
    {personaId:'caesar',compactExpress:true,relaxPreferences:true,scenarioReleaseId})
  const preferred=resolve(edition),legacy=resolve(undefined),id=crypto.randomUUID()
  const cap=createNativeRehearsalCapture(id,legacy)
  const entry={...nativeRehearsalJournalDraft({...cap.snapshot(),resumeCursor:'start_permission'},{timezone:'UTC',localDay:'2026-12-13'}),revision:1}
  const read=previousSpec=>findNativeSessionCheckpoint({accountId:'test',spec:preferred,previousSpec,
   fetcher:async()=>({entries:[entry],nextCursor:null})})
  const r=await read(legacy)
  assert.equal(r.kind,'resume')
  assert.equal(r.scenarioReleaseId,undefined)
  assert.equal(nativeEditionChoiceRequired(r,preferred,legacy),true)
  assert.equal(readNativeCheckpoint(entry,preferred),null)
  assert.ok(readNativeCheckpoint(entry,legacy))
  assert.equal(legacy.voicePlan.durationSeconds,180)
  assert.equal(preferred.voicePlan.durationSeconds,480)
  assert.ok(entry.tags.includes('anti_stress_mini_caesar'))
  assert.ok(!entry.tags.includes('express_relax_caesar'))
  await assert.rejects(()=>read({...legacy,version:'unknown'}),/RELAX_RESUME_SCOPE/)
 }
})
