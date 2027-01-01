import test from 'node:test'
import assert from 'node:assert/strict'
import {readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'
const part=data=>({inlineData:{mimeType:'audio/pcm;rate=24000',data}})
const wire=(parts,extra={})=>JSON.stringify({serverContent:{modelTurn:{parts},...extra}})
test('empty provider PCM placeholders are not playable media or reply onset',()=>{
 const empty=readGeminiLiveServerMessage(wire([part('')],{turnComplete:true,outputTranscription:{text:' synthetic'}}),'en')
 assert.deepEqual(empty.audio,[])
 assert.equal(empty.turnComplete,true)
 assert.equal(empty.output,' synthetic')
})
test('empty PCM does not interrupt an otherwise valid provider audio packet',()=>{
 const payload=wire([part(''),part('AAA='),part(''),part('AQI=')])
 for(const raw of [payload,new TextEncoder().encode(payload).buffer])
  assert.deepEqual(readGeminiLiveServerMessage(raw,'en').audio,['AAA=','AQI='])
})
test('large nonempty PCM still fails closed, not silently treated as a placeholder',()=>{
 assert.throws(()=>readGeminiLiveServerMessage(wire([part('A'.repeat(320004))]),'en'),/GEMINI_LIVE_AUDIO_INVALID/)
})
