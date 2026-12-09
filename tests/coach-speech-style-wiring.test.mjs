import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_LIVE_VOICE_PROFILES,normalizeStoredCoachLiveVoice} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachLiveVocalDelivery,coachVocalDelivery} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachSpeechStyleRecord,resolveCoachSpeechStyle,coachSpeechStyleDirection} from '../lib/coaching/coach-speech-style.mjs'

test('all approved voice passports compose exactly one independent live speech style',()=>{
 for(const p of COACH_LIVE_VOICE_PROFILES){
  const {personaId,locale,voiceName}=p
  const record=coachSpeechStyleRecord(p)
  assert.equal(record.profileKey,p.profileKey)
  if(p.admission!=='approved-live'){
   assert.equal(resolveCoachSpeechStyle(p,record),null)
   assert.equal(coachSpeechStyleDirection(p),'')
   continue
  }
  const stored=normalizeStoredCoachLiveVoice({voice_profile_key:p.profileKey,provider_voice_ref:voiceName,editorial_status:'approved',profile:p},personaId,locale)
  assert.ok(stored)
  const withStyle={...stored,speechStyle:resolveCoachSpeechStyle(p,record)}
  for(const mode of ['coaching','therapy']){
   const direction=coachLiveVocalDelivery(personaId,locale,voiceName,mode,withStyle)
   assert.equal(direction.split('LIVE SPEECH STYLE ').length,2)
   assert.ok(direction.includes(coachSpeechStyleDirection(p,mode,record)))
   assert.equal(direction,coachLiveVocalDelivery(personaId,locale,voiceName,mode))
   assert.match(direction,/VOICE DELIVERY PROFILE/)
   assert.match(direction,/PHASE-DEPENDENT LIVE VOICE MODE/)
   assert.doesNotMatch(coachVocalDelivery(personaId,locale,voiceName,mode),/LIVE SPEECH STYLE/)
  }
 }
})
test('editorial reader projects metadata in the existing approved lookup, not a second query',()=>{
 const source=readFileSync(new URL('../lib/app/coach-live-voice-editorial.js',import.meta.url),'utf8')
 assert.equal(source.split("safe_config->'liveSpeechStyle' as speech_style").length,2)
 assert.match(source,/resolveCoachSpeechStyle\(selection\.profile,row\.speech_style\)/)
 assert.equal((source.match(/select voice_profile_key/g)||[]).length,1)
})
