import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {sexGuidedHref,sexGuidedEntry,sexGuidedSchemeKey} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'
import {isSexCoachingReservedSession} from '../lib/coaching/sex-coaching-protocol-drafts.mjs'
test('first-class localized listing and eight direct guest exercises preserve held paid and AI admission',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  const p=programs.find(p=>p.id==='erotic-fantasies')
  assert.equal(p.count,8);assert.equal(p.durationMinutes,25);assert.equal(p.amount,40);assert.equal(p.currency,'USD');assert.equal(p.available,false)
  assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  assert.equal(coachCourseOffer(p.id,lang),null)
  const menu=coachCourseMenuEntries(lang,'mira',programs).find(r=>r.id===p.id)
  assert.equal(menu.href,coachCourseLaunchHref(lang,p.id,'mira'))
  assert.equal(menu.count,8);assert.match(menu.summary,/25/);assert.match(menu.summary,/40/)
  for(const row of p.rows){
   const key=sexGuidedSchemeKey(row.id)
   assert.equal(sexGuidedHref(lang,row.id),'/'+lang+'/coaching/sessions?start='+key)
   assert.equal(sexGuidedEntry({start:key}).scheme.minutes,25)
   assert.equal(sexGuidedEntry({start:key,coach:'mira'}),null)
   assert.ok(isSexCoachingReservedSession(row.id))
  }
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.match(page,/if\(program==='erotic-fantasies'\)return <EroticFantasiesLanding/)
})
