import './coach-live-checkpoint-size.test.mjs'
import './coach-live-reflection.test.mjs'
import './coach-reflected-checkpoint.test.mjs'
import './native-verified-reply-playback.test.mjs'
import './coach-speech-style.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_PERSONAS} from '../lib/coaching/persona-registry.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_AUDIO_PROFILES,coachAudioDirection,coachAudioModeForCourse} from '../lib/coaching/coach-audio-profiles.mjs'
import {approvedGeminiVoice,coachVocalDelivery,coachLiveVocalDelivery,MIRA_RU_LIVE_DELIVERY} from '../lib/coaching/gemini-voice-catalog.mjs'
test('all twelve registered personas have distinct coaching and therapy audio profiles',()=>{
 assert.deepEqual(Object.keys(COACH_AUDIO_PROFILES).sort(),COACH_PERSONAS.map(p=>p.id).sort())
 for(const p of COACH_PERSONAS){
  const profile=COACH_AUDIO_PROFILES[p.id];assert.ok(profile.therapy.wpm<profile.coaching.wpm)
  for(const locale of ['ru','en','es']){
   const coaching=coachAudioDirection(p.id,locale,'coaching');const therapy=coachAudioDirection(p.id,locale,'therapy');
   assert.ok(coaching.includes(profile.identity));assert.ok(therapy.includes(profile.identity));assert.notEqual(coaching,therapy)
   assert.match(therapy,/permission before exercises/);assert.match(therapy,/not a licensed therapist/)
   const voice=approvedGeminiVoice(p.id,locale)
   const moduleRow=COACH_MODULE_REGISTRY.get(p.id)
   if(moduleRow&&!COACH_MODULE_REGISTRY.voiceAllowed(p.id,locale)){
    assert.equal(voice,null);assert.equal(coachVocalDelivery(p.id,locale,voice,'therapy'),'')
    continue
   }
   assert.ok(coachVocalDelivery(p.id,locale,voice,'therapy').includes(therapy))
   if(moduleRow){
    assert.equal(coachVocalDelivery(p.id,locale,'UnknownVoice','therapy'),'')
    const live=coachLiveVocalDelivery(p.id,locale,voice,'therapy')
    assert.match(live,/THERAPEUTIC LIVE DELIVERY/);assert.match(live,/permission before exercises/)
    assert.match(live,/VOICE DELIVERY PROFILE/)
    const phases=live.split('PHASE-DEPENDENT LIVE VOICE MODE')
    assert.equal(phases.length,2,'separate meditation mode remains present')
    assert.equal((phases[0].match(/words per minute/g)||[]).length,1,'only the ordinary Live passport sets spoken WPM')
    assert.equal((phases[1].match(/words per minute/g)||[]).length,1,'meditation has its own admitted pace')
   }
  }
 }
 assert.equal(coachAudioDirection('__proto__','ru','therapy'),'')
 assert.equal(coachAudioModeForCourse(null),'coaching');assert.equal(coachAudioModeForCourse({type:'therapy'}),'therapy');assert.equal(coachAudioModeForCourse({mode:'therapy'}),'coaching');assert.equal(coachAudioModeForCourse({programType:'therapy'}),'coaching')
})

import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {ANTI_STRESS_SESSION_IDS,ANTI_STRESS_PROGRAM_ID,coachProgramSettings} from '../lib/coaching/coach-program-mode.mjs'
import {normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '../lib/coaching/gemini-coach-tts.mjs'
const body={personaId:'mira',locale:'ru',settings:{},voiceName:'Sulafat',consent:true,voiceConsent:true,trainingUseConsent:true}
test('live tokens preserve each approved base voice and select exact mode only in guarded therapy path',()=>{
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en']){
  const voice=approvedGeminiVoice(id,locale)
  const start=normalizeGeminiFreeLiveStart({...body,personaId:id,locale,voiceName:voice})
  const ordinary=geminiFreeLiveSetup(start), internal={...start,courseSessionId:ANTI_STRESS_SESSION_IDS[0]}
  assert.throws(()=>geminiFreeLiveSetup(internal)); assert.throws(()=>normalizeGeminiFreeLiveStart({...body,courseSessionId:ANTI_STRESS_SESSION_IDS[0]}))
  const therapy=geminiFreeLiveSetup(internal,{trustedTherapy:true})
  assert.equal(ordinary.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice);assert.equal(therapy.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
  assert.ok(ordinary.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice,'coaching')))
  assert.ok(therapy.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice,'therapy')))
  assert.ok(!therapy.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice,'coaching')))
  if(id==='caesar'&&locale==='en')for(const setup of [ordinary,therapy]){
   assert.match(setup.systemInstruction.parts[0].text,setup===ordinary?/75–85 words per minute/:/hh-coach-therapy-voice-20261212-v2/)
   assert.doesNotMatch(setup.systemInstruction.parts[0].text,/120 words per minute|95 words per minute/)
  }
  assert.equal(therapy.realtimeInputConfig.automaticActivityDetection.silenceDurationMs,1400)
 }
 assert.equal(coachAudioModeForCourse(coachProgramSettings(ANTI_STRESS_PROGRAM_ID)),'therapy')
})
test('TTS public request rejects mode overrides; internal trusted course changes delivery without changing voice or making a vendor call',async()=>{
 const request={provider:'gemini_tts_free',locale:'ru',personaId:'mira',text:'Нейтральный тест.',voiceName:'Sulafat',voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}
 assert.throws(()=>normalizeGeminiCoachTtsInput({...request,mode:'therapy'}));assert.throws(()=>normalizeGeminiCoachTtsInput({...request,trustedProgramSettings:{type:'therapy'}}))
 const input=normalizeGeminiCoachTtsInput(request), config={provider:'gemini_tts_free',model:'gemini-3.8-flash-lite-tts',apiKey:'AIza'+'A'.repeat(36)}
 for(const mode of ['coaching','therapy']){
  let sent;const fetcher=async(_url,o)=>{sent=JSON.parse(o.body);return {ok:false,status:503}}
  await assert.rejects(synthesizeGeminiCoachTts({config,input,fetcher,trustedProgramSettings:coachProgramSettings(mode==='therapy'?ANTI_STRESS_PROGRAM_ID:null)}),/GEMINI_COACH_TTS_UNAVAILABLE/)
  assert.equal(sent.input[0].content[0].annotations[0].style,coachVocalDelivery('mira','ru',input.voiceName,mode));assert.equal(sent.generation_config.speech_config[0].voice,input.voiceName);assert.equal(sent.store,false)
 }
})

import {geminiFreeLiveConfig,issueGeminiFreeLiveToken,issueGeminiAntiStressLiveToken} from '../lib/coaching/gemini-live-free.mjs'
import {createAntiStressRun} from '../lib/coaching/anti-stress-runs.mjs'
import {geminiLiveSetupForToken} from '../lib/coaching/gemini-live-transport.mjs'
import {COACH_AUDIO_PROFILE_VERSION} from '../lib/coaching/coach-audio-wire.mjs'
import {readFileSync} from 'node:fs'
test('exact outgoing provider JSON and browser socket agree for each approved RU/EN coach in both modes',async()=>{
 const config=geminiFreeLiveConfig({HH_GEMINI_FREE_API_KEY:'AIza'+'A'.repeat(36),HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_COACHING_BRAIN_ENABLED:'true',HH_COACHING_LIVE_VOICE_ENABLED:'true',HH_COACHING_LIVE_VOICE_APPROVED:'true'})
 const privateEnv={
  HH_GEMINI_API_KEY:'AIza'+'B'.repeat(36),HH_MY_COACH_GEMINI_MODEL:'gemini-3.1-flash-live-preview',
  HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',
  HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true',
 }
 const now=1795100000000,uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),protocolId=uuid(2)
 const run=createAntiStressRun({id:uuid(1),protocolIds:[protocolId,uuid(3),uuid(4)],access:'free',createdAt:now})
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en'])for(const mode of ['coaching','therapy']){
  const voice=approvedGeminiVoice(id,locale),ordinary=normalizeGeminiFreeLiveStart({...body,personaId:id,locale,voiceName:voice})
  const start=mode==='therapy'?{...ordinary,courseSessionId:ANTI_STRESS_SESSION_IDS[0]}:ordinary
  const opts=mode==='therapy'?{antiStressLease:{leaseId:uuid(90),run,sessionId:start.courseSessionId,protocolId,now,previousCredentialExpiresAt:null,reservedExpiresAt:new Date(now+900000).toISOString(),expiresAt:new Date(now+900000).toISOString(),newSessionExpireTime:new Date(now+45000).toISOString()}}:{}
  let sent
  const request={now,...opts,fetcher:async(_url,o)=>{sent=JSON.parse(o.body);return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-audio-profile'})}}}
  const token=mode==='therapy'?await issueGeminiAntiStressLiveToken(privateEnv,start,request):await issueGeminiFreeLiveToken(config,start,request)
  const setup=sent.bidiGenerateContentSetup;assert.ok(sent.fieldMask.split(',').includes('systemInstruction'))
  assert.ok(setup.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice,mode)))
  assert.equal(token.audioProfile.version,COACH_AUDIO_PROFILE_VERSION);assert.equal(token.audioProfile.mode,mode);assert.equal(token.audioProfile.voiceName,voice)
  assert.equal(token.audioProfile.silenceDurationMs,mode==='therapy'?1400:900)
  const socket=geminiLiveSetupForToken(token,start).setup
  assert.deepEqual(socket.generationConfig.speechConfig,setup.generationConfig.speechConfig);assert.deepEqual(socket.realtimeInputConfig,setup.realtimeInputConfig)
  for(const patch of [{mode:mode==='therapy'?'coaching':'therapy'},{version:'wrong'},{locale:'es'},{voiceName:'wrong'},{silenceDurationMs:1},{courseSessionId:'different'}])assert.throws(()=>geminiLiveSetupForToken({...token,audioProfile:{...token.audioProfile,...patch}},start))
  assert.throws(()=>geminiLiveSetupForToken({...token,audioProfile:null},start))
  const {audioProfile,...legacy}=token;
  if(mode==='therapy')assert.throws(()=>geminiLiveSetupForToken(legacy,start));else assert.equal(geminiLiveSetupForToken(legacy,start).setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice);
  if(mode==='coaching')assert.ok(!setup.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice,'therapy')));
 }
 const ui=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('geminiLiveSetupForToken(token,r)'));assert.ok(ui.includes('[personaId,lang,voiceName,courseSessionId,courseScenarioVersion,dialogueRelease,enabled,expressIntro,analysisSelection?.sessionId,nativeSelected]'));assert.ok(ui.includes('r.analysisSelection?.sessionId!==analysisSelection?.sessionId'));assert.ok(ui.includes('data-coach-audio-profile-mode={runtime.current?.ready?'))
})


test('Russian Mira Live alone retains Erinome and the Russian presentation voice direction',()=>{
 for(const mode of ['coaching','therapy']){
  const baseline=coachVocalDelivery('mira','ru','Erinome',mode)
  const live=coachLiveVocalDelivery('mira','ru','Erinome',mode)
  assert.match(live,/VOICE DELIVERY PROFILE/);assert.ok(live.includes(MIRA_RU_LIVE_DELIVERY))
  assert.ok(!baseline.includes(MIRA_RU_LIVE_DELIVERY),'recorded TTS stays unchanged')
  assert.match(live,/без английского или иного иностранного акцента/)
  assert.match(live,/после переподключения/)
  const en=coachVocalDelivery('mira','en','Sulafat',mode)
  assert.match(coachLiveVocalDelivery('mira','en','Sulafat',mode),/VOICE DELIVERY PROFILE/);assert.match(coachLiveVocalDelivery('mira','en','Sulafat',mode),/PRESENTATION VOICE CONTINUITY/)
  assert.equal(coachLiveVocalDelivery('mira','ru','Gacrux',mode),coachVocalDelivery('mira','ru','Gacrux',mode))
 }
 const start=normalizeGeminiFreeLiveStart(body)
 assert.equal(start.voiceName,'Erinome')
 for(const [input,trustedTherapy] of [[start,false],[{...start,courseSessionId:ANTI_STRESS_SESSION_IDS[0]},true]]){
  const setup=geminiFreeLiveSetup(input,{trustedTherapy})
  assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
  assert.deepEqual(setup.inputAudioTranscription,{languageCodes:['ru-RU']})
  assert.ok(setup.systemInstruction.parts[0].text.includes(MIRA_RU_LIVE_DELIVERY))
  assert.equal(setup.speechConfig.languageCode,undefined,'no unsupported native speechConfig field')
 }
})

// Both token mint and browser setup use the same native endpointer.
test('native Express endpointer is faster without changing long-practice or ordinary mode',async()=>{
 const {geminiOwnerPracticeSetup}=await import('../lib/coaching/gemini-live-transport.mjs')
 for(const locale of ['ru','en'])for(const id of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
  const voice=approvedGeminiVoice(id,locale),setup=(program,course)=>geminiOwnerPracticeSetup('gemini-3.1-flash-live-preview',voice,locale,program,course,null,null,id).setup
  assert.equal(setup('anti-stress','anti_stress_mini').realtimeInputConfig.automaticActivityDetection.silenceDurationMs,750)
  assert.equal(setup('anti-stress',ANTI_STRESS_SESSION_IDS[0]).realtimeInputConfig.automaticActivityDetection.silenceDurationMs,1400)
  assert.equal(setup('clarity','clarity_day_1').realtimeInputConfig.automaticActivityDetection.silenceDurationMs,900)
 }
})

import {COACH_LIVE_VOICE_PROFILES,coachMeditationVoiceProfile,coachMeditationVoiceDirection,resolveCoachLiveVoice,coachVoiceNumericDirection,coachVoiceDeliveryReceipt,coachMeditationVoiceRecord,normalizeStoredCoachLiveVoice} from '../lib/coaching/coach-live-voice-profiles.mjs'

test('third mode is slower than both base passports without modifying the locked identity',()=>{
 for(const profile of COACH_LIVE_VOICE_PROFILES){
  const before=JSON.stringify(profile)
  const selection={profile}
  const m=coachMeditationVoiceProfile(selection)
  assert.ok(m.wpmMin<m.wpmMax)
  assert.ok(m.wpmMax<Math.min(profile.coaching.wpmMin,profile.therapy.wpmMin))
  assert.ok(m.pauseMinMs>=3000&&m.quietPauseMinMs>=8000)
  assert.equal(JSON.stringify(profile),before)
 }
})
test('all approved RU/EN Live voices carry a phase-scoped meditation override',()=>{
 for(const profile of COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live')){
  const {personaId,locale,voiceName}=profile
  const selection=resolveCoachLiveVoice(personaId,locale,voiceName)
  for(const mode of ['coaching','therapy']){
   const instruction=coachLiveVocalDelivery(personaId,locale,voiceName,mode)
   assert.ok(instruction.includes(coachMeditationVoiceDirection(selection,mode)))
   assert.ok(instruction.includes(coachVoiceNumericDirection(selection,mode)))
   assert.match(instruction,/switch to MEDITATION before the first spoken guidance cue/)
   assert.match(instruction,/explicitly agrees/)
   assert.match(instruction,/APPLICATION PRACTICE PACING/)
   assert.match(instruction,/supersede ALL ordinary coaching\/therapy/)
   assert.match(instruction,/return to (coaching|therapy) BEFORE asking/)
   assert.match(instruction,/reconnect alone neither starts nor restarts/)
   assert.equal(coachVoiceDeliveryReceipt(personaId,locale,voiceName,mode).voiceName,voiceName)
  }
 }
})
test('unapproved and fallback voices stay unchanged; meditation guidance never grants admission',()=>{
 const fallback=coachMeditationVoiceDirection(null,'therapy')
 assert.match(fallback,/Start in therapy/)
 assert.match(fallback,/return to therapy BEFORE asking/)
 assert.match(fallback,/this mode does not authorize a new exercise/)
 assert.equal(coachLiveVocalDelivery('merlin','es','Algieba','therapy'),coachVocalDelivery('merlin','es','Algieba','therapy'))
 assert.equal(resolveCoachLiveVoice('merlin','es','Algieba'),null)
})

import {buildCoachAcquaintanceLiveSetup} from '../lib/coaching/coach-session-director.mjs'
import {paceAndLevelCoachLivePcm16} from '../lib/coaching/coach-live-output.mjs'

test('stored meditation profile is validated and exposed in every approved voice receipt',()=>{
 for(const p of COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live')){
  const meditation=coachMeditationVoiceRecord(p)
  const row={voice_profile_key:p.profileKey,provider_voice_ref:p.voiceName,editorial_status:'approved',profile:p,meditation}
  const stored=normalizeStoredCoachLiveVoice(row,p.personaId,p.locale)
  assert.equal(stored.meditationSource,'database-verified')
  const receipt=coachVoiceDeliveryReceipt(p.personaId,p.locale,p.voiceName,'therapy',stored)
  assert.deepEqual(receipt.meditation,{...meditation,source:'database-verified'})
  const mismatch=normalizeStoredCoachLiveVoice({...row,meditation:{...meditation,wpmMin:1}},p.personaId,p.locale)
  assert.equal(mismatch.source,'database-verified')
  assert.equal(mismatch.meditationSource,'release-pinned')
  assert.deepEqual(mismatch.meditation,meditation)
  const setup=buildCoachAcquaintanceLiveSetup({model:'gemini-3.1-flash-live-preview',personaId:p.personaId,locale:p.locale,settings:{},voice:p.voiceName,voiceDeliveryProfile:stored}).setup
  assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,p.voiceName)
  assert.ok(setup.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(p.personaId,p.locale,p.voiceName,'coaching',stored)))
 }
})
test('completed turn PCM uses exactly the released output rate, without changing the input',()=>{
 const input=new Uint8Array(960),view=new DataView(input.buffer)
 for(let i=0;i<480;i++)view.setInt16(i*2,Math.round(4000*Math.sin(i/12)),true)
 const original=input.slice()
 for(const p of COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live')){
  const output=paceAndLevelCoachLivePcm16(input,p.personaId,p.locale)
  assert.equal(output.length,2*Math.ceil(480*100/p.output.ratePercent))
  assert.deepEqual(input,original)
 }
 assert.equal(paceAndLevelCoachLivePcm16(input,'caesar','es'),input)
})

import {coachVoiceModeForScenario} from '../lib/coaching/coach-program-mode.mjs'
import {coachTherapeuticVoiceProfile,coachEffectiveLivePace,COACH_THERAPEUTIC_VOICE_VERSION} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachFormatCurriculum,coachFormatScenario} from '../lib/coaching/coach-format-curriculum.mjs'
test('therapeutic courses select the shared slower delivery without changing coaching or admission',()=>{
 for(const programId of ["anti-stress","anti-stress-three-session","express-relax","advanced-anti-stress","dreams-coaching","love-coaching","erotic-fantasies"])assert.equal(coachVoiceModeForScenario({programId}),'therapy')
 for(const courseSessionId of ["anti_stress_mini","anti_stress_ground","anti_stress_calm","anti_stress_resource","dreams-safe-place","dreams_01","dreams_02","dreams_03","dreams_04","dreams_05","dreams_06","advanced_stress_01","advanced_stress_02","advanced_stress_03","advanced_stress_04","advanced_stress_05","advanced_stress_06","advanced_stress_07","advanced_stress_08","erotic_fantasies_01","erotic_fantasies_02","erotic_fantasies_03","erotic_fantasies_04","erotic_fantasies_05","erotic_fantasies_06","erotic_fantasies_07","erotic_fantasies_08"])assert.equal(coachVoiceModeForScenario({courseSessionId}),'therapy')
 for(const programId of ['clarity','basic-coaching','business','life-coaching','standard-modules','acquaintance','unknown'])assert.equal(coachVoiceModeForScenario({programId}),'coaching')
 assert.equal(coachVoiceModeForScenario({programId:'new-reviewed-program',scenarioType:'therapy'}),'therapy')
 assert.equal(coachVoiceModeForScenario({programId:'dreams-coaching',scenarioType:'coaching'}),'therapy')
 for(const locale of ['ru','en','es'])for(const programId of ['advanced-anti-stress','dreams-coaching','basic-coaching']){
  const c=coachFormatCurriculum(programId,locale)
  assert.equal(c.voiceMode,coachVoiceModeForScenario({programId}))
  for(const lesson of c.lessons)assert.equal(coachFormatScenario(programId,lesson.id,locale).voiceMode,c.voiceMode)
 }
 for(const p of COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live')){
  const target=coachTherapeuticVoiceProfile(p),med=coachMeditationVoiceProfile({profile:p})
  assert.ok(target.wpmMin<=p.therapy.wpmMin&&target.wpmMax<=p.therapy.wpmMax)
  assert.ok(target.wpmMax<=80&&target.wpmMax>target.wpmMin)
  assert.ok(target.pauseMinMs>=1800&&target.pauseMaxMs>=3200&&med.wpmMax<target.wpmMin)
  assert.deepEqual(coachTherapeuticVoiceProfile(p,{pace:10}),target)
  assert.ok(coachTherapeuticVoiceProfile(p,{pace:0}).wpmMin<=target.wpmMin)
  assert.deepEqual(coachEffectiveLivePace(p,'coaching'),p.coaching)
  const live=coachLiveVocalDelivery(p.personaId,p.locale,p.voiceName,'therapy'),receipt=coachVoiceDeliveryReceipt(p.personaId,p.locale,p.voiceName,'therapy')
  assert.equal(receipt.therapyVoiceVersion,COACH_THERAPEUTIC_VOICE_VERSION)
  assert.equal(receipt.wpmMin,target.wpmMin);assert.equal(receipt.wpmMax,target.wpmMax);assert.equal(receipt.voiceName,p.voiceName)
  assert.equal((live.match(/VOICE DELIVERY PROFILE/g)||[]).length,1)
  assert.ok(live.includes(target.wpmMin+'–'+target.wpmMax+' words per minute'))
  assert.match(live,/from the very first greeting/);assert.match(live,/return to therapy BEFORE asking/)
  assert.ok(!coachLiveVocalDelivery(p.personaId,p.locale,p.voiceName,'coaching').includes(COACH_THERAPEUTIC_VOICE_VERSION))
 }
})
