// Full source integration, run in the existing coaching release suite.
import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_MODULE_REGISTRY as registry} from '../lib/coaching/coach-module-admission.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {getCoachPersona} from '../lib/coaching/persona-registry-public.mjs'
import {COACH_SKILL_BASE,COACH_SKILL_KEYS} from '../lib/coaching/coach-dialogue-skills.mjs'
import {coachModuleSkillRows} from '../lib/coaching/coach-module-skill-rows.mjs'
import {coachLiveVoiceProfile,admittedCoachLiveVoiceProfile} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {selectGeminiCoachVoice,coachGeminiVoiceOptions,approvedGeminiVoice,allowedGeminiCoachVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
test('module admission is consistent in roster, catalog, skills, and numeric/legacy voice selectors',()=>{
 const expected=coachModuleSkillRows(COACH_SKILL_KEYS)
 for(const id of registry.ids){
  const admitted=registry.isAdmitted(id)
  assert.equal(PUBLIC_COACH_PERSONA_IDS.includes(id),admitted)
  assert.equal(Boolean(getCoachPersona(id)),admitted)
  assert.equal(Object.hasOwn(COACH_SKILL_BASE,id),admitted)
  if(admitted)assert.deepEqual(COACH_SKILL_KEYS.map(k=>COACH_SKILL_BASE[id][k]),expected[id])
  assert.deepEqual(coachGeminiVoiceOptions(id),registry.voiceOptions(id))
  for(const locale of ['ru','en']){
   const voice=registry.get(id).voices[locale],profile=coachLiveVoiceProfile(id,locale)
   assert.equal(profile.voiceName,voice)
   assert.equal(profile.admission,admitted?'approved-live':'editorial-only')
   assert.equal(Boolean(admittedCoachLiveVoiceProfile(id,locale,voice)),admitted)
   assert.equal(approvedGeminiVoice(id,locale),admitted?voice:null)
   assert.equal(selectGeminiCoachVoice(id,locale,voice),admitted?voice:null)
   assert.equal(allowedGeminiCoachVoice(id,voice),admitted)
  }
  assert.equal(selectGeminiCoachVoice(id,'es',registry.get(id).voices.ru),null)
 }
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
  assert.ok(PUBLIC_COACH_PERSONA_IDS.includes(id))
  assert.ok(getCoachPersona(id))
  for(const locale of ['ru','en'])assert.equal(approvedGeminiVoice(id,locale),coachLiveVoiceProfile(id,locale).voiceName)
 }
})
