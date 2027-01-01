import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {coachSessionDirective,enforceCoachSessionDirective,finalizeCoachCharacterReply} from '../lib/coaching/coach-session-director.mjs'
import {conversationalCoachMessages,parseConversationalCoachReply} from '../lib/coaching/conversational-persona.mjs'
import {resolveCoachDialogueCourseContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {coachStageDialogueInstruction} from '../lib/coaching/coach-dialogue-mode.mjs'
import {coachQuestionOnlyDelivery} from '../lib/personal-coaching/coach-quality-rubric.mjs'

const cases=[
  {locale:'ru',emotional:'Я очень расстроен из-за вчерашнего разговора. Без советов, пожалуйста.',
    message:'Я весь день решаю проблемы других и совсем не успеваю отдохнуть.',
    question:'Что для вас сейчас важнее всего?',
    reflection:'Похоже, весь день уходит на чужие проблемы и для вашего отдыха не остаётся места — я правильно понял?',
    generic:'Понимаю. Что для вас сейчас важнее всего?',
    emptyReflection:'Похоже, понимаю вас — я правильно понял?',
    listen:'Просто выслушай меня.',short:'Устал.',
    adviceRequest:'Можно совет?',advice:'Попробуйте назвать одну задачу, которую можно отложить.'},
  {locale:'en',emotional:'I feel sad after the conversation yesterday. No advice, please.',
    message:'I spent the whole day solving problems for other people and had no time to rest.',
    question:'What matters most to you right now?',
    reflection:'It sounds like other people’s problems took the whole day and left no time for your own rest — have I understood?',
    generic:'I understand. What matters most to you right now?',
    emptyReflection:'It sounds like I understand — have I understood?',
    listen:'Just listen to me.',short:'Tired.',
    adviceRequest:'Give me some advice.',advice:'Try naming one task that can wait.'},
  {locale:'es',emotional:'Me siento triste por la conversación de ayer. Sin consejos, por favor.',
    message:'Pasé todo el día resolviendo problemas ajenos y no tuve tiempo para descansar.',
    question:'¿Qué es lo más importante para ti ahora?',
    reflection:'Parece que los problemas ajenos ocuparon todo el día y no dejaron tiempo para tu descanso, ¿te entendí bien?',
    generic:'Entiendo. ¿Qué es lo más importante para ti ahora?',
    emptyReflection:'Parece que entiendo, ¿te entendí bien?',
    listen:'Solo escúchame.',short:'Cansado.',
    adviceRequest:'Dame un consejo.',advice:'Te sugiero nombrar una tarea que pueda esperar.'},
]
const user=content=>({role:'user',content})
function prepare(t,message=t.message,turns=[]){
 const normalized=normalizeGenerativeCoachInput({personaId:'mira',locale:t.locale,consent:true,message,turns})
 return {...normalized,directive:coachSessionDirective(normalized.input,normalized.persona)}
}
function deliver(prepared,message){
 const {input,directive}=prepared
 const parsed=parseConversationalCoachReply(JSON.stringify({message,planSuggestion:'',evidenceQuote:'',clientEvidence:{kind:'none',quote:''}}),input,directive.methodId,directive.stage)
 return finalizeCoachCharacterReply(enforceCoachSessionDirective(parsed,directive),directive)
}

test('no-advice alone does not exempt a substantive emotional turn from a real response before asking',()=>{
 for(const t of cases){
  const prepared=prepare(t,t.emotional)
  assert.equal(prepared.directive.interventionId,'listen_without_advice')
  assert.equal(prepared.directive.noAdvice,true)
  assert.equal(prepared.directive.allowQuestion,true)
  assert.throws(()=>deliver(prepared,t.question),/COACHING_BRAIN_RESPONSE_INVALID/,t.locale)
  assert.throws(()=>deliver(prepared,t.generic),/COACHING_BRAIN_RESPONSE_INVALID/,t.locale)
 }
})
test('an explicit declarative reflection with a confirmation tag survives parse, enforcement and character finalization',()=>{
 for(const t of cases){
  const prepared=prepare(t)
  assert.equal(prepared.directive.requiresResponseBeforeQuestion,true)
  assert.equal(coachQuestionOnlyDelivery(t.reflection),false,t.locale)
  assert.ok(deliver(prepared,t.reflection).message.includes(t.reflection),t.locale)
  assert.equal(coachQuestionOnlyDelivery(t.emptyReflection),true,t.locale)
  assert.throws(()=>deliver(prepared,t.emptyReflection),/COACHING_BRAIN_RESPONSE_INVALID/,t.locale)
 }
})
test('a confirmation question still respects noQuestions, and explicit advice stays answer-first',()=>{
 for(const t of cases){
  const listening=prepare(t,t.message,[user(t.listen)])
  assert.equal(listening.directive.noQuestions,true)
  assert.throws(()=>deliver(listening,t.reflection),/COACHING_BRAIN_RESPONSE_INVALID/,t.locale)
  const invited=prepare(t,t.adviceRequest,[user(t.listen)])
  assert.equal(invited.directive.interventionId,'answer_first')
  assert.equal(invited.directive.noAdvice,false)
  assert.equal(invited.directive.noQuestions,true)
  assert.ok(deliver(invited,t.advice).message.includes(t.advice),t.locale)
 }
})
test('the reflection guard leaves short fragments and direct questions on their existing routes',()=>{
 for(const t of cases){
  const short=prepare(t,t.short)
  assert.equal(short.directive.requiresResponseBeforeQuestion,false,t.locale)
  const direct=prepare(t,t.adviceRequest)
  assert.equal(direct.directive.requiresResponseBeforeQuestion,false,t.locale)
 }
})

const assistant=content=>({role:'assistant',content})
test('responsive follow-ups can continue within a stage, while consecutive bare questions and listening requests still stop probing',()=>{
 const history=[user('My work is piling up.'),assistant('You have many demands competing for time. Which one stands out?'),
   user('The project review.'),assistant('The review has taken center stage. What happened at the last one?')]
 const detail='You lost the afternoon to a string of interruptions. What would help me understand that afternoon?'
 const t=cases.find(row=>row.locale==='en')
 const ready=prepare(t,t.message,history)
 assert.equal(ready.directive.allowQuestion,true)
 assert.ok(deliver(ready,detail).message.includes(detail))
 assert.throws(()=>deliver(ready,'What would help me understand that afternoon?'),/RESPONSE_INVALID/)
 assert.throws(()=>deliver(ready,detail+' How often?'),/RESPONSE_INVALID/)
 assert.equal(prepare(t,t.listen,history).directive.allowQuestion,false)
 assert.equal(prepare(t,t.message,[assistant('What changed?'),user('Work.'),assistant('I see. What feels different?')]).directive.allowQuestion,false)
})

const opening={
 en:['yes','call me Maya','challenge','I am a little tired','sure'],
 ru:['да','меня зовут Анна','трудность','я немного устала','да'],
 es:['sí','me llamo Ana','dificultad','estoy un poco cansada','sí']
}
test('Gemini written prompts carry one selected stage policy and no competing spoken quota',()=>{
 for(const {locale,message} of cases)for(const courseSessionId of ['introductory','business_daybook_1','clarity_day_1']){
  const {input,persona}=normalizeGenerativeCoachInput({personaId:'mira',locale,courseSessionId,consent:true,
    openingHistory:opening[locale],contactElapsedSeconds:37,message,turns:[]})
  const text=conversationalCoachMessages(input,persona,'grow','goal',null,{geminiText:true})
    .filter(m=>m.role==='system').map(m=>m.content).join('\n')
  assert.equal(text.split(coachStageDialogueInstruction(courseSessionId)).length,2)
  assert.match(text,/TEXT STYLE/)
  assert.doesNotMatch(text,/VOICE BREVITY/)
  if(courseSessionId!=='introductory'){
   assert.equal(text.split('COURSE SCENARIO FIRST:').length,2)
   assert.doesNotMatch(text,/WAVE COACHING DIALOGUE BANK/)
  }else assert.match(text,/WAVE COACHING DIALOGUE BANK/)
  if(courseSessionId==='clarity_day_1'){
   assert.equal(text.split('CLARITY CONTACT FIRST:').length,2)
   assert.match(text,/Advisory contact elapsed: 37 seconds/)
  }
 }
})
test('only a literal, eligible, adjacent question-and-answer echo counts as one verification request in RU, EN and ES',()=>{
 for(const {locale,message} of cases)for(const courseSessionId of ['goal_result','business_strategy','business_daybook_1','clarity_discover','clarity_day_1']){
  const first=resolveCoachDialogueCourseContract(courseSessionId,locale).schema.checkpoints[0]
  const question=first.question,echo=checkpointConfirmation(question,message,locale)
  const {input,persona}=normalizeGenerativeCoachInput({personaId:'mira',locale,courseSessionId,consent:true,
    openingHistory:opening[locale],message,turns:[assistant(question)]})
  const directive=coachSessionDirective(input,persona)
  const turn={input,directive}
  const result=deliver(turn,echo)
  assert.equal(result.message,echo)
  assert.equal(result.planSuggestion,'')
  assert.equal(result.semanticEvidence,null)
  assert.throws(()=>deliver(turn,checkpointConfirmation(question,message+'!',locale)),/RESPONSE_INVALID/)
  assert.throws(()=>deliver(turn,echo+' Another question?'),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,input:{...input,turns:[assistant(question),assistant('Other.')] }},echo),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,input:{...input,turns:[{...assistant(question),interrupted:true}]}},echo),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,directive:{...directive,allowQuestion:false}},echo),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,directive:{...directive,courseScenarioActive:false}},echo),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,directive:{...directive,decidedFieldIds:[first.id]}},echo),/RESPONSE_INVALID/)
  assert.throws(()=>deliver({...turn,input:{...input,message:'yes'}},checkpointConfirmation(question,'yes',locale)),/RESPONSE_INVALID/)
 }
})
