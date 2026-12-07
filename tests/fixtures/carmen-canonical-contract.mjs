// Isolated source contract. No live provider, personal data, media approval or production activation.
import assert from 'node:assert/strict'
import {CARMEN_ADMITTED,CARMEN_PERSONA,CARMEN_PASSPORT,CARMEN_CHARACTER_V4,carmenVoiceLocaleAllowed} from '../../lib/coaching/carmen-catalog-profile.mjs'
import {CARMEN_PILOT} from '../../lib/coaching/pilots/carmen.mjs'
import {PUBLIC_COACH_PERSONA_IDS,getCoachPersona,buildCoachBehaviorPolicy,resolveCoachMethodId} from '../../lib/coaching/persona-registry.mjs'
import {buildCoachSkillPromptDocument,COACH_SKILL_KEYS,COACH_SKILL_BASE} from '../../lib/coaching/coach-dialogue-skills.mjs'
import {approvedGeminiVoice,selectGeminiCoachVoice,lockedCoachSessionVoice} from '../../lib/coaching/gemini-voice-catalog.mjs'
import {getCoachCompactProfile} from '../../lib/coaching/coach-compact-profiles.mjs'
import {getCoachStylePassport} from '../../lib/coaching/coach-style-passports.mjs'
import {COACH_OPENING_PUBLIC_IDS,coachOpeningQuestion,coachOpeningIntro,coachSessionOpeningLine} from '../../lib/coaching/coach-opening-protocol.mjs'
import {getCoachPersonalityCore} from '../../lib/coaching/coach-personality-core.mjs'
import {getCoachBiography} from '../../lib/coaching/coach-biographies.mjs'
import {getCoachPersonalityMemory} from '../../lib/coaching/coach-personality-memory.mjs'
import {getCoachPresentation} from '../../lib/coaching/persona-presentations.mjs'
import {getCoachCharacterSignature} from '../../lib/coaching/coach-character-signature.mjs'
import {getCoachSignatureSpeech} from '../../lib/coaching/coach-signature-speech.mjs'
import {normalizeGeminiFreeLiveStart,geminiFreeLiveSetup} from '../../lib/coaching/gemini-live-free.mjs'
import {normalizeGeminiCoachTtsInput} from '../../lib/coaching/gemini-coach-tts.mjs'
export function verifyCarmenCanonicalContract(){
 for(const k of ['name','role','description','approach','methods','defaults'])assert.deepEqual(CARMEN_PERSONA[k],CARMEN_PILOT[k])
 assert.deepEqual(CARMEN_PASSPORT,CARMEN_PILOT.passport)
 assert.equal(CARMEN_CHARACTER_V4.length,4)
 assert.equal(Object.keys(CARMEN_PILOT.skillScores).length,49)
 assert.deepEqual(Object.keys(CARMEN_PILOT.skillScores),COACH_SKILL_KEYS)
 assert.equal(selectGeminiCoachVoice('carmen','es','Despina'),null)
 assert.equal(carmenVoiceLocaleAllowed('carmen','es'),false)
 assert.equal(PUBLIC_COACH_PERSONA_IDS.includes('carmen'),CARMEN_ADMITTED)
 assert.equal(COACH_OPENING_PUBLIC_IDS.includes('carmen'),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachPersona('carmen')),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachCompactProfile('carmen','ru')),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachStylePassport('carmen')),CARMEN_ADMITTED)
 assert.equal(Boolean(buildCoachSkillPromptDocument('carmen')),CARMEN_ADMITTED)
 assert.equal(Boolean(approvedGeminiVoice('carmen','ru')),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachPersonalityCore('carmen')),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachBiography('carmen')),CARMEN_ADMITTED)
 assert.equal(Boolean(getCoachPersonalityMemory('carmen')),CARMEN_ADMITTED)
 const start={personaId:'carmen',locale:'ru',voiceName:'Despina',settings:{},consent:true,voiceConsent:true,trainingUseConsent:true}
 assert.equal(getCoachPresentation('carmen','ru').approvedVoice,'Despina','fixed existing recording remains available')
 if(!CARMEN_ADMITTED){assert.throws(()=>normalizeGeminiFreeLiveStart(start));return 'closed'}
 assert.equal(getCoachCharacterSignature('carmen').length,10)
 assert.equal(Object.keys(getCoachSignatureSpeech('carmen')).length,10)
 for(const locale of ['ru','en']){
  assert.equal(lockedCoachSessionVoice('carmen',locale),'Despina');assert.ok(getCoachCompactProfile('carmen',locale)?.name)
  assert.equal(resolveCoachMethodId('carmen'),'appreciative_inquiry')
  assert.deepEqual(COACH_SKILL_BASE.carmen,CARMEN_PILOT.skillScores)
  for(const mode of ['balanced','money','relax']){const doc=buildCoachSkillPromptDocument('carmen',mode);assert.equal(doc.dimensions.length,49);assert.ok(doc.dimensions.every(d=>d.instruction&&d.compactInstruction))}
  const policy=buildCoachBehaviorPolicy('carmen',{},locale);assert.ok(policy.systemInstructions.includes(CARMEN_PILOT.core.competence));assert.ok(policy.systemInstructions.includes(CARMEN_PILOT.passport.guardrail[locale]));assert.ok(policy.systemInstructions.includes('SKILL PROFILE:'))
  assert.ok(coachOpeningQuestion('carmen','invitation',locale));assert.ok(coachSessionOpeningLine('carmen',locale));assert.ok(coachOpeningIntro('carmen',locale).includes(locale==='ru'?'Кармен':'Carmen'))
  assert.equal(getCoachPresentation('carmen',locale).approvedVoice,'Despina')
  const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,locale}));assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Despina')
 }
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,locale:'es'}));assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voiceName:'Kore'}))
 assert.throws(()=>normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',personaId:'carmen',locale:'es',voiceName:'Despina',text:'Hola',voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}))
 return 'enabled'
}
