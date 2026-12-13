import test from 'node:test'
import assert from 'node:assert/strict'
import {getScenarioModule,scenarioModuleCards,scenarioModuleIds,scenarioModuleTopics} from '../lib/coaching/scenario-module-catalog.mjs'
import {createScenarioModuleRegistry} from '../lib/coaching/scenario-module-contract.mjs'
import {coachTimeboxState,coachTimeboxPrompt} from '../lib/coaching/session-timebox.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {goalTopicById} from '../lib/coaching/coach-program-topics.mjs'
import {coachCourseSessionBrief,coachCourseProgramSettings} from '../lib/coaching/coach-course-journey.mjs'
import {sessionBlueprint,thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
test('editorial module registers localized entry, selected coach, release and schema without admission',()=>{
 const module=getScenarioModule(NEW_YEAR_DREAM_ID)
 assert.equal(module.personalLiveAdmission,'not-granted')
 assert.equal(module.execution,'local-authored-guidance')
 assert.ok(Object.isFrozen(module))
 assert.deepEqual(scenarioModuleIds,[NEW_YEAR_DREAM_ID])
 assert.deepEqual(scenarioModuleTopics,[module.topic])
 assert.equal(coachCourseProgramSettings(NEW_YEAR_DREAM_ID).type,module.programType)
 const labels={ru:'Новогодняя медитация',en:'New Year Meditation',es:'Meditación de Año Nuevo'}
 for(const locale of Object.keys(labels)){
  for(const coach of ['mira','caesar','carmen','cleopatra']){
   const [card]=scenarioModuleCards(locale,coach)
   assert.equal(card.cta,labels[locale])
   assert.equal(card.credits,0)
   assert.equal(card.price,({ru:'Бесплатно',en:'Free',es:'Gratis'})[locale])
   assert.equal(card.href,'/'+locale+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach='+coach)
  }
  assert.equal(goalTopicById(NEW_YEAR_DREAM_ID),module.topic)
  const blueprint=sessionBlueprint(NEW_YEAR_DREAM_ID,locale)
  assert.equal(blueprint.version,NEW_YEAR_DREAM_RELEASE)
  assert.equal(blueprint.stages.length,8)
  assert.equal(blueprint.checkpoints.length,17)
  const brief=coachCourseSessionBrief(NEW_YEAR_DREAM_ID,locale)
  assert.equal(brief.programId,module.topic.programId)
  assert.equal(brief.scenarioVersion,module.release)
  assert.equal(brief.plannedSeconds,module.time.target)
 }
 assert.equal(thematicScenarioVersion(NEW_YEAR_DREAM_ID),NEW_YEAR_DREAM_RELEASE)
 assert.throws(()=>normalizeGeminiFreeLiveStart({courseSessionId:NEW_YEAR_DREAM_ID}),/GEMINI_LIVE_REQUEST_INVALID/)
})
test('unknown module ids and malformed coach ids cannot generate registered entry',()=>{
 for(const id of ['unknown','__proto__','constructor',null,{}])assert.equal(getScenarioModule(id),null)
 assert.deepEqual(scenarioModuleCards('ru','../../secret'),[])
 assert.deepEqual(scenarioModuleCards('ru',null),[])
})

test('module contract rejects duplicate releases, missing language, invalid schema and provider elevation',()=>{
 const m=getScenarioModule(NEW_YEAR_DREAM_ID)
 assert.throws(()=>createScenarioModuleRegistry([m,m]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,personalLiveAdmission:'approved'}]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,card:locale=>locale==='es'?{}:m.card(locale)}]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,blueprint:locale=>({...m.blueprint(locale),checkpoints:[]})}]),/SCENARIO_MODULE_INVALID/)
 const time=coachTimeboxState(m.clock.closing,m.id)
 assert.equal(time.phase,'closing');assert.equal(time.offerWrapUp,true)
 assert.equal(coachTimeboxPrompt(time),m.clock.prompt)
 assert.notEqual(coachTimeboxPrompt({...time,scenarioId:null}),m.clock.prompt)
})
