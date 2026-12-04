import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'

const expected={
 en:{'inner-power':'8 sessions · 20 min each',psychosomatics:'7 sessions · 15 min each',acquaintance:'1 session · up to 3 min',clarity:'3 sessions · 20 min each',goal:'8 sessions · 20 min each','anti-stress':'3 sessions · 15 min each','anti-stress-skills':'14 lessons · about 5–12 min','self-discovery':'No fixed sessions · self-paced','express-relax':'7 sessions · 3 min each'},
 ru:{'inner-power':'8 сессий · по 20 мин',psychosomatics:'7 сессий · по 15 мин',acquaintance:'1 сессия · до 3 мин',clarity:'3 сессии · по 20 мин',goal:'8 сессий · по 20 мин','anti-stress':'3 сессии · по 15 мин','anti-stress-skills':'14 занятий · около 5–12 мин','self-discovery':'Без фиксированных сессий · свой темп','express-relax':'7 сессий · по 3 мин'},
 es:{'inner-power':'8 sesiones · 20 min por sesión',psychosomatics:'7 sesiones · 15 min por sesión',acquaintance:'1 sesión · hasta 3 min',clarity:'3 sesiones · 20 min por sesión',goal:'8 sesiones · 20 min por sesión','anti-stress':'3 sesiones · 15 min por sesión','anti-stress-skills':'14 lecciones · aprox. 5–12 min','self-discovery':'Sin sesiones fijas · a tu ritmo','express-relax':'7 sesiones · 3 min por sesión'}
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
 assert.match(menu,/data-my-coach-course-session-summary>\{coachCourseSessionSummary\(lang,p\)\}/)
 assert.ok(menu.indexOf('>{p.title}</Link>')<menu.indexOf('data-my-coach-course-session-summary'))
 assert.ok(menu.indexOf('data-my-coach-course-session-summary')<menu.indexOf('{p.price ?'))
})
