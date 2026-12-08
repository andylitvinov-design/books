import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_LIVE_VOICE_PROFILES,coachMeditationVoiceProfile,coachMeditationVoiceDirection,resolveCoachLiveVoice,coachVoiceNumericDirection,coachVoiceDeliveryReceipt} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachLiveVocalDelivery} from '../lib/coaching/gemini-voice-catalog.mjs'

test('third mode is slower than both base passports without modifying the locked identity',()=>{
 for(const profile of COACH_LIVE_VOICE_PROFILES){
  const before=JSON.stringify(profile)
  const selection={profile}
  const m=coachMeditationVoiceProfile(selection)
  assert.ok(m.wpmMin<m.wpmMax)
  assert.ok(m.wpmMax<Math.min(profile.coaching.wpmMin,profile.therapy.wpmMin))
  assert.ok(m.pauseMinMs>=3000&&m.quietPauseMinMs>=8000)
  assert.equal(JSON.stringify(profile),before)
 }
})
test('all approved RU/EN Live voices carry a phase-scoped meditation override',()=>{
 for(const profile of COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live')){
  const {personaId,locale,voiceName}=profile
  const selection=resolveCoachLiveVoice(personaId,locale,voiceName)
  for(const mode of ['coaching','therapy']){
   const instruction=coachLiveVocalDelivery(personaId,locale,voiceName,mode)
   assert.ok(instruction.includes(coachMeditationVoiceDirection(selection,mode)))
   assert.ok(instruction.includes(coachVoiceNumericDirection(selection,mode)))
   assert.match(instruction,/switch to MEDITATION before the first spoken guidance cue/)
   assert.match(instruction,/explicitly agrees/)
   assert.match(instruction,/APPLICATION PRACTICE PACING/)
   assert.match(instruction,/supersede ALL ordinary coaching\/therapy/)
   assert.match(instruction,/return to (coaching|therapy) BEFORE asking/)
   assert.match(instruction,/reconnect alone neither starts nor restarts/)
   assert.equal(coachVoiceDeliveryReceipt(personaId,locale,voiceName,mode).voiceName,voiceName)
  }
 }
})
test('fallback direction preserves consent and restores the original style without admitting new voices',()=>{
 const fallback=coachMeditationVoiceDirection(null,'therapy')
 assert.match(fallback,/Start in therapy/)
 assert.match(fallback,/return to therapy BEFORE asking/)
 assert.match(fallback,/this mode does not authorize a new exercise/)
 assert.ok(coachLiveVocalDelivery('merlin','es','Algieba','therapy').includes(fallback))
 assert.equal(resolveCoachLiveVoice('merlin','es','Algieba'),null)
})
