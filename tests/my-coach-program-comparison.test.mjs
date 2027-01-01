import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getCoachProgramComparison,COACH_COMPARISON_LOCALES,COACH_PROGRAM_PREVIEW_PRICE_EUR} from '../lib/coach-program-comparison.mjs'
import {CLARITY_SYLLABUS,clarityDaybookPath} from '../lib/app/clarity-program.mjs'
import {COACH_PROGRAM_GROUPS} from '../lib/coaching/coach-program-topics.mjs'
import {isUnifiedMobileDockAppPath,unifiedMobileDockActive} from '../lib/unified-mobile-dock.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('seven localized courses share the real session syllabus and keep planned prices out of checkout',()=>{
 assert.equal(COACH_PROGRAM_PREVIEW_PRICE_EUR,19.9)
 for(const lang of COACH_COMPARISON_LOCALES){
  const {copy,programs}=getCoachProgramComparison(lang)
  assert.deepEqual(programs.map(p=>p.id),['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','express-relax'])
  assert.deepEqual(programs.map(p=>p.count),[null,3,8,3,null,16,lang==='es'?7:8])
  assert.deepEqual(programs[1].rows.map(p=>p.title),CLARITY_SYLLABUS[lang].map(row=>row[0]))
  assert.deepEqual(programs[2].rows.map(p=>p.title),COACH_PROGRAM_GROUPS.find(g=>g.id==='goal').sessions.map(row=>row.title[lang]))
  assert.equal(programs[1].price,copy.free)
  assert.equal(programs[2].available,false)
  assert.ok(programs.every(p=>p.title&&p.description&&p.rows.every(row=>row.title)))
  assert.equal(clarityDaybookPath(lang),'/'+lang+'/app/daybook?program=clarity')
  assert.equal(isUnifiedMobileDockAppPath('/'+lang+'/my-coach/programs'),true)
  assert.equal(unifiedMobileDockActive('/'+lang+'/my-coach/programs'),'coach')
 }
})
test('comparison entry uses real route, direct links and shared course launch',()=>{
 const landing=read('components/my-coach-catalog.jsx')
 const page=read('app/[locale]/my-coach/programs/page.jsx')
 const view=read('components/my-coach-program-comparison.jsx')
 const featured=read('components/my-coach-featured-courses.jsx')
 assert.match(landing,/<MyCoachFeaturedCourses/)
 assert.match(featured,/data-my-coach-featured-courses/)
 assert.ok(featured.includes("<Link className={styles.all} href={'/'+lang+'/my-coach/programs'}"))
 assert.doesNotMatch(landing,/setShowPrograms/)
 assert.match(page,/<CoachProgramComparison locale=\{locale\}/)
 assert.match(view,/coachCourseLaunchHref\(lang,p\.id,coach\)/)
 assert.match(view,/data-coach-comparison-launch=\{p\.id\}/)
 assert.match(view,/nativeHelp.click\(\)/)
 assert.doesNotMatch(view,/paymentUrl|checkout|onPurchase/)
})
