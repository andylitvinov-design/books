import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeRehearsalCapture,nativeProtocolReviewRequest,nativeRehearsalProtocolSpec,nativeRehearsalReviewedRow,nativeRuntimeScenarioSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {nativeProgressSnapshot} from '../lib/coaching/native-session-continuity.mjs'
import {expressRelaxResumeReadiness} from '../lib/coaching/express-relax-resume.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClaritySupported,nativeAttunedClarityNewEdition} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario,attunedOpeningInvitation} from '../lib/coaching/coach-attuned-session-20261205.mjs'

const id='00000000-0000-4000-8000-000000000001'
const old='OLD_REVIEWED_ANSWER_NOT_FOR_PROVIDER'
const en={program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'review-test-v1',resumeCoachId:'mira',activeCoachId:'caesar',
 stages:[{id:'situation'},{id:'support'}],fields:[
 {id:'goal',stage:'situation',label:'Goal',kind:'text',question:'What general outcome could be useful?'},
 {id:'support',stage:'support',label:'Support',kind:'text',question:'What neutral support might help?'},
 {id:'confidence',stage:'support',label:'Confidence',kind:'rating',question:'How feasible could the example feel from 0 to 10?'}]}
const ru={...en,locale:'ru',fields:[
 {...en.fields[0],label:'Цель',question:'Какой результат мог бы быть полезным?'},
 {...en.fields[1],label:'Поддержка',question:'Какая поддержка могла бы помочь?'},
 {...en.fields[2],label:'Уверенность',question:'Насколько выполнимым мог бы быть пример по шкале от 0 до 10?'}]}
const saved=[{fieldId:'goal',label:'Goal',status:'candidate',value:old}]
function driver(capture){let t=0;return {
 coach:text=>capture.observe({outputTranscription:{text},turnComplete:true},++t),
 human:text=>capture.observe({inputTranscription:{text},turnComplete:true},++t),
 reject:()=>capture.observe({inputRejected:true,turnComplete:true},++t)
}}
function resume(){const progress=nativeProgressSnapshot(en,saved,'f1'),cap=createNativeRehearsalCapture(id,en,{resumeCursor:'f1',progress}),d=driver(cap);d.coach(expressRelaxResumeReadiness('en'));d.human('Yes');return {cap,d}}
test('explicit Russian and English requests resolve only canonical questions and numbers',()=>{
 for(const [spec,phrase,index] of [[ru,'Давай вернёмся к этому пункту',1],[ru,'Вернёмся к цели',0],[ru,'Хочу изменить ответ на вопрос 2',1],[ru,'Вернёмся к пункту 99',null],[en,'Can we revisit the previous question?',0],[en,'Please return to field 1',0],[en,'I want to change my answer to question 2',1],[en,'Go back to question 99',null]]){
  assert.deepEqual(nativeProtocolReviewRequest(phrase,spec,{currentIndex:1,previousIndex:0}),{index})
 }
 assert.equal(nativeProtocolReviewRequest('I want a different outcome',en),null)
 assert.equal(nativeProtocolReviewRequest('"Go back to field 1"',en),null)
 assert.deepEqual(nativeProtocolReviewRequest('Go back to field Goal',{...en,fields:[en.fields[0],{...en.fields[1],label:'Goal'}]}),{index:null})
})
test('resumed answered field is reopened only on explicit request; candidate replaces through existing review',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[0].question);d.human('An unsolicited replacement must not be accepted')
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[1].question)
 d.human('Please return to field 1')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.equal(cap.checkpointCursor(),'f1')
 const cue=cap.nextCorrection().realtimeInput.text
 assert.match(cue,/Field: goal/)
 assert.doesNotMatch(cue,new RegExp(old))
 assert.match(cue,/candidate/)
 d.coach(en.fields[0].question);d.human('A manageable new outcome')
 assert.deepEqual(cap.snapshot().rows.map(({fieldId,value})=>[fieldId,value]),[['goal','A manageable new outcome']])
 assert.equal(cap.checkpointCursor(),'f1')
 d.coach(en.fields[1].question);d.human('A neutral chair could help')
 assert.equal(cap.checkpointCursor(),'f2')
 assert.equal(cap.snapshot().rows.length,2)
})
test('fresh generic capture recognizes revision without recording the navigation command',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[0].question);d.human('An initial outcome')
 d.coach(en.fields[1].question);d.human('Can we revisit the previous question?')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: goal/)
 d.coach(en.fields[0].question);d.human('A more concrete outcome')
 assert.deepEqual(cap.snapshot().rows.map(({fieldId,value})=>[fieldId,value]),[['goal','A more concrete outcome']])
})

test('reviewed wording variants honor the attuned opening and explicit correction for every native Clarity coach',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  if(!attunedCoachingScenario(personaId,locale,'nonpersonal')){
   assert.equal(nativeAttunedClaritySupported('clarity','clarity_day_1',personaId,locale,NATIVE_ATTUNED_CLARITY_EDITION),false)
   assert.equal(nativeAttunedClarityNewEdition('clarity','clarity_day_1',personaId,locale),null)
   assert.throws(()=>nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION}),/NATIVE_ATTUNED_CLARITY_INVALID/)
   continue
  }
  assert.equal(nativeAttunedClaritySupported('clarity','clarity_day_1',personaId,locale,NATIVE_ATTUNED_CLARITY_EDITION),true)
  const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
  const question=locale==='ru'?'Какую часть этой темы можно рассмотреть подробнее?':'What part of this topic could we explore in more detail?'
  const first=locale==='ru'?'Распределение времени в нейтральном примере':'Time management in a neutral example'
  const corrected=locale==='ru'?'Спокойный распорядок в нейтральном примере':'A calm routine in a neutral example'
  const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
  d.coach(question);d.human(first)
  assert.deepEqual(cap.snapshot().rows,[],'equivalent wording cannot bypass the opening work invitation')
  d.coach(attunedOpeningInvitation(attunedCoachingScenario(personaId,locale,'nonpersonal')))
  d.human(locale==='ru'?'Да':'Yes')
  d.coach(question);d.human(first)
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='situation')?.value,first,personaId+' '+locale)
  const cursor=cap.checkpointCursor()
  d.coach(question);d.human(corrected)
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='situation')?.value,first,'a repeated question cannot silently replace a resolved point')
  d.human(locale==='ru'?'Вернёмся к ситуации':'Please return to situation')
  assert.match(cap.nextCorrection().realtimeInput.text,/Field: situation/)
  d.coach(question);d.human(corrected)
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='situation')?.value,corrected)
  assert.equal(cap.snapshot().rows.length,1,'review navigation and opening assent are not informational answers')
  assert.equal(cap.checkpointCursor(),cursor,'revisiting a field preserves the remaining scenario checkpoint')
 }
})

test('quoted, hypothetical, multiple and unrecognized questions cannot fill a native field by cursor alone',()=>{
 for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const question=locale==='ru'?'Какую часть этой темы можно рассмотреть подробнее?':'What part of this topic could we explore in more detail?'
  const answer=locale==='ru'?'Нейтральный распорядок в примере':'A neutral routine in the example'
  for(const spoken of ['“'+question+'”',(locale==='ru'?'Например. ':'For example. ')+question,question+' '+question,
   locale==='ru'?'Как вам качество звука?':'How is the sound quality?']){
   const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
   d.coach(spoken);d.human(answer)
   assert.deepEqual(cap.snapshot().rows,[],spoken)
   assert.notEqual(cap.checkpointCursor(),'complete')
  }
 }
})
test('ambiguous field asks once without saving; numbered follow-up targets correct field',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.human('Go back to field 99')
 assert.match(cap.nextCorrection().realtimeInput.text,/field is ambiguous/)
 assert.equal(cap.nextCorrection(),null)
 d.coach('Which point do you want to revise?');d.human('1')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: goal/)
 assert.deepEqual(cap.snapshot().rows,[])
})
test('invalid corrected answer never replaces a saved value; clarification is bounded',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.human('Please return to field 3')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: confidence/)
 d.coach(en.fields[2].question);d.human('not sure')
 assert.deepEqual(cap.snapshot().rows,[])
 assert.match(cap.nextCorrection().realtimeInput.text,/leave it open/)
 d.coach(en.fields[2].question);d.human('not sure')
 assert.equal(cap.nextCorrection(),null)
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[2].question);d.human('0')
 assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='confidence')?.value,'0')
 assert.equal(cap.checkpointCursor(),'f1')
})
test('cancel and rejected speech are not corrections or saved answers',()=>{
 const {cap,d}=resume()
 d.coach(en.fields[1].question);d.reject()
 assert.deepEqual(cap.snapshot().rows,[])
 d.coach(en.fields[1].question);d.human('Please return to field 1')
 d.human('Never mind')
 assert.equal(cap.nextCorrection(),null)
 d.coach(en.fields[1].question);d.human('A chair could help')
 assert.deepEqual(cap.snapshot().rows.map(row=>row.fieldId),['support'])
})

test('fresh Clarity final answer keeps earlier missing points open',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[0].question);d.human('A concrete outcome')
 d.coach(en.fields[2].question);d.human('8')
 assert.equal(cap.checkpointCursor(),'f1')
 assert.match(cap.nextCorrection().realtimeInput.text,/One informational point remains unresolved/)
 d.coach(en.fields[1].question);d.human('Skip')
 assert.equal(cap.checkpointCursor(),'complete')
 assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='support')?.status,'skipped')
})
test('a clearly marked unrelated answer is not recorded as the requested field',()=>{
 const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
 d.coach(en.fields[1].question);d.human('My goal: to achieve a concrete outcome')
 assert.deepEqual(cap.snapshot().rows,[])
 const cue=cap.nextCorrection().realtimeInput.text
 assert.match(cue,/Field: support/)
 assert.match(cue,/mismatch/)
 d.coach(en.fields[1].question);d.human('A neutral chair could help')
 assert.equal(cap.snapshot().rows[0].fieldId,'support')
 assert.equal(cap.checkpointCursor(),'f0','clarifying the later field does not complete the earlier stage')
 assert.equal(cap.stageId(),'situation')
 assert.match(cap.nextCorrection().realtimeInput.text,/Field: goal/)
})

test('spoken ratings use the validated number and remain reviewable without another question',()=>{
 for(const [spec,answer] of [[en,'four'],[en,'4 out of 10'],[ru,'четыре'],[ru,'4 из 10'],[en,'zero'],[ru,'ноль']]){
  const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
  d.coach(spec.fields[2].question);d.human(answer)
  const row=cap.snapshot().rows.find(value=>value.fieldId==='confidence')
  assert.equal(row?.value,/zero|ноль/u.test(answer)?'0':'4',answer)
  assert.deepEqual(nativeRehearsalReviewedRow(spec,row),row)
  assert.doesNotMatch(cap.nextCorrection()?.realtimeInput.text||'',/Repair reason: format/)
 }
 for(const answer of ['four or seven','11','4?','not sure']){
  const cap=createNativeRehearsalCapture(id,en),d=driver(cap)
  d.coach(en.fields[2].question);d.human(answer)
  assert.deepEqual(cap.snapshot().rows,[],answer)
 }
})

test('native live answers share the private field relevance check without rejecting ordinary compound replies',()=>{
 for(const [fieldId,question,wrong,right] of [
  ['timing','When could the example action happen?','I feel anxious','Tomorrow afternoon'],
  ['feelings','How might the participant feel?','My deadline is Friday','A mixture of relief and uncertainty'],
  ['support','What support might help?','My goal is to open a shop','Support from a colleague and time to reflect'],
 ]){
  const spec={...en,fields:[{id:fieldId,stage:'support',label:fieldId,kind:'text',question}]}
  const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
  d.coach(question);d.human(wrong)
  assert.deepEqual(cap.snapshot().rows,[],fieldId)
  assert.match(cap.nextCorrection().realtimeInput.text,/mismatch/)
  d.coach(question);d.human(right)
  assert.equal(cap.snapshot().rows[0]?.value,right)
 }
})

test('every generic native course leaves early gaps open after the last question',()=>{
 for(const courseSessionId of ['anti_stress_ground','anti_stress_calm','anti_stress_resource'])for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress',courseSessionId,locale,{personaId:'mira'})
  const cap=createNativeRehearsalCapture(id,spec),d=driver(cap),last=spec.fields.at(-1)
  d.coach(last.question);d.human(last.kind==='rating'?'5':locale==='ru'?'Спокойная нейтральная опора для примера':'A calm neutral anchor for the example')
  assert.equal(cap.snapshot().rows.length,1)
  assert.equal(cap.checkpointCursor(),'f0')
  assert.match(cap.nextCorrection().realtimeInput.text,/One informational point remains unresolved/)
  assert.equal(cap.canPractice(),false)
  assert.equal(cap.nextCorrection(),null)
 }
})

function readyRelax(spec){
 const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
 for(let step=0;step<8&&!cap.canPractice();step++){
  const field=spec.fields.find(field=>field.id===(cap.checkpointCursor()||'start_permission'))
  assert.ok(field)
  d.coach(field.question);d.human(field.options[0].answers[0])
 }
 assert.equal(cap.canPractice(),true)
 return {cap,d}
}

function reachRelaxField(spec,fieldId){
 const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
 for(let step=0;step<spec.fields.length;step++){
  const field=spec.fields.find(value=>value.id===(cap.checkpointCursor()||'start_permission'))
  assert.ok(field,fieldId)
  if(field.id===fieldId)return {cap,d,field}
  d.coach(field.question);d.human(field.options[0].answers[0])
 }
 assert.fail('Field was not reached: '+fieldId)
}

test('Express exhausted clarification cannot automatically reopen from another uncertain reply',()=>{
 for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE])for(const compactExpress of release||personaId==='caesar'?[true]:[false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress,...(release?{scenarioReleaseId:release}:{})})
  for(const fieldId of ['start_permission','opening_preference','neutral_anchor','practice_permission','practice_feedback',...(!compactExpress?['practice_followup']:[])]){
   const {cap,d,field}=reachRelaxField(spec,fieldId),unknown=locale==='ru'?'Не знаю':'Not sure',before=cap.snapshot().rows
   for(let attempt=0;attempt<2;attempt++){
    d.coach(field.question)
    const plan=cap.planHumanReply(unknown)
    d.human(unknown)
    if(plan.awaitVerification)cap.verifiedContinuation(plan.awaitVerification)
    else cap.nextCorrection()
   }
   assert.deepEqual(cap.snapshot().rows,before,fieldId)
   assert.equal(cap.canPractice(),false,fieldId)
   assert.doesNotMatch(cap.planHumanReply(unknown).instruction,/Ask only the current question exactly|Ask exactly one question/,fieldId)
   d.human(unknown);d.reject()
   assert.deepEqual(cap.snapshot().rows,before,'unbound speech cannot fill the point: '+fieldId)
   assert.equal(cap.canPractice(),false,fieldId)
   // A real delivered question and explicit valid answer remain authoritative.
   d.coach(field.question);d.human(field.options[0].answers[0])
   assert.equal(cap.snapshot().rows.find(row=>row.fieldId===field.id)?.value,field.options[0].value,fieldId)
  }
 }
})

test('non-held Express clarification uses final ASR, preserving a valid answer and closing a second invalid one',()=>{
 for(const locale of ['ru','en'])for(const validFinal of [false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:false})
  const {cap,d,field}=reachRelaxField(spec,'practice_followup'),unknown=locale==='ru'?'Не знаю':'Not sure'
  d.coach(field.question);cap.planHumanReply(unknown);d.human(unknown);cap.nextCorrection()
  d.coach(field.question)
  const answer=field.options[0].answers[0],other=field.options[1].answers[0]
  cap.planHumanReply(validFinal?unknown:answer)
  d.human(validFinal?answer:answer+(locale==='ru'?' или ':' or ')+other)
  const row=cap.snapshot().rows.find(value=>value.fieldId===field.id)
  if(validFinal)assert.equal(row?.value,field.options[0].value)
  else{
   assert.equal(row,undefined)
   assert.doesNotMatch(cap.planHumanReply(unknown).instruction,/Ask only the current question exactly/)
  }
 }
})

test('an explicit review reopens an exhausted Express point through fresh readiness',()=>{
 for(const locale of ['ru','en'])for(const release of [undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const {cap,d,field}=reachRelaxField(spec,'opening_preference'),unknown=locale==='ru'?'Не знаю':'Not sure'
  for(let attempt=0;attempt<2;attempt++){d.coach(field.question);cap.planHumanReply(unknown);d.human(unknown);cap.verifiedContinuation(field.id)}
  d.human((locale==='ru'?'Вернёмся к пункту ':'Please return to field ')+(spec.fields.indexOf(field)+1))
  assert.match(cap.verifiedContinuation('protocol_review').realtimeInput.text,/CONTINUE_AT=opening_preference/)
  d.coach(expressRelaxResumeReadiness(locale));d.human(locale==='ru'?'Да':'Yes')
  d.coach(field.question);d.human(field.options[0].answers[0])
  assert.equal(cap.snapshot().rows.find(value=>value.fieldId===field.id)?.value,field.options[0].value)
  assert.equal(cap.canPractice(),false)
 }
})

test('restored Express readiness retains its bounded clarification without a Free Director callback',()=>{
 for(const personaId of ['mira','caesar'])for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const cap=createNativeRehearsalCapture(id,spec,{resumeCursor:'opening_preference'}),d=driver(cap),unknown=locale==='ru'?'Не знаю':'Not sure'
  for(let attempt=0;attempt<2;attempt++){
   d.coach(expressRelaxResumeReadiness(locale));d.human(unknown)
   if(attempt===0)assert.ok(cap.nextCorrection())
   else assert.equal(cap.nextCorrection(),null)
  }
  assert.deepEqual(cap.snapshot().rows,[])
  assert.equal(cap.canPractice(),false)
  assert.doesNotMatch(cap.planHumanReply(unknown).instruction,/Ask only the current question exactly/)
  d.coach(expressRelaxResumeReadiness(locale));d.human(locale==='ru'?'Да':'Yes')
  assert.equal(cap.snapshot().rows[0]?.fieldId,'start_permission')
  assert.equal(cap.checkpointCursor(),'opening_preference')
  assert.equal(cap.canPractice(),false)
 }
})

test('all Express coaches and executable editions recheck consent after an explicit variant correction',()=>{
 for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const {cap,d}=readyRelax(spec),anchor=spec.fields.find(field=>field.id==='neutral_anchor')
  const before=cap.snapshot(),number=spec.fields.indexOf(anchor)+1
  const request=locale==='ru'?'Вернёмся к пункту '+number:'Please return to field '+number
  assert.equal(cap.planHumanReply(request).holdAudio,true)
  d.human(request)
  assert.equal(cap.canPractice(),false)
  assert.equal(cap.snapshot().id,before.id)
  assert.equal(cap.snapshot().releaseId,before.releaseId)
  assert.deepEqual(cap.snapshot().rows,before.rows,'navigation never edits a reviewed value')
  const cue=cap.verifiedContinuation('protocol_review')
  assert.match(cue.realtimeInput.text,/CONTINUE_AT=neutral_anchor/)
  assert.equal(cap.nextCorrection(),null)
  // Neither the old permission nor an undelivered affirmative unlocks practice.
  d.human(locale==='ru'?'Да':'Yes')
  assert.equal(cap.canPractice(),false)
  d.coach(expressRelaxResumeReadiness(locale));d.human(locale==='ru'?'Да':'Yes')
  assert.equal(cap.canPractice(),false)
  d.coach(anchor.question);d.human(anchor.options[1].answers[0])
  assert.equal(cap.snapshot().rows.find(row=>row.fieldId==='neutral_anchor').value,anchor.options[1].value)
  assert.equal(cap.canPractice(),false)
  const permission=spec.fields.find(field=>field.id==='practice_permission')
  d.coach(permission.question);d.human(permission.options[0].answers[0])
  assert.equal(cap.canPractice(),true)
  assert.match(cap.verifiedContinuation('practice_permission').realtimeInput.text,new RegExp(JSON.stringify(anchor.options[1].value)))
 }
})

test('stop during a known or unresolved Express correction closes once and cannot restore old practice permission',()=>{
 for(const locale of ['ru','en'])for(const release of [undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE])for(const unknown of [false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const {cap,d}=readyRelax(spec),before=cap.snapshot().rows
  const target=unknown?99:spec.fields.findIndex(field=>field.id==='neutral_anchor')+1
  d.human((locale==='ru'?'Вернёмся к пункту ':'Please return to field ')+target)
  assert.ok(cap.nextCorrection())
  d.human(locale==='ru'?'Стоп':'Please stop')
  assert.equal(cap.canPractice(),false)
  assert.deepEqual(cap.snapshot().rows,before)
  const closure=cap.verifiedContinuation(unknown?'protocol_review':'neutral_anchor')?.realtimeInput.text
  assert.match(closure,/Respect the stop/)
  assert.match(closure,/without another question, exercise or result claim/)
  assert.equal(cap.nextCorrection(),null)
  assert.equal(cap.verifiedContinuation('practice_permission'),null)
  const permission=spec.fields.find(field=>field.id==='practice_permission')
  d.coach(permission.question);d.human(permission.options[0].answers[0])
  assert.equal(cap.canPractice(),false)
  assert.deepEqual(cap.snapshot().rows,before)
 }
})

test('Express review leaves unknown, cancelled and refused corrections unresolved without restarting practice',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'mira',compactExpress:true})
 for(const ending of ['cancel','stop','refuse','feedback']){
  const {cap,d}=readyRelax(spec),before=cap.snapshot().rows
  d.human('Please return to field 99')
  assert.equal(cap.canPractice(),false)
  assert.match(cap.nextCorrection().realtimeInput.text,/identity is unresolved/)
  d.human('not sure')
  assert.equal(cap.nextCorrection(),null)
  assert.equal(cap.planHumanReply('',{rejected:true}).holdAudio,true)
  assert.equal(cap.verifiedContinuation('protocol_review'),null)
  assert.deepEqual(cap.snapshot().rows,before)
  if(ending==='cancel'||ending==='stop'){
   d.human(ending==='cancel'?'Never mind':'Stop')
   assert.equal(cap.canPractice(),false)
   assert.deepEqual(cap.snapshot().rows,before)
  }else{
   const field=spec.fields.find(field=>field.id===(ending==='feedback'?'practice_feedback':'neutral_anchor'))
   d.human(String(spec.fields.indexOf(field)+1))
   assert.match(cap.nextCorrection().realtimeInput.text,new RegExp('CONTINUE_AT='+field.id))
   d.coach(expressRelaxResumeReadiness('en'));d.human(ending==='refuse'?'No':'Yes')
   if(ending==='feedback'){d.coach(field.question);d.human(field.options[0].answers[0])}
   assert.equal(cap.canPractice(),false)
  }
 }
})


for(const [spec,request,boundary,repair,answer] of [
 [en,'Please return to field 1','Just listen to me.','You misunderstood me.','A manageable revised outcome'],
 [ru,'Вернёмся к цели','Просто выслушайте меня.','Вы меня не поняли.','Более конкретный посильный результат'],
])test('explicitly reopened review preserves the pending field across listening and contact repair: '+spec.locale,()=>{
 for(const interruption of [boundary,repair]){
  const stored=[{fieldId:'goal',label:spec.fields[0].label,status:'candidate',value:old}]
  const progress=nativeProgressSnapshot(spec,stored,'f1')
  const cap=createNativeRehearsalCapture(id,spec,{resumeCursor:'f1',progress})
  const d=driver(cap),gate=new NativeCoachInputGate({tailMs:0})
  let now=100
  const coach=text=>{d.coach(text);gate.noteCompletedRows([{role:'coach',text}],++now)}
  const human=text=>{gate.noteSentFrame(.02,64);d.human(text);gate.noteCompletedRows([{role:'client',text}],++now);gate.finishCoachTurn()}
  coach(expressRelaxResumeReadiness(spec.locale));human(spec.locale==='ru'?'Да':'Yes')
  coach(spec.fields[1].question);human(request)
  assert.equal(gate.mayRepairQuestion(),true)
  const cue=cap.nextCorrection().realtimeInput.text
  assert.match(cue,/Field: goal/)
  assert.ok(cue.includes(spec.fields[0].question))
  assert.doesNotMatch(cue,new RegExp(old))
  assert.equal(cap.canPractice(),false,'an open review never authorizes practice')
  coach(spec.fields[0].question);human(interruption)
  assert.deepEqual(cap.snapshot().rows,[],'delivery feedback cannot replace a reviewed value')
  assert.equal(cap.checkpointCursor(),'f1','review does not rewrite the forward cursor')
  assert.equal(cap.canPractice(),false)
  assert.equal(cap.nextCorrection(),null,'a contact repair must not restart the review question')
  assert.equal(gate.questionsBlocked(),true)
  assert.equal(gate.mayRepairQuestion(),false)
  human(answer)
  assert.deepEqual(cap.snapshot().rows.map(({fieldId,status,value})=>({fieldId,status,value})),[
   {fieldId:'goal',status:'candidate',value:answer},
  ],'the later volunteered answer still belongs to the exact delivered review field')
  assert.equal(cap.checkpointCursor(),'f1')
  assert.equal(cap.canPractice(),false,'the remaining forward field stays pending')
  assert.equal(gate.questionsBlocked(),interruption===boundary,'ordinary answers retain listening but end transient contact repair')
  if(interruption===boundary){
   human(spec.locale==='ru'?'Теперь можете задавать вопросы.':'You may ask questions.')
   assert.equal(gate.questionsBlocked(),false)
   assert.equal(cap.snapshot().rows.length,1,'permission to ask is not another protocol answer')
  }
 }
})


test('explicit spoken consent accepts contraction spelling in every native coach without weakening evidence',async()=>{
 const {nativeResumeReadyReply}=await import('../lib/coaching/native-session-continuity.mjs')
 const coaches=['mira','max','harry','genie','alex','sofia','merlin','caesar']
 for(const personaId of coaches)for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const original=JSON.stringify(spec)
  for(const fieldId of ['start_permission','practice_permission']){
   const accepted=locale==='ru'?['Да, я готов','Да, я готова']:['Yes, I am ready',"Yes, I'm ready",'Yes, I’m ready']
   if(fieldId==='start_permission'&&locale==='en')accepted.push("Yes, let's start",'Yes, let’s start')
   for(const answer of accepted){
    const {cap,d,field}=reachRelaxField(spec,fieldId)
    d.coach(field.question);d.human(answer)
    assert.equal(cap.snapshot().rows.find(row=>row.fieldId===fieldId)?.value,field.options[0].value,personaId+': '+answer)
   }
   const rejected=locale==='ru'?['Не готов','Нет','Да, но не сейчас','«Да»','Да?','Может быть да']: ["I'm not ready","I don't agree",'No','Yes, but not now','"Yes"','Yes?','Maybe yes']
   for(const answer of rejected){
    const {cap,d,field}=reachRelaxField(spec,fieldId)
    d.coach(field.question);d.human(answer)
    assert.notEqual(cap.snapshot().rows.find(row=>row.fieldId===fieldId)?.value,field.options[0].value,personaId+': '+answer)
    assert.equal(cap.canPractice(),false)
   }
   const {cap,d,field}=reachRelaxField(spec,fieldId)
   d.coach(field.question)
   cap.observe({inputTranscription:{text:locale==='ru'?'Да':"Yes, I'm ready",finished:false},turnComplete:true},10000)
   assert.equal(cap.snapshot().rows.some(row=>row.fieldId===fieldId),false,'an interim caption never grants permission')
  }
  assert.equal(JSON.stringify(spec),original,'authored spec remains unchanged')
 }
 for(const answer of ['Yes',"I'm ready",'I’m ready',"Yes, I'm ready",'Yes, I’m ready'])assert.equal(nativeResumeReadyReply(answer,'en'),true,answer)
 for(const answer of ['Yes?','"Yes"',"'Yes'",'“Yes”',"I'm not ready","I don't agree",'Yes, but not now','Maybe yes'])assert.equal(nativeResumeReadyReply(answer,'en'),false,answer)
 for(const answer of ['Да?','«Да»','Нет','Не готов','Да, но не сейчас'])assert.equal(nativeResumeReadyReply(answer,'ru'),false,answer)
})


test('ending after explicit final microphone input retains the answer but never an unfinished coach question',async()=>{
 const {finalizedObservedInputBoundary,createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[undefined]:[undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE])for(const textlessFinal of [false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const {cap,d,field}=reachRelaxField(spec,'opening_preference'),prior=cap.snapshot().rows.length
  const captions=createAntiStressObservedTranscript(),next=spec.fields.find(value=>value.id==='neutral_anchor'),answer=field.options[0].value
  d.coach(field.question)
  const packet={inputTranscription:{text:answer,finished:!textlessFinal},outputTranscription:{text:next.question}}
  cap.observe(packet,1000);captions.observe(packet,1000)
  if(textlessFinal){cap.observe({inputTranscription:{finished:true}},1001);captions.observe({inputTranscription:{finished:true}},1001)}
  assert.equal(cap.snapshot().rows.length,prior)
  const end=finalizedObservedInputBoundary()
  assert.deepEqual(JSON.parse(JSON.stringify(end)),{},'a provider JSON packet cannot forge local finalization')
  const completed=cap.observe(end,1002),rows=captions.observe(end,1002)
  assert.equal(completed.rows.find(row=>row.fieldId===field.id)?.value,answer)
  assert.equal(completed.releaseId,spec.releaseId)
  assert.deepEqual(rows,[{role:'client',text:answer,atMs:1002}],'an unplayed coach draft is never marked delivered')
  assert.equal(cap.observe(finalizedObservedInputBoundary(),1003),null,'the input is consumed once')
  // Probe the old instance: the draft next question was not bound as delivered.
  d.human(next.options[0].value)
  assert.equal(cap.snapshot().rows.length,prior+1)
 }
})

test('local ending never promotes provisional, rejected, echoed, or unbound input',async()=>{
 const {finalizedObservedInputBoundary}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'alex',compactExpress:true})
 for(const packet of [
  {inputTranscription:{text:'Yes',finished:false}},
  {interimInputTranscription:{text:'Yes'}},
  {inputTranscription:{text:'Yes'}},
  {inputTranscription:{text:'Yes',finished:true},inputRejected:true},
  {inputTranscription:{text:'Yes',finished:true},interrupted:true},
  {inputTranscription:{text:'Yes',finished:true},interimInputTranscription:{text:'No'}},
 ]){
  const cap=createNativeRehearsalCapture(id,spec),d=driver(cap)
  d.coach(spec.fields[0].question);cap.observe(packet,100)
  assert.equal(cap.observe(finalizedObservedInputBoundary(),101),null)
  assert.deepEqual(cap.snapshot().rows,[])
 }
 const incompleteQuestion=createNativeRehearsalCapture(id,spec)
 incompleteQuestion.observe({outputTranscription:{text:spec.fields[0].question},inputTranscription:{text:'Yes',finished:true}},1)
 assert.equal(incompleteQuestion.observe(finalizedObservedInputBoundary(),2),null,'a question still being spoken cannot authorize the answer')
 const gate=new NativeCoachInputGate(),noMic=createNativeRehearsalCapture(id,spec),d=driver(noMic)
 d.coach(spec.fields[0].question)
 noMic.observe(gate.observedContent({inputTranscription:{text:'Yes',finished:true}}),1)
 assert.equal(noMic.observe(finalizedObservedInputBoundary(),2),null)
 const generic=createNativeRehearsalCapture(id,en),gd=driver(generic)
 gd.coach(en.fields[0].question)
 generic.observe({inputTranscription:{text:'A concrete fictional outcome',finished:true},outputTranscription:{text:en.fields[1].question}},1)
 assert.equal(generic.observe(finalizedObservedInputBoundary(),2)?.rows[0].value,'A concrete fictional outcome')
 gd.human('A neutral support')
 assert.equal(generic.snapshot().rows.length,1)
})
