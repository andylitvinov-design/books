import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getCoachProgramComparison,COACH_VISIBLE_PROGRAM_IDS} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'

test('owner catalog exposes six courses: free Express Relax, Coaching and Self Discovery, Deep, planned Psychosomatics and Inner Power, without granting paid access',()=>{
 assert.deepEqual(COACH_VISIBLE_PROGRAM_IDS,['express-relax','clarity','self-discovery','anti-stress','psychosomatics','inner-power'])
 for(const lang of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(programs.map(p=>p.id),COACH_VISIBLE_PROGRAM_IDS)
  assert.deepEqual(programs.map(p=>p.count),[7,3,16,3,7,8])
  assert.deepEqual(programs.map(p=>p.rows.length),[7,3,16,3,7,8])
  assert.deepEqual(programs.map(p=>p.available),[false,true,true,false,false,false])
  assert.equal(programs[0].title,({en:'Anti-Stress Express',ru:'Антистресс Экспресс',es:'Antiestrés Exprés'})[lang])
  assert.equal(programs[0].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  assert.equal(programs[1].price,programs[0].price)
  assert.equal(programs[1].title,({en:'Express Coaching',ru:'Экспресс-коучинг',es:'Coaching exprés'})[lang])
  assert.equal(programs[2].price,programs[0].price)
  assert.match(coachCourseSessionSummary(lang,programs[2]),/16.*5–10/)
  assert.match(programs[3].price,/5[.,]99/)
  assert.match(programs[4].price,/19[.,]99/)
  assert.equal(programs[4].previewOnly,true)
  assert.match(coachCourseSessionSummary(lang,programs[4]),/7.*15/)
  assert.match(coachCourseSessionSummary(lang,programs[0]),/7.*3/)
  assert.match(coachCourseSessionSummary(lang,programs[1]),/3.*20/)
  assert.match(coachCourseSessionSummary(lang,programs[3]),/3.*15/)
  for(const [i,cents] of [[0,0],[1,0],[3,599]]){
   assert.equal(programs[i].promotion.regularCents,9900)
   assert.equal(programs[i].promotion.currentCents,cents)
   assert.equal(programs[i].promotion.currentPrice,programs[i].price)
   assert.deepEqual(getCoachCourseLaunch(lang,programs[i].id).course.promotion,programs[i].promotion)
  }
  assert.equal(programs[4].promotion,undefined)
  assert.equal(programs[5].coachMode,'single-fixed')
  assert.equal(programs[5].price,null)
  assert.equal(programs[5].previewOnly,true)
  assert.match(coachCourseSessionSummary(lang,programs[5]),/8.*20/)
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
 assert.deepEqual(programs.map(p=>p.price),['Free','Free','Free','€5.99','€19.99',null])
})
test('every catalog card is a direct keyboard-accessible localized course link',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-program-comparison.jsx',import.meta.url),'utf8')
 assert.match(jsx,/<Link href=\{coachCourseLaunchHref\(lang,p\.id,coach\)\}[^>]+data-coach-comparison-launch=\{p\.id\}/)
 assert.doesNotMatch(jsx,/useState|onSelect/)
})

test('relaxation and psychosomatics courses reuse one mobile landing without changing access or session routes',()=>{
 const read=name=>readFileSync(new URL('../components/'+name,import.meta.url),'utf8')
 const shared=read('course-landing.jsx'), css=read('course-landing.module.css')
 const express=read('express-relax-course.jsx'), deep=read('my-coach-course-launch.jsx'), psycho=read('psychosomatics-course-preview.jsx')
 for(const source of [express,deep,psycho,read('self-discovery-course.jsx'),read('inner-power-course.jsx')])assert.match(source,/<CourseLanding /)
 assert.ok(express.includes('EXPRESS_RELAX_LESSONS.map'))
 assert.ok(express.includes('expressRelaxSessionHref(lang,row.coachId)'))
 assert.ok(express.includes('startHref={rows[0].href}'))
 assert.ok(deep.includes('if(deep)return <CourseLanding'))
 assert.ok(deep.includes('startHref={startHref}'))
 assert.match(psycho,/<CourseLanding[^>]+ preview /)
 assert.ok(shared.includes('startHref&&!preview'))
 assert.ok(shared.includes('row.href&&!preview'))
 assert.ok(shared.includes('data-express-relax-method'))
 assert.ok(shared.includes('Illustrative example'))
 assert.doesNotMatch(shared,/<audio|<video|PlayCircle/)
 assert.match(css,/\.cta\{[^}]+min-height:60px/)
 assert.match(css,/\.lesson\{[^}]+grid-template-columns:104px minmax\(0,1fr\)/)
 assert.match(css,/@media\(min-width:700px\)/)
})
