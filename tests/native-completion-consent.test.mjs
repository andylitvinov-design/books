import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeCompletionGate,nativeCompletionInstruction,nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import {EXPRESS_RELAX_LIVE_COACH_IDS} from '../lib/coaching/express-dialogue-timing.mjs'
import {livePracticeBudget as expressPracticeBudget,livePracticeTiming as expressTimingForCoach} from '../lib/coaching/express-live-practice-quality.mjs'
import {createAntiStressGuidedVoicePacer} from '../lib/coaching/anti-stress-guided-voice.mjs'
import {nativeRehearsalProtocolSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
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

test('new runtime does not return before full two minutes and never starts late',()=>{
 const invite=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'merlin'}).fields.find(f=>f.id==='practice_permission').question
 const start=(elapsed,remaining)=>{
  const p=createAntiStressGuidedVoicePacer('anti_stress_mini','en',{coachId:'merlin',canStart:()=>true,qualityRuntime:true})
  p.noteAudio();p.observe({outputTranscription:{text:invite},turnComplete:true},1000,elapsed-1,remaining+1);p.playbackEnd(1200)
  p.observe({inputTranscription:{text:'Yes'},turnComplete:true},2000,elapsed,remaining)
  p.noteAudio();p.observe({outputTranscription:{text:'A quiet moment.'},turnComplete:true},3000,elapsed+1,remaining-1);p.playbackEnd(4000)
  return p
 }
 const late=start(146,154);assert.equal(late.nextCue(60000,204,96),null)
 const early=start(145,155)
 assert.equal(early.nextCue(40000,183,117),null)
 assert.match(early.nextCue(121999,264,36)?.realtimeInput.text||'',/cue 2 of 3/)
 const full=start(145,155)
 assert.match(full.nextCue(122000,265,35)?.realtimeInput.text||'',/return-to-the-room/)
})

test('explicit stop is sufficient without another question',()=>{
 const gate=createNativeCompletionGate('ru')
 gate.observe([client('хочу завершить практику')])
 assert.equal(gate.confirmed(),true)
 gate.reset()
 gate.observe([client('не хочу завершить практику')])
 assert.equal(gate.confirmed(),false)
 gate.observe([coach('Готовы ли вы завершить практику?')],{turnComplete:true})
 gate.observe([client('остановите практику')])
 assert.equal(gate.confirmed(),true)
})
test('feedback is not a closed saved attempt without explicit finish',()=>{
 const spec={compactExpress:true,fields:[{id:'practice_permission',options:[{value:'yes'},{value:'no'}]}]}
 const permitted={rows:[{fieldId:'practice_permission',status:'candidate',value:'yes'}]}
 const declined={rows:[{fieldId:'practice_permission',status:'candidate',value:'no'}]}
 assert.equal(nativeCompletionCheckpoint(spec,permitted,'complete',false),'practice_feedback')
 assert.equal(nativeCompletionCheckpoint(spec,permitted,'complete',true),'complete')
 assert.equal(nativeCompletionCheckpoint(spec,declined,'complete',false),'complete')
 assert.equal(nativeCompletionCheckpoint(spec,permitted,'neutral_anchor',false),'neutral_anchor')
})

test('owner reproduction: repeated final readiness is one confirmation even with a redundant coach question',()=>{
 const gate=createNativeCompletionGate('ru',{coaching:true})
 gate.observe([client('Хочу закончить сессию'),coach('Спасибо. Готовы ли вы завершить сессию? ')],{turnComplete:true})
 assert.equal(gate.confirmed(),false)
 assert.equal(gate.awaitingConfirmation(),true)
 gate.observe([client('Готов. Так готов.'),coach('Спасибо за разговор. Всего доброго. Готовы ли вы завершить сессию?')],{turnComplete:true})
 assert.equal(gate.confirmed(),true)
 assert.equal(gate.awaitingConfirmation(),false)
})
for(const [locale,question,repeat,negative,request,hardStop] of [
 ['ru','Вы готовы завершить сессию?','Да, да, готов','Да, но хочу продолжить','Хочу закончить сессию','Стоп'],
 ['en','Are you ready to end the session?','Yes, yes, ready','Yes, but continue','I want to end the session','Stop'],
 ['es','¿Estás lista para terminar la sesión?','Sí, sí, estoy lista','Sí, pero quiero continuar','Quiero terminar la sesión','Pare']
]){
 test(locale+' coaching close: one audible question, explicit answer, urgent stop',()=>{
  const gate=createNativeCompletionGate(locale,{coaching:true})
  gate.observe([client(request)])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true,coachAudio:false})
  assert.equal(gate.awaitingConfirmation(),false)
  gate.observe([client(repeat)])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  assert.equal(gate.awaitingConfirmation(),true)
  gate.observe([client(negative)])
  assert.equal(gate.confirmed(),false)
  gate.observe([coach(question)],{turnComplete:true})
  gate.observe([client(repeat,true),coach(question)],{turnComplete:true})
  assert.equal(gate.confirmed(),false)
  assert.equal(gate.awaitingConfirmation(),true)
  gate.observe([client(repeat),coach(question)],{turnComplete:true})
  assert.equal(gate.confirmed(),true)
  assert.equal(gate.awaitingConfirmation(),false)
  gate.reset()
  gate.observe([client(hardStop)])
  assert.equal(gate.confirmed(),true)
  assert.match(nativeCompletionInstruction(locale,{coaching:true}),/do not ask for confirmation again/)
 })
}

for(const [locale,question,answer,thanks,repeated,decline] of [
 ['ru','Готовы ли вы завершить сессию?','Готов. Так готов.','Спасибо за разговор. До встречи!','Спасибо. Готовы ли вы завершить сессию?','Нет'],
 ['en','Are you ready to finish the session?','Yes','Thank you. Take care!','Thank you. Are you ready to finish the session','No'],
 ['es','¿Está listo para terminar la sesión?','Sí','Gracias por la conversación. Hasta pronto.','Gracias. ¿Está listo para terminar la sesión?','No']
]){
 test(locale+' closure buffers only the final reply and withholds duplicate confirmation before playback',()=>{
  const gate=createNativeCompletionGate(locale,{coaching:true})
  const ordinary={content:{outputTranscription:{text:'ordinary'}},audio:['abc']}
  assert.equal(gate.filterClosingReply(ordinary,{humanSpeech:true}),ordinary)
  for(const [spoken,valid] of [[thanks,true],[repeated,false]]){
   gate.reset()
   gate.observe([coach(question)],{turnComplete:true})
   const first=gate.filterClosingReply({content:{inputTranscription:{text:answer,finished:true},outputTranscription:{text:spoken}},audio:['first']},{humanSpeech:true})
   assert.deepEqual(first.audio,[])
   assert.equal(first.content.outputTranscription,undefined)
   const last=gate.filterClosingReply({content:{turnComplete:true},audio:['last']},{humanSpeech:true})
   assert.deepEqual(last.audio,valid?['first','last']:[])
   assert.equal(last.content.outputTranscription?.text,valid?spoken:undefined)
   gate.observe([client(answer),...(valid?[coach(spoken)]:[])],{turnComplete:true,coachAudio:valid})
   assert.equal(gate.confirmed(),true)
   if(!valid){
    const retry=gate.filterClosingReply({content:{outputTranscription:{text:thanks},turnComplete:true},audio:['retry']},{retry:true})
    assert.deepEqual(retry.audio,['retry'])
    assert.equal(retry.content.outputTranscription.text,thanks)
   }
  }
  gate.reset();gate.observe([coach(question)],{turnComplete:true})
  const negative=gate.filterClosingReply({content:{inputTranscription:{text:decline,finished:true},outputTranscription:{text:question},turnComplete:true},audio:['normal']},{humanSpeech:true})
  assert.deepEqual(negative.audio,['normal'])
  gate.observe([client(decline)],{turnComplete:true})
  assert.equal(gate.confirmed(),false)
 })
}
test('interim or rejected closure speech is not completion and a reset discards buffered PCM',()=>{
 const gate=createNativeCompletionGate('ru',{coaching:true})
 gate.observe([coach('Готовы ли вы завершить сессию?')],{turnComplete:true})
 gate.filterClosingReply({content:{inputTranscription:{text:'Готов',finished:false},outputTranscription:{text:'Спасибо'},},audio:['old']},{humanSpeech:true})
 gate.reset()
 const ordinary={content:{outputTranscription:{text:'Продолжаем'}},audio:['new']}
 assert.equal(gate.filterClosingReply(ordinary,{humanSpeech:true}),ordinary)
 assert.equal(gate.confirmed(),false)
})
