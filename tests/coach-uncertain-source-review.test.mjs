import test from 'node:test'
import assert from 'node:assert/strict'
import {coachCourseProtocolSchema,coachCourseReviewQuotes,normalizeCoachCourseFieldReview,appendCoachCourseFieldReview,deriveClarityRelayReview} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {boundTranscriptReview} from '../lib/coaching/coach-session-stage-view.mjs'
import {checkpointQuestionMatches,checkpointConfirmation,checkpointConfirmationMatches} from '../lib/coaching/coach-course-question-binding.mjs'
import {protocolAnswerClass} from '../lib/coaching/coach-protocol-validation-gate.mjs'
import {coachOpeningProgress} from '../lib/coaching/coach-opening-protocol.mjs'
import {clarityPlaybackRelease} from '../lib/coaching/clarity-dialogue-scope.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {courseBatchFacts,courseBatchPrompt,courseBatchEvidence,courseBatchCopy} from '../lib/coaching/course-batch-review.mjs'
import {THEMATIC_EXPANDED_REVIEW_VERSION} from '../lib/coaching/session-blueprint.mjs'

const uncertain=(turns,index)=>turns.map((turn,i)=>i===index?{...turn,recognitionUncertain:true}:turn)
const visit={coachId:'mira',visitId:'00000000-0000-4000-8000-000000000010'}
const clientQuote={en:'I would like a calmer work schedule.',ru:'Мне нужен более спокойный рабочий график.',es:'Quiero un horario laboral más tranquilo.'}
const yes={en:'Yes',ru:'Да',es:'Sí'}
function reviewedTurns(question,locale){
 const quote=clientQuote[locale]
 return [{role:'assistant',content:question},{role:'user',content:quote},
  {role:'assistant',content:checkpointConfirmation(question,quote,locale)},
  {role:'user',content:yes[locale]},{role:'assistant',content:'Next'}]
}

test('uncertain source and assent cannot become a manual or transcript review after a later coach answer',()=>{
 for(const locale of ['en','ru','es']){
  const courseSessionId='life_direction',fields=coachCourseProtocolSchema(courseSessionId,locale).checkpoints
  const field=fields.find(row=>row.id==='situation'),turns=reviewedTurns(field.question,locale)
  const review={version:'hh-coach-course-review-v1',courseSessionId,events:[{fieldId:field.id,status:'confirmed',turnIndex:1,
   quote:turns[1].content,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}}]}
  assert.deepEqual(normalizeCoachCourseFieldReview(review,courseSessionId,turns),review)
  const derive=source=>boundTranscriptReview({courseId:courseSessionId,turns:source,fields,
   matchQuestion:(row,question)=>checkpointQuestionMatches(row,locale,question),
   matchEcho:(row,question,quote,echo)=>checkpointConfirmationMatches(row,question,quote,locale,echo),
   answerClass:protocolAnswerClass,normalize:normalizeCoachCourseFieldReview})
  assert.equal(derive(turns).events.length,1)
  for(const index of [1,3]){
   const raw=uncertain(turns,index),original=JSON.stringify(raw)
   assert.throws(()=>normalizeCoachCourseFieldReview(review,courseSessionId,raw),/MY_COACH_PROTOCOL_INVALID/)
   assert.equal(derive(raw),null)
   assert.equal(JSON.stringify(raw),original)
  }
  const raw=uncertain(turns,1)
  assert.equal(coachCourseReviewQuotes(raw).length,0)
  assert.throws(()=>appendCoachCourseFieldReview(null,courseSessionId,raw,field.id,'turn:1'),/MY_COACH_PROTOCOL_INVALID/)
 }
})

test('all three Clarity relay days reject uncertain client quotes and approvals in every supported locale',()=>{
 for(const day of [1,2,3])for(const locale of ['en','ru','es']){
  const courseSessionId='clarity_day_'+day,release=clarityPlaybackRelease(courseSessionId)
  const field=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:release.scenarioVersion,dialogueRelease:release.id}).checkpoints[0]
  const turns=reviewedTurns(field.question,locale).map(row=>({...row,...visit,...(row.role==='assistant'?{authorPersonaId:'mira'}:{})}))
  const derive=source=>deriveClarityRelayReview(courseSessionId,source,-1,release.id)
  const review=derive(turns)
  assert.equal(review.events.length,1)
  for(const index of [1,3]){
   const raw=uncertain(turns,index)
   assert.equal(derive(raw).events.length,0)
   assert.throws(()=>normalizeCoachCourseFieldReview(review,courseSessionId,raw),/MY_COACH_PROTOCOL_INVALID/)
  }
 }
})

test('uncertain batch source or approval never validates multiple fields from a single recognized utterance',()=>{
 const template=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='life_direction').template
 const ids=['situation','wishes','direction'],quotes=['I work long shifts','I hope to switch teams','I want to teach locally']
 for(const locale of ['en','ru','es']){
  const content=ids.map((id,i)=>template.fields.find(row=>row.id===id).label[locale]+': '+quotes[i]).join('; ')
  const question=template.fields.find(row=>row.id===ids[0]).question[locale]
  const facts=courseBatchFacts(template,locale,content,question)
  assert.equal(facts.length,3)
  const turns=[{role:'assistant',content:question},{role:'user',content},
   {role:'assistant',content:courseBatchPrompt(facts,locale)},{role:'user',content:courseBatchCopy(locale).accept},{role:'assistant',content:'Next'}]
  const review={version:THEMATIC_EXPANDED_REVIEW_VERSION,courseSessionId:template.sessionId,events:facts.map((fact,i)=>({
   fieldId:fact.fieldId,status:'confirmed',turnIndex:1,quote:fact.quote,revision:i+1,
   binding:{method:'owner_batch',locale,questionTurnIndex:2,confirmationTurnIndex:3}}))}
  assert.equal(normalizeCoachCourseFieldReview(review,template.sessionId,turns,template).events.length,3)
  for(const index of [1,3]){
   const raw=uncertain(turns,index)
   assert.deepEqual(courseBatchEvidence(template,raw,1,locale),[])
   assert.throws(()=>normalizeCoachCourseFieldReview(review,template.sessionId,raw,template),/MY_COACH_PROTOCOL_INVALID/)
  }
 }
})

test('uncertain opening assent cannot complete the permission and intake sequence',()=>{
 const copy={en:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],
  ru:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],
  es:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí']}
 for(const locale of ['en','ru','es']){
  const turns=copy[locale].map(content=>({role:'user',content}))
  assert.equal(coachOpeningProgress({locale,personaId:'mira',turns}).completed,true)
  assert.equal(coachOpeningProgress({locale,personaId:'mira',turns:uncertain(turns,5)}).completed,false)
 }
})
