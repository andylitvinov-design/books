import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseResume as choose,resumeChoiceCue as cue,sameResume as same} from '../lib/coaching/native-resume-voice-choice.mjs'
test('explicit microphone evidence is required',()=>{
 for(const [locale,phrase,expected] of [['ru','Продолжим!','continue'],['ru','Начнём заново','restart'],['en','Continue please','continue'],['en',"Let's start over",'restart']]){
  assert.equal(choose(phrase,locale,{humanSpeech:true}),expected)
  assert.equal(choose(phrase,locale),null)
  assert.equal(choose(phrase,locale,{humanSpeech:true,rejected:true}),null)
 }
 for(const text of ['да','не продолжим','продолжим или начнем заново','не знаю',''])assert.equal(choose(text,'ru',{humanSpeech:true}),null)
 assert.equal(choose('продолжим','ru',{humanSpeech:true,allowContinue:false}),null)
 assert.equal(choose('начнем заново','ru',{humanSpeech:true,allowContinue:false}),'restart')
})
test('application-owned localized cue',()=>{
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max']){
  const packet=cue(locale,coach)
  assert.equal(packet.clientContent.turnComplete,true)
  assert.match(packet.clientContent.turns[0].parts[0].text,/NOT HUMAN SPEECH OR CONSENT/)
 }
 assert.match(cue('ru','mira').clientContent.turns[0].parts[0].text,/Рада вас видеть/)
})
test('stale checkpoint does not match',()=>{
 const x={kind:'resume',entry:{id:'a',revision:2},cursor:'start_permission',remaining:96}
 assert.equal(same(x,JSON.parse(JSON.stringify(x))),true)
 assert.equal(same(x,{...x,entry:{id:'a',revision:3}}),false)
 assert.equal(same(x,{...x,remaining:95}),false)
})
