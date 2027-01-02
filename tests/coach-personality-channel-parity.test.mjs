import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS,buildCoachBehaviorPolicy} from '../lib/coaching/persona-registry.mjs'
import {coachPersonalityProfile,coachPersonalityBaseInstruction} from '../lib/coaching/coach-personality-dialogue.mjs'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {coachSessionDirective,coachSessionDirectivePrompt} from '../lib/coaching/coach-session-director.mjs'
import {conversationalCoachMessages} from '../lib/coaching/conversational-persona.mjs'
import {geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'

const eight=['mira','max','sofia','alex','merlin','harry','genie','caesar']
const locales=['en','ru','es']
const opening={en:['Yes','Alice','Goal','I feel calm','Yes'],ru:['Да','Анна','Цель','Я чувствую спокойствие','Да'],es:['Sí','Ana','Meta','Me siento tranquila','Sí']}
const msg={
 en:{opening:'Hello.',ordinary:'I want to consider a clearer direction for my project. SYNTHETIC_PRIVATE_MARKER',distress:'I am afraid and I feel overwhelmed.',direct:'What do you think about this approach?',repair:'You misunderstood me.',boundary:'Please do not ask questions or give advice. Just listen.',wrap:'I want to reflect on a specific example from my work.'},
 ru:{opening:'Здравствуйте.',ordinary:'Я хочу понять, какое направление выбрать в проекте. SYNTHETIC_PRIVATE_MARKER',distress:'Мне страшно, я чувствую себя перегруженным.',direct:'Что ты думаешь об этом подходе?',repair:'Ты меня неправильно понял.',boundary:'Пожалуйста, не задавай вопросов и не давай советов. Просто послушай.',wrap:'Я хочу рассказать об одном конкретном примере с работы.'},
 es:{opening:'Hola.',ordinary:'Quiero comprender qué dirección elegir para mi proyecto. SYNTHETIC_PRIVATE_MARKER',distress:'Tengo miedo y me siento abrumado.',direct:'¿Qué opinas de este enfoque?',repair:'Me entendiste mal.',boundary:'Por favor, no hagas preguntas ni me des consejos. Solo escucha.',wrap:'Me gustaría describir un ejemplo concreto de mi trabajo.'}
}
const settings={directness:5,pace:'fast',depth:'deep',warmth:2}
function compare(personaId,locale,kind){
 const message=msg[locale][kind],openingHistory=kind==='opening'?[]:opening[locale],elapsedSeconds=kind==='wrap'?1100:kind==='opening'?0:180
 const {input,persona}=normalizeGenerativeCoachInput({personaId,locale,settings,consent:true,message,turns:[],openingHistory,elapsedSeconds})
 const directive=coachSessionDirective(input,persona)
 const prompts=conversationalCoachMessages(input,persona,directive.methodId,directive.stage,{type:'none'},{geminiText:true})
 const live=geminiFreeLiveCheckpoint({personaId,locale,settings,consent:true,voiceConsent:true,trainingUseConsent:true,message,turns:[],openingHistory,elapsedSeconds},{now:1798680000000})
 return {directive,prompts,live}
}
test('canonical eight public identities have distinct frozen passports and all three localized policies',()=>{
 assert.ok(eight.every(id=>PUBLIC_COACH_PERSONA_IDS.includes(id)))
 for(const locale of locales){
  const values=eight.map(id=>{
   const p=coachPersonalityProfile(id)
   assert.ok(Object.isFrozen(p));assert.ok(Object.isFrozen(p.stages));assert.equal(Object.keys(p.stages).length,6)
   const instruction=coachPersonalityBaseInstruction(id,locale)
   assert.ok(buildCoachBehaviorPolicy(id,{},locale).systemInstructions.includes(instruction))
   return instruction
  })
  assert.equal(new Set(values).size,8)
 }
})
for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of locales)test(personaId+' '+locale+' actual text and Free checkpoint policy parity without provider',()=>{
 for(const kind of Object.keys(msg[locale])){
  const {directive,prompts,live}=compare(personaId,locale,kind)
  const tag=[personaId,locale,kind].join(' ')
  assert.equal(directive.personaId,personaId,tag);assert.equal(directive.locale,locale,tag)
  assert.equal(directive.methodLocked,true,tag)
  assert.equal(live.schema,'HH_GEMINI_LIVE_DIRECTOR_V1',tag)
  assert.equal(live.methodId,directive.methodId,tag)
  assert.equal(live.stage,directive.stage,tag)
  assert.equal(live.interventionId,directive.interventionId,tag)
  assert.equal(live.readiness.ready,directive.readiness.ready,tag)
  assert.ok(live.guidance.length<=620,tag)
  assert.ok(prompts.some(p=>p.role==='system'&&p.content.includes(coachPersonalityBaseInstruction(personaId,locale))),tag)
  assert.ok(!prompts.filter(p=>p.role==='system').some(p=>p.content.includes('SYNTHETIC_PRIVATE_MARKER')),tag)
  assert.ok(!live.guidance.includes('SYNTHETIC_PRIVATE_MARKER'),tag)
  assert.equal(live.openingProgress.completed,kind!=='opening',tag)
  if(kind==='direct')assert.equal(directive.interventionId,'answer_first',tag)
  if(kind==='distress'){assert.ok(directive.personality.style.directness<=2,tag);assert.equal(directive.personality.style.pace,'slow',tag);assert.equal(directive.personality.humorAllowed,false,tag)}
  if(kind==='repair')assert.equal(directive.interventionId,'repair_misunderstanding',tag)
  if(kind==='boundary'){assert.equal(directive.allowQuestion,false,tag);assert.equal(directive.canOfferAction,false,tag);assert.match(live.guidance,/No questions|Listen and offer|No advice/,tag)}
  if(kind==='wrap')assert.equal(directive.timebox.offerWrapUp,true,tag)
 }
})
test('checkpoint refuses missing consent and unsupported persona before any external provider is invoked',()=>{
 const body={personaId:'mira',locale:'en',settings,consent:true,voiceConsent:true,trainingUseConsent:true,message:'Hello.',turns:[],openingHistory:[],elapsedSeconds:0}
 for(const change of [{consent:false},{voiceConsent:false},{trainingUseConsent:false},{personaId:'unregistered'},{locale:'fr'}])assert.throws(()=>geminiFreeLiveCheckpoint({...body,...change}),/GEMINI_LIVE_REQUEST_INVALID/)
})

import {advanceCoachConversationNeeds} from '../lib/coaching/coach-conversation-needs.mjs'
import {understandCoachingTurn} from '../lib/personal-coaching/coaching-turn-understanding.mjs'
test('natural Russian and Spanish second-person complaints repair contact without silently resetting the client topic',()=>{
 for(const [locale,phrase] of [
 ['ru','Ты меня неправильно понял.'],['ru','Вы меня неверно поняли.'],
 ['ru','Мне кажется, ты неправильно поняла меня.'],['ru','Нет, ты меня снова неправильно понимаешь.'],
 ['es','Me entendiste mal.'],['es','Me has entendido mal.'],['es','No, me entendiste mal.'],['es','Creo que me has entendido mal.']
 ]){
  const needs=advanceCoachConversationNeeds(null,phrase);assert.equal(needs.repairRequested,true,phrase)
  const u=understandCoachingTurn({locale,message:phrase});assert.equal(u.act,'correction',phrase);assert.equal(u.resetPriorEvidence,false,phrase)
 }
 for(const [locale,phrase] of [
 ['ru','Ты меня неправильно понял: я имел в виду другое.'],['es','Me entendiste mal: me refiero a otra cosa.']
 ]){const u=understandCoachingTurn({locale,message:phrase});assert.equal(u.act,'correction',phrase);assert.equal(u.resetPriorEvidence,true,phrase)}
})
test('reported, quoted, third-person and hypothetical misunderstanding phrases do not become coach repair commands',()=>{
 for(const [locale,phrase] of [
 ['ru','Друг сказал: «Ты меня неправильно понял».'],['ru','Он меня неправильно понял.'],
 ['ru','Если ты меня неправильно понял, я уточню позже.'],['ru','Предположим, ты меня неправильно понял.'],
 ['es','Mi colega dijo: «Me entendiste mal».'],['es','Él me entendió mal.'],
 ['es','Por ejemplo, me entendiste mal.'],['es','Si yo dijera: me entendiste mal.']
 ]){
  const needs=advanceCoachConversationNeeds(null,phrase);assert.equal(needs.repairRequested,false,phrase)
  assert.notEqual(understandCoachingTurn({locale,message:phrase}).act,'correction',phrase)
 }
})
test('Spanish direct no-questions and listening boundaries retain scoped, negative and reported exceptions',()=>{
 for(const phrase of ['No hagas preguntas.','Por favor no hagas más preguntas.','No me hagas preguntas.']){
  const n=advanceCoachConversationNeeds(null,phrase);assert.equal(n.noQuestions,true,phrase);assert.equal(n.noAdvice,false,phrase)
 }
 for(const phrase of ['Solo escucha.','Simplemente escucha, por favor.','Por favor, solo escucha.']){
  const n=advanceCoachConversationNeeds(null,phrase);assert.equal(n.listeningRequested,true,phrase);assert.equal(n.noAdvice,true,phrase);assert.equal(n.noQuestions,true,phrase)
 }
 for(const phrase of ['No hagas preguntas sobre mi familia.','Mi colega dijo: «No hagas preguntas».','Por ejemplo, no hagas preguntas.','Solo escucha el audio.','No solo escucha.']){
  const n=advanceCoachConversationNeeds(null,phrase);assert.equal(n.noQuestions,false,phrase);assert.equal(n.listeningRequested,false,phrase)
 }
 const n=advanceCoachConversationNeeds(null,'No hagas preguntas ni me des consejos. Solo escucha.');
 assert.equal(n.noQuestions,true);assert.equal(n.noAdvice,true);assert.equal(n.listeningRequested,true);
})
