import test from 'node:test'
import assert from 'node:assert/strict'
import {geminiLivePcmMessage,isGeminiLivePcmMessage,readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'

test('the course player and acquaintance relay accept the same bounded incremental microphone PCM',()=>{
 const pcm=Uint8Array.of(1,2,3,4)
 const frame=geminiLivePcmMessage(pcm)
 assert.deepEqual(frame,{realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:'AQIDBA=='}}})
 assert.equal(isGeminiLivePcmMessage(frame),true)
 assert.equal(isGeminiLivePcmMessage(geminiLivePcmMessage(new Uint8Array(16000))),true)
 for(const packet of [
  {realtimeInput:{text:'browser supplied text'}},
  {setup:{model:'other'}},
  {realtimeInput:{audio:{data:'AQ==',mimeType:'audio/pcm;rate=16000'}}},
  {realtimeInput:{audio:{data:'AQIDBA==',mimeType:'audio/wav'}}},
  {realtimeInput:{audio:{data:Buffer.alloc(16002).toString('base64'),mimeType:'audio/pcm;rate=16000'}}},
 ])assert.equal(isGeminiLivePcmMessage(packet),false)
})

test('the shared Live receiver exposes PCM immediately, before the provider finishes speaking',()=>{
 const frame=readGeminiLiveServerMessage(JSON.stringify({serverContent:{
  inputTranscription:{text:'My voice',finished:false},
  modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQIDBA=='}}]},
  outputTranscription:{text:'How can I support you?'},
 }}))
 assert.deepEqual(frame.audio,['AQIDBA=='])
 assert.equal(frame.output,'How can I support you?')
 assert.equal(frame.input,null)
 assert.equal(frame.interim,'My voice')
 assert.equal(frame.turnComplete,false)
})
