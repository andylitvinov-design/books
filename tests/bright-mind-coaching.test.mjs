import test from 'node:test'
import assert from 'node:assert/strict'
import {BRIGHT_MIND_ID,BRIGHT_MIND_PROFILE,brightMindModules,brightMindCurriculum,brightMindScenario,brightMindRows} from '../lib/coaching/bright-mind-coaching.mjs'
import {coachFormatCurriculum,coachFormatScenario} from '../lib/coaching/coach-format-curriculum.mjs'
import {PUBLIC_COACH_OFFER_IDS,publicCoachOffers} from '../lib/coaching/public-coach-offers.mjs'

test('Bright Mind shows the full four-session module price',()=>{
 for(const locale of ['en','ru','es']){
  const offers=publicCoachOffers(locale)
  assert.deepEqual(offers.map(offer=>offer.id),PUBLIC_COACH_OFFER_IDS)
  const matches=offers.filter(offer=>offer.id===BRIGHT_MIND_ID)
  assert.equal(matches.length,1)
  const [offer]=matches
  assert.equal(offer.amount,50)
  assert.equal(offer.price,new Intl.NumberFormat(locale==='en'?'en-IE':locale,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(50))
  assert.equal(offer.count,4)
  assert.equal(offer.durationMinutes,30)
  assert.equal(offer.available,false)
  const modules=brightMindModules(locale)
  assert.deepEqual(modules.map(m=>m.id),['tao','olympus','kemet','zen','shambhala'])
  assert.deepEqual(modules.map(m=>m.status),['authored','authored','authored','planned','planned'])
  assert.deepEqual(modules.map(m=>m.lessons.length),[4,4,4,0,0])
  assert.equal(new Set(modules.flatMap(m=>m.lessons.map(s=>s.id))).size,12)
  assert.ok(modules.every(m=>m.amount===50&&m.durationMinutes===30))
  for(const m of modules.slice(0,3)){
   const c=brightMindCurriculum(locale,m.id)
   assert.equal(c.totalSeconds,7200)
   assert.equal(c.durationSeconds,1800)
   assert.deepEqual(c.phases.map(p=>[p.from,p.to]),[[0,180],[180,420],[420,600],[600,1320],[1320,1620],[1620,1800]])
   assert.deepEqual(c.lessons.map(s=>s.stage),['awakening','activation','expansion','mastery'])
   assert.equal(brightMindRows(locale,m.id).length,4)
   assert.equal(coachFormatCurriculum(BRIGHT_MIND_ID,locale,m.id).variant,m.id)
   for(const lesson of c.lessons){
    const s=brightMindScenario(m.id,lesson.id,locale)
    assert.equal(s.moduleId,m.id)
    assert.equal(s.locale,locale)
    assert.equal(s.durationSeconds,1800)
    assert.equal(s.coachContinuity,'fixed-within-module')
    assert.equal(s.requiresSeparateConsent,true)
    assert.equal(s.profile.validatedTest,false)
    assert.deepEqual(s.profile.dimensions,BRIGHT_MIND_PROFILE)
    assert.deepEqual(s.profile.scale,[0,10])
    assert.ok(s.script.every(p=>p.instruction?.trim()))
    assert.equal(s.script.find(p=>p.id==='active_practice').instruction,lesson.task)
    assert.equal(coachFormatScenario(BRIGHT_MIND_ID,lesson.id,locale,m.id).sessionId,lesson.id)
    assert.equal(coachFormatScenario(BRIGHT_MIND_ID,lesson.id,locale),null)
    assert.equal(brightMindScenario('zen',lesson.id,locale),null)
   }
  }
  assert.equal(brightMindCurriculum(locale,'zen'),null)
  assert.equal(brightMindCurriculum(locale,'invalid'),null)
  assert.equal(brightMindScenario('olympus','bright_tao_01',locale),null)
 }
})
