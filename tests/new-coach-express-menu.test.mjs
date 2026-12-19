import test from 'node:test'
import assert from 'node:assert/strict'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
const programs=[{id:'express-relax',available:true,amount:0,price:'Free',count:8,durationMinutes:8}]
const lookup=(coach,locale)=>coachCourseMenuEntries(locale,coach,programs).find(row=>row.id==='express-relax')
test('Diana remains held in RU and EN until an exact voice is admitted',()=>{
 for(const id of ['diana'])for(const lang of ['ru','en']){
  const row=lookup(id,lang)
  assert.equal(row.href,null)
  assert.match(row.status,/Недоступно|Not available/)
 }
})
test('existing approved coaches retain their exact launch URL and longer catalog duration',()=>{
 for(const id of ['mira','merlin'])for(const lang of ['ru','en']){
  const row=lookup(id,lang)
  assert.ok(row.href.includes('/'+lang+'/'));assert.ok(row.href.includes('coach='+id));assert.equal(row.status,null)
  assert.match(row.duration,/^8 /)
 }
})
test('Spanish keeps the independent existing entry; does not receive RU/EN release',()=>{
 const row=lookup('carmen','es');assert.ok(row.href.startsWith('/es/'));assert.equal(row.status,null)
})
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '../lib/coaching/express-scenario-releases.mjs'
import {GUIDED_IMMERSION_LIVE_COURSE_IDS,GUIDED_IMMERSION_EDITORIAL_IDS,guidedImmersionPractice} from '../lib/coaching/express-relax-guided-immersion.mjs'
for(const locale of ['ru','en','es'])for(const coachId of GUIDED_IMMERSION_EDITORIAL_IDS)test('editorial, launch and release state match for '+coachId+' '+locale,()=>{
 const practice=guidedImmersionPractice(coachId,locale),fresh=resolveExpressScenarioRelease(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE),row=lookup(coachId,locale)
 assert.ok(practice)
 const active=GUIDED_IMMERSION_LIVE_COURSE_IDS.includes(coachId)
 if(locale==='es'){assert.equal(fresh,null);assert.ok(row.href?.startsWith('/es/'));return}
 assert.equal(Boolean(fresh),active)
 assert.equal(Boolean(row.href),active)
 if(active){assert.equal(row.status,null);assert.ok(row.href.includes('coach='+coachId))}
 else assert.match(row.status,/Недоступно|Not available/)
})

import {portraitCoachChatHref,smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {expressRelaxSessionHref} from '../lib/coaching/express-relax-completion.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
for(const locale of ['ru','en'])test('the course menu and both voice launchers agree with the native release: '+locale,()=>{
 for(const coachId of GUIDED_IMMERSION_EDITORIAL_IDS){
  const entry=lookup(coachId,locale),relaxHref=expressRelaxSessionHref(locale,coachId)
  const options={locale,coachId,entries:[entry],relaxHref}
  const expected=nativeMiniScenarioSupported(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)?relaxHref:null
  const row=smartStartNavigationOptions(options).find(item=>item.id==='express-relax')
  assert.equal(row?.href??null,expected,coachId)
  assert.equal(portraitCoachChatHref({...options,entry}),expected,coachId)
 }
})

import {ANTI_STRESS_NATIVE_MODEL,readAntiStressNativeEntry,resolveNativeScenarioSelection} from '../lib/coaching/anti-stress-free-native.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
import {attunedRestScenario} from '../lib/coaching/express-relax-attuned-depth.mjs'
import {createNativeAttunedRelaxCapture} from '../lib/coaching/native-relax-attuned-capture.mjs'
import {expressRelaxCatalogIds} from '../lib/coaching/express-relax-catalog.mjs'
import {expressRelaxCompletion,expressRelaxCompletionTarget} from '../lib/coaching/express-relax-completion.mjs'

for(const [personaId,voiceName] of Object.entries({carmen:'Despina',cleopatra:'Callirrhoe',dion:'Rasalgethi'}))for(const locale of ['ru','en'])test(personaId+' '+locale+' starts the standard 8-minute session with its own exact voice',async()=>{
 const courseSessionId='anti_stress_mini',releaseId=FRESH_EXPRESS_SCENARIO_RELEASE
 const payload={type:'hh_anti_stress_native_enter',accountId:'owner-fixture',personaId,locale,courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true,scenarioReleaseId:releaseId}
 const selection=readAntiStressNativeEntry(JSON.stringify(payload),'owner-fixture')
 const spec=resolveNativeScenarioSelection(selection,'anti-stress')
 const scenario=attunedRestScenario(personaId,locale,'express')
 assert.equal(spec.voicePlan.durationSeconds,480)
 assert.equal(spec.coachId,personaId)
 assert.equal(spec.protocolSessionId,'express_relax_'+personaId)
 assert.equal(scenario.timing.durationSeconds,480)
 assert.ok(scenario.checkIn.afterBeat>0)
 assert.equal(scenario.requiresBodyAssessment,false)
 assert.ok(scenario.beats.every(beat=>!/[{}]/.test(beat.text)))
 if(personaId==='dion'){
  assert.deepEqual(scenario.choices.map(c=>c.id),['rest'])
  assert.equal(attunedRestScenario(personaId,locale,'depth').requiresBodyAssessment,true)
 }
 const attunedScope={readinessVerified:true,releaseId,sessionId:'fixture_session',coachId:personaId,locale,attemptId:'fixture_attempt',revision:1}
 assert.ok(createNativeAttunedRelaxCapture('fixture_session',spec,{attunedScope,readHumanSpeech:()=>null}).snapshot())
 assert.equal(expressRelaxCatalogIds(locale).length,8)
 assert.equal(expressRelaxCompletion(personaId,locale,releaseId).standalone,true)
 assert.equal(expressRelaxCompletionTarget(locale,personaId,releaseId).kind,'results')
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...payload,locale:'es'}),'owner-fixture'))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...payload,voiceConsent:false}),'owner-fixture'))
 const now=Date.now()
 const receipt=await issueOwnerNativeDirectToken({model:ANTI_STRESS_NATIVE_MODEL,apiKey:'AIza'+'x'.repeat(35)},selection,'anti-stress',now+480000,{now,fetcher:async(_endpoint,init)=>{
  const body=JSON.parse(init.body)
  assert.equal(body.uses,1)
  assert.equal(body.bidiGenerateContentSetup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
  return {ok:true,json:async()=>({name:'auth_tokens/LOCAL_DUMMY_COACH'})}
 }})
 assert.equal(receipt.voiceName,voiceName)
 assert.equal(receipt.sessionSeconds,480)
})
