import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DREAMS_LANDING_COPY} from '../lib/coaching/dreams-landing-copy.mjs'
import {publicCoachOffer} from '../lib/coaching/public-coach-offers.mjs'
test('Dreams V2 preview has three modules, six lessons, and canonical full-course price in all locales',()=>{
 for(const lang of ['en','ru','es']){
  const t=DREAMS_LANDING_COPY[lang],offer=publicCoachOffer(lang,'dreams-coaching')
  assert.equal(t.modules.length,3);assert.equal(t.lessons.length,6);assert.equal(t.scales.length,6)
  assert.equal(offer.amount,10);assert.equal(offer.count,6);assert.equal(offer.durationMinutes,20);assert.equal(offer.available,false)
  const credits=({en:'credits',ru:'кредитов',es:'créditos'})[lang]
  assert.equal(offer.price,'60 '+credits+' / $6')
  assert.ok(t.compare.includes('10 '+credits+' / $1'))
  assert.ok(t.compare.includes('70 '+credits+' (−86%)'))
  assert.doesNotMatch(t.compare,/300|€/u)
  assert.ok(t.compareNote);assert.ok(t.example)
  assert.ok(t.lessons.every(l=>l.length===4&&l.every(Boolean)))
 }
 assert.deepEqual(DREAMS_LANDING_COPY.ru.lessons.map(l=>l[0]),['Моя мечта','Моё истинное желание','За пределами ограничений','Сокровищница возможностей','От мечты к плану','Семя будущего'])
 const source=readFileSync(new URL('../components/dreams-coaching-landing.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('<details>'));assert.ok(source.includes('course.price'));assert.ok(source.includes("coachCourseLaunchHref(lang,'basic-coaching',coach)"));assert.ok(!source.includes('data-course-landing-start'))
})
