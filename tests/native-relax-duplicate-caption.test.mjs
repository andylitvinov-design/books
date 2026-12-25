import test from 'node:test'
import assert from 'node:assert/strict'
import {filterGeminiSessionInput} from '../lib/coaching/gemini-live-transport.mjs'
import {createAntiStressObservedTranscript} from '../lib/coaching/anti-stress-observed-transcript.mjs'
test('an identical interim echo in the same provider envelope must not invalidate an explicit final caption',()=>{
 for(const [locale,text] of [['ru','Немного напряжён'],['en','A little tense']]){
  const packet={inputTranscription:{text,finished:true},interimInputTranscription:{text},turnComplete:true}
  const filtered=filterGeminiSessionInput(packet,locale,{markRejected:true})
  assert.equal(filtered.interimInputTranscription,undefined)
  const rows=createAntiStressObservedTranscript().observe(filtered,10)
  assert.deepEqual(rows,[{role:'client',text,atMs:10}])
  assert.equal(packet.interimInputTranscription.text,text)
 }
})
test('a divergent interim, unfinished input or rejection is never promoted to a final answer',()=>{
 const text='Немного напряжён'
 for(const packet of [
  {inputTranscription:{text,finished:true},interimInputTranscription:{text:'Очень напряжён'},turnComplete:true},
  {inputTranscription:{text,finished:false},interimInputTranscription:{text},turnComplete:true},
  {inputTranscription:{text,finished:true,startOffset:'1s'},interimInputTranscription:{text,startOffset:'2s'},turnComplete:true},
  {inputTranscription:{text,finished:true},interimInputTranscription:{text},inputRejected:true,turnComplete:true}
 ]){
  const filtered=filterGeminiSessionInput(packet,'ru',{markRejected:true})
  const row=createAntiStressObservedTranscript().observe(filtered,10)[0]
  assert.equal(row?.rejected,true)
 }
})
