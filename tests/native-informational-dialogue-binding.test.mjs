import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,matchNativeRehearsalQuestion,nativeDraftQuestionBinding,nativeDraftReviewQuestionBinding,nativeProtocolSnapshotMatches,nativeScenarioReleaseId,nativeRehearsalReviewedRow,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClaritySupported} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario} from '../lib/coaching/coach-attuned-session-20261205.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {recheckNativeDraftHistory,nativeDraftPresentation} from '../lib/coaching/native-draft-journal.mjs'
import {createNativeReviewedAutosave,nativeAutoSaveVerifiedProtocol,readNativeCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeVerifiedEvidence,selectNativeVerifiedPromotion} from '../lib/coaching/native-verified-promotion.mjs'
import {resolveNativeScenarioSelection,ANTI_STRESS_NATIVE_TOPICS,CLARITY_NATIVE_TOPICS,ACQUAINTANCE_NATIVE_TOPICS} from '../lib/coaching/anti-stress-free-native.mjs'
import {nativeBackgroundAccent} from '../lib/coaching/coach-background-director.mjs'

const id='00000000-0000-4000-8000-000000000071'
const at=Date.parse('2026-12-09T22:00:00Z')
const specFor=(locale='ru',personaId='max')=>nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
const words=locale=>locale==='ru'?{
 tail:'Я вас слушаю.',prefix:'Спасибо, я вас понял. ',answer:'В этом примере стоит разобраться с выбором работы.',
 unknown:'Как вам такая общая беседа?',yes:'Да',stop:'Стоп',listen:'Просто выслушайте меня.',noQuestions:'Не задавайте мне вопросов.',
 question:'Что вы имеете в виду?',alias:'Какую часть этой темы можно рассмотреть подробнее?'
}:{
 tail:'Take your time.',prefix:'Thank you for explaining. ',answer:'This example concerns choosing a job.',
 unknown:'How does this general conversation sound?',yes:'Yes',stop:'Stop',listen:'Just listen to me.',noQuestions:'Do not ask me questions.',
 question:'What do you mean?',alias:'What part of this topic could we explore in more detail?'
}
function driver(spec,{opened=true}={}){
 const capture=createNativeRehearsalCapture(id,spec)
 let sequence=0
 const coach=text=>capture.observe({outputTranscription:{text},turnComplete:true},at+sequence++)
 const client=text=>capture.observe({inputTranscription:{text,finished:true},turnComplete:true},at+sequence++)
 if(opened){coach(attunedCoachingScenario(spec.resumeCoachId,spec.locale,'nonpersonal').permission);client(words(spec.locale).yes)}
 return {capture,coach,client}
}
function raw(spec,events){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.resumeCoachId??spec.coachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex:0,
  events:events.map((event,index)=>({sequence:index+1,atMs:at+index,...event}))})
 const history=[{id:randomUUID(),revision:1,kind:'note',goalId:null,locale:spec.locale,timezone:'UTC',localDay:'2026-12-09',
  tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}]
 const recheck=recheckNativeDraftHistory(id,spec,history)
 return {state:'saved',fullyRetained:true,eventCount:events.length,recheck}
}

test('every admitted attuned coach binds one unchanged informational question with a listening coda',()=>{
 for(const locale of ['ru','en'])for(const coachId of PUBLIC_COACH_PERSONA_IDS){
  if(!nativeAttunedClaritySupported('clarity','clarity_day_1',coachId,locale,NATIVE_ATTUNED_CLARITY_EDITION))continue
  const spec=specFor(locale,coachId),field=spec.fields[0],w=words(locale),before=JSON.stringify(spec)
  for(const text of [field.question+' '+w.tail,w.prefix+field.question+' '+w.tail]){
   assert.equal(matchNativeRehearsalQuestion(spec,text)?.id,field.id,coachId+' '+locale)
   const d=driver(spec);d.coach(text);d.client(w.answer)
   assert.equal(d.capture.snapshot().rows.find(row=>row.fieldId===field.id)?.value,w.answer)
   assert.equal(d.capture.nextCorrection(),null)
  }
  assert.equal(JSON.stringify(spec),before,'recognition never edits the pinned question bank')
 }
})

test('listening coda keeps exact source through draft recheck and acknowledged canonical promotion',async()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),w=words(locale),field=spec.fields[0],question=w.prefix+field.question+' '+w.tail
  const source=raw(spec,[{coach:question},{client:w.answer}]),d=driver(spec)
  d.coach(question);d.client(w.answer)
  const snapshot=d.capture.snapshot(),row=source.recheck.rows[0]
  assert.equal(nativeDraftQuestionBinding(spec,question)?.binding,'exact')
  assert.notEqual(source.recheck.fieldEvidence[field.id].binding,'paraphrase')
  assert.equal(source.recheck.attempts[0].settled,true)
  assert.equal(nativeVerifiedEvidence(spec,row,source,nativeRehearsalReviewedRow),2)
  let note=null
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:'binding-fixture-owner',spec,timezone:'UTC',localDay:'2026-12-09',
   save:async draft=>(note={...draft,revision:draft.revision+1})})
  try{
   assert.equal(controller.setEntryCheck(snapshot,{action:'new',source:'automatic'}),true)
   assert.equal(await controller.flush(),true)
   assert.equal(nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,true,{...source,state:'pending'},new Map()),true)
   assert.deepEqual(controller.status().saved,[],'no canonical save before the raw acknowledgement')
   assert.equal(nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,true,source,new Map()),true)
   assert.equal(await controller.flush(),true)
   assert.deepEqual(readNativeCheckpoint(note,spec).rows,[row])
  }finally{controller.close()}
 }
})

test('known informational wording variants share live and settled raw binding with a listening coda',()=>{
 for(const locale of ['ru','en'])for(const coachId of PUBLIC_COACH_PERSONA_IDS){
  if(!nativeAttunedClaritySupported('clarity','clarity_day_1',coachId,locale,NATIVE_ATTUNED_CLARITY_EDITION))continue
  const spec=specFor(locale,coachId),w=words(locale)
  for(const question of [w.alias,w.alias+' '+w.tail,w.prefix+w.alias+' '+w.tail,
   (locale==='ru'?'Спасибо за пояснение. ':'Thank you for explaining. ')+w.alias+' '+w.tail]){
   const source=raw(spec,[{coach:question},{client:w.answer}])
   assert.equal(matchNativeRehearsalQuestion(spec,question)?.id,'situation',coachId+' '+locale)
   assert.equal(nativeDraftQuestionBinding(spec,question)?.binding,'wording_variant')
   const d=driver(spec);d.coach(question);d.client(w.answer)
   assert.deepEqual(d.capture.snapshot().rows,source.recheck.rows)
   assert.equal(d.capture.nextCorrection(),null)
   assert.equal(source.recheck.rows[0]?.fieldId,'situation')
   assert.equal(source.recheck.attempts[0]?.fieldId,'situation')
   assert.equal(source.recheck.attempts[0]?.state,'candidate')
   assert.equal(source.recheck.attempts[0]?.settled,true)
   assert.equal(source.recheck.fieldEvidence.situation.binding,'wording_variant')
   assert.equal(nativeVerifiedEvidence(spec,source.recheck.rows[0],source,nativeRehearsalReviewedRow),2)
   const entryCheck={action:'new',source:'automatic'},status={entryCheck,savedEntryCheck:entryCheck}
   assert.deepEqual(selectNativeVerifiedPromotion(spec,d.capture.snapshot(),status,source,nativeRehearsalReviewedRow),
    [{row:source.recheck.rows[0],sequence:2}])
   assert.deepEqual(selectNativeVerifiedPromotion(spec,d.capture.snapshot(),status,{...source,state:'pending'},nativeRehearsalReviewedRow),[],
    'recognized wording cannot substitute for the raw storage acknowledgement')
   for(const binding of ['paraphrase','unknown']){
    const legacy={...source,recheck:{...source.recheck,fieldEvidence:{situation:{...source.recheck.fieldEvidence.situation,binding}}}}
    assert.equal(nativeVerifiedEvidence(spec,source.recheck.rows[0],legacy,nativeRehearsalReviewedRow),null,
     'only the shared deterministic binding can supply current source evidence')
   }
  }
 }
})

test('a listening coda cannot bind quoted, indirect, hypothetical or altered wording variants',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),w=words(locale)
  for(const question of ['«'+w.alias+'» '+w.tail,w.prefix+"'"+w.alias+"' "+w.tail,w.unknown+' '+w.alias+' '+w.tail,
   w.alias+' '+w.tail+' '+w.unknown,
   (locale==='ru'?'Я не спрашиваю. ':'I am not asking. ')+w.alias+' '+w.tail,
   (locale==='ru'?'Он спросил. ':'She asked. ')+w.alias+' '+w.tail,
   (locale==='ru'?'Если бы мы спросили. ':'If someone asked. ')+w.alias+' '+w.tail,
   (locale==='ru'?w.alias.replace('этой темы','вашей личной истории'):w.alias.replace('this topic','your confidential history'))+' '+w.tail]){
   assert.equal(matchNativeRehearsalQuestion(spec,question),null,question)
   assert.equal(nativeDraftQuestionBinding(spec,question),null,question)
   assert.deepEqual(raw(spec,[{coach:question},{client:w.answer}]).recheck.rows,[])
  }
 }
})

test('coda recognition rejects ambiguous, quoted, hypothetical and altered question meanings',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),w=words(locale),q=spec.fields[0].question
  const changed=locale==='ru'?q.replace('интересно','не интересно'):q.replace('would be','would not be')
  const privateQuestion=locale==='ru'?q.replace('этой темы','вашей личной истории'):q.replace('this topic','your confidential history')
  const bad=[
   '«'+q+'» '+w.tail,'"'+q+'" '+w.tail,"'"+q+"' "+w.tail,
   w.prefix+"'"+q+"' "+w.tail,w.prefix+'‘'+q+'’ '+w.tail,
   (locale==='ru'?'Например, я мог бы спросить. ':'For example, I would ask. ')+q+' '+w.tail,
   (locale==='ru'?'Я не спрашиваю. ':'I am not asking. ')+q+' '+w.tail,
   (locale==='ru'?'Он спросил. ':'She asked. ')+q+' '+w.tail,
   (locale==='ru'?'Если бы мы спросили. ':'If someone asked. ')+q+' '+w.tail,
   w.unknown+' '+q+' '+w.tail,changed+' '+w.tail,privateQuestion+' '+w.tail,
   q+' '+(locale==='ru'?'Это подтверждает ваше согласие.':'That confirms your permission.'),
   q+' '+w.tail+' '+w.unknown,q+' '+w.tail+' '+w.tail
  ]
  for(const text of bad){
   assert.equal(matchNativeRehearsalQuestion(spec,text),null,text)
   assert.equal(nativeDraftQuestionBinding(spec,text),null,text)
   assert.deepEqual(raw(spec,[{coach:text},{client:w.answer}]).recheck.rows,[],text)
  }
  const ambiguous={...spec,fields:[spec.fields[0],{...spec.fields[0],id:'other'}]}
  assert.equal(matchNativeRehearsalQuestion(ambiguous,q+' '+w.tail),null)
 }
})

test('listening codas cannot relax a rating, readiness, practice permission or completion gate',()=>{
 for(const locale of ['ru','en']){
  const w=words(locale),spec=specFor(locale),rating=spec.fields.find(field=>field.id==='outer_body_health')
  assert.ok(rating)
  assert.equal(matchNativeRehearsalQuestion(spec,rating.question+' '+w.tail),null)
  const explicitRating={...spec,fields:[{...rating,id:'confidence',kind:'rating'}]}
  assert.equal(matchNativeRehearsalQuestion(explicitRating,rating.question+' '+w.tail),null)
  const relax=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'max',compactExpress:true})
  for(const field of relax.fields.filter(field=>['start_permission','practice_permission','practice_followup'].includes(field.id)))
   assert.equal(matchNativeRehearsalQuestion(relax,field.question+' '+w.tail),null,field.id)
  const readiness={...spec,fields:[{id:'resume_readiness',kind:'text',question:locale==='ru'?'Хотите продолжить?':'Would you like to continue?'}]}
  assert.equal(matchNativeRehearsalQuestion(readiness,readiness.fields[0].question+' '+w.tail),null)
 }
})

test('fresh attuned dialogue reports its missing first binding only after the completed reply',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),w=words(locale),d=driver(spec),initial=d.capture.snapshot(),initialPractice=d.capture.canPractice()
  d.coach(w.unknown)
  assert.equal(d.capture.nextCorrection(),null,'no interruption before the client can answer')
  d.client(w.answer)
  const cue=d.capture.nextCorrection(),accent=nativeBackgroundAccent(cue)
  assert.match(cue.realtimeInput.text,/One informational point remains unresolved/)
  assert.equal(accent.fieldId,spec.fields[0].id)
  assert.equal(accent.explicitReview,undefined,'host keeps this as background context, not a spoken control turn')
  assert.doesNotMatch(accent.text,new RegExp(w.answer.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&')))
  assert.deepEqual(d.capture.snapshot(),initial)
  assert.equal(d.capture.checkpointCursor(),null)
  assert.equal(d.capture.stageId(),null)
  assert.equal(d.capture.canPractice(),initialPractice,'advisory cannot grant or revoke practice permission')
  assert.equal(d.capture.nextCorrection(),null)
  d.coach(w.unknown);d.client(w.answer)
  assert.equal(d.capture.nextCorrection(),null,'one advisory cannot become a repair loop')
 }
})

test('opening permission, actual user input and ordinary informational speech precede the gap advisory',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),w=words(locale)
  const unopened=driver(spec,{opened:false});unopened.coach(w.unknown);unopened.client(w.answer)
  assert.equal(unopened.capture.nextCorrection(),null)
  for(const response of [w.stop,w.listen,w.noQuestions,w.question]){
   const d=driver(spec);d.coach(w.unknown);d.client(response)
   assert.equal(d.capture.nextCorrection(),null,response)
   if([w.stop,w.listen,w.noQuestions].includes(response)){
    d.coach(w.unknown);d.client(w.answer)
    assert.equal(d.capture.nextCorrection(),null,'boundary cannot be silently lifted')
   }
  }
  const unfinished=driver(spec);unfinished.coach(w.unknown)
  unfinished.capture.observe({inputTranscription:{text:w.answer,finished:false},turnComplete:true},at+10)
  assert.equal(unfinished.capture.nextCorrection(),null,'unfinished ASR is not a completed reply')
  const rejected=driver(spec);rejected.coach(w.unknown)
  rejected.capture.observe({inputRejected:true,turnComplete:true},at+10)
  assert.equal(rejected.capture.nextCorrection(),null)
 }
})

test('gap advisory cancels across interruption, empty completion, resets, new input and exact questions',()=>{
 for(const locale of ['ru','en'])for(const replied of [false,true]){
  const spec=specFor(locale),w=words(locale)
  for(const kind of ['interrupted','empty','reset','preserved','new-input','exact-question']){
   const d=driver(spec);d.coach(w.unknown);if(replied)d.client(w.answer)
   if(kind==='interrupted')d.capture.observe({interrupted:true,turnComplete:true},at+10)
   if(kind==='empty')d.capture.observe({turnComplete:true},at+10)
   if(kind==='reset')d.capture.resetBoundary()
   if(kind==='preserved')d.capture.resetBoundary({preserveQuestion:true})
   if(kind==='new-input')d.client(w.question)
   if(kind==='exact-question')d.coach(spec.fields[0].question)
   assert.equal(d.capture.nextCorrection(),null,locale+' '+kind+' '+replied)
  }
 }
})

test('the first-gap advisory does not change historical native editions',()=>{
 for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'max'}),w=words(locale),d=driver(spec,{opened:false})
  d.coach(w.unknown);d.client(w.answer)
  assert.equal(d.capture.nextCorrection(),null)
  assert.deepEqual(d.capture.snapshot().rows,[])
 }
})

test('neutral Clarity variants bind concise feelings, resources, next steps and exact balance ratings without guessing',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale)
  const cases=locale==='ru'?
   [['feelings','Какое чувство возникает в такой ситуации?','грустно','грустно'],['resources','Кто или что могло бы поддержать в этой ситуации?','друзья','друзья'],['next','Какое небольшое действие можно попробовать в этом примере?','Выслать смайлик','Выслать смайлик'],['outer_body_health','Какой условный балл от 0 до 10 подойдёт для оценки тела и здоровья в этом примере?','три','3']]:
   [['feelings','What feeling comes up in such a situation?','sad','sad'],['resources','Who or what might support someone in this situation?','friends','friends'],['next','What small step could be tried in this example?','Send a smiley','Send a smiley'],['outer_body_health','What sample score from 0 to 10 would fit body and health in this example?','three','3']]
  for(const [fieldId,question,answer,value] of cases){
   assert.equal(nativeDraftQuestionBinding(spec,question)?.field.id,fieldId)
   const source=raw(spec,[{coach:question},{client:answer}]),row=source.recheck.rows[0]
   assert.equal(row?.fieldId,fieldId);assert.equal(row?.value,value)
   assert.equal(source.recheck.attempts[0]?.fieldId,fieldId)
   assert.equal(nativeDraftQuestionBinding(spec,question+' '+question),null)
   assert.equal(nativeDraftQuestionBinding(spec,'“'+question+'”'),null)
   if(fieldId.startsWith('outer_')){
    assert.equal(nativeVerifiedEvidence(spec,row,source,nativeRehearsalReviewedRow),null,'ratings still need explicit review')
    assert.equal(nativeDraftQuestionBinding(spec,question+' '+words(locale).tail),null)
    assert.equal(raw(spec,[{coach:question},{client:locale==='ru'?'одиннадцать':'eleven'}]).recheck.rows.length,0)
   }else assert.equal(nativeVerifiedEvidence(spec,row,source,nativeRehearsalReviewedRow),2)
  }
 }
})
test('isolated fragments in broad Clarity questions remain reviewable but never automatically checked',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),field=spec.fields.find(f=>f.id==='situation')
  const answer=locale==='ru'?'обстоятельств':'circumstances'
  const source=raw(spec,[{coach:field.question},{client:answer}]),row=source.recheck.rows[0]
  assert.equal(row?.value,answer)
  assert.equal(nativeVerifiedEvidence(spec,row,source,nativeRehearsalReviewedRow),null)
  const entryCheck={action:'new',source:'automatic'}
  assert.deepEqual(selectNativeVerifiedPromotion(spec,{rows:[row]},{entryCheck,savedEntryCheck:entryCheck},source,nativeRehearsalReviewedRow),[])
 }
})

test('natural neutral paraphrases can suggest one field without authorizing a live checkpoint or automatic approval',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor(locale),field=spec.fields.find(f=>f.id==='feelings')
  const question=locale==='ru'?'Какие эмоции мог бы испытывать человек в этом примере?':'Which emotions could arise in this example?'
  const answer=locale==='ru'?'Печально':'Sad'
  assert.equal(nativeDraftQuestionBinding(spec,question),null)
  assert.equal(nativeDraftReviewQuestionBinding(spec,question)?.field.id,field.id)
  const source=raw(spec,[{coach:question},{client:answer}]),row=source.recheck.rows[0]
  assert.equal(row?.fieldId,field.id);assert.equal(row?.value,answer)
  assert.equal(source.recheck.attempts[0]?.binding,'review_suggestion')
  assert.equal(nativeVerifiedEvidence(spec,row,source,nativeRehearsalReviewedRow),null)
  const d=driver(spec);d.coach(question);d.client(answer)
  assert.equal(d.capture.snapshot().rows.some(row=>row.fieldId===field.id),false)
  const previous=locale==='ru'?'Спокойствие':'Calmness'
  const exact=raw(spec,[{coach:field.question},{client:previous},{coach:question},{client:answer}])
  assert.equal(exact.recheck.rows[0]?.value,previous)
  const rejected=raw(spec,[{coach:field.question},{client:previous},{coach:question},{client:answer,inputFinal:true},{inputRejected:true}])
  assert.equal(rejected.recheck.rows[0]?.value,previous)
  const ambiguous=locale==='ru'?'Какие эмоции и потребности возникают в этом примере?':'Which emotions and needs arise in this example?'
  for(const invalid of [ambiguous,question+' '+question,'“'+question+'”',locale==='ru'?'Какие эмоции не возникают в этом примере?':'Which emotions do not arise in this example?'])
   assert.equal(nativeDraftReviewQuestionBinding(spec,invalid),null)
 }
})
test('native session registry pins browser and server to the same template, not a foreign replay or release',()=>{
 const courses=[['anti-stress',ANTI_STRESS_NATIVE_TOPICS],['clarity',CLARITY_NATIVE_TOPICS],['acquaintance',ACQUAINTANCE_NATIVE_TOPICS]]
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
  const claritySignatures=new Set()
  for(const [program,topics] of courses)for(const courseSessionId of topics){
   const dialogueEdition=nativeAttunedClaritySupported(program,courseSessionId,personaId,locale,NATIVE_ATTUNED_CLARITY_EDITION)?NATIVE_ATTUNED_CLARITY_EDITION:null
   const spec=nativeRuntimeScenarioSpec(program,courseSessionId,locale,{relaxPreferences:courseSessionId==='anti_stress_mini',personaId,compactExpress:true,dialogueEdition})
   const release=nativeScenarioReleaseId(spec)
   const server=resolveNativeScenarioSelection({courseSessionId,locale,personaId,scenarioReleaseId:release,...(dialogueEdition?{dialogueEdition}:{})},program)
   assert.deepEqual(server,spec,program+' '+courseSessionId+' '+personaId+' '+locale)
   assert.equal(spec.program,program);assert.equal(spec.courseSessionId,courseSessionId)
   assert.ok(spec.fields.length);assert.equal(new Set(spec.fields.map(f=>f.id)).size,spec.fields.length)
   if(program==='clarity'){
    const signature=JSON.stringify(spec.fields.map(f=>[f.id,f.stage]))
    assert.ok(!claritySignatures.has(signature))
    claritySignatures.add(signature)
   }
   const shot=createNativeRehearsalCapture(id,spec).snapshot()
   assert.equal(nativeProtocolSnapshotMatches(spec,shot),true)
   for(const change of [{courseSessionId:'foreign'},{locale:locale==='ru'?'en':'ru'},{version:'foreign'},{releaseId:'foreign'}])
    assert.equal(nativeProtocolSnapshotMatches(spec,{...shot,...change}),false)
   const source=raw(spec,[{client:locale==='ru'?'Нейтральная реплика':'Neutral reply'}])
   assert.equal(nativeDraftPresentation(shot,{...source.recheck,scope:{...source.recheck.scope,sessionId:randomUUID()}}),shot)
   assert.throws(()=>resolveNativeScenarioSelection({courseSessionId,locale,personaId,scenarioReleaseId:'foreign'},program))
  }
 }
})
