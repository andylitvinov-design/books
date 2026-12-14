import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getCoachProgramComparison} from '../lib/coach-program-comparison.mjs'
import {coachCourseOffer,APPROVED_COURSE_SALES,courseCartPath} from '../lib/commerce/course-cart.mjs'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('purchase modal uses catalog data and never enables planned prices as sales',()=>{
 const modal=read('components/my-coach-course-purchase-modal.jsx')
 for(const lang of ['en','ru','es']){
  const {programs,copy}=getCoachProgramComparison(lang)
  assert.equal(programs.find(p=>p.id==='clarity').price,copy.free)
  for(const id of ['goal','anti-stress']){
   const course=programs.find(p=>p.id===id)
   assert.ok(course.price)
   if(!APPROVED_COURSE_SALES.some(s=>s.id==='coach-'+id))assert.equal(coachCourseOffer(id,lang),null)
  }
 }
 assert.match(modal,/course\.price!==getCoachProgramComparison\(lang\)\.copy\.free/)
 assert.doesNotMatch(modal,/href=\{courseCartPath/)
 assert.match(modal,/disabled aria-describedby=\{noticeId\}/)
 assert.match(modal,/coachCourseSessionSummary\(lang,course\)/)
 assert.match(modal,/coachCourseLaunchHref\(lang,course\.id,personaId\)/)
 assert.equal(courseCartPath('ru',['coach-goal']),'/ru/cart?courses=coach-goal')
})
test('profile and course sheet use one accessible modal without replacing bound sessions',()=>{
 const modal=read('components/my-coach-course-purchase-modal.jsx')
 const gate=read('components/my-coach-greeting-gate.jsx')
 const sheet=read('components/my-coach-course-sheet.jsx')
 const css=read('components/my-coach-course-purchase-modal.module.css')
 assert.match(gate,/isPaidCoursePreview\(course,lang\)&&!businessRunId&&!courseRunId&&!goalTopic/)
 for(const source of [gate,sheet]){
  assert.match(source,/data-coach-course-purchase-trigger=\{course\.id\}/)
  assert.match(source,/<MyCoachCoursePurchaseModal/)
 }
 assert.match(modal,/showModal\(\)/)
 assert.match(modal,/aria-labelledby=\{titleId\}/)
 assert.match(css,/max-height:calc\(100dvh - 28px\)/)
 assert.match(css,/min-height:56px/)
})

test('paid entry mounts the introduction before the unavailable payment form',()=>{
 const modal=read('components/my-coach-course-purchase-modal.jsx')
 assert.match(modal,/action:'prepare',programId:course.id/)
 assert.match(modal,/paid\?course.id:undefined/)
 assert.match(modal,/action:'choice',attemptId:entry.attemptId/)
 assert.match(modal,/paidCourseTextChoice\(draft,lang/)
 for(const file of ['public-coach-program-landing','dreams-coaching-landing','bright-mind-course','psychosomatics-course-preview','my-coach-course-launch'])assert.match(read('components/'+file+'.jsx'),/<MyCoachPaidCourseIntroButton/)
})

test('paid entry voice shares the choice handler; never auto-opens a paid session',()=>{
 const modal=read('components/my-coach-course-purchase-modal.jsx')
 assert.match(modal,/MyCoachPaidEntryVoice/)
 assert.match(modal,/choose\(choice,\{source:'voice'\}\)/)
 assert.match(modal,/source==='manual'\)stopPaidVoice\.current/)
})


test('paid portrait Chat and course sheet use a validated free introduction before funding',()=>{
 const gate=read('components/my-coach-greeting-gate.jsx'),sheet=read('components/my-coach-course-sheet.jsx'),modal=read('components/my-coach-course-purchase-modal.jsx')
 assert.ok(gate.includes("paidCourseEntryHref(lang,quickEntry.program.id,'standard',personaId)"))
 assert.ok(gate.includes('if(paidIntroHref){router.push(paidIntroHref);return}'))
 assert.ok(sheet.includes('href={paidIntroHref} prefetch={false}'))
 assert.ok(modal.includes("paid=['blocked','payment'].includes(entry.stage)"))
 assert.ok(modal.includes('data-coach-payment-card aria-label={fundingLabel}'))
 assert.ok(modal.includes("entry.stage==='payment'?<MyCoachCourseFunding"))
 assert.ok(modal.includes("voiceAvailability==='unavailable'"))
 assert.ok(modal.includes('onAvailability={setVoiceAvailability}'))
})
