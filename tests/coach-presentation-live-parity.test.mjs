import test from 'node:test'
import assert from 'node:assert/strict'
import {approvedGeminiVoice,coachLiveVocalDelivery,coachVocalDelivery,ALEX_LIVE_VOCAL_CONTINUITY,CAESAR_LIVE_VOCAL_CONTINUITY} from '../lib/coaching/gemini-voice-catalog.mjs'
import {CoachLiveOutputLevel} from '../lib/coaching/coach-live-output.mjs'
import {greetingSpeechRms,archivedCoachReferenceRms} from '../lib/coaching/coach-presentation-reference.mjs'

test('Alex retains approved identity and explicit slower live-only performance in both modes',()=>{
 for(const locale of ['ru','en'])for(const mode of ['coaching','therapy']){
  const voice=approvedGeminiVoice('alex',locale)
  const live=coachLiveVocalDelivery('alex',locale,voice,mode)
  assert.ok(live.includes(ALEX_LIVE_VOCAL_CONTINUITY))
  assert.match(live,/95–110 words per minute/)
  assert.ok(!coachVocalDelivery('alex',locale,voice,mode).includes(ALEX_LIVE_VOCAL_CONTINUITY))
 }
 assert.ok(!coachLiveVocalDelivery('alex','ru','Orus').includes(ALEX_LIVE_VOCAL_CONTINUITY))
})
test('each public coach remains anchored to own recorded presentation',()=>{
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en']){
  const voice=approvedGeminiVoice(id,locale)
  const live=coachLiveVocalDelivery(id,locale,voice)
  assert.ok(live.includes('PRESENTATION VOICE CONTINUITY'))
  assert.ok(live.includes('Keep the approved '+voice+' voice'))
 }
})
test('active speech reference excludes silence and rejects unusable audio',()=>{
 const rate=24000, samples=new Float32Array(rate)
 samples.fill(.18,6000,18000)
 assert.ok(Math.abs(greetingSpeechRms(samples,rate)-.18)<.001)
 assert.equal(greetingSpeechRms(new Float32Array(rate),rate),null)
 const level=new CoachLiveOutputLevel('alex')
 assert.equal(level.setReferenceRms(NaN),false)
 assert.equal(level.setReferenceRms(.18),true)
 const quiet=new Float32Array(rate).fill(.04)
 level.push(quiet)
 assert.ok(quiet.at(-1)>.15&&quiet.at(-1)<.19)
 const loud=new Float32Array(rate).fill(.9)
 level.push(loud)
 assert.ok(loud.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
})
test('only an immutable archived greeting is fetched and decoded; no synthesis on miss',async()=>{
 const sample=new Float32Array(24000).fill(.16)
 const context={decodeAudioData:async()=>({numberOfChannels:1,duration:1,sampleRate:24000,getChannelData:()=>sample})}
 let requested
 const miss=await archivedCoachReferenceRms(context,'alex','ru',async(url,options)=>{
  requested=url;assert.equal(options.redirect,'error')
  return {ok:false}
 })
 assert.equal(miss,null);assert.equal(requested,'/api/coaching/intro/ru/alex?v=4&archive=1')
 const found=await archivedCoachReferenceRms(context,'alex','ru',async()=>({
  ok:true,headers:new Headers({'content-type':'audio/mpeg','content-length':'4'}),arrayBuffer:async()=>new ArrayBuffer(4)
 }))
 assert.ok(Math.abs(found-.16)<.001)
})

test('Caesar keeps the firm presentation style and explicit live pace in both modes',()=>{
 for(const locale of ['ru','en'])for(const mode of ['coaching','therapy']){
  const voice=approvedGeminiVoice('caesar',locale)
  const live=coachLiveVocalDelivery('caesar',locale,voice,mode)
  assert.ok(live.includes(CAESAR_LIVE_VOCAL_CONTINUITY))
  assert.match(live,/80–95 words per minute/)
  assert.ok(!coachVocalDelivery('caesar',locale,voice,mode).includes(CAESAR_LIVE_VOCAL_CONTINUITY))
 }
 const level=new CoachLiveOutputLevel('caesar')
 assert.equal(level.setReferenceRms(.18),true)
 const quiet=new Float32Array(24000).fill(.04)
 level.push(quiet)
 assert.ok(quiet.at(-1)>.15&&quiet.at(-1)<.19)
})
