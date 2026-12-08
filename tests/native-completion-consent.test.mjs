import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeCompletionGate,nativeCompletionInstruction} from '../lib/coaching/native-completion-consent.mjs'
import {expressPracticeBudget,expressTimingForCoach,EXPRESS_RELAX_LIVE_COACH_IDS} from '../lib/coaching/express-dialogue-timing.mjs'
const coach=text=>({role:'coach',text}),client=(text,rejected=false)=>({role:'client',text,rejected})
for(const [locale,question,affirm] of [['ru','Готовы ли вы завершить практику?','Да, готов'],['en','Are you ready to finish the practice?','Yes'],['es','¿Está listo para terminar la práctica?','Sí']]){
 test(locale+' closure needs a distinct admitted human answer',()=>{
  const gate=createNativeCompletionGate(locale)
  gate.observe([client(affirm),coach('Thanks!')],{turnComplete:true})
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  gate.observe([client('короткая')])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  gate.observe([client(affirm,true)])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  gate.observe([client(affirm),coach('Thanks!')],{turnComplete:true})
  assert.equal(gate.confirmed(),true)
  gate.observe([client('No')])
  assert.equal(gate.confirmed(),false)
  gate.reset()
  gate.observe([coach(question)],{turnComplete:true,coachAudio:false})
  gate.observe([client(affirm)])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  gate.observe([],{interrupted:true})
  gate.observe([client(affirm)])
  assert.equal(gate.confirmed(),false)
  assert.ok(nativeCompletionInstruction(locale).includes(question))
 })
}
test('feedback after a completion question is not confirmation',()=>{
 const gate=createNativeCompletionGate('ru')
 gate.observe([coach('Готовы ли вы завершить практику?')],{turnComplete:true})
 gate.observe([client('Да, но хочу продолжить')])
 assert.equal(gate.confirmed(),false)
})

for(const id of EXPRESS_RELAX_LIVE_COACH_IDS)test(id+' reserves a minimum two-minute guided practice and closure',()=>{
 assert.equal(expressTimingForCoach(id).minPracticeSeconds,120)
 assert.equal(expressPracticeBudget(145,155,id),120)
 assert.equal(expressPracticeBudget(146,154,id),null)
 assert.equal(expressPracticeBudget(110,190,id),155)
})
