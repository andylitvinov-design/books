import test from 'node:test'
import assert from 'node:assert/strict'
import {createAcquaintanceUtterance,acquaintanceVoiceReply} from '../lib/coaching/acquaintance-course-voice.mjs'

test('only a real speech onset and completed silence window release a private course utterance',()=>{
 const gate=createAcquaintanceUtterance(),silence=new Uint8Array(3200),speech=new Uint8Array(3200).fill(18)
 for(let i=0;i<400;i++)assert.equal(gate.push(silence,false),null)
 assert.equal(gate.push(new Uint8Array(700000),false),null)
 assert.equal(gate.push(speech,true),null)
 for(let i=0;i<7;i++)assert.equal(gate.push(silence,false),null)
 const answer=gate.push(silence,false)
 assert.equal(answer.mimeType,'audio/pcm;rate=16000')
 const bytes=Buffer.from(answer.data,'base64')
 assert.equal(bytes.length,6400+3200+25600)
 assert.deepEqual(bytes.subarray(6400,9600),Buffer.from(speech))
 assert.equal(gate.push(silence,false),null)
})

test('continuous speech is bounded to 20 seconds, and cancelling discards a partial answer',()=>{
 const gate=createAcquaintanceUtterance(),speech=new Uint8Array(32000).fill(45)
 for(let i=0;i<19;i++)assert.equal(gate.push(speech,true),null)
 const answer=Buffer.from(gate.push(speech,true).data,'base64')
 assert.equal(answer.length,640000)
 assert.ok(answer.every(byte=>byte===45))
 assert.equal(gate.push(speech,true),null);gate.clear()
 assert.equal(gate.push(new Uint8Array(32000),false),null)
})

test('approved PCM must match the encounter, private/public voice mode and original review deadline',()=>{
 const deadline=Date.now()+30000
 const audio={mimeType:'audio/pcm;rate=24000',data:'AQIDBA=='}
 const opening={encounterId:'session',voiceMode:'public_prompts',voiceDeadlineAt:deadline,provider:'gemini_live',audio}
 assert.deepEqual(acquaintanceVoiceReply(opening,'session','public_prompts'),{id:'session',deadline,pcm:audio.data})
 const turn={encounter:{id:'session',deadlineAt:deadline+35000},provider:'gemini_live',providerAnswered:true,audio,mode:'ai'}
 assert.deepEqual(acquaintanceVoiceReply(turn,'session','private_dialogue'),{id:'session',deadline,pcm:audio.data})
 for(const [response,id,mode] of [
  [turn,'other','private_dialogue'],[turn,'session','public_prompts'],[opening,'session','private_dialogue'],
  [{...opening,voiceDeadlineAt:Date.now()-1},'session','public_prompts'],[{...opening,providerAnswered:false},'session','public_prompts'],
  [{...opening,audio:{...audio,mimeType:'audio/wav'}},'session','public_prompts'],[turn,'session','unavailable'],
 ])assert.throws(()=>acquaintanceVoiceReply(response,id,mode))
})
