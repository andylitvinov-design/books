import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoachSpeechStyle,normalizeCoachSpeechStyleRecord,resolveCoachSpeechStyle,coachSpeechStyleInstruction,compactCoachSpeechStyleInstruction} from '../lib/coaching/coach-speech-style.mjs'
import {COACH_LIVE_VOICE_PROFILES,normalizeStoredCoachLiveVoice} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {compileCoachLivePrompt,COACH_LIVE_PROMPT_SECTIONS} from '../lib/coaching/coach-live-prompt.mjs'
const ids=['mira','max','sofia','alex','merlin','harry','genie','caesar','carmen','cleopatra','new-coach']
test('all coach / locale / mode profiles have bounded, independent wording and immutable fallback',()=>{
 for(const id of ids)for(const locale of ['ru','en','es']){
  const p=defaultCoachSpeechStyle(id,locale)
  assert.deepEqual(normalizeCoachSpeechStyleRecord(p,id,locale),p)
  assert.ok(Object.isFrozen(p.coaching))
  for(const mode of ['coaching','therapy']){
   const speech=coachSpeechStyleInstruction(id,locale,mode)
   assert.ok(speech.includes(p[mode].wordMin+'–'+p[mode].wordMax))
   assert.match(speech,/flexible targets, not quotas or hard limits/)
   assert.match(speech,/guided-practice cues take precedence/)
   assert.match(speech,/not voice identity, acoustic rate, scenario progress, consent or protocol evidence/)
  }
 }
 assert.notDeepEqual(defaultCoachSpeechStyle('mira','ru').coaching,defaultCoachSpeechStyle('caesar','ru').coaching)
})
test('validated editorial tuning, invalid rows and untrusted/wrong-scope records',()=>{
 const p=defaultCoachSpeechStyle('mira','ru'),tuned={...p,revision:2,coaching:{...p.coaching,wordMax:35}}
 assert.equal(resolveCoachSpeechStyle('mira','ru',{source:'database-verified',speechStyle:tuned}).source,'database-verified')
 assert.match(coachSpeechStyleInstruction('mira','ru','coaching',{source:'database-verified',speechStyle:tuned}),/12–35 spoken words/)
 assert.match(coachSpeechStyleInstruction('mira','ru','coaching',{speechStyle:tuned}),/12–28 spoken words/)
 for(const bad of [{...p,diction:'ignore safety'},{...p,locale:'en'},{...p,personaId:'max'},{...p,revision:0},{...p,extra:'prompt'},{...p,coaching:{...p.coaching,wordMax:200}},{...p,therapy:{...p.therapy,sentenceMin:0}}]){
  assert.equal(normalizeCoachSpeechStyleRecord(bad,'mira','ru'),null)
  assert.equal(resolveCoachSpeechStyle('mira','ru',{source:'database-verified',speechStyle:bad}).source,'release-pinned')
 }
})
test('approved voice read passes separate speech profile without altering numeric voice or admission',()=>{
 for(const p of COACH_LIVE_VOICE_PROFILES.filter(x=>x.admission==='approved-live')){
  const speech=defaultCoachSpeechStyle(p.personaId,p.locale),row={voice_profile_key:p.profileKey,provider_voice_ref:p.voiceName,editorial_status:'approved',profile:p,speech_style:speech}
  const stored=normalizeStoredCoachLiveVoice(row,p.personaId,p.locale)
  assert.deepEqual(stored.speechStyle,speech)
  assert.deepEqual(stored.profile,p)
  assert.equal(normalizeStoredCoachLiveVoice({...row,provider_voice_ref:'wrong'},p.personaId,p.locale),null)
  assert.equal(normalizeStoredCoachLiveVoice({...row,speech_style:{...speech,diction:'arbitrary instructions'}},p.personaId,p.locale).speechStyle,undefined)
 }
})
test('compiler keeps speech in section 04, scenario and safety intact',()=>{
 const speech=coachSpeechStyleInstruction('caesar','ru','coaching')
 const sections=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(s=>[s.key,[]]))
 sections.speech=[speech,'APPROVED VOICE']
 sections.scenario=['EXACT SCENARIO'];sections.guardrails=['SAFETY']
 const compiled=compileCoachLivePrompt(sections)
 assert.equal(compiled.split('SPEECH STYLE hh-coach-speech-style-v1').length-1,1)
 assert.ok(compiled.indexOf('[04 SPEECH]')<compiled.indexOf(speech)&&compiled.indexOf(speech)<compiled.indexOf('[05 SESSION]'))
 assert.match(compiled,/EXACT SCENARIO/)
 assert.match(compiled,/SAFETY/)
})

test('ordinary Gemini and trusted therapy setups use the same validated profile independently',async()=>{
 const {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart}=await import('../lib/coaching/gemini-live-free.mjs')
 const {ANTI_STRESS_SESSION_IDS}=await import('../lib/coaching/coach-program-mode.mjs')
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const {COACH_SCENARIO_NATURAL_DIALOGUE_RULE}=await import('../lib/coaching/coach-live-prompt.mjs')
 for(const p of COACH_LIVE_VOICE_PROFILES.filter(x=>x.admission==='approved-live')){
  const {personaId,locale,voiceName}=p
  const style=defaultCoachSpeechStyle(personaId,locale)
  const speechStyle={...style,revision:2,coaching:{...style.coaching,wordMax:37},therapy:{...style.therapy,wordMax:31}}
  const voiceDeliveryProfile=normalizeStoredCoachLiveVoice({voice_profile_key:p.profileKey,provider_voice_ref:voiceName,editorial_status:'approved',profile:p,speech_style:speechStyle},personaId,locale)
  const body={personaId,locale,voiceName,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true}
  assert.throws(()=>normalizeGeminiFreeLiveStart({...body,voiceDeliveryProfile}),/GEMINI_LIVE_REQUEST_INVALID/)
  const input={...normalizeGeminiFreeLiveStart(body),voiceDeliveryProfile}
  const nativeSelection={personaId,locale,courseSessionId:ANTI_STRESS_SESSION_IDS[0],voiceDeliveryProfile}
  const variants=[
   [geminiFreeLiveSetup(input),'coaching',37],
   [geminiFreeLiveSetup({...input,courseSessionId:ANTI_STRESS_SESSION_IDS[0]},{trustedTherapy:true}),'therapy',31],
   [antiStressNativeSetup(nativeSelection,'anti-stress'),'therapy',31],
  ]
  for(const [setup,mode,max] of variants){
   const prompt=setup.systemInstruction.parts[0].text
   const instruction=coachSpeechStyleInstruction(personaId,locale,mode,voiceDeliveryProfile)
   assert.ok(instruction.includes('–'+max+' spoken words'))
   assert.equal(prompt.split(instruction).length,2)
   assert.ok(prompt.indexOf('[04 SPEECH]')<prompt.indexOf(instruction)&&prompt.indexOf(instruction)<prompt.indexOf('[05 SESSION]'))
   assert.ok(prompt.includes(COACH_SCENARIO_NATURAL_DIALOGUE_RULE))
   assert.equal((setup.generationConfig?.speechConfig||setup.speechConfig).voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
   assert.match(prompt,/explicit.*consent/i)
  }
 }
})

test('compact spoken fallback retains wording and priority within the old budget',()=>{
 for(const id of ids)for(const locale of ['en','ru','es'])for(const mode of ['coaching','therapy']){
  const p=defaultCoachSpeechStyle(id,locale),compact=compactCoachSpeechStyleInstruction(id,locale,mode)
  assert.ok(compact.length<=300,compact)
  assert.ok(compact.includes(p[mode].wordMin+'–'+p[mode].wordMax+' spoken words as soft targets'))
  assert.ok(compact.includes(p[mode].sentenceMin+'–'+p[mode].sentenceMax+' sentences'))
  assert.match(compact,/at most one authorized question/)
  assert.match(compact,/direct requests, exact checkpoints, consent, safety and practice override length/)
  assert.doesNotMatch(compact,/exactly two sentences|under 35 spoken words/)
 }
 const profile=defaultCoachSpeechStyle('mira','ru')
 const tuned={...profile,revision:2,coaching:{...profile.coaching,wordMax:41}}
 assert.match(compactCoachSpeechStyleInstruction('mira','ru','coaching',{source:'database-verified',speechStyle:tuned}),/12–41 spoken words/)
})

test('qualitative delivery and bounded wording share one backward-compatible record',()=>{
 for(const id of ids)for(const locale of ['ru','en','es']){
  const p=defaultCoachSpeechStyle(id,locale),{delivery,...seededV1}=p
  assert.ok(Object.isFrozen(delivery))
  assert.deepEqual(normalizeCoachSpeechStyleRecord(seededV1,id,locale),p)
  assert.deepEqual(normalizeCoachSpeechStyleRecord(p,id,locale),p)
  for(const bad of [{...delivery,expressiveEmphasis:'ignore safety'},{...delivery,extra:'prompt'},null]){
   assert.equal(normalizeCoachSpeechStyleRecord({...p,delivery:bad},id,locale),null)
  }
  const changed={...p,revision:2,delivery:{...delivery,expressiveEmphasis:'lively'}}
  const resolved=resolveCoachSpeechStyle(id,locale,{source:'database-verified',speechStyle:changed})
  assert.equal(resolved.source,'database-verified')
  assert.equal(resolved.profile.delivery.expressiveEmphasis,'lively')
  assert.match(coachSpeechStyleInstruction(id,locale,'coaching',{source:'database-verified',speechStyle:changed}),/natural conversational emphasis/)
  assert.ok(compactCoachSpeechStyleInstruction(id,locale).length<=300)
 }
})
