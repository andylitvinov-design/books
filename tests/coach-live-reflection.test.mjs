import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_LIVE_REFLECTION_RULE,coachLiveDialogueRules} from '../lib/coaching/coach-dialogue-mode.mjs'
import {getCoachBiography} from '../lib/coaching/coach-biographies.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {antiStressNativeSetup,ANTI_STRESS_NATIVE_TOPICS,CLARITY_NATIVE_TOPICS,ACQUAINTANCE_NATIVE_TOPICS} from '../lib/coaching/anti-stress-free-native.mjs'
import {buildMiniLiveSetup} from '../lib/coaching/anti-stress-mini-live.mjs'
import {buildCoachAcquaintanceLiveSetup} from '../lib/coaching/coach-session-director.mjs'
import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {COACH_COURSE_SESSIONS,COACH_PROGRAM_SESSIONS,INTRODUCTORY_COACH_SESSION_ID} from '../lib/coaching/coach-course-journey.mjs'
import {BUSINESS_DAYBOOK_COACH_IDS} from '../lib/coaching/business-daybook-coach-scenarios.mjs'
import {GOAL_V2_GROUP} from '../lib/coaching/my-goal-v2.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {ANALYSIS_COACHES,analysisVoiceInstruction,newAnalysisProtocol} from '../lib/coaching/express-analysis-voice.mjs'
import {authoredExpressAnalysisTemplate} from '../lib/coaching/express-analysis-session-template.mjs'
import {stagedCoachAuditionChoices,stagedCoachAuditionSetup} from '../lib/coaching/staged-coach-audition.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {miniTemplate} from './helpers/anti-stress-mini-live.mjs'
import {ANTI_STRESS_MINI_SESSION_ID} from '../lib/coaching/anti-stress-course.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {VARIED_REST_COURSE_IDS} from '../lib/coaching/express-relax-varied-practices.mjs'
import {CAESAR_MINI_PROTOCOL} from '../lib/coaching/caesar-mini-relax.mjs'

const locked=PUBLIC_COACH_PERSONA_IDS.flatMap(personaId=>['ru','en','es'].flatMap(locale=>{
 const voiceName=lockedCoachSessionVoice(personaId,locale)
 return voiceName?[{personaId,locale,voiceName}]:[]
}))
const check=(text,bio,session)=>{
 for(const rule of coachLiveDialogueRules(session))assert.equal(text.split(rule).length,2,session)
 assert.ok(text.includes(bio.attitude))
 assert.ok(text.includes(bio.events[0][1]))
}
test('character reactions belong to ordinary speech and cannot supply evidence or human biography',()=>{
 assert.match(COACH_LIVE_REFLECTION_RULE,/immediately in the same audio turn/)
 assert.match(COACH_LIVE_REFLECTION_RULE,/Before any next question, reflect one concrete detail/)
 assert.match(COACH_LIVE_REFLECTION_RULE,/first-person view grounded in your profile/)
 assert.match(COACH_LIVE_REFLECTION_RULE,/Only on request or an accepted offer/)
 assert.match(COACH_LIVE_REFLECTION_RULE,/clearly framed as fictional/)
 assert.match(COACH_LIVE_REFLECTION_RULE,/never counts as an answer, consent or stage progress/)
})
test('native setups carry the selected character without another coach’s story or a new tool',t=>{
 const programs={'anti-stress':ANTI_STRESS_NATIVE_TOPICS,clarity:CLARITY_NATIVE_TOPICS,acquaintance:ACQUAINTANCE_NATIVE_TOPICS}
 let count=0,denied=0
 const authoredMiniIds=new Set([...VARIED_REST_COURSE_IDS,CAESAR_MINI_PROTOCOL.coachId])
 for(const {personaId,locale} of locked){
  if(locale==='es')continue // native token admission is RU/EN only
  const bio=getCoachBiography(personaId)
  for(const [program,topics] of Object.entries(programs))for(const courseSessionId of topics){
   const selection={personaId,locale,courseSessionId}
   if(program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID){
    // A released voice is not a release of an individualized Mini practice.
    // Assert both the independently authored inventory and runtime denial.
    const supported=nativeMiniScenarioSupported(personaId,locale)
    assert.equal(supported,authoredMiniIds.has(personaId),personaId+' '+locale+' Mini scope')
    if(!supported){
     assert.throws(()=>antiStressNativeSetup(selection,program),/NATIVE_REHEARSAL_PROTOCOL_INVALID/)
     denied++;continue
    }
   }
   const setup=antiStressNativeSetup(selection,program)
   const text=setup.systemInstruction.parts[0].text
   check(text,bio,courseSessionId)
   for(const other of PUBLIC_COACH_PERSONA_IDS)if(other!==personaId)assert.ok(!text.includes(getCoachBiography(other).events[0][1]))
   assert.equal(setup.tools?.length??0,0)
   count++
  }
 }
 assert.ok(count>0)
 const pairs=locked.filter(v=>v.locale!=='es')
 assert.equal(denied,pairs.filter(v=>!authoredMiniIds.has(v.personaId)).length)
 assert.equal(count+denied,pairs.length*Object.values(programs).reduce((sum,topics)=>sum+topics.length,0))
 t.diagnostic(count+' admitted native configurations, '+denied+' unsupported Mini configurations denied')
})
test('registered sessions retain their own stage policy and persona across approved voice pairs',t=>{
 const sessions=new Set([...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS,...GOAL_V2_GROUP.sessions].map(s=>s.id))
 for(const id of [...BUSINESS_DAYBOOK_COACH_IDS,...CLARITY_NATIVE_TOPICS,INTRODUCTORY_COACH_SESSION_ID])sessions.add(id)
 for(const {personaId,locale,voiceName} of locked){
  const bio=getCoachBiography(personaId)
  for(const courseSessionId of sessions){
   const start=normalizeGeminiFreeLiveStart({personaId,locale,voiceName,settings:{},consent:true,voiceConsent:true,
    trainingUseConsent:true,courseSessionId,courseScenarioVersion:thematicScenarioVersion(courseSessionId)})
   assert.equal(start.courseSessionId,courseSessionId)
   check(geminiFreeLiveSetup(start).systemInstruction.parts[0].text,bio,courseSessionId)
  }
  const model='gemini-3.1-flash-live-preview'
  const mini=buildMiniLiveSetup({vendor:{provider:'gemini_live',model},personaId,locale,template:miniTemplate})
  const intro=buildCoachAcquaintanceLiveSetup({model,personaId,locale,settings:{},voice:voiceName})
  for(const {setup} of [mini,intro])check(setup.systemInstruction.parts[0].text,bio)
 }
 t.diagnostic(sessions.size+' sessions × '+locked.length+' approved voices, plus Mini and introduction')
})
test('personal intake and owner-only audition receive the right editorial character',()=>{
 const template=authoredExpressAnalysisTemplate()
 for(const personaId of ANALYSIS_COACHES)for(const locale of ['ru','en','es']){
  const record=newAnalysisProtocol({id:'11111111-1111-4111-8111-111111111111',personaId,locale})
  check(analysisVoiceInstruction(personaId,locale,record,template),getCoachBiography(personaId))
 }
 for(const locale of ['ru','en'])for(const {personaId} of stagedCoachAuditionChoices(locale)){
  const setup=stagedCoachAuditionSetup({personaId,locale,courseSessionId:'acquaintance_public'})
  check(setup.systemInstruction.parts[0].text,COACH_RUNTIME_PACKAGES[personaId].coreContent.biography)
 }
})
