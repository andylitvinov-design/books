import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {newYearDreamBlueprint} from '../lib/coaching/new-year-dream-protocol.mjs'
import {dreamLocalSteps,dreamLocalNextIndex,dreamLocalAnswerValid,dreamYes,dreamNo,dreamSkip,dreamSkipAck,dreamReturnText,dreamFinishQuestion,dreamFinishText,dreamLocalProtocol,deriveNewYearDreamReview,normalizeNewYearDreamReview,newYearDreamExplicitFinish} from '../lib/coaching/new-year-dream-local.mjs'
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
