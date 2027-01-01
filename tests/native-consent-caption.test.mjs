import {DEEP_REST_RELEASE} from '../lib/coaching/express-deep-rest.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeConsentCaptionSpec} from '../lib/coaching/native-consent-caption.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {recheckNativeDraftHistory} from '../lib/coaching/native-draft-journal.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

const sessionId='11111111-1111-4111-8111-111111111111',entryId='22222222-2222-4222-8222-222222222222'
const replies={
 ru:['Окей.','Ну, окей.','Ок.','Ну, ок.','Хорошо.','Ну, хорошо.','Да, окей.','Да, хорошо.','Давайте начнем.','Давайте начнём.','Ну, давайте.','Ну, давай здесь.'],
 en:['Okay.','OK.','Well, okay.','Well, OK.','All right.','Alright.','Okay, lets start.','Okay, let\'s start.','Okay, let’s start.'],
}
const nativeMiniCoachIds=PUBLIC_COACH_PERSONA_IDS.filter(id=>['ru','en'].every(locale=>nativeMiniScenarioSupported(id,locale)))
const scopes=[]
for(const coachId of nativeMiniCoachIds)for(const locale of ['ru','en']){
 for(const releaseId of coachId==='caesar'?[undefined]:[ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  scopes.push(nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId:coachId,relaxPreferences:true,compactExpress:true,
   ...(releaseId?{scenarioReleaseId:releaseId}:{})}))
 }
}
test('public coach admission alone never creates a compact Mini practice',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  if(nativeMiniScenarioSupported(personaId,locale))continue
  for(const scenarioReleaseId of [undefined,ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE])
   assert.throws(()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true,...(scenarioReleaseId?{scenarioReleaseId}:{})}),/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
 }
 for(const locale of ['ru','en']){
  assert.equal(nativeMiniScenarioSupported('caesar',locale),true)
  assert.equal(nativeMiniScenarioSupported('not-a-coach',locale),false)
  assert.equal(nativeMiniScenarioSupported('mira',locale,'unknown-release'),false)
 }
})
const label=spec=>[spec.coachId,spec.locale,spec.releaseId??spec.version].join(' / ')
const field=(spec,id)=>spec.fields.find(row=>row.id===id)
const readiness=spec=>field(spec,'start_permission')
function conversation(spec){
 const capture=createNativeRehearsalCapture(sessionId,spec)
 let at=0
 return {capture,ask(question){return capture.observe({outputTranscription:{text:question},turnComplete:true},++at)},
  reply(text){return capture.observe({inputTranscription:{text,finished:true},turnComplete:true},++at)}}
}
function raw(spec,events){
 const nativeDraft=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.coachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex:0,
  events:events.map((event,index)=>({sequence:index+1,atMs:1000+index,...event}))})
 return {id:entryId,revision:1,kind:'note',goalId:null,locale:spec.locale,timezone:'UTC',localDay:'2026-12-09',
  tags:['native-draft-v1',sessionId],nativeDraft,text:renderNativeDraft(nativeDraft)}
}
const approvedOpening=(capture,spec)=>capture.snapshot().rows.find(row=>row.fieldId==='start_permission')?.value===readiness(spec).options[0].value

for(const spec of scopes)test('bound opening aliases remain candidates in live capture and raw recheck: '+label(spec),()=>{
 const original=structuredClone(spec),opening=readiness(spec)
 for(const answer of replies[spec.locale]){
  const {capture,ask,reply}=conversation(spec)
  ask(opening.question);reply(answer)
  assert.equal(approvedOpening(capture,spec),true,answer)
  assert.equal(capture.snapshot().rows[0].status,'candidate')
  assert.equal(capture.canPractice(),false,'opening readiness cannot grant separate practice permission')
  assert.equal(capture.snapshot().rows.some(row=>row.fieldId==='practice_permission'),false)
  const entry=raw(spec,[{coach:opening.question},{client:answer,inputFinal:true}])
  const checked=recheckNativeDraftHistory(sessionId,spec,[entry])
  assert.deepEqual(checked.rows,capture.snapshot().rows,answer)
  assert.equal(entry.nativeDraft.events[1].client,answer,'raw words are retained literally')
  assert.ok(entry.text.includes(answer))
  assert.equal(Object.hasOwn(checked,'resumeCursor'),false)
  assert.equal(Object.hasOwn(checked,'entryCheck'),false)
 }
 assert.deepEqual(spec,original,'runtime aliases cannot mutate the authored specification')
})

test('new aliases do not alter practice consent, refusal choices, other fields or noncompact scopes',()=>{
 for(const spec of scopes){
  const projected=nativeConsentCaptionSpec(spec),control=nativeConsentCaptionSpec({...spec,compactExpress:false})
  assert.deepEqual(projected.fields.filter(row=>row.id!=='start_permission'),control.fields.filter(row=>row.id!=='start_permission'),label(spec))
  assert.deepEqual(readiness(projected).options.slice(1),readiness(control).options.slice(1))
  assert.equal(readiness(projected).requireExplicitChoice,true)
  for(const property of ['question','label','stage','kind'])assert.equal(readiness(projected)[property],readiness(spec)[property])
  assert.deepEqual(projected.fields.map(row=>row.options?.map(option=>option.value)),spec.fields.map(row=>row.options?.map(option=>option.value)))
  const generic=nativeConsentCaptionSpec({...spec,mode:'other'})
  assert.deepEqual(readiness(generic).options,readiness(control).options)
 }
 for(const locale of ['ru','en'])assert.throws(()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,
  {personaId:'caesar',relaxPreferences:true,compactExpress:true,scenarioReleaseId:PREVIOUS_EXPRESS_SCENARIO_RELEASE}),/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
})

test('opening aliases keep exact question, microphone, finalization and rejection boundaries',()=>{
 for(const spec of scopes){
  const answer=spec.locale==='ru'?'Ну, окей.':'Well, okay.',opening=readiness(spec)
  for(const boundary of ['unasked','unfinished-question','interrupted-question','unvoiced','unfinished-input','rejected-input']){
   const capture=createNativeRehearsalCapture(sessionId,spec)
   if(boundary!=='unasked')capture.observe({outputTranscription:{text:opening.question},
    ...(boundary==='unfinished-question'?{}:{turnComplete:true}),...(boundary==='interrupted-question'?{interrupted:true}:{})},1)
   const input={inputTranscription:{text:answer,finished:boundary!=='unfinished-input'},turnComplete:true,
    ...(boundary==='rejected-input'?{inputRejected:true}:{})}
   capture.observe(boundary==='unvoiced'?new NativeCoachInputGate().observedContent(input):input,2)
   assert.equal(approvedOpening(capture,spec),false,label(spec)+' / '+boundary)
   assert.equal(capture.canPractice(),false)
  }
  for(const events of [
   [{client:answer}],
   [{coach:opening.question,coachInterrupted:true},{client:answer}],
   [{coach:opening.question},{client:answer,inputFinal:true},{inputRejected:true}],
  ])assert.deepEqual(recheckNativeDraftHistory(sessionId,spec,[raw(spec,events)]).rows,[],label(spec))
 }
})

test('questions, quotes, negatives and reported opening aliases never manufacture agreement',()=>{
 for(const spec of scopes){
  const invalid=spec.locale==='ru'?['Ну, окей?','«Ну, окей.»','Нет, ну окей.','Не окей.','Наверное, окей.','Он сказал: ну окей.','Ну, давай здесь?','«Ну, давай здесь.»','Нет, ну давай здесь.','Наверное, давай здесь.']:
   ['Well, okay?','"Well, okay."','No, okay.','Not okay.','Maybe okay.','They said okay.']
  for(const answer of invalid){
   const {capture,ask,reply}=conversation(spec)
   ask(readiness(spec).question);reply(answer)
   assert.equal(approvedOpening(capture,spec),false,label(spec)+' / '+answer)
   assert.equal(capture.canPractice(),false)
   assert.equal(recheckNativeDraftHistory(sessionId,spec,[raw(spec,[{coach:readiness(spec).question},{client:answer}])]).rows
    .some(row=>row.fieldId==='start_permission'&&row.value===readiness(spec).options[0].value),false,answer)
  }
 }
})

test('an accepted opening alias still requires a new explicit answer to the separate practice invitation',()=>{
 for(const spec of scopes){
  const {capture,ask,reply}=conversation(spec),answer=spec.locale==='ru'?'Ну, окей.':'Well, okay.'
  ask(readiness(spec).question);reply(answer)
  let steps=0
  while(capture.checkpointCursor()!=='practice_permission'&&steps++<spec.fields.length){
   const next=field(spec,capture.checkpointCursor())
   assert.ok(next,label(spec));ask(next.question);reply(next.options[0].value)
  }
  assert.equal(capture.checkpointCursor(),'practice_permission',label(spec))
  const invitation=field(spec,'practice_permission')
  ask(invitation.question);reply(answer)
  assert.equal(capture.canPractice(),false,label(spec))
  assert.equal(capture.snapshot().rows.some(row=>row.fieldId==='practice_permission'),false)
  ask(invitation.question);reply(invitation.options[0].value)
  assert.equal(capture.canPractice(),true,'the separate explicit permission still works: '+label(spec))
 }
})

test('Merlin exact authored opening accepts the owner phrase without repeating the introduction',()=>{
 for(const releaseId of [ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=scopes.find(value=>value.coachId==='merlin'&&value.locale==='ru'&&value.releaseId===releaseId)
  const {capture,ask,reply}=conversation(spec),opening=readiness(spec)
  assert.ok(opening.question.endsWith(releaseId===ACTIVE_EXPRESS_SCENARIO_RELEASE?'Готовы начать?':'Вам близко это приглашение?'))
  ask(opening.question);reply('Ну, окей.')
  assert.equal(capture.checkpointCursor(),releaseId===PREVIOUS_EXPRESS_SCENARIO_RELEASE?'coach_reflection':'opening_preference')
  assert.equal(capture.nextCorrection(),null)
  assert.equal(capture.canPractice(),false)
  const continuation=capture.verifiedContinuation('start_permission')?.realtimeInput?.text
  assert.equal(typeof continuation,'string')
  assert.equal(continuation.includes(opening.question),false)
 }
})
