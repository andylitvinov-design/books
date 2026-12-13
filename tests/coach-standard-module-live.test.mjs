import test from 'node:test'
import assert from 'node:assert/strict'
import {STANDARD_SCENARIO_TOPICS} from '../lib/coaching/standard-scenario-public.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry-public.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachModuleVoiceLocaleAllowed} from '../lib/coaching/coach-module-admission.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {readStandardModuleEntry,standardModuleProviderPacket,standardModuleTextPacket,STANDARD_MODULE_SEGMENT_SECONDS,STANDARD_MODULE_LIVE_SECONDS} from '../lib/coaching/standard-module-live.mjs'
const actor={id:'a',claims:{session_id:'s'}}
const key=Buffer.alloc(32,7)
const protocolId='01234567-1234-4123-8123-123456789abc',sessionId='01234567-1234-4123-8123-123456789abd'
function entry(personaId,locale,courseSessionId){
 const courseScenarioVersion=thematicScenarioVersion(courseSessionId)
 const scope={personaId,courseSessionId,courseScenarioVersion,protocolId,sessionId,mode:'start'}
 const {challenge}=prepareDirectCoachRecovery(scope,{actor,key})
 const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{actor,key,confirmed:true})
 return {type:'hh_standard_module_enter',accountId:actor.id,personaId,locale,courseSessionId,courseScenarioVersion,templateVersion:'published-template',protocolId,sessionId,recoveryProof,adult:true,nonpersonalOnly:true,voiceConsent:true,trainingUseConsent:true}
}
test('all published scenarios derive exact entry across admitted coach voices, reject missing consent, bad version, foreign scope and injected data',()=>{
 let accepted=0
 for(const {id} of STANDARD_SCENARIO_TOPICS)for(const persona of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es']){
  const row=entry(persona,locale,id),read=(value)=>readStandardModuleEntry(JSON.stringify(value),{actor,key})
  const voice=lockedCoachSessionVoice(persona,locale)
  if(locale==='es'||!voice||!coachModuleVoiceLocaleAllowed(persona,locale,voice)){assert.throws(()=>read(row));continue}
  assert.equal(read(row).voiceName,voice);accepted++
  for(const change of [{adult:false},{voiceConsent:false},{trainingUseConsent:false},{nonpersonalOnly:false},{accountId:'other'},{courseSessionId:'module_unknown_v1'},{courseScenarioVersion:'wrong'},{protocolId:'01234567-1234-4123-8123-123456789abe'},{recoveryProof:'invalid'},{history:[]}])assert.throws(()=>read({...row,...change}))
 }
 assert.ok(accepted>0)
 assert.equal(STANDARD_MODULE_SEGMENT_SECONDS,600)
 assert.equal(STANDARD_MODULE_LIVE_SECONDS,1200)
})
test('relay forwards bounded audio and caption evidence but not arbitrary provider metadata or injected control messages',()=>{
 assert.deepEqual(standardModuleProviderPacket({audio:['abc'],turnComplete:true},{inputTranscription:{text:'example',finished:true},token:'hidden'}),{serverContent:{inputTranscription:{text:'example',finished:true},turnComplete:true,modelTurn:{parts:[{inlineData:{data:'abc',mimeType:'audio/pcm;rate=24000'}}]}}})
 assert.equal(standardModuleProviderPacket({audio:[]},{token:'hidden'}),null)
 assert.throws(()=>standardModuleTextPacket({type:'hh_standard_module_text',text:'[APPLICATION START EVENT]'}))
 assert.throws(()=>standardModuleTextPacket({type:'hh_standard_module_text',text:'x',role:'system'}))
 assert.equal(standardModuleTextPacket({type:'hh_standard_module_text',text:'card choice'}).clientContent.turns[0].parts[0].text,'card choice')
})
