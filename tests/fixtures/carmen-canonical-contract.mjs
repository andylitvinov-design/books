import {resolveCoachLiveVoice,coachVoiceDeliveryReceipt,coachMeditationVoiceDirection} from '../../lib/coaching/coach-live-voice-profiles.mjs'
import {CARMEN_OPENING_QUESTIONS} from '../../lib/coaching/carmen-opening-questions.mjs'
import {COACH_OPENING_QUESTION_BANK,COACH_OPENING_IDS,coachOpeningLiveInstruction} from '../../lib/coaching/coach-opening-protocol.mjs'
import {COACH_PERSONAL_EXAMPLE_OFFERS} from '../../lib/coaching/coach-personal-example.mjs'
import {readCoachPreferenceEnvelope,nextCoachPreferenceEnvelope} from '../../lib/personal-coaching/coach-preference-envelope.mjs'
import {nextCoachSkillPreferencesWithExtensions} from '../../lib/personal-coaching/coach-skill-preferences.mjs'
import {nextCoachCharacterChoicesWithExtensions} from '../../lib/coaching/coach-character-preferences.mjs'
// Isolated source contract. No live provider, personal data, media approval or production activation.
import assert from 'node:assert/strict'
import {CARMEN_ADMITTED,CARMEN_PERSONA,CARMEN_PASSPORT,CARMEN_CHARACTER_V4,carmenVoiceLocaleAllowed} from '../../lib/coaching/carmen-catalog-profile.mjs'
import {CARMEN_PILOT} from '../../lib/coaching/pilots/carmen.mjs'
import {COACH_MODULE_REGISTRY} from '../../lib/coaching/coach-module-admission.mjs'
import {coachModuleStylePreferenceKey} from '../../lib/personal-coaching/coach-module-preference-keys.mjs'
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
 const questions=Object.values(CARMEN_OPENING_QUESTIONS).flatMap(stage=>Object.values(stage).flat());assert.equal(questions.length,72);assert.equal(new Set(questions).size,72);assert.ok(questions.every(q=>q.endsWith('?')&&q.split('?').length===2&&q.length>12&&q.length<230));assert.deepEqual(Object.keys(COACH_PERSONAL_EXAMPLE_OFFERS).sort(),['en','es','ru'])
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
 for(const locale of ['ru','en']){
  const selected=resolveCoachLiveVoice('carmen',locale,'Despina');assert.equal(Boolean(selected),CARMEN_ADMITTED)
  assert.equal(resolveCoachLiveVoice('carmen',locale,'Kore'),null)
  if(selected){assert.equal(coachVoiceDeliveryReceipt('carmen',locale,'Despina','therapy').voiceName,'Despina');assert.match(coachMeditationVoiceDirection(selected,'therapy'),/MEDITATION/)}
 }
 assert.equal(resolveCoachLiveVoice('carmen','es','Despina'),null)
 assert.equal(Boolean(resolveCoachLiveVoice('cleopatra','ru','Callirrhoe')),PUBLIC_COACH_PERSONA_IDS.includes('cleopatra'))
 assert.equal(resolveCoachLiveVoice('cleopatra','ru','Despina'),null)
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
  for(const stage of COACH_OPENING_IDS){assert.deepEqual(COACH_OPENING_QUESTION_BANK.carmen[stage][locale],CARMEN_OPENING_QUESTIONS[stage][locale]);assert.equal(coachOpeningQuestion('carmen',stage,locale),CARMEN_OPENING_QUESTIONS[stage][locale][0]);assert.ok(coachOpeningLiveInstruction('carmen',locale).includes(CARMEN_OPENING_QUESTIONS[stage][locale][0]))}
  assert.ok(coachOpeningQuestion('carmen','invitation',locale));assert.ok(coachSessionOpeningLine('carmen',locale));assert.ok(coachOpeningIntro('carmen',locale).includes(locale==='ru'?'Кармен':'Carmen'))
  assert.equal(getCoachPresentation('carmen',locale).approvedVoice,'Despina')
  const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,locale}));assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Despina')
 }
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,locale:'es'}));assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voiceName:'Kore'}))
 assert.throws(()=>normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',personaId:'carmen',locale:'es',voiceName:'Despina',text:'Hola',voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}))
 return 'enabled'
}

// The candidate is exercised with simulated admission only in an isolated test
// checkout. Persisted legacy settings must stay readable on an eight-coach build.
export function verifyCarmenPreferenceRollback(){
 const settings={...CARMEN_PILOT.skillScores},v1='10000000-0000-4000-8000-000000000001',v2='10000000-0000-4000-8000-000000000002',v3='10000000-0000-4000-8000-000000000003',v4='10000000-0000-4000-8000-000000000004'
 const mk=(personaId,expectedVersion,characteristics,action='save')=>({personaId,mode:'balanced',expectedVersion,confirmed:true,action,...(action==='save'?{settings,characteristics}:{})})
 const envelope={}
 Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,mk('mira',null,{style:'max'}),v1))
 const old=JSON.stringify(envelope)
 if(!CARMEN_ADMITTED){
  assert.throws(()=>readCoachPreferenceEnvelope(envelope,'carmen','balanced'))
  assert.throws(()=>nextCoachPreferenceEnvelope(envelope,mk('carmen',null,{}),v2))
  assert.equal(JSON.stringify(envelope),old)
  return 'closed'
 }
 const patch=nextCoachPreferenceEnvelope(envelope,mk('carmen',null,{style:'mira',philosophy:'max'}),v2)
 const isolatedKeys=['myCoachCarmenPreferences',...COACH_MODULE_REGISTRY.admittedIds.filter(id=>id!=='carmen').map(id=>coachModuleStylePreferenceKey('carmen',id,true))]
 assert.deepEqual(Object.keys(patch).sort(),isolatedKeys.sort())
 Object.assign(envelope,patch)
 const legacy=Object.fromEntries(Object.entries(envelope).filter(([key])=>!isolatedKeys.includes(key)))
 assert.equal(JSON.stringify(legacy),old,'Carmen write cannot alter legacy envelope')
 for(const mode of ['balanced','money','relax']){
  const view=readCoachPreferenceEnvelope(envelope,'carmen',mode)
  assert.deepEqual(view,{version:v2,settings,characteristics:{style:'mira',philosophy:'max'}})
 }
 assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira','relax').characteristics,{style:'max'})
 assert.throws(()=>nextCoachPreferenceEnvelope(envelope,mk('carmen',v1,{}),v3),/CONFLICT/)
 Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,mk('mira',v1,{style:'carmen',philosophy:'carmen',mission:'max'}),v3))
 for(const key of ['myCoachSkillPreferences','myCoachSkillExtensionPreferences','myCoachSkillV4Preferences','myCoachCharacteristicPreferences','myCoachCharacteristicV4Preferences'])assert.ok(!JSON.stringify(envelope[key]).includes('carmen'),key)
 assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira','relax').characteristics,{mission:'max',style:'carmen',philosophy:'carmen'})
 // Simulate an edit by a rollback build: only legacy keys are touched.
 const rollback=nextCoachSkillPreferencesWithExtensions(envelope.myCoachSkillPreferences,envelope.myCoachSkillExtensionPreferences,mk('mira',v3,{style:'max'}),v4,envelope.myCoachSkillV4Preferences)
 envelope.myCoachSkillPreferences=rollback.base
 envelope.myCoachSkillExtensionPreferences=rollback.extensions
 envelope.myCoachSkillV4Preferences=rollback.v4
 const cs=nextCoachCharacterChoicesWithExtensions(envelope.myCoachCharacteristicPreferences,envelope.myCoachCharacteristicV4Preferences,'mira',{style:'max'},v4)
 envelope.myCoachCharacteristicPreferences=cs.base
 envelope.myCoachCharacteristicV4Preferences=cs.v4
 assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira','money').characteristics,{style:'max'},'old revision invalidates Carmen overlay')
 Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,mk('carmen',v2,{},'clear'),v3))
 for(const mode of ['balanced','money','relax'])assert.deepEqual(readCoachPreferenceEnvelope(envelope,'carmen',mode),{version:v3,settings:null,characteristics:{}})
 assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira','balanced').characteristics,{style:'max'})
 return 'enabled'
}
