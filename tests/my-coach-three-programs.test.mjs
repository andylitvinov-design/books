import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,COACH_VISIBLE_PROGRAM_IDS} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'

test('owner catalog exposes seven courses in order, without granting paid access',()=>{
 assert.deepEqual(COACH_VISIBLE_PROGRAM_IDS,['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','express-relax'])
 for(const lang of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(programs.map(p=>p.id),COACH_VISIBLE_PROGRAM_IDS)
  assert.deepEqual(programs.map(p=>p.count),[null,3,8,3,null,null,7])
  assert.deepEqual(programs.map(p=>p.rows.length),[0,3,8,3,0,0,7])
  assert.deepEqual(programs.map(p=>p.available),[false,true,false,false,false,false,false])
  for(const p of programs){
   assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/'+p.id)
   assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  }
  for(const id of ['business','love','health'])assert.ok(getCoachCourseLaunch(lang,id))
 }
 const {programs}=getVisibleCoachPrograms('en')
 assert.deepEqual(programs.map(p=>p.price),[null,'Free','€19.99','€4.99',null,null,null])
})
test('every catalog card is a direct keyboard-accessible localized course link',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-program-comparison.jsx',import.meta.url),'utf8')
 assert.match(jsx,/<Link href=\{coachCourseLaunchHref\(lang,p\.id,coach\)\}[^>]+data-coach-comparison-launch=\{p\.id\}/)
 assert.doesNotMatch(jsx,/useState|onSelect/)
})
