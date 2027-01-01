import {defaultCoachSpeechStyle} from '../../lib/coaching/coach-speech-style.mjs'
import {coachLiveVoiceProfile} from '../../lib/coaching/coach-live-voice-profiles.mjs'
// Actual shared source, synthetic character only in this isolated child process.
import assert from 'node:assert/strict'
import {COACH_MODULE_REGISTRY} from '../../lib/coaching/coach-module-admission.mjs'
import {PUBLIC_COACH_PERSONA_IDS,getCoachPersona,buildCoachBehaviorPolicy} from '../../lib/coaching/persona-registry.mjs'
import {getCoachCompactProfile} from '../../lib/coaching/coach-compact-profiles.mjs'
import {getCoachPersonalityCore} from '../../lib/coaching/coach-personality-core.mjs'
import {getCoachCharacterSignature} from '../../lib/coaching/coach-character-signature.mjs'
import {COACH_SKILL_BASE,buildCoachSkillPromptDocument} from '../../lib/coaching/coach-dialogue-skills.mjs'
import {normalizeGeminiFreeLiveStart,geminiFreeLiveSetup} from '../../lib/coaching/gemini-live-free.mjs'
import {normalizeMyCoachProtocol} from '../../lib/personal-coaching/session-protocol.mjs'
import {normalizeMyCoachDraft,coachDraftMatchesResume} from '../../lib/personal-coaching/protocol-draft.mjs'
import {nextCoachPreferenceEnvelope,readCoachPreferenceEnvelope} from '../../lib/personal-coaching/coach-preference-envelope.mjs'
import {coachModuleMotionMedia} from '../../lib/coaching/coach-module-media.mjs'
import {coachGreetingObjectKey} from '../../lib/coaching/coach-greeting-mp3-store.mjs'
import {coachIntroAudioPath} from '../../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {editorialCoachArchivePath} from '../../lib/coaching/editorial-coach-archive.mjs'
const id='fixture-module-zz'
assert.ok(COACH_MODULE_REGISTRY.isAdmitted(id)&&PUBLIC_COACH_PERSONA_IDS.includes(id))
assert.ok(getCoachPersona(id)&&getCoachPersonalityCore(id)&&getCoachCompactProfile(id,'ru'))
assert.equal(getCoachCharacterSignature(id).length,10)
assert.ok(coachModuleMotionMedia(id).poster.includes(id))
for(const locale of ['ru','en','es']){
 const voiceName={ru:'Despina',en:'Kore',es:'Aoede'}[locale]
 const start={personaId:id,locale,voiceName,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true}
 assert.ok(buildCoachBehaviorPolicy(id,{},locale))
 const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart(start))
 assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
 const other=locale==='ru'?'Kore':'Despina'
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voiceName:other}))
 assert.throws(()=>geminiFreeLiveSetup({...normalizeGeminiFreeLiveStart(start),voiceName:other}))
 assert.equal(coachLiveVoiceProfile(id,locale).voiceName,voiceName)
 const style=defaultCoachSpeechStyle(id,locale)
 assert.deepEqual([style.delivery.sentenceFlow,style.delivery.expressiveEmphasis,style.delivery.transitionStyle],['crisp','gentle','direct'])
 assert.ok(setup.systemInstruction.parts[0].text.includes('SPEECH STYLE '+style.version))
 if(locale==='es')assert.match(setup.systemInstruction.parts[0].text,/Speak natural idiomatic Spanish/)
 assert.equal(coachIntroAudioPath(id,locale),'/api/coaching/intro/'+locale+'/'+id+'?v=17')
 assert.equal(editorialCoachArchivePath(id,locale),'/api/coaching/intro/'+locale+'/'+id+'-v17')
 assert.equal(coachGreetingObjectKey(id,locale,'v17'),'v17/'+locale+'/'+id+'.mp3')
}
for(const mode of ['balanced','relax','money'])assert.equal(buildCoachSkillPromptDocument(id,mode).dimensions.length,49)
const protocol={id:'8afbf841-49a0-46e1-b5c1-124a116efa28',personaId:id,locale:'ru',startedAt:'2026-11-19T20:00:00.000Z',completedAt:'2026-11-19T20:01:00.000Z',durationSeconds:60,goal:'',clientSummary:'',clientNextStep:'',turns:[{role:'user',content:'Моя цель — ясность.'},{role:'assistant',content:'Что для вас важно?'}]}
assert.equal(normalizeMyCoachProtocol(protocol).personaId,id)
const draft=normalizeMyCoachDraft({courseSessionId:'introductory',protocol})
assert.equal(coachDraftMatchesResume(draft,'caesar'),true)
const envelope={},version='10000000-0000-4000-8000-000000000001'
Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,{personaId:id,mode:'balanced',expectedVersion:null,confirmed:true,action:'save',settings:{...COACH_SKILL_BASE[id]},characteristics:{style:'caesar'}},version))
assert.equal(readCoachPreferenceEnvelope(envelope,id,'balanced').version,version)
assert.ok(envelope['myCoachModule:'+id+':preferences'])
assert.equal(readCoachPreferenceEnvelope(envelope,id,'relax').characteristics.style,'caesar')
console.log('FUTURE_MODULE_RUNTIME_OK')
