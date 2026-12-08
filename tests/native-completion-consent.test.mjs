import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeCompletionGate,nativeCompletionInstruction} from '../lib/coaching/native-completion-consent.mjs'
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
