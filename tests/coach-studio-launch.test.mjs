import assert from 'node:assert/strict'
import test from 'node:test'
import {studioLaunchCatalog} from '../lib/coaching/coach-studio-launch.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {standardScenarioBlueprint} from '../lib/coaching/standard-scenario-runtime.mjs'

test('studio routes use current public identities, exact module and no activation flags',()=>{
  const topics=studioLaunchCatalog()
  assert.ok(topics.some(t=>t.id==='module_new_year_dream_live_v1'))
  assert.ok(topics.some(t=>t.id==='module_tarot_session_v1'))
  for(const t of topics){
    assert.deepEqual(t.entries.map(e=>e.coach),PUBLIC_COACH_PERSONA_IDS)
    for(const {coach,locales} of t.entries){
      assert.equal(locales.es.href,null)
      for(const lang of ['ru','en']){
        assert.equal(standardScenarioBlueprint(t.id,lang,'test').id,t.id)
        const choice=locales[lang]
        if(!choice.voice){assert.equal(choice.href,null);continue}
        assert.equal(choice.href,'/'+lang+'/coaching/sessions?coach='+coach+'&goalCourse='+t.id)
      }
    }
  }
})
