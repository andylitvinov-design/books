import test from 'node:test'
import assert from 'node:assert/strict'
import {composeProfileMeditationWav,validProfileMeditationPcm} from '../lib/coaching/coach-profile-meditation-audio.mjs'
import {validCoachWav} from '../lib/coaching/gemini-coach-tts.mjs'
import {profileMeditation,PROFILE_MEDITATION_GAPS_SECONDS} from '../lib/coaching/coach-profile-meditations.mjs'
import {coachAudioModeForCourse,coachAudioDirection} from '../lib/coaching/coach-audio-profiles.mjs'
import {coachVocalDelivery,approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {readFileSync} from 'node:fs'

function clip(seconds,amplitude=1800){
 const count=seconds*24000,buffer=Buffer.alloc(44+count*2)
 buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8)
 buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22)
 buffer.writeUInt32LE(24000,24);buffer.writeUInt32LE(48000,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34)
 buffer.write('data',36);buffer.writeUInt32LE(count*2,40)
 for(let i=0;i<count;i++)buffer.writeInt16LE(i%2?amplitude:-amplitude,44+i*2)
 return buffer
}
const segments=profileMeditation('en','mira').segments
test('three validated clips produce real deterministic 12/15/3 second silent intervals',()=>{
 const result=composeProfileMeditationWav([clip(40),clip(40),clip(40)],segments)
 assert.equal(result.tempo,1)
 assert.equal(result.durationSeconds,150)
 assert.equal(validCoachWav(result.wav),false)
 assert.equal(validProfileMeditationPcm(result.wav,result.tempo),true)
 let offset=44
 for(let i=0;i<3;i++){
  assert.equal(result.wav.readInt16LE(offset),-1800)
  offset+=40*48000
  const end=offset+PROFILE_MEDITATION_GAPS_SECONDS[i]*48000
  assert.equal(result.wav.subarray(offset,end).some(Boolean),false)
  offset=end
 }
 assert.equal(offset,result.wav.length)
})
test('bounded pitch-preserving slowdown when the provider output is short',()=>{
 const result=composeProfileMeditationWav([clip(34),clip(34),clip(34)],segments)
 assert.ok(result.tempo>=0.8&&result.tempo<1)
 assert.ok(result.durationSeconds>=Math.ceil(148*60/65)&&result.durationSeconds<=180)
})
test('silent, truncated, malformed and excessively fast clips fail closed',()=>{
 assert.throws(()=>composeProfileMeditationWav([clip(40,0),clip(40),clip(40)],segments),/SILENT_CLIP/)
 assert.throws(()=>composeProfileMeditationWav([clip(10),clip(40),clip(40)],segments),/INVALID_PACE/)
 assert.throws(()=>composeProfileMeditationWav([clip(25),clip(25),clip(25)],profileMeditation('en','diana').segments))
 assert.throws(()=>composeProfileMeditationWav([Buffer.alloc(100),clip(40),clip(40)],segments),/INVALID_CLIP/)
 assert.throws(()=>composeProfileMeditationWav([clip(40)],segments),/INVALID_CLIPS/)
 assert.equal(validProfileMeditationPcm(clip(40),1),false)
})
test('recorded meditation mode uses trusted course selector and preserves ordinary delivery',()=>{
 assert.equal(coachAudioModeForCourse({type:'profile-meditation'}),'meditation')
 assert.equal(coachAudioModeForCourse({type:'therapy'}),'therapy')
 assert.equal(coachAudioModeForCourse(null),'coaching')
 const style=coachAudioDirection('mira','en','meditation')
 assert.match(style,/RECORDED MEDITATION/)
 assert.match(style,/2–4 second pauses/)
 assert.equal(coachVocalDelivery('mira','en',approvedGeminiVoice('mira','en'),'meditation'),style)
 assert.doesNotMatch(coachAudioDirection('mira','en','coaching'),/RECORDED MEDITATION/)
 const route=readFileSync(new URL('../app/api/coaching/profile-meditation/[locale]/[coach]/[track]/route.js',import.meta.url),'utf8')
 assert.match(route,/for\(let i=0;i<inputs.length;i\+\+\)/)
 assert.match(route,/trustedProgramSettings:\{type:'profile-meditation'\}/)
 assert.match(route,/composeProfileMeditationWav\(clips,item.segments\)/)
 assert.match(route,/geminiCoachTtsConfig\(process.env,'gemini_tts_free'\)/)
})

import {checkedTempleReturn} from '../lib/coaching/coach-profile-meditation-audio.mjs'
import {profileMeditationPart,TEMPLE_GAPS_SECONDS} from '../lib/coaching/coach-profile-meditations.mjs'
import {templeStep,templeTransition} from '../lib/coaching/egyptian-practice-playback.mjs'
import {EGYPTIAN_PRACTICE_IDS} from '../lib/coaching/egyptian-practices.mjs'
import {normalizeGeminiCoachTtsInput} from '../lib/coaching/gemini-coach-tts.mjs'
import {createHash} from 'node:crypto'
import {guidedDirectorPlan,guidedScenarioByTrack} from '../lib/coaching/guided-scenario-runtime.mjs'
import {templeRecording} from '../lib/coaching/egyptian-temple-recording.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {archivedProfileMeditation,ARCHIVED_PROFILE_MEDITATION_EDITION} from '../lib/coaching/coach-profile-meditation-archive.mjs'

test('profile audio resolves every approved RU and EN voice while restoring the matching archived tracks read-only',async()=>{
 const {runInNewContext}=await import('node:vm')
 const library=await import('../lib/coaching/coach-profile-meditations.mjs')
 const route=readFileSync(new URL('../app/api/coaching/profile-meditation/[locale]/[coach]/[track]/route.js',import.meta.url),'utf8')
 const action=route.slice(route.indexOf('export async function GET')).replace('export ','')
 const recordings=new Map(),providerInputs=[],rates=[]
 const get=runInNewContext('('+action+')',{
  ...library,ARCHIVED_PROFILE_MEDITATION_EDITION,archivedProfileMeditation,URL,AbortSignal,
  createHash,approvedGeminiVoice,normalizeGeminiCoachTtsInput,getAppConfig:()=>({}),
  process:{env:{VERCEL:'1'}},geolocation:()=>({country:'CA'}),mayRenderPublicGeminiAudio:()=>true,
  geminiCoachTtsConfig:()=>({}),fetch:()=>assert.fail('Unexpected network call'),
  AppError:class extends Error{constructor(code,status){super(code);this.status=status}},
  safeError:error=>{if(!error.status)throw error;return error},
  NextResponse:{json:(_body,meta)=>meta},storedResponse:saved=>saved,
  consumeRate:async(_config,bucket,limit,window)=>rates.push([bucket.op,limit,window]),
  synthesizeGeminiCoachTts:async({input})=>{providerInputs.push(input);return clip(36)},
  composeProfileMeditationWav,
  encodeCoachProfileMeditationMp3:async({wav,tempo})=>{
   assert.equal(validProfileMeditationPcm(wav,tempo),true)
   return 'synthetic MP3'
  },
  isMp3Bytes:audio=>audio==='synthetic MP3',
  readSavedCoachGreeting:async(_config,coach,locale,_fetch,range,version)=>{
   assert.equal(range,'bytes=0-1')
   return recordings.get([coach,locale,version].join('/'))??null
  },
  saveCoachGreetingOnce:async(_config,coach,locale,audio,_fetch,version)=>{
   recordings.set([coach,locale,version].join('/'),{status:206,body:audio})
   return {created:true}
  },
 })
 const call=(locale,coach,edition,extra='')=>get(new Request('https://example.org/audio?edition='+edition+extra,
  {headers:{range:'bytes=0-1'}}),{params:{coach,locale,track:'rest-01'}})
 const restored=[]
 for(const locale of ['ru','en'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const voice=approvedGeminiVoice(coach,locale)
  const archive=archivedProfileMeditation(locale,coach)
  const before=providerInputs.length
  if(archive){
   const version=ARCHIVED_PROFILE_MEDITATION_EDITION+'-'+createHash('sha256')
    .update(JSON.stringify([ARCHIVED_PROFILE_MEDITATION_EDITION,locale,coach,'rest-01',voice,archive.body])).digest('hex')
   assert.equal(archive.version,version,coach+' '+locale)
   assert.equal((await call(locale,coach,ARCHIVED_PROFILE_MEDITATION_EDITION)).status,404)
   recordings.set([coach,locale,version].join('/'),{status:206,body:'original MP3'})
   assert.equal((await call(locale,coach,ARCHIVED_PROFILE_MEDITATION_EDITION)).body,'original MP3')
   assert.equal((await call(locale,coach,ARCHIVED_PROFILE_MEDITATION_EDITION,'&part=opening')).status,400)
   restored.push(coach)
  }else assert.equal((await call(locale,coach,ARCHIVED_PROFILE_MEDITATION_EDITION)).status,404)
  assert.equal((await call(locale,coach,library.PROFILE_MEDITATION_EDITION,'&cached=1')).status,404)
  assert.equal(providerInputs.length,before)
  assert.equal((await call(locale,coach,library.PROFILE_MEDITATION_EDITION)).body,'synthetic MP3')
  assert.equal((await call(locale,coach,library.PROFILE_MEDITATION_EDITION,'&cached=1')).body,'synthetic MP3')
  assert.deepEqual(providerInputs.slice(before).map(input=>[input.voiceName,input.text]),
   profileMeditation(locale,coach).segments.map(text=>[voice,text]))
 }
 assert.equal(restored.length,16)
 assert.equal(providerInputs.length,66)
 assert.equal(rates.length,132)
 assert.equal((await call('es','mira',ARCHIVED_PROFILE_MEDITATION_EDITION)).status,404)
 assert.equal((await call('es','dion',library.PROFILE_MEDITATION_EDITION)).status,404)
})

test('all 18 temple guides preserve the fixed v1 hymns and use only bounded, localized editorial speech',()=>{
 const corpus=[],unique=new Set()
 for(const locale of ['ru','en','es'])for(const id of EGYPTIAN_PRACTICE_IDS){
  const hymn=profileMeditationPart(locale,'cleopatra',id)
  const opening=profileMeditationPart(locale,'cleopatra',id,'opening')
  const closing=profileMeditationPart(locale,'cleopatra',id,'return')
  const guide=hymn.temple.recording
  const row=guidedScenarioByTrack(id,locale,'cleopatra')
  assert.equal(guide.scenarioId,row.id)
  const plan=guidedDirectorPlan(row.id,locale,'cleopatra',hymn.audioHref)
  assert.equal(plan.phases[3].href,hymn.audioHref)
  for(const cue of plan.phases[1].cues)assert.ok(hymn.temple.prelude.includes(cue))
  assert.equal(templeRecording(hymn,locale,{...plan,programId:'guided-program-forest-v1'}),null)
  assert.equal(templeRecording(hymn,locale,{...plan,coachId:'mira'}),null)
  corpus.push([id,hymn.title,...hymn.segments])
  assert.deepEqual(opening.segments,guide.opening)
  assert.equal(opening.segments.length,3)
  assert.deepEqual(closing.segments,[guide.closing])
  assert.equal(closing.durationRangeSeconds[0],30)
  assert.ok(guide.purpose&&guide.question.endsWith('?'))
  for(const text of [...guide.opening,guide.closing])unique.add(text)
  const allowed=locale!=='es'&&approvedGeminiVoice('cleopatra',locale)==='Callirrhoe'
  for(const item of [opening,hymn,closing]){
   assert.equal(Boolean(item.audioHref),allowed)
   for(const text of item.segments){
    const n=text.trim().split(/\s+/u).length
    assert.ok(n>=30&&n<=60&&text.length<=500&&Buffer.byteLength(text)<=1600)
    if(allowed){
     const voice=normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',locale,personaId:'cleopatra',voiceName:'Callirrhoe',text,
      voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true})
     assert.equal(voice.voiceName,'Callirrhoe')
     assert.equal(voice.text,text)
    }
   }
  }
 }
 assert.equal(unique.size,72)
 assert.equal(createHash('sha256').update(JSON.stringify(corpus)).digest('hex'),'ea4938e7b494f760634c8baf727131fff41b1aee6c115c8a7dd218b80d60d550')
 for(const part of ['','__proto__','greeting','../return','hymn','rest-01'])assert.equal(profileMeditationPart('ru','cleopatra','temple-ra',part),null)
 for(const part of ['opening','return']){
  assert.equal(profileMeditationPart('ru','mira','rest-01',part),null)
  assert.equal(profileMeditationPart('ru','cleopatra','rest-01',part),null)
  assert.equal(profileMeditationPart('ru','cleopatra','temple-unknown',part),null)
 }
})
test('Temple Meditation pacing, silent gaps, short return and existing server guards',()=>{
 const mode=coachAudioModeForCourse({type:'temple-meditation'})
 const direction=coachVocalDelivery('cleopatra','ru','Callirrhoe',mode)
 assert.match(direction,/TEMPLE MEDITATION.*65–85.*3–5/)
 assert.equal(coachVocalDelivery('cleopatra','es','Callirrhoe',mode),'')
 assert.equal(coachVocalDelivery('cleopatra','ru','Algieba',mode),'')
 const parts=profileMeditationPart('ru','cleopatra','temple-isis','opening').segments
 for(const n of [31,40,49]){
  const {wav,tempo,durationSeconds}=composeProfileMeditationWav([clip(n),clip(n),clip(n)],parts,{temple:true})
  assert.ok(durationSeconds>=120&&durationSeconds<=165)
  let offset=44
  for(const gap of TEMPLE_GAPS_SECONDS){
   offset+=n*48000
   assert.ok(gap/tempo<=8)
   assert.equal(wav.subarray(offset,offset+gap*48000).some(Boolean),false)
   offset+=gap*48000
  }
  assert.equal(offset,wav.length)
 }
 const text=profileMeditationPart('ru','cleopatra','temple-isis','return').body
 const ok=clip(40)
 assert.equal(checkedTempleReturn(ok,text),ok)
 assert.throws(()=>checkedTempleReturn(clip(29),text))
 assert.throws(()=>checkedTempleReturn(clip(46),text))
 assert.throws(()=>checkedTempleReturn(clip(36,0),text))
 const route=readFileSync(new URL('../app/api/coaching/profile-meditation/[locale]/[coach]/[track]/route.js',import.meta.url),'utf8')
 assert.doesNotMatch(route,/preserveRecordedVoice:true/)
 assert.match(route,/inputs.some\(input=>input.voiceName!==voiceName\)/)
 assert.match(route,/temple-recording|item.temple.recording.edition/)
})
test('playback waits for choice and actual completion, with quiet, optional exit and readable recovery',()=>{
 let at={mode:'text',index:0},seconds=0
 const names=[]
 for(let i=0;i<10;i++){
  const step=templeStep(at.mode,at.index)
  names.push(step.name)
  seconds+=step.seconds
  if(step.name==='consent'){
   assert.equal(templeTransition(at.mode,at.index,'elapsed'),null)
   assert.equal(templeTransition(at.mode,at.index,'return').index,8)
  }
  at=templeTransition(at.mode,at.index,step.name==='consent'?'read':'elapsed')
 }
 assert.equal(at,null)
 assert.deepEqual(names,['welcome','grounding','archetype','consent','hymn','hymn','hymn','quiet','return','done'])
 assert.equal(seconds,358)
 for(const index of [0,2,4]){
  assert.equal(templeTransition('audio',index,'elapsed'),null)
  assert.equal(templeTransition('audio',index,'next'),null)
  assert.equal(templeTransition('audio',index,'ended').index,index+1)
  const fallback=templeTransition('audio',index,'read')
  assert.equal(fallback.mode,'text')
  assert.equal(templeStep('text',fallback.index).name,({0:'welcome',2:'hymn',4:'return'})[index])
 }
 assert.equal(templeTransition('audio',1,'ended'),null)
 assert.equal(templeTransition('audio',1,'listen').index,2)
 assert.equal(templeStep('audio',3).seconds,35)
 assert.equal(templeTransition('audio',3,'ended'),null)
 assert.equal(templeTransition('audio',3,'elapsed').index,4)
 assert.equal(templeTransition('stopped',0,'ended'),null)
})

test('feed cache reads cover each temple phase without synthesizing or conflating archive keys',async()=>{
 const {runInNewContext}=await import('node:vm')
 const library=await import('../lib/coaching/coach-profile-meditations.mjs')
 const route=readFileSync(new URL('../app/api/coaching/profile-meditation/[locale]/[coach]/[track]/route.js',import.meta.url),'utf8')
 const action=route.slice(route.indexOf('export async function GET')).replace('export ','')
 const versions=[]
 let hit=false
 const get=runInNewContext('('+action+')',{
  ...library,URL,createHash,approvedGeminiVoice,getAppConfig:()=>({}),
  AppError:class extends Error{constructor(code,status){super(code);this.status=status}},
  safeError:error=>{if(!error.status)throw error;return error},
  NextResponse:{json:(_body,meta)=>meta},storedResponse:()=>({status:206}),
  fetch:()=>assert.fail('No provider calls allowed'),
  consumeRate:()=>assert.fail('No capacity reservation allowed'),
  readSavedCoachGreeting:async(_config,_coach,_locale,_fetch,range,version)=>{
   assert.equal(range,'bytes=0-1');versions.push(version);return hit
  },
 })
 const call=extra=>get(new Request('https://example.org/audio?edition='+library.PROFILE_MEDITATION_EDITION+extra,
  {headers:{range:'bytes=0-1'}}),{params:{coach:'cleopatra',locale:'ru',track:'temple-ra'}})
 for(const suffix of ['','&part=opening','&part=return']){
  hit=false
  assert.equal((await call('&cached=1'+suffix)).status,404)
  hit=true
  assert.equal((await call(suffix+'&cached=1')).status,206)
  assert.equal((await call(suffix)).status,206)
  assert.equal(new Set(versions.slice(-3)).size,1)
 }
 assert.equal(new Set(versions).size,3)
 for(const suffix of ['&cached=0','&cached=1&cached=1','&cached=1&part=other','&part=return&part=opening','&cached=1&voice=test']){
  assert.equal((await call(suffix)).status,400)
 }
 assert.equal(versions.length,9)
})

import {composeCompactTemplePracticeWav,validCompactTemplePracticePcm} from '../lib/coaching/coach-profile-meditation-audio.mjs'
import {encodeCompactTemplePracticeMp3} from '../lib/coaching/coach-greeting-mp3.mjs'
import {isMp3Bytes} from '../lib/coaching/coach-greeting-mp3-store.mjs'
const compactWords=n=>Array(n).fill('слово').join(' ')
const phase=(n,...clips)=>({text:compactWords(n),clips})
test('compact temple practice keeps short readings and exact pauses without changing any speech sample',()=>{
 const phases=[phase(44,clip(35)),phase(27,clip(21)),phase(26,clip(20))]
 assert.throws(()=>composeProfileMeditationWav(phases.map(p=>p.clips[0]),phases.map(p=>p.text),{temple:true}),/INVALID_SCRIPT/)
 const {wav,tempo,durationSeconds}=composeCompactTemplePracticeWav(phases)
 assert.equal(tempo,1)
 assert.equal(durationSeconds,115)
 assert.equal(validCompactTemplePracticePcm(wav,1),true)
 assert.equal(validCompactTemplePracticePcm(wav,0.99),false)
 assert.equal(validProfileMeditationPcm(wav,1),false)
 let offset=44
 for(let i=0;i<phases.length;i++){
  const pcm=phases[i].clips[0].subarray(44)
  assert.deepEqual(wav.subarray(offset,offset+pcm.length),pcm)
  offset+=pcm.length
  const end=offset+[4,35,0][i]*48000
  assert.equal(wav.subarray(offset,end).some(Boolean),false)
  offset=end
 }
 assert.equal(offset,wav.length)
})
test('longer readings span provider WAVs without adding inter-clip pauses; malformed takes still fail',()=>{
 const phases=[phase(52,clip(40)),phase(72,clip(27),clip(28)),phase(26,clip(20))]
 const result=composeCompactTemplePracticeWav(phases)
 assert.equal(result.durationSeconds,154)
 assert.equal(result.wav.readInt16LE(44+(40+4+27)*48000),-1800)
 for(const [bad,error] of [[phase(22,clip(20,0)),/SILENT_CLIP/],
  [phase(22,Buffer.alloc(100)),/INVALID_CLIP/],[phase(22,clip(2)),/INVALID_PACE/],
  [phase(22,clip(40)),/INVALID_PACE/],[phase(22),/INVALID_SCRIPT/]]){
  assert.throws(()=>composeCompactTemplePracticeWav([phases[0],bad,phases[2]]),error)
 }
})
test('compact encoder writes a real MP3 and leaves the old encoder validation separate',async()=>{
 const sample=composeCompactTemplePracticeWav([phase(37,clip(30)),phase(22,clip(17)),phase(26,clip(20))])
 const audio=await encodeCompactTemplePracticeMp3(sample)
 assert.ok(isMp3Bytes(audio))
 assert.ok(audio.length>500000)
 await assert.rejects(encodeCompactTemplePracticeMp3({...sample,tempo:0.9}),/INVALID_WAV/)
})
