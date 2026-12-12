import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getCoachProgramComparison} from '../lib/coach-program-comparison.mjs'
import {getMyCoachCatalogData} from '../lib/my-coach-catalog-data.mjs'
import {catalogCourseHref} from '../lib/my-coach-catalog-view.mjs'
import {coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {publicCoachVariantSummary,publicCoachOffer} from '../lib/coaching/public-coach-offers.mjs'
import {EXPRESS_RELAX_LIVE_COACH_IDS,EXPRESS_RELAX_LIVE_TIMING,expressTimingForCoach} from '../lib/coaching/express-dialogue-timing.mjs'
import {ANTI_STRESS_MINI_SECONDS} from '../lib/coaching/anti-stress-course.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {COACH_MENU_IDS,coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'

const expected={
 en:{'express-relax':'7 sessions · 5 min each','basic-coaching':'1 session · 20 min','dreams-coaching':'6 sessions · 20 min each','bright-mind-coaching':'4 sessions · 30 min each · per module','advanced-anti-stress':'8 sessions · 20 min each','personality-assessment':'4 modules · 16 lessons','erotic-fantasies':'8 sessions · 25 min each'},
 ru:{'express-relax':'7 сессий · по 5 мин','basic-coaching':'1 сессия · 20 мин','dreams-coaching':'6 сессий · по 20 мин','bright-mind-coaching':'4 сессии · по 30 мин · за модуль','advanced-anti-stress':'8 сессий · по 20 мин','personality-assessment':'4 модуля · 16 занятий','erotic-fantasies':'8 сессий · по 25 мин'},
 es:{'express-relax':'7 sesiones · 5 min por sesión','basic-coaching':'1 sesión · 20 min','dreams-coaching':'6 sesiones · 20 min por sesión','bright-mind-coaching':'4 sesiones · 30 min por sesión · por módulo','advanced-anti-stress':'8 sesiones · 20 min por sesión','personality-assessment':'4 módulos · 16 lecciones','erotic-fantasies':'8 sesiones · 25 min por sesión'}
}
test('each visible course has accurate localized count and per-session duration, without claiming fixed self-study sessions',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  for(const p of programs)assert.equal(coachCourseSessionSummary(lang,p),expected[lang][p.id],lang+': '+p.id)
  // Express Relax is staged separately; the dropdown must be ready once its registered course is visible.
  assert.equal(coachCourseSessionSummary(lang,{id:'express-relax',count:7}),expected[lang]['express-relax'])
 }
})
test('unconfigured future courses never inherit a generic coach timer',()=>{
 assert.equal(coachCourseSessionSummary('ru',{id:'new',count:2}),'2 сессии · длительность уточняется')
 assert.equal(coachCourseSessionSummary('en',{id:'new',count:null}),'Session count pending · duration pending')
})
test('course selector displays session metadata between title and price for each course',()=>{
 const source=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const menu=source.slice(source.indexOf('{courseOptions.map(p =>'),source.indexOf('data-my-coach-course-choose={p.id}'))
 assert.match(menu,/data-my-coach-course-session-summary>\{p\.sessionSummary\}/)
 assert.ok(menu.indexOf('>{p.title}</strong>')<menu.indexOf('data-my-coach-course-session-summary'))
 assert.ok(menu.indexOf('data-my-coach-course-session-summary')<menu.indexOf('{p.price ?'))
})

test('localized server projection preserves every visible and validated legacy card, price and exact launch route',()=>{
 for(const lang of ['en','ru','es']){
  const expected=getVisibleCoachPrograms(lang).programs.filter(p=>p.id!=='acquaintance')
  const plain=getMyCoachCatalogData(lang)
  assert.deepEqual(plain.legacyOptions,[])
  assert.deepEqual(plain.courseOptions.map(p=>p.id),expected.map(p=>p.id))
  const check=(row,original)=>{
   assert.deepEqual(Object.keys(row).sort(),['id','title','description','price','available','artId','publicFormat','previewOnly','promotion','sessionSummary','variants','href','coachHrefs'].sort())
   assert.equal(row.title,original.title)
   assert.equal(row.description,original.description??'')
   assert.equal(row.price,original.price??null)
   assert.equal(row.available,Boolean(original.available))
   assert.equal(row.artId,original.artId??null)
   assert.equal(row.publicFormat,Boolean(original.publicFormat))
   assert.equal(row.previewOnly,Boolean(original.previewOnly))
   assert.equal(row.promotion,Boolean(original.promotion))
   assert.equal(row.sessionSummary,coachCourseSessionSummary(lang,original))
   assert.deepEqual(row.variants,(original.variants??[]).map(v=>({id:v.id,summary:publicCoachVariantSummary(lang,v)})))
   for(const coach of [null,...PUBLIC_COACH_PERSONA_IDS,'invalid','constructor','__proto__']){
    assert.equal(catalogCourseHref(row,coach),coachCourseLaunchHref(lang,original.id,coach))
   }
   assert.deepEqual(JSON.parse(JSON.stringify(row)),row)
   assert.ok(!('rows' in row)&&!('traditions' in row))
  }
  plain.courseOptions.forEach((row,i)=>check(row,expected[i]))
  for(const id of ['clarity','goal']){
   const resumed=getMyCoachCatalogData(lang,id)
   assert.equal(resumed.legacyOptions.length,1)
   assert.deepEqual(resumed.courseOptions,plain.courseOptions)
   check(resumed.legacyOptions[0],getCoachProgramComparison(lang).programs.find(p=>p.id===id))
  }
  assert.deepEqual(getMyCoachCatalogData(lang,'business').legacyOptions,[])
 }
})

test('public Seven Arts duration comes from current live timing without changing legacy Mini or Caesar',()=>{
 assert.equal(EXPRESS_RELAX_LIVE_COACH_IDS.length,7)
 assert.equal(EXPRESS_RELAX_LIVE_TIMING.durationSeconds,300)
 for(const id of EXPRESS_RELAX_LIVE_COACH_IDS)assert.equal(expressTimingForCoach(id).durationSeconds,300)
 assert.equal(expressTimingForCoach('caesar').durationSeconds,180)
 assert.equal(ANTI_STRESS_MINI_SECONDS,180)
 for(const locale of ['en','ru','es']){
  const offer=publicCoachOffer(locale,'express-relax')
  assert.equal(offer.count,EXPRESS_RELAX_LIVE_COACH_IDS.length)
  assert.equal(offer.durationMinutes,EXPRESS_RELAX_LIVE_TIMING.durationSeconds/60)
  assert.equal(offer.count*offer.durationMinutes,35)
  assert.equal(coachCourseSessionSummary(locale,offer),expected[locale]['express-relax'])
  assert.equal(coachCourseSessionSummary(locale,{id:'express-relax',count:7}),expected[locale]['express-relax'])
 }
})


test('both compact session selectors show localized catalog prices without opening closed or unreleased programs',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  const rows=coachCourseMenuEntries(lang,'harry',programs)
  const free={en:'Free',ru:'Бесплатно',es:'Gratis'}[lang]
  const planned={en:'planned',ru:'план',es:'prev.'}[lang]
  assert.deepEqual(rows.slice(0,COACH_MENU_IDS.length).map(row=>row.id),COACH_MENU_IDS)
  assert.equal(rows[0].priceLabel,free)
  assert.equal(rows[0].duration,'20 '+({ru:'мин',en:'min',es:'min'}[lang]))
  assert.equal(rows[1].priceLabel,programs.find(p=>p.id==='express-relax').price)
  assert.equal(rows[2].priceLabel,null)
  assert.equal(rows[2].href,null)
  assert.equal(rows[3].priceLabel,programs.find(p=>p.id==='basic-coaching').price)
  for(const row of rows.slice(4,COACH_MENU_IDS.length)){
   const p=programs.find(p=>p.id===row.id)
   assert.equal(row.price,p.price)
   assert.equal(row.priceLabel,p.available?p.price:planned+' '+p.price)
   if(!p.available)assert.ok(row.status)
  }
  assert.equal(coachCourseMenuEntries(lang,'caesar',programs)[0].priceLabel,null)
  assert.equal(coachCourseMenuEntries(lang,'harry',[])[4].priceLabel,null)
 }
 const picker=readFileSync(new URL('../components/my-coach-session-menu.jsx',import.meta.url),'utf8')
 const sheet=readFileSync(new URL('../components/my-coach-course-sheet.jsx',import.meta.url),'utf8')
 assert.ok(picker.includes('[duration,entry.priceLabel].filter(Boolean)'))
 assert.ok(sheet.includes('[entry.duration,entry.priceLabel,entry.status].filter(Boolean)'))
})
