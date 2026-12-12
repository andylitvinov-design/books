import test from 'node:test'
import assert from 'node:assert/strict'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {EXPRESS_RELAX_LESSONS,expressRelaxDialogueOpening} from '../lib/coaching/express-relax.mjs'

// 24 kHz mono PCM16, 250 ms per base64 packet. No provider or timer needed.
const a='A'.repeat(16000),b='B'.repeat(16000)
function conversation(coachId='mira',locale='ru'){
 const gate=new NativeCoachInputGate()
 const welcome=expressRelaxDialogueOpening(coachId,locale)
 gate.noteCompletedRows([{role:'coach',text:welcome}],0)
 gate.finishCoachTurn()
 const speak=(content,audio=[])=>{
  const reply=gate.filterHumanReply(content,audio,1)
  return gate.filterOpeningReplay(reply.content,reply.audio)
 }
 const answer=locale==='ru'?'Я чувствую напряжение в плечах.':'I feel tension in my shoulders.'
 return {gate,welcome,speak,answer}
}

test('verified Mini replies with late output captions start within the ordinary PCM budget',()=>{
 for(const coach of new Set(['caesar',...EXPRESS_RELAX_LESSONS.map(lesson=>lesson.coachId)]))for(const locale of ['en','ru']){
  const {gate,speak,answer}=conversation(coach,locale)
  assert.ok(gate.openingPrefix)
  for(const early of [true,false]){
   gate.noteSentFrame(.03,64)
   const final={inputTranscription:{text:answer,finished:true}}
   if(early)speak(final)
   assert.equal(speak({modelTurn:{}},[a]).audio.length,0)
   const buffered=speak({modelTurn:{}},[b])
   if(!early)assert.equal(buffered.audio.length,0,'audio alone never opens a verified turn')
   const reply=early?buffered:speak(final)
   assert.equal(reply.audio.length,2,coach+' '+locale)
   assert.deepEqual(reply.audio,[a,b])
   assert.deepEqual(speak({outputTranscription:{text:'...'}},['next']).audio,['next'])
   assert.deepEqual(speak({turnComplete:true}).audio,[])
   gate.finishCoachTurn()
  }
 }
})

test('a possible greeting replay, app cue or unverified answer never gets the verified shortcut',()=>{
 const {gate,speak,answer,welcome}=conversation()
 gate.beginCoachTurn()
 assert.equal(speak({modelTurn:{}},[a,b]).audio.length,0)
 assert.equal(speak({outputTranscription:{text:welcome},turnComplete:true}).audio.length,0)
 gate.finishCoachTurn()
 gate.noteSentFrame(.03,64)
 speak({inputTranscription:{text:answer,finished:true}})
 assert.equal(speak({outputTranscription:{text:'Рада нашей'}},[a,b]).audio.length,0)
 assert.equal(speak({outputTranscription:{text:welcome},turnComplete:true}).audio.length,0)
 gate.finishCoachTurn()
 gate.noteSentFrame(.03,64)
 assert.equal(speak({inputTranscription:{text:answer,finished:false}},[a,b]).audio.length,0)
 assert.equal(speak({inputRejected:true,turnComplete:true}).audio.length,0)
})
