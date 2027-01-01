import test from 'node:test'
import {coachModuleVoiceProfiles} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import assert from 'node:assert/strict'
import {approvedGeminiVoice,coachLiveVocalDelivery,coachVocalDelivery,ALEX_LIVE_VOCAL_CONTINUITY,CAESAR_LIVE_VOCAL_CONTINUITY,CAESAR_EN_LIVE_PACING} from '../lib/coaching/gemini-voice-catalog.mjs'
import {CaesarEnglishLivePace,GeminiLivePcmPlayer,bytesToBase64} from '../lib/coaching/gemini-live-transport.mjs'
import {CoachLiveOutputLevel} from '../lib/coaching/coach-live-output.mjs'
import {COACH_LIVE_VOICE_PROFILES,coachLiveVoiceProfile,resolveCoachLiveVoice,normalizeStoredCoachLiveVoice,coachVoiceNumericDirection,coachVoiceDeliveryReceipt,coachEffectiveLivePace} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachIntroAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {greetingSpeechRms,archivedCoachReferenceRms} from '../lib/coaching/coach-presentation-reference.mjs'

test('Alex retains approved identity and explicit slower live-only performance in both modes',()=>{
 for(const locale of ['ru','en'])for(const mode of ['coaching','therapy']){
  const voice=approvedGeminiVoice('alex',locale)
  const live=coachLiveVocalDelivery('alex',locale,voice,mode)
  assert.ok(live.includes(ALEX_LIVE_VOCAL_CONTINUITY))
  assert.match(live,mode==='coaching'?/95–110 words per minute/:/hh-coach-therapy-voice-20261212-v2/)
  assert.ok(!coachVocalDelivery('alex',locale,voice,mode).includes(ALEX_LIVE_VOCAL_CONTINUITY))
 }
 assert.ok(!coachLiveVocalDelivery('alex','ru','Orus').includes(ALEX_LIVE_VOCAL_CONTINUITY))
})
test('established coaches remain anchored to their own recorded presentation',()=>{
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
  if(locale==='en'){
   assert.ok(live.includes(CAESAR_EN_LIVE_PACING));if(mode==='coaching'){assert.match(live,/75–85 words per minute/);assert.match(live,/2–3 seconds/)}else assert.match(live,/hh-coach-therapy-voice-20261212-v2/)
   assert.doesNotMatch(live,/120 words per minute|95 words per minute|80–95 words per minute|0\.6–1\.2 s pauses/)
   assert.ok(!coachVocalDelivery('caesar',locale,voice,mode).includes(CAESAR_EN_LIVE_PACING))
  }else assert.match(live,mode==='coaching'?/80–95 words per minute/:/hh-coach-therapy-voice-20261212-v2/)
  assert.ok(!coachVocalDelivery('caesar',locale,voice,mode).includes(CAESAR_LIVE_VOCAL_CONTINUITY))
 }
 const level=new CoachLiveOutputLevel('caesar')
 assert.equal(level.setReferenceRms(.18),true)
 const quiet=new Float32Array(24000).fill(.04)
 level.push(quiet)
 assert.ok(quiet.at(-1)>.15&&quiet.at(-1)<.19)
})


test('Caesar EN PCM pacing is packet-independent, bounded, resettable and isolated',()=>{
 const input=Float32Array.from({length:2400},(_,i)=>Math.sin(i/12)*.1)
 const whole=new CaesarEnglishLivePace().push(input)
 const split=new CaesarEnglishLivePace(),first=split.push(input.subarray(0,733)),rest=split.push(input.subarray(733))
 assert.deepEqual([...first,...rest],[...whole]);assert.equal(whole.length,Math.ceil(input.length*100/94))
 assert.ok(whole.every(Number.isFinite));split.reset();assert.deepEqual(split.push(input),whole)
 const bytes=new Uint8Array(960),view=new DataView(bytes.buffer)
 for(let i=0;i<480;i++)view.setInt16(i*2,Math.round(Math.sin(i/12)*4000),true)
 for(const [personaId,locale,expected] of [['caesar','en',Math.ceil(480*100/94)],['caesar','ru',480],['alex','en',480],['merlin','ru',Math.ceil(480*25/23)]]){
  let buffer,echo,mirror,rate,start,clears=0
  const ctx={state:'running',currentTime:0,destination:{},createGain:()=>({gain:{value:1},connect(){}}),createBuffer:(_ch,n,hz)=>{rate=hz;buffer=new Float32Array(n);return {duration:n/hz,getChannelData:()=>buffer}},createBufferSource:()=>({connect(){},disconnect(){},start(t){start=t},stop(){}})}
  const player=new GeminiLivePcmPlayer(ctx,{personaId,locale,onScheduledPcm:(samples,t)=>{mirror=samples.slice();assert.equal(t,start)},onPlaybackClear:()=>clears++})
  player.reference.schedule=(samples,t,hz)=>{echo=samples.slice();assert.equal(t,start);assert.equal(hz,24000)}
  assert.equal(player.append(bytesToBase64(bytes)),true);assert.equal(rate,24000);assert.equal(buffer.length,expected)
  assert.deepEqual(buffer,echo);assert.deepEqual(buffer,mirror)
  player.stop();assert.equal(player.playing,false);assert.equal(player.bufferedSamples,0);assert.equal(clears,1)
 }
})

test('all registered voice passports pin archive, approved provider and one numeric prompt block',()=>{
 // Seven pre-module voices retain the legacy contract; Caesar and future modules are source-owned.
 const legacyCoaches=['alex','genie','harry','max','merlin','mira','sofia']
 const expectedPassports=[
  ...legacyCoaches.flatMap(id=>['en','ru'].map(locale=>id+':'+locale+':approved-live')),
  ...coachModuleVoiceProfiles().map(p=>p.personaId+':'+p.locale+':'+(COACH_MODULE_REGISTRY.voiceAdmission(p)??p.admission))
 ].sort()
 assert.equal(new Set(expectedPassports).size,expectedPassports.length)
 assert.equal(new Set(COACH_LIVE_VOICE_PROFILES.map(p=>p.personaId+':'+p.locale)).size,COACH_LIVE_VOICE_PROFILES.length)
 assert.deepEqual(COACH_LIVE_VOICE_PROFILES.map(p=>p.personaId+':'+p.locale+':'+p.admission).sort(),expectedPassports)
 for(const p of COACH_LIVE_VOICE_PROFILES){
  assert.equal(coachIntroAudioPath(p.personaId,p.locale),'/api/coaching/intro/'+p.locale+'/'+p.personaId+'?v='+p.presentationVersion.slice(1))
  assert.ok(p.output.ratePercent>=84&&p.output.ratePercent<=100)
  assert.ok(Math.abs(p.output.pitchShiftSemitones-12*Math.log2(p.output.ratePercent/100))<.01)
  if(p.admission!=='approved-live'){assert.equal(approvedGeminiVoice(p.personaId,p.locale),null);continue}
  assert.equal(approvedGeminiVoice(p.personaId,p.locale),p.voiceName)
  const stored=normalizeStoredCoachLiveVoice({voice_profile_key:p.profileKey,provider_voice_ref:p.voiceName,editorial_status:'approved',profile:JSON.parse(JSON.stringify(p))},p.personaId,p.locale)
  assert.equal(stored.source,'database-verified')
  assert.equal(normalizeStoredCoachLiveVoice({voice_profile_key:p.profileKey,provider_voice_ref:p.voiceName,editorial_status:'approved',profile:{...p,coaching:{...p.coaching,wpmMin:1}}},p.personaId,p.locale),null)
  for(const mode of ['coaching','therapy']){
   const selected=resolveCoachLiveVoice(p.personaId,p.locale,p.voiceName,stored)
   const prompt=coachLiveVocalDelivery(p.personaId,p.locale,p.voiceName,mode,stored)
   const receipt=coachVoiceDeliveryReceipt(p.personaId,p.locale,p.voiceName,mode,stored)
   assert.equal(receipt.source,'database-verified');assert.equal(receipt.wpmMin,coachEffectiveLivePace(p,mode).wpmMin)
   assert.ok(prompt.includes(coachVoiceNumericDirection(selected,mode)))
   assert.equal((prompt.match(/VOICE DELIVERY PROFILE/g)||[]).length,1)
   assert.equal((prompt.match(/words per minute/g)||[]).length,2) // one ordinary and one consented meditation target
   assert.doesNotMatch(prompt,/\d+(?:\.\d+)?[–-]\d+(?:\.\d+)? s pauses/)
   assert.equal(resolveCoachLiveVoice(p.personaId,p.locale,p.voiceName,null).source,'release-pinned')
   assert.ok(!coachVocalDelivery(p.personaId,p.locale,p.voiceName,mode).includes('VOICE DELIVERY PROFILE'))
  }
 }
 assert.equal(coachLiveVoiceProfile('caesar','es'),null)
})


test('Max keeps firm projection and bounded fallback gain before archive calibration',()=>{
 for(const locale of ['ru','en'])for(const mode of ['coaching','therapy'])assert.match(coachLiveVocalDelivery('max',locale,approvedGeminiVoice('max',locale),mode),/Firm, grounded mid-low resonance/)

 for(const locale of ['ru','en']){
  const level=new CoachLiveOutputLevel('max',locale)
  const quiet=new Float32Array(24000).fill(.035);level.push(quiet)
  assert.ok(quiet.at(-1)>.17&&quiet.at(-1)<.2)
  const loud=new Float32Array(24000).fill(.95);level.push(loud)
  assert.ok(loud.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
  assert.equal(level.setReferenceRms(.16),true)
  level.reset();const calibrated=new Float32Array(24000).fill(.04);level.push(calibrated)
  assert.ok(Math.abs(calibrated.at(-1)-.16)<.01)
 }
})


test('immutable stereo archive with chunked transfer is a valid calibration reference',async()=>{
 const left=new Float32Array(24000).fill(.16),right=new Float32Array(24000).fill(.18)
 const context={decodeAudioData:async bytes=>{assert.equal(bytes.byteLength,4);return {numberOfChannels:2,duration:1,sampleRate:24000,getChannelData:i=>i?right:left}}}
 const rms=await archivedCoachReferenceRms(context,'max','ru',async()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2]));c.enqueue(new Uint8Array([3,4]));c.close()}}),{headers:{'content-type':'audio/mpeg'}}))
 assert.ok(Math.abs(rms-.18)<.001)
 const oversized=await archivedCoachReferenceRms(context,'max','en',async()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(1024*1024+1));c.close()}}),{headers:{'content-type':'audio/mpeg'}}))
 assert.equal(oversized,null)
})
