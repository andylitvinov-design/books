import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativeCompletionGate} from '../lib/coaching/native-completion-consent.mjs'
import {deepRestStandaloneFinishTurn} from '../lib/coaching/express-deep-rest.mjs'
const question='Спасибо за обратную связь. Скажи, готов завершить эту практику сейчас?'
const heard=(text,role='coach')=>({role,text})
test('Max: one real response to the informal readiness question completes the same session',()=>{
 const gate=createNativeCompletionGate('ru',{deepRest:true})
 gate.observe([heard('Чувствую себя спокойнее.','client'),heard(question)],{turnComplete:true,coachAudio:true})
 assert.equal(gate.confirmed(),false)
 assert.equal(gate.awaitingConfirmation(),true)
 gate.observe([heard('Да, готов.','client')],{turnComplete:true})
 assert.equal(gate.confirmed(),true)
})
test('Max: no completion on feedback, declined/ambiguous, inaudible or quoted prompt',()=>{
 for(const [prompt,audio,answer] of [
  [question,false,'Да'],[question,true,'Чувствую себя спокойнее.'],[question,true,'Да, но продолжим'],[question,true,'Нет'],['Например, «Скажи, готов завершить эту практику сейчас?»',true,'Да'],['Как тебе? Скажи, готов завершить эту практику сейчас?',true,'Да'],['Отметьте напряжение от нуля до десяти. Скажи, готов завершить эту практику сейчас?',true,'Да'],
 ]){
  const gate=createNativeCompletionGate('ru',{deepRest:true})
  gate.observe([heard(prompt)],{turnComplete:true,coachAudio:audio})
  gate.observe([heard(answer,'client')],{turnComplete:true})
  assert.equal(gate.confirmed(),false,[prompt,answer].join(' / '))
 }
 assert.equal(deepRestStandaloneFinishTurn('Готовы завершить эту практику сейчас?','ru'),true)
})
test('green chat uses one interior scroller and does not scroll the page on entry or protocol review',()=>{
 const src=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(src,/chatOpen&&createPortal\(<dialog[^>]*data-native-chat-screen/)
 assert.match(src,/chatOpen&&dialog\?\.isConnected&&!dialog\.open\)dialog\.showModal\(\)/)
 assert.match(css,/\.nativeChatScreen:not\(\[open\]\)\{display:none\}/)
 assert.match(src,/data-native-chat-scroll[\s\S]*?data-coach-live-transcript[\s\S]*?<\/div>\s*<div className=\{styles.nativeChatFooter\}/)
 assert.doesNotMatch(src,/scrollIntoView/)
 assert.match(src,/chatOpen&&chatFollowsLatest.current&&chatBodyRef.current/)
 assert.match(src,/showNativeChat\(true\)/)
 assert.match(css,/\bposition:fixed;inset:0;z-index:1000;min-height:0;overflow:hidden/)
 assert.match(css,/\.nativeChatBody\{[^}]+overflow:auto;overscroll-behavior:contain/)
})
test('the existing completion handoff thanks the client and retains the next coach portrait',()=>{
 const modal=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 assert.match(modal,/title:'Спасибо за сессию'/)
 assert.match(modal,/data-next-coach-portrait=\{target.coachId\}/)
 assert.match(modal,/data-express-relax-next-link/)
})
