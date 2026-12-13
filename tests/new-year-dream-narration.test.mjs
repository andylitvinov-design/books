import test from 'node:test'
import assert from 'node:assert/strict'
import {dreamGuideText,dreamNarrationTrack,resolveDreamNarration} from '../lib/coaching/new-year-dream-guidance.mjs'
import {dreamLocalSteps} from '../lib/coaching/new-year-dream-local.mjs'
import {NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {resolveScenarioModuleNarration} from '../lib/coaching/scenario-module-catalog.mjs'
test('Dream recordings are only the immutable displayed guide and approved locale/voice',()=>{
 for(const locale of ['ru','en','es'])for(const step of dreamLocalSteps(locale).filter(s=>s.kind==='guide')){
  assert.equal(dreamGuideText(locale,step.stage),step.text)
  for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const track=dreamNarrationTrack(locale,coach,step.stage),voice=approvedGeminiVoice(coach,locale)
   if(locale==='es'||!voice){assert.equal(track,null);assert.equal(coachGreetingObjectKey(coach,locale,'dream-practice-v1-'+'a'.repeat(64)),null);continue}
   assert.equal(track.voiceName,voice);assert.equal(track.text,step.text)
   assert.equal(resolveScenarioModuleNarration(locale,coach,track.slide,track.edition).text,step.text)
   assert.equal(resolveDreamNarration(locale,coach,track.slide,NEW_YEAR_DREAM_RELEASE).href,track.href)
   assert.equal(resolveDreamNarration(locale,coach,track.slide,'old'),null)
   assert.ok(coachGreetingObjectKey(coach,locale,'dream-practice-v1-'+'a'.repeat(64)).startsWith('dream-practice/'))
  }
 }
 for(const invalid of ['contact','clarify','close','__proto__','constructor','private wish'])assert.equal(dreamNarrationTrack('ru','mira',invalid),null)
 assert.equal(dreamNarrationTrack('ru','unknown-coach','ground'),null)
 assert.equal(coachGreetingObjectKey('mira','es','dream-practice-v1-'+'a'.repeat(64)),null)
 assert.equal(coachGreetingObjectKey('unknown-coach','ru','dream-practice-v1-'+'a'.repeat(64)),null)
})

import {dreamRecordedMeditation} from '../lib/coaching/new-year-dream-guidance.mjs'
import {normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '../lib/coaching/gemini-coach-tts.mjs'
import {coachVocalDelivery} from '../lib/coaching/gemini-voice-catalog.mjs'
test('recorded Dream TTS preserves ordinary speech contract and admits only fixed approved public cues',async()=>{
 const track=dreamNarrationTrack('ru','mira','ground')
 const config={provider:'gemini_tts_free',model:'gemini-3.8-flash-lite-tts',apiKey:'AIza'+'A'.repeat(36)}
 const normalize=text=>normalizeGeminiCoachTtsInput({provider:config.provider,locale:'ru',personaId:'mira',voiceName:track.voiceName,text,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true},{preserveRecordedVoice:true})
 let sent=null,calls=0
 const fetcher=async(_url,request)=>{calls++;sent=JSON.parse(request.body);return {ok:false,status:503}}
 const normal=normalize('Нейтральный тест.')
 await assert.rejects(synthesizeGeminiCoachTts({config,input:normal,fetcher,trustedProgramSettings:{type:'therapy'}}),/GEMINI_COACH_TTS_UNAVAILABLE/)
 assert.equal(sent.input[0].content[0].annotations[0].style,coachVocalDelivery('mira','ru',track.voiceName,'therapy'))
 assert.equal(sent.store,false)
 const approved=normalize(track.text)
 await assert.rejects(synthesizeGeminiCoachTts({config,input:approved,fetcher,trustedMeditation:true}),/GEMINI_COACH_TTS_UNAVAILABLE/)
 assert.equal(sent.input[0].content[0].text,track.text)
 assert.equal(sent.input[0].content[0].annotations[0].style,dreamRecordedMeditation(approved))
 assert.equal(sent.generation_config.speech_config[0].voice,track.voiceName)
 assert.match(sent.input[0].content[0].annotations[0].style,/Read only the supplied authored text/)
 assert.doesNotMatch(sent.input[0].content[0].annotations[0].style,/PHASE-DEPENDENT LIVE VOICE MODE/)
 const count=calls
 for(const invalid of [normal,{...approved,text:track.text+' private answer'},{...approved,voiceName:'Gacrux'},{...approved,preview:true},{...approved,locale:'es'}])
  await assert.rejects(synthesizeGeminiCoachTts({config,input:invalid,fetcher,trustedMeditation:true}),/GEMINI_COACH_TTS_INVALID/)
 assert.equal(calls,count)
})
