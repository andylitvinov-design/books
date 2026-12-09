import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultCoachSpeechStyle,normalizeCoachSpeechStyleRecord,resolveCoachSpeechStyle,coachSpeechStyleInstruction} from '../lib/coaching/coach-speech-style.mjs'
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
