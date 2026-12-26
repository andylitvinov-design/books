import test from 'node:test'
import assert from 'node:assert/strict'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

const accepted={inputTranscription:{text:'Ну давай.',finished:true}}
function frame(g,level,ms,at){g.noteSentFrame(level,ms,at)}

test('already-sent short speech survives a brief unvoiced phonetic gap and keeps its exact ASR',()=>{
 const g=new NativeCoachInputGate()
 frame(g,.009,24,24);frame(g,.002,16,40);frame(g,.009,24,64)
 assert.equal(g.userSpeech,true,'48 ms of genuinely transmitted voice must survive a 16 ms gap')
 assert.equal(g.observedContent(accepted).inputTranscription?.text,'Ну давай.')
 assert.equal(g.rejectUnsolicited({audio:['test'],output:'Okay',turnComplete:false}),false)
 const reply=g.filterHumanReply({...accepted,outputTranscription:{text:'Хорошо.'}},['test'],100)
 assert.deepEqual(reply.audio,['test'],'a real settled short caption may release the reply')
})

test('silence, separated spikes, missing frames and resets cannot be combined into evidence',()=>{
 for(const frames of [
  [[.002,32,32],[.002,32,64],[.002,32,96]],
  [[.009,24,24],[.001,40,64],[.009,24,88]],
  [[.009,24,24],[.009,24,250]],
  [[.009,16,16],[.001,24,40],[.009,16,56],[.001,24,80],[.009,16,96]],
 ]){
  const g=new NativeCoachInputGate();for(const args of frames)frame(g,...args)
  assert.equal(g.userSpeech,false)
  assert.equal(g.observedContent(accepted).inputTranscription,undefined)
 }
 const g=new NativeCoachInputGate();frame(g,.009,24,24);g.finishCoachTurn();frame(g,.009,24,48)
 assert.equal(g.userSpeech,false)
 const h=new NativeCoachInputGate();frame(h,.009,24,24);h.resetTransport(25);frame(h,.009,24,48)
 assert.equal(h.userSpeech,false)
})
