import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseResume} from '../lib/coaching/native-resume-voice-choice.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

const choices=[
 ['ru','Продолжаем!','continue'],
 ['ru','Да, продолжаем сессию','continue'],
 ['ru','Продолжаем с того места, где остановились','continue'],
 ['ru','Ну, начинаем сначала','restart'],
 ['ru','Начинаем заново','restart'],
 ['ru','Начинаем новую сессию','restart'],
 ['en','Resume where we left off','continue'],
 ['en','Let’s resume','continue'],
 ['en','Let’s begin again','restart'],
 ['ru','Новая сессия','restart'],
 ['ru','Новую сессию!','restart'],
 ['ru','Начать новую сессию','restart'],
 ['ru','Ну, давай новую сессию.','restart'],
 ['ru','Я же уже сказал, новая сессия.','restart'],
 ['ru','Продолжить сессию','continue'],
 ['ru','Продолжение сессии','continue'],
 ['en','New session','restart'],
 ['en','Start a new session','restart'],
 ['en','Continue the session','continue'],
 ['en','Resume the session','continue'],
 [
  "ru",
  "Я же уже сказал, давай заново.",
  "restart"
 ],
 [
  "ru",
  "Я уже сказала, что хочу начать сначала.",
  "restart"
 ],
 [
  "ru",
  "Я тебе уже говорил: давай начнём заново!",
  "restart"
 ],
 [
  "ru",
  "Ну, я же уже сказал, давай заново, пожалуйста.",
  "restart"
 ],
 [
  "ru",
  "Нет, давай заново.",
  "restart"
 ],
 [
  "ru",
  "Давай начнём сначала.",
  "restart"
 ],
 [
  "ru",
  "Я хочу начать заново.",
  "restart"
 ],
 [
  "ru",
  "Я же уже сказал, давай продолжим.",
  "continue"
 ],
 [
  "ru",
  "Я уже сказала, что хочу продолжить.",
  "continue"
 ],
 [
  "en",
  "I already told you, let's start over.",
  "restart"
 ],
 [
  "en",
  "I already said I want to continue.",
  "continue"
 ],
 [
  "en",
  "No, let's start over.",
  "restart"
 ],
 [
  "en",
  "Let's start again.",
  "restart"
 ]
]
const ambiguous=[
 ['ru','Начинаем или продолжаем сессию?'],
 ['ru','Начинаем'],
 ['ru','Мы не продолжаем'],
 ['ru','Начинаем заново или продолжаем'],
 ['ru','Продолжаем?'],
 ['en','Let’s resume or begin again'],
 ['en','Can we begin again?'],
 ['ru','Новая сессия?'],
 ['ru','Не хочу новую сессию'],
 ['ru','Новая сессия или продолжение'],
 ['ru','«новая сессия»'],
 ['en','New session?'],
 ['en','Do not start a new session'],
 ['en','New session or continue'],
 [
  "ru",
  "Я же уже сказал, не давай заново"
 ],
 [
  "ru",
  "Я же уже сказал, давай заново или продолжим"
 ],
 [
  "ru",
  "Я же уже сказал, давай заново?"
 ],
 [
  "ru",
  "Я же уже сказал, может заново"
 ],
 [
  "ru",
  "Я же уже сказал, «давай заново»"
 ],
 [
  "ru",
  "Я же уже сказал, да"
 ],
 [
  "ru",
  "Я же уже сказал, что не хочу продолжить"
 ],
 [
  "ru",
  "Если я сказал давай заново"
 ],
 [
  "ru",
  "Я не говорил давай заново"
 ],
 [
  "en",
  "I already said don't start over"
 ],
 [
  "en",
  "I already said start over or continue"
 ],
 [
  "en",
  "I already said 'start over'"
 ],
 [
  "en",
  "I already said yes"
 ],
 [
  "en",
  "I already told you, maybe start over"
 ]
]

test('Phase 0 accepts complete natural explicit choices including repeated requests',()=>{
 for(const [locale,phrase,expected] of choices){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true}),expected,phrase)
  assert.equal(chooseResume(phrase,locale),null,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,rejected:true}),null,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowContinue:false}),expected==='restart'?'restart':null,phrase)
 }
})
test('Phase 0 reminder never authorizes a question, quote, alternative, negation or ambiguous yes',()=>{
 for(const [locale,phrase] of ambiguous){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,continueOffered:true}),null,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowContinue:false}),null,phrase)
 }
})
test('a verified restart suppresses the repeated provider question instead of playing it',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteSentFrame(.05,60)
 assert.equal(gate.userSpeech,true)
 const select=text=>chooseResume(text,'ru',{humanSpeech:gate.userSpeech})
 const text='Я же уже сказал, давай заново.'
 const packet={inputTranscription:{text,finished:true},outputTranscription:{text:'Хотите продолжить с того места, где остановились?'},turnComplete:true}
 const result=gate.filterNavigationReply(packet,['audio'],1,select)
 assert.deepEqual(result.audio,[])
 assert.equal(result.content.outputTranscription,undefined)
 assert.equal(result.delivered,false)
 assert.equal(select(text),'restart')
})

test('expired recovery asks for an explicit restart command, not an unbound yes',()=>{
 for(const [locale,affirmatives,explicit] of [
  ['ru',['да','да пожалуйста','да конечно','yes','yes please'],'новая сессия'],
  ['en',['yes','yes please','yes of course','да','да конечно'],'start a new session']
 ]){
  const context={humanSpeech:true,allowContinue:false,allowBilingual:true}
  for(const phrase of affirmatives){
   assert.equal(chooseResume(phrase,locale,context),null,locale+' '+phrase)
   assert.equal(chooseResume(phrase,locale,{...context,continueOffered:true}),null,'stale continuation invitation '+phrase)
  }
  assert.equal(chooseResume(explicit,locale,context),'restart')
  assert.equal(chooseResume(explicit,locale,{...context,humanSpeech:false}),null)
  assert.equal(chooseResume(explicit,locale,{...context,rejected:true}),null)
 }
 assert.equal(chooseResume('yes','en',{humanSpeech:true,allowContinue:true,continueOffered:true}),'continue')
 assert.equal(chooseResume('да','ru',{humanSpeech:true,allowContinue:true,continueOffered:true}),'continue')
})

test('expired Phase 0 never emits restart on an acknowledgement-like bare yes',async()=>{
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const {resumeChoiceText,directResumeAcknowledgementText}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const [locale,yes,command] of [['ru','Да','Новая сессия'],['en','Yes','New session']]){
  const invitation=resumeChoiceText(locale,'merlin',false,false,null)
  const ack=directResumeAcknowledgementText(locale,'restart')
  const gate=createNativePhaseZeroSpeechGate()
  const send=(content,audio,mode)=>gate.filter({content,audio},{locale,invitation,mode,select:row=>chooseResume(row.text,locale,{humanSpeech:true,allowContinue:false,allowBilingual:true}),now:1})
  assert.deepEqual(send({turnComplete:true,outputTranscription:{text:invitation}},['intro'],'invite').audio,['intro'])
  const uncertain=send({turnComplete:true,inputTranscription:{text:yes,finished:true},outputTranscription:{text:ack}},['false-ack'],'reply')
  assert.equal(uncertain.action,null)
  assert.deepEqual(uncertain.audio,[])
  const valid=send({turnComplete:true,inputTranscription:{text:command,finished:true},outputTranscription:{text:ack}},['valid-ack'],'reply')
  assert.equal(valid.action,'restart');assert.deepEqual(valid.audio,['valid-ack'])
 }
})
