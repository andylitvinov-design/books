import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getCoachProgramComparison,COACH_VISIBLE_PROGRAM_IDS} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'

test('six public products show owner-approved formats, preserve historical routes and do not grant paid enrollment',()=>{
 assert.deepEqual(COACH_VISIBLE_PROGRAM_IDS,['express-relax','basic-coaching','dreams-coaching','bright-mind-coaching','advanced-anti-stress','personality-assessment'])
 for(const lang of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(programs.map(p=>p.id),COACH_VISIBLE_PROGRAM_IDS)
  assert.deepEqual(programs.map(p=>p.count),[7,1,6,4,8,16])
  assert.deepEqual(programs.map(p=>p.rows.length),[7,1,6,4,8,16])
  assert.deepEqual(programs.map(p=>p.durationMinutes),[5,20,20,30,20,null])
  assert.deepEqual(programs.map(p=>p.amount),[0,0,10,50,20,0])
  assert.deepEqual(programs.map(p=>p.available),[true,true,false,false,false,true])
  assert.equal(programs[0].title,({en:'Basic Anti-Stress',ru:'Базовый антистресс',es:'Antiestrés básico'})[lang])
  assert.equal(programs[0].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  assert.equal(programs[1].price,programs[0].price)
  assert.equal(programs[5].price,programs[0].price)
  assert.match(programs[2].price,/10/)
  assert.match(programs[3].price,/50/)
  assert.match(programs[4].price,/20/)
  assert.deepEqual(programs[4].variants.map(v=>[v.id,v.count,v.durationMinutes,v.amount]),[['relaxed-style',8,30,30]])
  for(const p of programs){
   assert.equal(coachCourseOffer(p.id,lang),null)
   assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/'+p.id)
   assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  }
  assert.equal(getCoachProgramComparison(lang).programs.length,7)
  for(const id of ['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','psychosomatics','inner-power','business','love','health'])assert.ok(getCoachCourseLaunch(lang,id))
 }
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

test('compact course direction cards preserve canonical landing links and access',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-mira-landing.module.css',import.meta.url),'utf8')
 assert.ok(jsx.includes("relax: [{id:'express-relax',label:'Express Relax',Icon:Leaf},{id:'advanced-anti-stress',label:'Advanced Relax'"))
 assert.ok(jsx.includes("money: [{id:'basic-coaching',label:'Express Analysis',bonus:true,Icon:Target},{id:'dreams-coaching',label:'Dreams Coaching'"))
 assert.ok(jsx.includes('data-my-coach-course-link={id} href={catalogCourseHref(p,'))
 assert.ok(jsx.includes('courses={courseOptions}'))
 assert.ok(css.includes('.compactCourseRow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'))
 assert.match(css,/\.compactCourseCard\{[^}]*min-height:44px/)
})

test('self-discovery remains in the existing full course catalog and localized V13.1 landing',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 assert.ok(jsx.includes('courses={courseOptions}'))
 for(const lang of ['en','ru','es']){
  assert.equal(coachCourseLaunchHref(lang,'personality-assessment'),'/'+lang+'/my-coach/programs/personality-assessment')
  assert.equal(coachCourseLaunchHref(lang,'personality-assessment','harry'),'/'+lang+'/my-coach/programs/personality-assessment?coach=harry')
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.ok(page.includes("if(program==='personality-assessment')return <SelfDiscoveryCourse"))
 const landing=readFileSync(new URL('../components/self-discovery-course.jsx',import.meta.url),'utf8')
 assert.match(landing,/data-assessment-v13-lesson/)
 assert.match(landing,/startHref=\{.*self-discovery\?version=13/)
})
