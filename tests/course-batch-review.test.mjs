import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { authoredProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { pendingCourseBatchRows, courseBatchFacts, courseBatchCopy, clarityCourseBatchPending, courseBatchDecisionText } from '../lib/coaching/course-batch-review.mjs'
import { coachCourseGateTransition, coachCourseGateView, coachCourseGateRetry, coachCourseGateArchiveMatches, restartCoachCourseGate, coachCourseGateReviewAction } from '../lib/coaching/coach-course-gate-draft.mjs'
import { coachCourseProtocolRows, coachExpandedGateReadbackMatches, normalizeCoachCourseFieldReview, deriveClarityRelayReview, resolveSessionContract } from '../lib/coaching/coach-course-protocol-schema.mjs'
import { createCoachProtocolGate, coachProtocolGateNext } from '../lib/coaching/coach-protocol-validation-gate.mjs'
import { coachOpeningProgress, coachOpeningProtocolSnapshot } from '../lib/coaching/coach-opening-protocol.mjs'
import { normalizeMyCoachProtocol } from '../lib/personal-coaching/session-protocol.mjs'

const template = authoredProtocolTemplates().find(row => row.current && row.template.sessionId === 'life_direction').template
const topics = ['situation', 'wishes', 'direction']
const statements = ['I work long shifts', 'I hope to switch teams', 'I want to teach locally']
function source(locale, quotes = statements) {
  return topics.map((id, i) => template.fields.find(field => field.id === id).label[locale] + ': ' + quotes[i]).join('; ')
}
const openingByLocale={
 en:['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],
 ru:['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],
 es:['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí'],
}
function session(locale='en',{batch=true}={}) {
  const openingAnswers = openingByLocale[locale]
  const personaId = 'mira', time = '2026-11-20T18:12:00.000Z'
  const opening = coachOpeningProtocolSnapshot(coachOpeningProgress({turns: openingAnswers, locale, personaId}))
  let value = { courseSessionId: template.sessionId, revision: 1, protocol: { id: randomUUID(), personaId, locale,
    courseSessionId: template.sessionId, courseScenarioVersion: template.schemaVersion, opening, turnLayout: 'chronological',
    startedAt: time, completedAt: time, turns: openingAnswers.map(content => ({role: 'user', content})) } }
  let last
  const step = (action, extra = {}, options = {}) => {
    last = { action, id: value.protocol.id, revision: value.revision, requestId: randomUUID(), consent: true, ...extra }
    const change = coachCourseGateTransition(value, last, time, template, options)
    value = {...value, ...change, revision: value.revision + 1}
    return coachCourseGateView(value, template)
  }
  const start = step('course-gate-start')
  const prompt = batch?step('course-gate-answer', { promptId: start.prompt.id, content: source(locale) }):start
  return { step, prompt, get value() {return value}, get last() {return last} }
}

const reviewOnly={reviewOnly:true}
const gateInput=(value,action,extra={})=>({action,id:value.protocol.id,revision:value.revision,requestId:randomUUID(),consent:true,...extra})
test('repeated uncertain answers stop automatic voice clarification while keeping explicit answer and skip available',()=>{
 for(const [locale,uncertain,answer,yes,skip] of [
  ['ru','Не знаю','Я работаю в небольшой команде','Да','Пропустить'],
  ['en','I do not know','I work in a small team','Yes','Skip'],
  ['es','No sé','Trabajo en un equipo pequeño','Sí','Omitir'],
 ])for(const finish of ['answer','skip']){
  const owner=session(locale,{batch:false}),firstId=owner.prompt.prompt.fieldId
  let view=owner.prompt
  for(let attempt=0;attempt<3;attempt++){
   view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:uncertain})
   assert.equal(view.prompt.fieldId,firstId)
   assert.equal(view.prompt.repairAction,attempt===0?'clarify':'leave_open')
   assert.equal(view.acceptedCount,0)
   assert.equal(view.completed,false)
   assert.equal(view.paused,false)
   assert.ok(coachExpandedGateReadbackMatches(template.sessionId,locale,owner.value.protocol.turns,view,template))
  }
  view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:finish==='skip'?skip:answer})
  if(finish==='answer'){
   assert.equal(view.prompt.kind,'confirm')
   assert.equal(view.prompt.repairAction,undefined)
   view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:yes})
  }
  assert.equal(view.acceptedCount,1)
  assert.notEqual(view.prompt?.fieldId,firstId)
 }
})
test('server review-only batch/confirmation preserves old evidence without issuing a new substantive question',()=>{
 for(const locale of ['en','ru','es']){
  const owner=session(locale),before=structuredClone(owner.value.protocol.turns)
  const input=gateInput(owner.value,'course-gate-batch',{promptId:owner.prompt.prompt.id,decision:'confirm'})
  assert.equal(coachCourseGateReviewAction(owner.value,input),true)
  const result=owner.step('course-gate-batch',{promptId:input.promptId,decision:'confirm'},reviewOnly)
  assert.equal(result.acceptedCount,3)
  assert.equal(result.prompt,null)
  assert.equal(result.completed,false)
  assert.deepEqual(owner.value.protocol.turns.slice(0,before.length),before)
  assert.equal(owner.value.protocol.turns.length,before.length+1)
  assert.equal(owner.value.protocol.turns.at(-1).role,'user')
  assert.ok(coachProtocolGateNext(owner.value.courseGate.gate))
  assert.equal(owner.value.courseGate.paused,false)
  const continuation=gateInput(owner.value,'course-gate-continue',{coachId:'max',resumeConfirmed:true})
  assert.equal(coachCourseGateReviewAction(owner.value,continuation),false)
  assert.throws(()=>coachCourseGateTransition(owner.value,continuation,owner.value.protocol.completedAt,template,reviewOnly),/COACH_COURSE_GATE_INVALID/)
  const fresh=session(locale)
  const first=fresh.step('course-gate-batch',{promptId:fresh.prompt.prompt.id,decision:'individual'},reviewOnly)
  assert.equal(first.prompt.fieldId,topics[0])
  let view=first
  for(let i=0;i<3;i++){
   const answer=gateInput(fresh.value,'course-gate-answer',{promptId:view.prompt.id,content:statements[i]})
   assert.equal(coachCourseGateReviewAction(fresh.value,answer),true)
   view=fresh.step('course-gate-answer',{promptId:answer.promptId,content:answer.content},reviewOnly)
   assert.equal(view.prompt.kind,'confirm')
   const confirm=gateInput(fresh.value,'course-gate-answer',{promptId:view.prompt.id,content:{en:'Yes',ru:'Да',es:'Sí'}[locale]})
   assert.equal(coachCourseGateReviewAction(fresh.value,confirm),true)
   view=fresh.step('course-gate-answer',{promptId:confirm.promptId,content:confirm.content},reviewOnly)
  }
  assert.equal(view.prompt,null)
  assert.equal(view.completed,false)
  assert.equal(view.acceptedCount,3)
 }
})
test('review-only corrections apply only to an existing fact and cannot reopen skipped topics or continue into new work',()=>{
 const owner=session()
 let view=owner.step('course-gate-batch',{promptId:owner.prompt.prompt.id,decision:'confirm'},reviewOnly)
 const correction=gateInput(owner.value,'course-gate-correct',{fieldId:topics[0]})
 assert.equal(coachCourseGateReviewAction(owner.value,correction),true)
 view=owner.step('course-gate-correct',{fieldId:topics[0]},reviewOnly)
 assert.equal(view.prompt.fieldId,topics[0])
 const revised='I work regular hours now'
 assert.equal(coachCourseGateReviewAction(owner.value,gateInput(owner.value,'course-gate-answer',{promptId:view.prompt.id,content:revised})),true)
 view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:revised},reviewOnly)
 assert.equal(view.prompt.kind,'confirm')
 view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:'Yes'},reviewOnly)
 assert.equal(view.prompt,null)
 assert.equal(view.completed,false)
 const history=owner.value.courseGate.review.events.filter(event=>event.fieldId===topics[0]&&event.status==='confirmed')
 assert.deepEqual(history.map(event=>event.quote),[statements[0],revised])
 const fresh=session()
 view=fresh.step('course-gate-batch',{promptId:fresh.prompt.prompt.id,decision:'confirm'})
 const fieldId=view.prompt.fieldId,before=structuredClone(fresh.value)
 const input=gateInput(fresh.value,'course-gate-answer',{promptId:view.prompt.id,content:'I want to choose another direction now'})
 assert.equal(coachCourseGateReviewAction(fresh.value,input),false)
 assert.throws(()=>coachCourseGateTransition(fresh.value,input,fresh.value.protocol.completedAt,template,reviewOnly),/COACH_COURSE_GATE_INVALID/)
 assert.deepEqual(fresh.value,before)
 view=fresh.step('course-gate-answer',{promptId:view.prompt.id,content:'Skip'},reviewOnly)
 assert.equal(view.prompt,null)
 assert.equal(fresh.value.courseGate.gate.accepted[fieldId].status,'skipped_by_client')
 const reopen=gateInput(fresh.value,'course-gate-correct',{fieldId})
 assert.equal(coachCourseGateReviewAction(fresh.value,reopen),false)
 assert.throws(()=>coachCourseGateTransition(fresh.value,reopen,fresh.value.protocol.completedAt,template,reviewOnly),/COACH_COURSE_GATE_INVALID/)
})
test('a final allowed confirmation leaves authored practice and observation unfinished after the server budget ends',()=>{
 const t=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='goal_resources').template
 const locale='en',personaId='mira',time='2026-11-20T18:12:00.000Z',openingAnswers=openingByLocale.en
 let value={courseSessionId:t.sessionId,revision:1,protocol:{id:randomUUID(),personaId,locale,courseSessionId:t.sessionId,
  opening:coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingAnswers,locale,personaId})),
  turnLayout:'chronological',startedAt:time,completedAt:time,turns:openingAnswers.map(content=>({role:'user',content}))}}
 const step=(action,extra={},options={})=>{
  const input=gateInput(value,action,extra)
  value={...value,...coachCourseGateTransition(value,input,time,t,options),revision:value.revision+1}
  return coachCourseGateView(value,t)
 }
 let view=step('course-gate-start')
 for(const [i,content] of ['My strength is organising projects calmly','I have time and support from a colleague','I can spend two hours each week','I choose to speak with my colleague tomorrow'].entries()){
  view=step('course-gate-answer',{promptId:view.prompt.id,content})
  assert.equal(view.prompt.kind,'confirm')
  view=step('course-gate-answer',{promptId:view.prompt.id,content:'Yes'},i===3?reviewOnly:{})
 }
 assert.equal(view.prompt,null)
 assert.equal(view.completed,false)
 assert.equal(coachProtocolGateNext(value.courseGate.gate).fieldId,'practices')
 for(const fieldId of ['practices','resource_observation']){
  assert.equal(Object.hasOwn(value.courseGate.gate.accepted,fieldId),false)
  assert.equal(value.courseGate.review.events.some(event=>event.fieldId===fieldId),false)
 }
 assert.equal(value.protocol.turns.at(-1).role,'user')
})
test('review-only guards use the exact pending source, retain stop, and reject browser-proposed review authority',()=>{
 const owner=session()
 let view=owner.step('course-gate-batch',{promptId:owner.prompt.prompt.id,decision:'individual'})
 view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:statements[0]})
 const confirm=gateInput(owner.value,'course-gate-answer',{promptId:view.prompt.id,content:'Yes'})
 assert.equal(coachCourseGateReviewAction(owner.value,confirm),true)
 const altered=structuredClone(owner.value)
 altered.courseGate.gate.pending.candidate.quote='An unrecorded statement'
 assert.equal(coachCourseGateReviewAction(altered,confirm),false)
 assert.equal(coachCourseGateReviewAction(owner.value,{...confirm,promptId:'previous-prompt'}),false)
 assert.equal(coachCourseGateReviewAction(owner.value,{...confirm,reviewOnly:true}),false)
 assert.throws(()=>coachCourseGateTransition(owner.value,{...confirm,reviewOnly:true},owner.value.protocol.completedAt,template),/COACH_COURSE_GATE_INVALID/)
 view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:'No'},reviewOnly)
 assert.equal(view.prompt.fieldId,topics[0])
 assert.equal(view.prompt.kind,'answer')
 const repair=gateInput(owner.value,'course-gate-answer',{promptId:view.prompt.id,content:'I work shorter shifts now'})
 assert.equal(coachCourseGateReviewAction(owner.value,repair),true)
 view=owner.step('course-gate-answer',{promptId:view.prompt.id,content:repair.content},reviewOnly)
 assert.equal(view.prompt.kind,'confirm')
 for(const content of ['Stop','I want to hurt myself']){
  const stopped=session()
  const active=stopped.step('course-gate-batch',{promptId:stopped.prompt.prompt.id,decision:'confirm'})
  const input=gateInput(stopped.value,'course-gate-answer',{promptId:active.prompt.id,content})
  assert.equal(coachCourseGateReviewAction(stopped.value,input),true)
  const result=stopped.step('course-gate-answer',{promptId:active.prompt.id,content},reviewOnly)
  assert.equal(result.paused,true)
  assert.equal(result.prompt,null)
  assert.equal(result.completed,false)
  assert.equal(result.acceptedCount,3)
 }
})

const restartDecision=()=>({mode:'restart',coachId:'max',chosenAt:'2026-11-20T18:19:00.000Z',
 request:'c'.repeat(64),consentRevision:2,sessionId:randomUUID()})
function beginRestartedGate(value,decision,template){
 const locale=value.protocol.locale,freshOpening=openingByLocale[locale]
 const next={...value,protocol:{...value.protocol,
  opening:coachOpeningProtocolSnapshot(coachOpeningProgress({turns:freshOpening,locale,personaId:decision.coachId})),
  turns:[...value.protocol.turns,...freshOpening.map(content=>({role:'user',content}))]}}
 const input={action:'course-gate-start',id:next.protocol.id,revision:next.revision,consent:true,requestId:randomUUID()}
 return {...next,...coachCourseGateTransition(next,input,decision.chosenAt,template)}
}

test('verified thematic Restart keeps exact history, pin and clock while a fresh opening starts an empty queue',()=>{
 for(const locale of ['en','ru','es']){
 const owner=session(locale),previousPrompt=owner.prompt.prompt
 owner.step('course-gate-batch',{promptId:previousPrompt.id,decision:'confirm'})
 const old=structuredClone(owner.value),decision=restartDecision()
 old.protocol.templateVersion=template.templateVersion
 old.protocol.durationSeconds=420
 old.sessionClock={version:'synthetic-preservation-marker',elapsedMs:420000,revision:7}
 old.draftCourseReview=old.courseGate.review
 const before=structuredClone(old)
 const restarted=restartCoachCourseGate(old,decision,template)
 assert.deepEqual(old,before)
 assert.equal(restarted.protocol.id,old.protocol.id)
 assert.equal(restarted.protocol.templateVersion,old.protocol.templateVersion)
 assert.equal(restarted.protocol.courseScenarioVersion,old.protocol.courseScenarioVersion)
 assert.deepEqual(restarted.sessionClock,old.sessionClock)
 assert.equal(restarted.protocol.durationSeconds,420)
 assert.deepEqual(restarted.protocol.turns,old.protocol.turns)
 assert.deepEqual(restarted.traversalHistory[0].courseGate,old.courseGate)
 assert.deepEqual(restarted.traversalHistory[0].review,old.courseGate.review)
 assert.equal(restarted.traversalHistory[0].startTurnIndex,0)
 assert.equal(restarted.traversalHistory[0].endTurnIndex,old.protocol.turns.length)
 assert.equal(restarted.traversal.startTurnIndex,old.protocol.turns.length)
 assert.equal(restarted.courseGate,undefined)
 assert.equal(restarted.protocol.opening,undefined)
 assert.equal(restarted.draftCourseReview,undefined)
 assert.deepEqual(restartCoachCourseGate(restarted,decision,template),restarted)
 assert.throws(()=>restartCoachCourseGate(restarted,{...decision,coachId:'mira'},template))
 const start={action:'course-gate-start',id:old.protocol.id,revision:old.revision,consent:true,requestId:randomUUID()}
 assert.throws(()=>coachCourseGateTransition(restarted,start,decision.chosenAt,template))
 assert.throws(()=>coachCourseGateTransition({...restarted,protocol:{...restarted.protocol,opening:old.protocol.opening}},start,decision.chosenAt,template))
 const fresh=beginRestartedGate(restarted,decision,template)
 assert.deepEqual(fresh.courseGate.gate.accepted,{})
 assert.deepEqual(fresh.courseGate.review.events,[])
 assert.equal(fresh.courseGate.prompt.fieldId,template.fields[0].id)
 assert.ok(fresh.courseGate.prompt.turnIndex>=restarted.traversal.startTurnIndex)
 const rows=coachCourseProtocolRows(fresh.courseSessionId,fresh.protocol.turns,fresh.courseGate.review,locale,{scenarioVersion:template.schemaVersion,template})
 assert.equal(rows.filter(row=>row.status==='confirmed').length,0)
 const historic=coachCourseProtocolRows(old.courseSessionId,old.protocol.turns,restarted.traversalHistory[0].review,locale,{scenarioVersion:template.schemaVersion,template})
 assert.deepEqual(historic.filter(row=>row.status==='confirmed').map(row=>row.quote),statements)
 }
})

test('Restart preserves a historical unversioned gate instead of selecting the current expanded schema',()=>{
 const old=structuredClone(session().value),decision=restartDecision()
 delete old.protocol.courseScenarioVersion
 const contract=resolveSessionContract({entryKind:'course',courseSessionId:old.courseSessionId,scenarioVersion:null,resume:true,locale:'en'})
 old.courseGate={gate:createCoachProtocolGate({sessionId:old.protocol.id,courseSessionId:old.courseSessionId,
  fields:contract.schema.checkpoints.map(field=>({id:field.id,kind:'text'}))}),recallSchemaVersion:contract.schema.version,
  review:null,prompt:null,paused:false}
 const restarted=restartCoachCourseGate(old,decision)
 assert.equal(restarted.traversal.courseScenarioVersion,null)
 const fresh=beginRestartedGate(restarted,decision)
 assert.equal(fresh.courseGate.scenarioVersion,undefined)
 assert.equal(fresh.courseGate.recallSchemaVersion,contract.schema.version)
 assert.deepEqual(fresh.courseGate.gate.fields,old.courseGate.gate.fields)
})

test('Restart has no public gate action and rejects unverified choices, incompatible pins and specialized owners',()=>{
 const old=session().value,decision=restartDecision()
 for(const change of [{mode:'continue'},{request:''},{coachId:'unknown'},{sessionId:''},{consentRevision:-1}])
  assert.throws(()=>restartCoachCourseGate(old,{...decision,...change},template))
 for(const change of [{profileDirectorV3:{}},{privateProfileV3Requested:true},
  {courseGate:{...old.courseGate,paused:true}},
  {courseSessionId:'clarity_day_1',protocol:{...old.protocol,courseSessionId:'clarity_day_1'}},
  {protocol:{...old.protocol,templateVersion:'other-edition'}},
  {protocol:{...old.protocol,meaningAxesCheckin:{}}}])
  assert.throws(()=>restartCoachCourseGate({...old,...change},decision,template))
 assert.throws(()=>coachCourseGateTransition(old,{action:'course-gate-restart',id:old.protocol.id,revision:old.revision,consent:true,requestId:randomUUID()},decision.chosenAt,template))
})

test('each paid Business lesson can prepare the same-run transition without creating another entitlement',()=>{
 for(const {template:edition} of authoredProtocolTemplates().filter(x=>x.current&&/^business_daybook_/.test(x.template.sessionId))){
  const old=structuredClone(session().value),decision=restartDecision(),runId=randomUUID()
  old.courseSessionId=edition.sessionId
  old.courseRunId=runId
  old.protocol={...old.protocol,courseSessionId:edition.sessionId,courseScenarioVersion:edition.schemaVersion,templateVersion:edition.templateVersion}
  delete old.courseGate
  const input={action:'course-gate-start',id:old.protocol.id,revision:old.revision,consent:true,requestId:randomUUID()}
  const started={...old,...coachCourseGateTransition(old,input,decision.chosenAt,edition)}
  const restarted=restartCoachCourseGate(started,decision,edition)
  const fresh=beginRestartedGate(restarted,decision,edition)
  assert.equal(fresh.protocol.id,old.protocol.id)
  assert.equal(fresh.courseRunId,runId)
  assert.equal(fresh.protocol.templateVersion,edition.templateVersion)
  assert.deepEqual(fresh.courseGate.gate.accepted,{})
  assert.equal(fresh.courseGate.prompt.fieldId,edition.fields[0].id)
 }
})

test('three exact facts from one turn enter the same locked draft revision only after an explicit owner decision', () => {
  const owner = session()
  const { prompt } = owner.prompt
  assert.equal(prompt.kind, 'batch')
  assert.equal(owner.prompt.acceptedCount, 0)
  assert.equal(owner.prompt.review.events.length, 0)
  assert.deepEqual(prompt.fields.map(f => f.quote), statements)
  const before = owner.value.revision
  const ack = owner.step('course-gate-batch', { promptId: prompt.id, decision: 'confirm' })
  const value = owner.value
  assert.equal(ack.acceptedCount, 3)
  assert.equal(value.revision, before + 1)
  assert.deepEqual(Object.values(value.courseGate.gate.accepted).map(f => f.durableRevision), [value.revision, value.revision, value.revision])
  assert.equal(new Set(ack.review.events.map(f => f.turnIndex)).size, 1)
  assert.equal(new Set(ack.review.events.map(f => f.binding.confirmationTurnIndex)).size, 1)
  assert.equal(value.protocol.turns[prompt.sourceTurnIndex].content, source('en'))
  assert.equal(value.protocol.turns[prompt.turnIndex + 1].content, courseBatchCopy('en').accept)
  assert.ok(coachCourseGateRetry(value, owner.last))
  assert.equal(coachCourseGateRetry(value, { ...owner.last, decision: 'individual' }), false)
  assert.throws(() => coachCourseGateTransition(value, owner.last, value.protocol.completedAt, template))
  const rows = coachCourseProtocolRows(value.courseSessionId, value.protocol.turns, ack.review, 'en', {scenarioVersion: template.schemaVersion, template})
  assert.deepEqual(rows.filter(row => row.status === 'confirmed').map(row => row.quote), statements)
  assert.equal(coachExpandedGateReadbackMatches(value.courseSessionId, 'en', value.protocol.turns, ack, template), true)
  const record = normalizeMyCoachProtocol({...value.protocol, courseFieldReview: ack.review}, template)
  assert.equal(coachCourseGateArchiveMatches(value, record), true)
  const forged = structuredClone(ack.review)
  forged.events[1].quote = 'Something else'
  assert.throws(() => normalizeCoachCourseFieldReview(forged, value.courseSessionId, value.protocol.turns, template))
  assert.throws(() => normalizeCoachCourseFieldReview(ack.review, value.courseSessionId, value.protocol.turns.map((row, i) =>
    i === prompt.turnIndex + 1 ? { ...row, content: 'no' } : row), template))
  assert.throws(() => normalizeCoachCourseFieldReview(ack.review, value.courseSessionId, value.protocol.turns))
  const reopened = owner.step('course-gate-correct', { fieldId: 'wishes' })
  assert.equal(reopened.acceptedCount, 2)
  assert.equal(reopened.review.events.at(-1).status, 'not_explored')
})
test('choosing individual review leaves all topics unconfirmed and keeps the previous one-field path', () => {
  const owner = session()
  const next = owner.step('course-gate-batch', { promptId: owner.prompt.prompt.id, decision: 'individual' })
  assert.equal(next.acceptedCount, 0)
  assert.equal(next.prompt.kind, 'answer')
  assert.equal(next.volunteeredAnswer.quote, statements[0])
  const single = owner.step('course-gate-answer', { promptId: next.prompt.id, content: next.volunteeredAnswer.quote })
  assert.equal(single.prompt.kind, 'confirm')
})
test('literal bilingual/trilingual labels work and ambiguous facts, incentives and permission/rating fields are excluded', () => {
  for (const locale of ['ru','en','es']) {
    assert.deepEqual(courseBatchFacts(template, locale, source(locale)).map(row => row.fieldId), topics)
    assert.deepEqual(courseBatchFacts(undefined, locale, source(locale)), [])
  }
  const unavailable = {...template, fields: template.fields.map(f => f.id === 'situation' ? {...f,kind:'rating'} :
    f.id==='direction' ? {...f,requiresConsent:'method_consent'} : f)}
  assert.deepEqual(courseBatchFacts(unavailable, 'en', source('en')), [])
  assert.deepEqual(courseBatchFacts(template, 'en', 'I am not sure'), [])
  assert.deepEqual(courseBatchFacts(template, 'en', source('en', ['value', 'value', 'value'])), [])
})

test('mixed owner confirmation, correction and skip resolve all three pending rail facts in one revision', () => {
  const owner=session(), prompt=owner.prompt.prompt
  const args={scenarioVersion:template.schemaVersion,template}
  const initial=coachCourseProtocolRows(template.sessionId,owner.value.protocol.turns,owner.prompt.review,'en',args)
  const rail=pendingCourseBatchRows(initial,prompt)
  assert.deepEqual(rail.filter(row=>row.status==='needs_confirmation').map(f=>f.quote),statements)
  const sourceIndex=prompt.sourceTurnIndex,corrected='I would like a different schedule'
  const choices=[{fieldId:'situation',decision:'confirm'},{fieldId:'wishes',decision:'correct',value:corrected},
    {fieldId:'direction',decision:'skip'}]
  for(const bad of [choices.slice(1),[choices[0],choices[0],choices[2]],[choices[0],{...choices[1],fieldId:'foreign'},choices[2]],
    [{...choices[0],quote:'another original'},choices[1],choices[2]]]){
    assert.throws(()=>owner.step('course-gate-batch',{promptId:prompt.id,decision:'review',choices:bad}))
  }
  const before=owner.value.revision
  const ack=owner.step('course-gate-batch',{promptId:prompt.id,decision:'review',choices})
  assert.equal(owner.value.revision,before+1)
  const protocol=owner.value.protocol
  const rows=coachCourseProtocolRows(template.sessionId,protocol.turns,ack.review,'en',args)
  const [first,second,third]=topics.map(id=>rows.find(row=>row.id===id))
  assert.deepEqual([first.status,second.status,third.status],['confirmed','confirmed','skipped_by_client'])
  assert.deepEqual([first.quote,second.quote,third.quote],[statements[0],corrected,''])
  assert.deepEqual([first.reviewDecision,second.reviewDecision,third.reviewDecision],['confirm','correct','skip'])
  assert.deepEqual([first.sourceTurnIndex,second.sourceTurnIndex,third.sourceTurnIndex],[sourceIndex,sourceIndex,sourceIndex])
  assert.equal(second.turnIndex,prompt.turnIndex+1)
  assert.equal(owner.value.courseGate.gate.accepted.wishes.sourceQuote,statements[1])
  assert.equal(owner.value.courseGate.gate.accepted.wishes.value,corrected)
  assert.ok(coachExpandedGateReadbackMatches(template.sessionId,'en',protocol.turns,ack,template))
  assert.ok(coachCourseGateArchiveMatches(owner.value,normalizeMyCoachProtocol({...protocol,courseFieldReview:ack.review},template)))
  assert.ok(coachCourseGateRetry(owner.value,owner.last))
  const forged=structuredClone(ack.review)
  forged.events[1].binding.decisions[1].value='A fabricated correction'
  assert.throws(()=>normalizeCoachCourseFieldReview(forged,template.sessionId,protocol.turns,template))
})

test('pinned Clarity closes a same-visit mixed review in EN/RU/ES across all three days and released editions',()=>{
 const ids={
  clarity_day_1:['situation','feelings','impact'],clarity_day_2:['episode','feelings','needs'],clarity_day_3:['options','next','timing'],
 }
 const copy={
  en:['I see changes in my schedule','I feel calmer with time','I need time to prepare','I feel ready to talk'],
  ru:['Я замечаю перемены в расписании','Мне спокойнее с запасом времени','Мне нужно время для подготовки','Я готова поговорить'],
  es:['Noto cambios en mi horario','Siento calma con más tiempo','Necesito tiempo para prepararme','Me siento lista para hablar'],
 }
 let cases=0
 for(const {template:t} of authoredProtocolTemplates().filter(item=>ids[item.template.sessionId])){
  for(const [locale,quotes] of Object.entries(copy)){
   const scenarioIds=t.sessionId==='clarity_day_1'&&['clarity-20261204-goal','clarity-20261205-measured-goal'].includes(t.releaseId)?['needs','why','goal']:ids[t.sessionId]
   const fields=scenarioIds.map(id=>t.fields.find(f=>f.id===id))
   assert.ok(fields.every(Boolean),t.sessionId+'/'+t.releaseId)
   const turn=(role,content)=>({role,content,coachId:'mira',visitId:'visit-1',...(role==='assistant'?{authorPersonaId:'mira'}:{})})
   const turns=[turn('assistant',fields[0].question[locale]),turn('user',fields.map((f,i)=>f.label[locale]+': '+quotes[i]).join('; '))]
   const review=()=>deriveClarityRelayReview(t.sessionId,turns,-1,t.releaseId,t)
   const pending=clarityCourseBatchPending(t,turns,locale,review())
   assert.equal(pending?.fields.length,3,t.sessionId+'/'+t.releaseId+'/'+locale)
   assert.equal(review().events.length,0)
   const decisions=fields.map((f,i)=>({fieldId:f.id,decision:['confirm','correct','skip'][i],...(i===1?{value:quotes[3]}:{})}))
   turns.push(turn('assistant',pending.text),turn('user',courseBatchDecisionText(pending.fields,decisions,locale)))
   const accepted=review()
   assert.deepEqual(accepted.events.map(e=>[e.fieldId,e.status,e.quote]),[
    [fields[0].id,'confirmed',quotes[0]],[fields[1].id,'confirmed',quotes[3]],[fields[2].id,'skipped_by_client','']])
   const rows=coachCourseProtocolRows(t.sessionId,turns,accepted,locale,{scenarioVersion:t.schemaVersion,dialogueRelease:t.releaseId,template:t})
   assert.deepEqual(fields.map(f=>rows.find(row=>row.id===f.id).reviewDecision),['confirm','correct','skip'])
   for(const bad of [{...turns[3],visitId:'different'},{...turns[3],interim:true},{...turns[3],content:'yes'}]){
    const rejected=[...turns.slice(0,3),bad]
    assert.equal(deriveClarityRelayReview(t.sessionId,rejected,-1,t.releaseId,t).events.length,0)
    assert.throws(()=>normalizeCoachCourseFieldReview(accepted,t.sessionId,rejected,t))
   }
   const consent=t.fields.find(f=>f.id.includes('consent'))
   assert.equal(clarityCourseBatchPending(t,[turn('assistant',consent.question[locale]),turns[1]],locale),null)
   ++cases
  }
 }
 assert.equal(cases,54)
})
