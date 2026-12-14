import test from 'node:test'
import assert from 'node:assert/strict'
import {coachEditorialRecording,coachEditorialRecordingClip,coachEditorialRecordingKey} from '../lib/coaching/coach-editorial-recordings.mjs'
import {coachGreetingObjectKey,isMp3Bytes} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {geminiCoachTtsConfig,synthesizeGeminiCoachEditorialClip} from '../lib/coaching/gemini-coach-tts.mjs'
import {composeShortEditorialRecording,validShortEditorialRecordingWav} from '../lib/coaching/coach-editorial-recording-audio.mjs'
import {encodeShortEditorialRecordingMp3} from '../lib/coaching/coach-greeting-mp3.mjs'
const id='cleopatra-ra-hymn-v1',locale='ru',item=coachEditorialRecording(id,locale)
const config=geminiCoachTtsConfig({HH_GEMINI_FREE_API_KEY:'AIza'+'A'.repeat(35),HH_MY_COACH_GEMINI_TTS_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true'},'gemini_tts_free')
function fixture(sec=22,silent=false){
 const n=sec*24000,b=Buffer.alloc(44+n*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(24000,24);b.writeUInt32LE(48000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40)
 if(!silent)for(let i=0;i<n;i++)b.writeInt16LE(Math.round(6000*Math.sin(i*2*Math.PI*440/24000)),44+i*2)
 return b
}
test('fixed exact identity independent of Live',()=>{
 assert.equal(item.voiceName,'Callirrhoe');assert.equal(item.voiceVersion,'v16');assert.equal(item.segments.length,3)
 for(const l of ['en','es','__proto__','RU'])assert.equal(coachEditorialRecording(id,l),null)
 for(const i of [-1,3,0.5,'0'])assert.equal(coachEditorialRecordingClip(id,locale,i),null)
 assert.equal(coachGreetingObjectKey('cleopatra',locale,item.version),'editorial-recordings/editorial-ra-hymn-v1/ru/cleopatra.mp3')
 assert.equal(coachEditorialRecordingKey('carmen',locale,item.version),null)
})
test('free provider receives only source-owned text and voice',async()=>{
 const calls=[],fetcher=async(url,req)=>{calls.push(JSON.parse(req.body));return Response.json({output_audio:{data:fixture(1).toString('base64')}})}
 for(const args of [{locale:'es'},{id:'unknown'},{index:3},{config:{...config,provider:'gemini_tts_paid'}}])await assert.rejects(synthesizeGeminiCoachEditorialClip({config,id,locale,index:0,fetcher,...args}))
 assert.equal(calls.length,0)
 await synthesizeGeminiCoachEditorialClip({config,id,locale,index:1,fetcher,text:'private',voiceName:'Other'})
 assert.equal(calls[0].store,false);assert.equal(calls[0].input[0].content[0].text,item.segments[1]);assert.equal(calls[0].generation_config.speech_config[0].voice,'Callirrhoe')
})
test('actual PCM gaps and short MP3 encoder',async()=>{
 const r=composeShortEditorialRecording([fixture(),fixture(),fixture()],id,locale)
 assert.ok(validShortEditorialRecordingWav(r.wav,r.tempo));assert.ok(r.wav.subarray(44+22*48000,44+27*48000).every(v=>v===0))
 assert.throws(()=>composeShortEditorialRecording([fixture(22,true),fixture(),fixture()],id,locale),/SILENT/)
 assert.throws(()=>composeShortEditorialRecording([fixture(7),fixture(7),fixture(7)],id,locale),/INVALID/)
 assert.ok(isMp3Bytes(await encodeShortEditorialRecordingMp3(r)))
})
