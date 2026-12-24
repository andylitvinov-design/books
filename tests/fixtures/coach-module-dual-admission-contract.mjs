// Actual runtime sources; no provider requests and no real approval.
import assert from 'node:assert/strict'
import {COACH_MODULE_REGISTRY as registry} from '../../lib/coaching/coach-module-admission.mjs'
import {PUBLIC_COACH_PERSONA_IDS,getCoachPersona,buildCoachBehaviorPolicy,resolveCoachMethodId} from '../../lib/coaching/persona-registry.mjs'
import {getCoachStylePassport} from '../../lib/coaching/coach-style-passports.mjs'
import {getCoachCompactProfile} from '../../lib/coaching/coach-compact-profiles.mjs'
import {getCoachPersonalityCore} from '../../lib/coaching/coach-personality-core.mjs'
import {getCoachBiography} from '../../lib/coaching/coach-biographies.mjs'
import {getCoachPersonalityMemory} from '../../lib/coaching/coach-personality-memory.mjs'
import {getCoachCharacterSignature} from '../../lib/coaching/coach-character-signature.mjs'
import {getCoachSignatureSpeech} from '../../lib/coaching/coach-signature-speech.mjs'
import {coachPersonalityProfile} from '../../lib/coaching/coach-personality-dialogue.mjs'
import {COACH_MODULE_DIALOGUE_CONTENT} from '../../lib/coaching/coach-module-dialogue-content.mjs'
import {coachPersonalityPractice} from '../../lib/coaching/coach-personality-practice.mjs'
import {coachOpeningQuestion,coachOpeningIntro,coachOpeningLiveInstruction,coachOpeningProgress,COACH_OPENING_IDS} from '../../lib/coaching/coach-opening-protocol.mjs'
import {buildCoachSkillPromptDocument,COACH_SKILL_BASE} from '../../lib/coaching/coach-dialogue-skills.mjs'
import {resolveCoachLiveVoice} from '../../lib/coaching/coach-live-voice-profiles.mjs'
import {coachModuleMotionMedia} from '../../lib/coaching/coach-module-media.mjs'
import {normalizeGeminiFreeLiveStart,geminiFreeLiveSetup} from '../../lib/coaching/gemini-live-free.mjs'
import {readCoachPreferenceEnvelope,nextCoachPreferenceEnvelope} from '../../lib/personal-coaching/coach-preference-envelope.mjs'
import {coachModulePreferenceKey} from '../../lib/personal-coaching/coach-module-preference-keys.mjs'
import {normalizeMyCoachProtocol} from '../../lib/personal-coaching/session-protocol.mjs'
import {normalizeMyCoachDraft,coachDraftMatchesResume} from '../../lib/personal-coaching/protocol-draft.mjs'
assert.deepEqual(registry.motionAdmittedIds,['carmen','cleopatra']);assert.deepEqual(registry.admittedIds,['carmen','cleopatra','dion']);assert.equal(PUBLIC_COACH_PERSONA_IDS.length,11)
for(const [id,voice,method] of [['carmen','Despina','appreciative_inquiry'],['cleopatra','Callirrhoe','grow']]){
 const source=COACH_MODULE_DIALOGUE_CONTENT.get(id).dialogue,runtime=coachPersonalityProfile(id)
 assert.ok(Object.isFrozen(source)&&Object.isFrozen(runtime));assert.notEqual(runtime,source);assert.ok(!Object.hasOwn(source,'signatureSpeech')&&!Object.hasOwn(source,'characterSignature'))
 assert.equal(runtime.signatureSpeech,getCoachSignatureSpeech(id));assert.equal(runtime.characterSignature,getCoachCharacterSignature(id))
 assert.ok(getCoachPersona(id));assert.ok(getCoachStylePassport(id));assert.ok(getCoachCompactProfile(id,'ru'));assert.ok(getCoachPersonalityCore(id));assert.ok(getCoachBiography(id));assert.ok(getCoachPersonalityMemory(id))
 const protocol={id:'8afbf841-49a0-46e1-b5c1-124a116efa28',personaId:id,locale:'ru',startedAt:'2026-11-19T20:00:00.000Z',completedAt:'2026-11-19T20:20:00.000Z',durationSeconds:1200,goal:'',clientSummary:'',clientNextStep:'',turns:[{role:'user',content:'Хочу разобраться в цели.'},{role:'assistant',content:'Что для вас сейчас важно?'},{role:'user',content:'Хочу лучше понимать себя.'},{role:'assistant',content:'Что помогло бы вам в этом?'}]}
 const snapshot=JSON.stringify(protocol)
 const reviewed=normalizeMyCoachProtocol(protocol)
 assert.equal(reviewed.personaId,id);assert.equal(reviewed.methodId,method);assert.equal(reviewed.locale,'ru');assert.deepEqual(reviewed.turns.map(t=>t.content),protocol.turns.map(t=>t.content))
 const draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol})
 assert.equal(draft.protocol.personaId,id);assert.equal(draft.protocol.provenance,'client_autosaved_unreviewed_draft')
 assert.equal(coachDraftMatchesResume(draft,id),true);assert.equal(coachDraftMatchesResume(draft,id==='carmen'?'cleopatra':'carmen'),true)
 assert.equal(coachDraftMatchesResume(draft,'unknown-module'),false);assert.equal(JSON.stringify(protocol),snapshot)
 assert.equal(getCoachCharacterSignature(id).length,10);assert.equal(Object.keys(getCoachSignatureSpeech(id)).length,10);assert.equal(resolveCoachMethodId(id),method);assert.ok(coachModuleMotionMedia(id)?.poster)
 for(const mode of ['balanced','relax','money'])assert.equal(buildCoachSkillPromptDocument(id,mode).dimensions.length,49)
 for(const locale of ['ru','en']){
  assert.ok(coachPersonalityPractice(id,1,locale));assert.ok(coachOpeningIntro(id,locale));assert.ok(buildCoachBehaviorPolicy(id,{},locale).systemInstructions.includes(getCoachPersonalityCore(id).competence))
  for(const gate of COACH_OPENING_IDS)assert.ok(coachOpeningLiveInstruction(id,locale).includes(coachOpeningQuestion(id,gate,locale)))
  const replies=locale==='ru'?{yes:'Да',name:'Анна',focus:'цель',feelings:'спокойно'}:{yes:'Yes',name:'Anna',focus:'goal',feelings:'I feel calm'}
  for(let variant=0;variant<4;variant++){
   const label=id+':'+locale+':'+variant
   const exchange=(gate,content,flags={})=>[
    {role:'assistant',content:coachOpeningQuestion(id,gate,locale,variant)},
    {role:'user',content,...flags},
   ]
   const progress=turns=>coachOpeningProgress({personaId:id,locale,turns})
   const earlyName=progress([...exchange('name',replies.name),...exchange('invitation',replies.yes)])
   assert.equal(earlyName.answers.name?.value,replies.name,label+': early name keeps its question binding')
   assert.equal(earlyName.current,'focus',label+': confirmed invitation reuses the actual earlier name')
   const wrongGate=progress(exchange('feelings',replies.yes))
   assert.equal(wrongGate.checkmarks.invitation,false,label+': feelings answer cannot grant session consent')
   assert.equal(wrongGate.current,'invitation')
   const uncertain=progress(exchange('invitation',replies.yes,{recognitionUncertain:true}))
   assert.equal(uncertain.checkmarks.invitation,false,label+': uncertain words cannot grant consent')
   const uncertainName=progress([...exchange('name',replies.name,{recognitionUncertain:true}),...exchange('invitation',replies.yes)])
   assert.equal(uncertainName.answers.name,undefined,label+': uncertain early name remains unconfirmed')
   assert.equal(uncertainName.current,'name')
   const beforeConfirmation=[...exchange('invitation',replies.yes),...exchange('name',replies.name),...exchange('focus',replies.focus),...exchange('feelings',replies.feelings)]
   assert.equal(progress(beforeConfirmation).current,'confirmation',label+': ordinary opening reaches its explicit final gate')
   assert.equal(progress([...beforeConfirmation,...exchange('feelings',replies.yes)]).completed,false,label+': another gate cannot confirm the session')
   assert.equal(progress([...beforeConfirmation,...exchange('confirmation',replies.yes,{recognitionUncertain:true})]).completed,false,label+': uncertain final answer cannot confirm the session')
   const completeTurns=[...beforeConfirmation,...exchange('confirmation',replies.yes)],literal=JSON.stringify(completeTurns)
   const complete=progress(completeTurns)
   assert.equal(complete.completed,true,label+': the actual consented opening completes')
   assert.equal(complete.answers.name.value,replies.name)
   assert.equal(complete.answers.focus.kind,'goal')
   assert.equal(complete.answers.feelings.quote,replies.feelings)
   assert.equal(JSON.stringify(completeTurns),literal,label+': literal source turns are immutable')
  }
  assert.equal(resolveCoachLiveVoice(id,locale,voice).profile.voiceName,voice)
  const start={personaId:id,locale,voiceName:voice,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true}
  const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart(start));assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
  assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voiceName:'Kore'}));assert.throws(()=>normalizeGeminiFreeLiveStart({...start,locale:'es'}))
 }
}
const envelope={};const v1='10000000-0000-4000-8000-000000000001',v2='10000000-0000-4000-8000-000000000002';
const input=(personaId,characteristics)=>({personaId,mode:'balanced',expectedVersion:null,confirmed:true,action:'save',settings:{...COACH_SKILL_BASE[personaId]},characteristics})
Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,input('mira',{style:'cleopatra'}),v1))
assert.equal(readCoachPreferenceEnvelope(envelope,'mira','balanced').characteristics.style,'cleopatra');assert.ok(!JSON.stringify(envelope.myCoachCharacteristicPreferences).includes('cleopatra'))
Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,input('cleopatra',{style:'carmen'}),v2))
assert.ok(envelope[coachModulePreferenceKey('cleopatra')]);assert.equal(readCoachPreferenceEnvelope(envelope,'cleopatra','balanced').characteristics.style,'carmen');assert.equal(readCoachPreferenceEnvelope(envelope,'mira','balanced').version,v1)
console.log('MODULE_DUAL_ADMISSION_CONTRACT_OK')
