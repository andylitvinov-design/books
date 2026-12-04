import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getCoachProgramComparison,COACH_VISIBLE_PROGRAM_IDS} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'

test('owner catalog exposes three courses: free Express, Deep and planned Psychosomatics, without granting paid access',()=>{
 assert.deepEqual(COACH_VISIBLE_PROGRAM_IDS,['express-relax','anti-stress','psychosomatics'])
 for(const lang of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(programs.map(p=>p.id),COACH_VISIBLE_PROGRAM_IDS)
  assert.deepEqual(programs.map(p=>p.count),[7,3,7])
  assert.deepEqual(programs.map(p=>p.rows.length),[7,3,7])
  assert.deepEqual(programs.map(p=>p.available),[false,false,false])
  assert.equal(programs[0].title,({en:'Anti-Stress Express',ru:'Антистресс Экспресс',es:'Antiestrés Exprés'})[lang])
  assert.equal(programs[0].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  assert.match(programs[1].price,/5[.,]99/)
  assert.match(programs[2].price,/19[.,]99/)
  assert.equal(programs[2].previewOnly,true)
  assert.match(coachCourseSessionSummary(lang,programs[2]),/7.*15/)
  assert.match(coachCourseSessionSummary(lang,programs[0]),/7.*3/)
  assert.match(coachCourseSessionSummary(lang,programs[1]),/3.*15/)
  for(const p of programs)assert.equal(coachCourseOffer(p.id,lang),null)
  assert.equal(getCoachProgramComparison(lang).programs.length,7)
  for(const id of ['acquaintance','clarity','goal','anti-stress-skills','self-discovery'])assert.ok(getCoachCourseLaunch(lang,id))
  for(const p of programs){
   assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/'+p.id)
   assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  }
  for(const id of ['business','love','health'])assert.ok(getCoachCourseLaunch(lang,id))
 }
 const {programs}=getVisibleCoachPrograms('en')
 assert.deepEqual(programs.map(p=>p.price),['Free','€5.99','€19.99'])
})
test('every catalog card is a direct keyboard-accessible localized course link',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-program-comparison.jsx',import.meta.url),'utf8')
 assert.match(jsx,/<Link href=\{coachCourseLaunchHref\(lang,p\.id,coach\)\}[^>]+data-coach-comparison-launch=\{p\.id\}/)
 assert.doesNotMatch(jsx,/useState|onSelect/)
})
