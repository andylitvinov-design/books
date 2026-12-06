import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'

const expected={
 en:{'express-relax':'7 sessions · 3 min each','basic-coaching':'1 session · 20 min','dreams-coaching':'6 sessions · 20 min each','bright-mind-coaching':'4 sessions · 30 min each · per module','advanced-anti-stress':'8 sessions · 20 min each','personality-assessment':'4 modules · 16 lessons'},
 ru:{'express-relax':'7 сессий · по 3 мин','basic-coaching':'1 сессия · 20 мин','dreams-coaching':'6 сессий · по 20 мин','bright-mind-coaching':'4 сессии · по 30 мин · за модуль','advanced-anti-stress':'8 сессий · по 20 мин','personality-assessment':'4 модуля · 16 занятий'},
 es:{'express-relax':'7 sesiones · 3 min por sesión','basic-coaching':'1 sesión · 20 min','dreams-coaching':'6 sesiones · 20 min por sesión','bright-mind-coaching':'4 sesiones · 30 min por sesión · por módulo','advanced-anti-stress':'8 sesiones · 20 min por sesión','personality-assessment':'4 módulos · 16 lecciones'}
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
 assert.ok(menu.indexOf('>{p.title}</strong>')<menu.indexOf('data-my-coach-course-session-summary'))
 assert.ok(menu.indexOf('data-my-coach-course-session-summary')<menu.indexOf('{p.price ?'))
})
