import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isCoachSessionDocumentHref} from '../lib/coaching/session-document-entry.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('voice course, selected module, and resume entries load the canonical session document',()=>{
 for(const locale of ['en','ru','es']){
  for(const route of ['', '?coach=dion&clarityDay=1','?coach=carmen&goalCourse=module_tarot_session_v1','?coach=cleopatra&goalCourse=module_new_year_dream_live_v1','?coach=mira&goalCourse=module_personal_boundaries_lesson_01_v1','/?resume=abc','#hello'])
   assert.equal(isCoachSessionDocumentHref('/'+locale+'/coaching/sessions'+route),true,route)
  for(const route of ['/my-coach/programs/express-relax','/app/daybook','/coaching/intake?express=1','/coaching/sessions-extra','/coaching/sessions/subroute'])
   assert.equal(isCoachSessionDocumentHref('/'+locale+route),false,route)
 }
 for(const route of [null,{},'https://holistichouse.pro/ru/coaching/sessions','//holistichouse.pro/ru/coaching/sessions','/xx/coaching/sessions'])
  assert.equal(isCoachSessionDocumentHref(route),false)
})
test('course and catalog entry links share the document selector while normal navigation stays soft',()=>{
 const component=read('components/course-session-entry-link.jsx')
 assert.match(component,/forceDocument\|\|isCoachSessionDocumentHref\(href\)/)
 assert.match(component,/<a href=\{href\} \{\.\.\.props\}\/>/)
 assert.match(component,/<Link href=\{href\} prefetch=\{prefetch\} \{\.\.\.props\}\/>/)
 const landing=read('components/course-landing.jsx')
 assert.match(landing,/import SessionLink from '.\/course-session-entry-link'/)
 assert.match(landing,/forceDocument:editorial\|\|portraitFeed/)
 assert.match(landing,/<SessionLink href=\{row.href\}/)
 assert.equal((landing.match(/<SessionLink href=\{startHref\}/g)||[]).length,3)
 const launch=read('components/my-coach-course-launch.jsx')
 assert.match(launch,/<CourseSessionEntryLink href=\{startHref\} data-course-greeting-start/)
 assert.match(launch,/<Link href=\{programDaybookPath/)
 assert.match(read('components/my-coach-featured-courses.jsx'),/<CourseSessionEntryLink[^>]*data-my-coach-featured-direct/)
 assert.match(read('components/my-coach-catalog.jsx'),/<CourseSessionEntryLink key=\{id\} className=\{heroStyles.compactCourseCard\}/)
})
test('document-scoped WebSocket CSP stays on the session route',()=>{
 const m=read('middleware.ts'),scope=m.slice(m.indexOf('const geminiCoachLiveSocket'),m.indexOf('const liveAudioPage'))
 assert.match(scope,/coaching\\\/sessions/)
 assert.match(scope,/HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED === 'true'/)
 assert.doesNotMatch(scope,/my-coach\/programs|app\/daybook/)
})

test('all-program comparison and in-session Courses sheet use the same entry rule, and unavailable lessons remain visible',()=>{
 const comparison=read('components/my-coach-program-comparison.jsx')
 assert.match(comparison,/<CourseSessionEntryLink href=\{coachCourseLaunchHref\(lang,p.id,coach\)\}/)
 assert.match(comparison,/<Link href=\{'\/'\+lang\+'\/my-coach'\}/)
 const sheet=read('components/my-coach-course-sheet.jsx')
 assert.match(sheet,/<CourseSessionEntryLink className=\{styles.catalogChoose\} href=\{entry.href\}/)
 assert.match(sheet,/session.href\?<CourseSessionEntryLink href=\{session.href\}[\s\S]*?:<span aria-disabled="true">\{session.title\} · \{labels.unavailable\}/)
 assert.match(sheet,/<CourseSessionEntryLink className=\{styles.primary\} href=\{clarityCoachHref/)
 assert.match(sheet,/<Link href=\{daybook\}/)
});
