import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {coachSessionDirective,enforceCoachSessionDirective,finalizeCoachCharacterReply} from '../lib/coaching/coach-session-director.mjs'
import {parseConversationalCoachReply} from '../lib/coaching/conversational-persona.mjs'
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
