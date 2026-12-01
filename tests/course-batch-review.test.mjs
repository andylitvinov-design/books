import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { authoredProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { pendingCourseBatchRows, courseBatchFacts, courseBatchCopy, clarityCourseBatchPending, courseBatchDecisionText } from '../lib/coaching/course-batch-review.mjs'
import { coachCourseGateTransition, coachCourseGateView, coachCourseGateRetry, coachCourseGateArchiveMatches } from '../lib/coaching/coach-course-gate-draft.mjs'
import { coachCourseProtocolRows, coachExpandedGateReadbackMatches, normalizeCoachCourseFieldReview, deriveClarityRelayReview } from '../lib/coaching/coach-course-protocol-schema.mjs'
import { coachOpeningProgress, coachOpeningProtocolSnapshot } from '../lib/coaching/coach-opening-protocol.mjs'
import { normalizeMyCoachProtocol } from '../lib/personal-coaching/session-protocol.mjs'

const template = authoredProtocolTemplates().find(row => row.current && row.template.sessionId === 'life_direction').template
const topics = ['situation', 'wishes', 'direction']
const statements = ['I work long shifts', 'I hope to switch teams', 'I want to teach locally']
function source(locale, quotes = statements) {
  return topics.map((id, i) => template.fields.find(field => field.id === id).label[locale] + ': ' + quotes[i]).join('; ')
}
function session() {
  const openingAnswers = ['Yes', 'My name is Anna', 'New topic', 'I want to work on a goal', 'Calm', 'Yes']
  const locale = 'en', personaId = 'mira', time = '2026-11-20T18:12:00.000Z'
  const opening = coachOpeningProtocolSnapshot(coachOpeningProgress({turns: openingAnswers, locale, personaId}))
  let value = { courseSessionId: template.sessionId, revision: 1, protocol: { id: randomUUID(), personaId, locale,
    courseSessionId: template.sessionId, courseScenarioVersion: template.schemaVersion, opening, turnLayout: 'chronological',
    startedAt: time, completedAt: time, turns: openingAnswers.map(content => ({role: 'user', content})) } }
  let last
  const step = (action, extra = {}) => {
    last = { action, id: value.protocol.id, revision: value.revision, requestId: randomUUID(), consent: true, ...extra }
    const change = coachCourseGateTransition(value, last, time, template)
    value = {...value, ...change, revision: value.revision + 1}
    return coachCourseGateView(value, template)
  }
  const start = step('course-gate-start')
  const prompt = step('course-gate-answer', { promptId: start.prompt.id, content: source(locale) })
  return { step, prompt, get value() {return value}, get last() {return last} }
}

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
   const fields=ids[t.sessionId].map(id=>t.fields.find(f=>f.id===id))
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
 assert.equal(cases,36)
})
