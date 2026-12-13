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
