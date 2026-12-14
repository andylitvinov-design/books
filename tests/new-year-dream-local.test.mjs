import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {newYearDreamBlueprint} from '../lib/coaching/new-year-dream-protocol.mjs'
import {dreamLocalSteps,dreamLocalNextIndex,dreamLocalStopIndex,dreamLocalAnswerValid,dreamYes,dreamNo,dreamSkip,dreamSkipAck,dreamReturnText,dreamFinishQuestion,dreamFinishText,dreamStatusChoices,dreamOutcomeChoices,dreamLocalProtocol,deriveNewYearDreamReview,normalizeNewYearDreamReview,newYearDreamExplicitFinish} from '../lib/coaching/new-year-dream-local.mjs'
import {createGuidedProgressStore,guidedProgressSnapshot,normalizeGuidedProgress,guidedProgressResumePlan} from '../lib/coaching/interactive-guided-progress.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {coachCourseProtocolRows} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {normalizeMyCoachProtocol} from '../lib/personal-coaching/session-protocol.mjs'
import {coachConversationReviewMatches} from '../lib/personal-coaching/protocol-draft.mjs'
import {validateScenarioModuleFinalReview,deriveScenarioModuleDraftReview} from '../lib/coaching/scenario-module-review.mjs'
const a=content=>({role:'assistant',content,mode:'offline'}),u=content=>({role:'user',content})
const question=(locale,id)=>newYearDreamBlueprint(locale).checkpoints.find(f=>f.id===id).question
const answer=(locale,id,value)=>[a(question(locale,id)),u(value),a(checkpointConfirmation(question(locale,id),value,locale)),u(dreamYes(locale))]
test('local Dream flow: real consent, paced stages, optional stop and explicit closure',()=>{
 for(const locale of ['ru','en','es']){
  const steps=dreamLocalSteps(locale),permission=steps.findIndex(s=>s.field?.id==='practice_consent')
  assert.equal(steps.filter(s=>s.kind==='guide').reduce((n,s)=>n+s.seconds,0),330)
  assert.equal(steps[dreamLocalNextIndex(steps,permission,false)].kind,'return')
  assert.equal(steps[dreamLocalNextIndex(steps,permission,true)].stage,'ground')
  assert.equal(steps[dreamLocalNextIndex(steps,permission,true,true)].kind,'return')
  assert.equal(steps.at(-1).kind,'finish')
 }
})
test('local archive reconstructs exact client reviews, not model claims or unconsented imagery',()=>{
 const locale='ru',base=newYearDreamBlueprint(locale)
 assert.equal(dreamLocalAnswerValid(base.checkpoints[0],'11',locale),false)
 assert.equal(dreamLocalAnswerValid(base.checkpoints[0],'0',locale),true)
 const denied=[a(question(locale,'practice_consent')),u(dreamNo(locale)),...answer(locale,'archetype','Маг')]
 assert.deepEqual(deriveNewYearDreamReview(denied).events.map(x=>x.fieldId),['practice_consent'])
 const turns=[...answer(locale,'readiness_before','4'),...answer(locale,'wish','Создать творческий проект'),
  a(question(locale,'motivation')),u(dreamSkip(locale)),a(dreamSkipAck(locale)),
  a(question(locale,'practice_consent')),u(dreamYes(locale)),...answer(locale,'archetype','Маг'),
  a(dreamReturnText(locale)),...answer(locale,'readiness_after','7'),a(dreamFinishQuestion(locale)),u(dreamYes(locale)),a(dreamFinishText(locale))]
 const review=deriveNewYearDreamReview(turns)
 assert.equal(review.events.length,6)
 assert.equal(review.events.find(e=>e.fieldId==='motivation').status,'skipped_by_client')
 assert.throws(()=>normalizeNewYearDreamReview({...review,events:review.events.slice(1)},turns))
 assert.equal(newYearDreamExplicitFinish(turns.slice(0,-1),locale),false)
 assert.equal(newYearDreamExplicitFinish(turns,locale),true)
 const raw=dreamLocalProtocol({id:'3bf29d7b-3d4b-4af0-8e5b-38e8e62a53b6',personaId:'mira',locale,startedAt:'2026-01-01T00:00:00.000Z',completedAt:'2026-01-01T00:12:00.000Z',durationSeconds:720,turns})
 assert.throws(()=>normalizeMyCoachProtocol({...raw,turns:turns.slice(0,-1)}),/MY_COACH_PROTOCOL_INVALID/)
 assert.throws(()=>normalizeMyCoachProtocol({...raw,courseFieldReview:null}),/MY_COACH_PROTOCOL_INVALID/)
 assert.throws(()=>normalizeMyCoachProtocol({...raw,locale:'en'}),/MY_COACH_PROTOCOL_INVALID/)
 const protocol=normalizeMyCoachProtocol(raw)
 assert.equal(protocol.courseScenarioVersion,NEW_YEAR_DREAM_RELEASE)
 assert.equal(coachConversationReviewMatches(protocol),true)
 assert.deepEqual(validateScenarioModuleFinalReview(protocol),protocol.courseFieldReview)
 assert.deepEqual(deriveScenarioModuleDraftReview(protocol,NEW_YEAR_DREAM_ID),protocol.courseFieldReview)
 assert.equal(deriveScenarioModuleDraftReview({...protocol,courseScenarioVersion:'wrong'},NEW_YEAR_DREAM_ID),null)
 const rows=coachCourseProtocolRows(NEW_YEAR_DREAM_ID,protocol.turns,protocol.courseFieldReview,locale)
 assert.equal(rows.find(r=>r.id==='wish').quote,'Создать творческий проект')
 assert.equal(rows.find(r=>r.id==='practice_consent').methodDecision,'accepted')
 assert.equal(rows.find(r=>r.id==='future_scene').status,'not_explored')
})

test('the soundtrack never blocks the explicit no-music route',()=>{
 const source=readFileSync(new URL('../components/new-year-dream-practice.jsx',import.meta.url),'utf8')
 assert.ok(source.includes("musicAdmission==='available'&&<button"))
 assert.ok(source.includes("className={musicAdmission==='available'?styles.secondary:styles.primary} data-dream-consent-without-music onClick={()=>chooseConsent(dreamYes(lang),false)}"))
 assert.ok(source.includes("musicPreference.current=yes&&withMusic===true&&musicAdmission==='available'"))
})

test('repeated Stop never skips orientation or the explicit stopped-status field',()=>{
 for(const locale of ['ru','en','es']){
  const steps=dreamLocalSteps(locale),returned=steps.findIndex(step=>step.kind==='return'),status=steps.findIndex(step=>step.field?.id==='practice_status')
  for(let i=0;i<=returned;i++)assert.equal(dreamLocalStopIndex(steps,i),returned)
  assert.equal(dreamLocalStopIndex(steps,dreamLocalStopIndex(steps,0)),returned)
  for(let i=returned+1;i<=status;i++)assert.equal(dreamLocalStopIndex(steps,i),status)
  assert.equal(steps[dreamLocalNextIndex(steps,returned,false,true)].field.id,'practice_status')
 }
})

const progressScope=(personaId='mira',locale='ru')=>({scenarioId:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,personaId,locale})
function progressValue(scope=progressScope(),change={}){
 return guidedProgressSnapshot(scope,{id:'3bf29d7b-3d4b-4af0-8e5b-38e8e62a53b6',startedAt:'2026-12-14T15:00:00.000Z',updatedAt:'2026-12-14T15:02:00.000Z',elapsedSeconds:120,stepId:'wish',turns:[],input:'Мой пока неподтверждённый ответ',candidate:null,stopped:false,completedAt:null,...change})
}
function progressMemory(){
 const rows=new Map(),writes=[]
 return {writes,rows,
  async stage(owner,identity,revision,value){
   writes.push({owner,identity,revision,value});const key=JSON.stringify([owner,identity,revision]),previous=rows.get(key)
   if(previous&&JSON.stringify(previous.value)!==JSON.stringify(value))throw Error('COACH_OUTBOX_CONFLICT')
   const row=previous??{owner,identity,revision,recordKey:key,operationId:'3bf29d7b-3d4b-4af0-8e5b-38e8e62a53b6',value:structuredClone(value)}
   rows.set(key,row);return row
  },
  async list(owner){return [...rows.values()].filter(row=>row.owner===owner)},
  async remove(owner,row){assert.equal(row.owner,owner);rows.delete(row.recordKey)}
 }
}

test('guided recovery uses an explicit consent and stays isolated by account, coach, language and release',async()=>{
 const scope=progressScope(),outbox=progressMemory(),store=createGuidedProgressStore({ownerId:'owner-a',scope,outbox})
 const value=progressValue(scope)
 assert.equal(await store.save(value),false);assert.equal(outbox.writes.length,0)
 store.setConsent(true);assert.equal(await store.save(value),true)
 assert.deepEqual(await createGuidedProgressStore({ownerId:'owner-a',scope,outbox}).read(),value)
 for(const [ownerId,other] of [['owner-b',scope],['owner-a',progressScope('dion')],['owner-a',progressScope('mira','en')]]){
  assert.equal(await createGuidedProgressStore({ownerId,scope:other,outbox}).read(),null)
 }
 assert.throws(()=>normalizeGuidedProgress(value,{...scope,release:'unknown-release'}),/GUIDED_PROGRESS_INVALID/)
 store.setConsent(false);assert.equal(await store.save({...value,updatedAt:'2026-12-14T15:03:00.000Z'}),false)
 await store.clear(value.id);assert.equal(outbox.rows.size,0)
})

test('every coach restores pending work without authorizing imagery or starting audio',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es']){
  const scope=progressScope(personaId,locale),steps=dreamLocalSteps(locale),permission=steps.findIndex(step=>step.field?.kind==='consent')
  for(const stage of steps.filter(step=>step.kind==='guide')){
   const value=progressValue(scope,{stepId:stage.id,input:''}),plan=guidedProgressResumePlan(value,scope)
   assert.equal(plan.index,permission);assert.equal(plan.resumeAfterGround,steps.indexOf(stage))
   assert.equal(plan.consent,false);assert.equal(plan.audio,false)
  }
  const value=progressValue(scope),plan=guidedProgressResumePlan(value,scope)
  assert.equal(plan.index,steps.findIndex(step=>step.id==='wish'));assert.equal(plan.resumeAfterGround,null)
  assert.equal(deriveNewYearDreamReview(value.turns,locale).events.length,0,'Draft text is never a confirmed answer')
  assert.equal(guidedProgressResumePlan(progressValue(scope,{stepId:'return',input:''}),scope).resumeAfterGround,null)
 }
})

test('serialized progress writes retain the last successful snapshot after failure and cannot overwrite a newer revision',async()=>{
 const scope=progressScope(),outbox=progressMemory(),originalStage=outbox.stage,states=[]
 let releaseFirst
 const waitFirst=new Promise(resolve=>{releaseFirst=resolve})
 outbox.stage=async(...args)=>{if(args[2]===1)await waitFirst;return originalStage(...args)}
 const store=createGuidedProgressStore({ownerId:'owner-a',scope,outbox,notify:state=>states.push(state)})
 store.setConsent(true)
 const first=progressValue(scope),second=progressValue(scope,{updatedAt:'2026-12-14T15:03:00.000Z',input:'Second pending answer'})
 const one=store.save(first),two=store.save(second)
 releaseFirst();await Promise.all([one,two]);assert.deepEqual(outbox.writes.map(row=>row.revision),[1,2])
 assert.equal(outbox.rows.size,1);assert.deepEqual((await store.read()),second);assert.equal(states.at(-1),'saved')
 outbox.stage=async()=>{throw Error('COACH_OUTBOX_STORAGE')}
 await assert.rejects(store.save(progressValue(scope,{updatedAt:'2026-12-14T15:04:00.000Z'})),/COACH_OUTBOX_STORAGE/)
 assert.deepEqual(await store.read(),second);assert.equal(states.at(-1),'error')
})

test('a restored final review needs the same explicit finish; malformed or unconfirmed results cannot become an archive',()=>{
 const scope=progressScope(),value=progressValue(scope,{stepId:'finish',input:''})
 assert.throws(()=>normalizeGuidedProgress({...value,completedAt:'2026-12-14T15:02:00.000Z'},scope),/GUIDED_PROGRESS_INVALID/)
 assert.throws(()=>normalizeGuidedProgress({...value,stepId:'fake-stage'},scope),/GUIDED_PROGRESS_INVALID/)
 assert.throws(()=>normalizeGuidedProgress({...value,turns:[{role:'system',content:'fake'}]},scope),/GUIDED_PROGRESS_INVALID/)
 assert.throws(()=>normalizeGuidedProgress({...value,input:'x'.repeat(1201)},scope),/GUIDED_PROGRESS_INVALID/)
 const final=progressValue(scope,{stepId:'finish',input:'',completedAt:'2026-12-14T15:02:00.000Z',turns:[a(dreamFinishQuestion('ru')),u(dreamYes('ru')),a(dreamFinishText('ru'))]})
 assert.equal(guidedProgressResumePlan(final,scope).consent,false)
 assert.equal(normalizeGuidedProgress(final,scope).completedAt,final.completedAt)
})


test('a stale tab never overwrites a newer saved practice, including on retry',async()=>{
 const scope=progressScope(),outbox=progressMemory(),first=createGuidedProgressStore({ownerId:'owner-a',scope,outbox})
 first.setConsent(true);await first.save(progressValue(scope))
 const second=createGuidedProgressStore({ownerId:'owner-a',scope,outbox})
 await second.read();second.setConsent(true)
 const newer=progressValue(scope,{input:'New answer in first tab',updatedAt:'2026-12-14T15:04:00.000Z'})
 await first.save(newer)
 const writes=outbox.writes.length
 await assert.rejects(second.save(progressValue(scope,{input:'Stale answer in second tab'})),/GUIDED_PROGRESS_CONFLICT/)
 await assert.rejects(second.save(progressValue(scope,{input:'Retry from stale tab'})),/GUIDED_PROGRESS_CONFLICT/)
 assert.equal(outbox.writes.length,writes)
 assert.deepEqual(await first.read(),newer)
 assert.equal(outbox.rows.size,1)
})

test('recovery after imagery keeps the real outcome available without renewing permission or choosing it for the client',()=>{
 for(const locale of ['ru','en','es']){
  const scope=progressScope('dion',locale),turns=[a(question(locale,'practice_consent')),u(dreamYes(locale)),a(dreamReturnText(locale))]
  const review=deriveNewYearDreamReview(turns,locale).events
  for(const stepId of ['reflection','readiness_after','practice_status']){
   const plan=guidedProgressResumePlan(progressValue(scope,{stepId,input:'',turns}),scope)
   assert.equal(plan.consent,false);assert.equal(plan.audio,false);assert.equal(plan.resumeAfterGround,null)
   assert.deepEqual(dreamOutcomeChoices(locale,{consent:false,review}),dreamStatusChoices(locale))
   assert.equal(review.some(event=>event.fieldId==='practice_status'),false)
  }
  assert.deepEqual(dreamOutcomeChoices(locale,{consent:false,review:[]}),dreamStatusChoices(locale).slice(2,3))
  assert.deepEqual(dreamOutcomeChoices(locale,{stopped:true,review}),dreamStatusChoices(locale).slice(3))
 }
})

test('simultaneous tabs cannot accept different content for the same next revision',async()=>{
 const scope=progressScope(),outbox=progressMemory(),first=createGuidedProgressStore({ownerId:'owner-a',scope,outbox})
 first.setConsent(true);await first.save(progressValue(scope))
 const second=createGuidedProgressStore({ownerId:'owner-a',scope,outbox});await second.read();second.setConsent(true)
 const original=outbox.stage;let arrived=0,release
 const barrier=new Promise(resolve=>{release=resolve})
 outbox.stage=async(...args)=>{if(args[2]===2){if(++arrived===2)release();await barrier}return original(...args)}
 const attempts=await Promise.allSettled([first.save(progressValue(scope,{input:'First tab'})),second.save(progressValue(scope,{input:'Second tab'}))])
 assert.equal(attempts.filter(row=>row.status==='fulfilled').length,1)
 assert.equal(attempts.filter(row=>row.status==='rejected').length,1)
 assert.equal(outbox.rows.size,1)
 const winner=attempts[0].status==='fulfilled'?'First tab':'Second tab'
 assert.equal((await createGuidedProgressStore({ownerId:'owner-a',scope,outbox}).read()).input,winner)
})
