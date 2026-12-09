import test from 'node:test'
import assert from 'node:assert/strict'
import {dreamGuideText,dreamNarrationTrack,resolveDreamNarration} from '../lib/coaching/new-year-dream-guidance.mjs'
import {dreamLocalSteps} from '../lib/coaching/new-year-dream-local.mjs'
import {NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
test('Dream recordings are only the immutable displayed guide and approved locale/voice',()=>{
 for(const locale of ['ru','en','es'])for(const step of dreamLocalSteps(locale).filter(s=>s.kind==='guide')){
  assert.equal(dreamGuideText(locale,step.stage),step.text)
  for(const coach of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
   const track=dreamNarrationTrack(locale,coach,step.stage)
   if(locale==='es'){assert.equal(track,null);continue}
   assert.equal(track.voiceName,approvedGeminiVoice(coach,locale));assert.equal(track.text,step.text)
   assert.equal(resolveDreamNarration(locale,coach,track.slide,NEW_YEAR_DREAM_RELEASE).href,track.href)
   assert.equal(resolveDreamNarration(locale,coach,track.slide,'old'),null)
   assert.ok(coachGreetingObjectKey(coach,locale,'dream-practice-v1-'+'a'.repeat(64)).startsWith('dream-practice/'))
  }
 }
 for(const invalid of ['contact','clarify','close','__proto__','constructor','private wish'])assert.equal(dreamNarrationTrack('ru','mira',invalid),null)
 assert.equal(dreamNarrationTrack('ru','carmen','ground'),null)
 assert.equal(coachGreetingObjectKey('mira','es','dream-practice-v1-'+'a'.repeat(64)),null)
 assert.equal(coachGreetingObjectKey('carmen','ru','dream-practice-v1-'+'a'.repeat(64)),null)
})
