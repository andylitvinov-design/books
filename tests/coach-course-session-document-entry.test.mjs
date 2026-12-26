import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'
import * as jsx from 'react/jsx-runtime'
import {coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {isCoachSessionDocumentHref} from '../lib/coaching/coach-session-document.mjs'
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
 for(const page of ['course-landing','my-coach-catalog','my-coach-course-launch','my-coach-course-sheet','my-coach-featured-courses','my-coach-program-comparison']){
  const source=read('components/'+page+'.jsx')
  assert.ok(source.includes("import CoachSessionDocumentLink from './app/coach-session-document-link'"))
  assert.doesNotMatch(source,/<CoachSessionDocumentLink[^>]*prefetch=/)
 }
 const landing=read('components/course-landing.jsx')
 assert.ok(landing.includes("const SessionLink=editorial||portraitFeed?'a':CoachSessionDocumentLink"))
 assert.match(landing,/<SessionLink href=\{row.href\}/)
 assert.equal((landing.match(/<SessionLink href=\{startHref\}/g)||[]).length,3)
 const launch=read('components/my-coach-course-launch.jsx')
 assert.match(launch,/<CoachSessionDocumentLink href=\{startHref\} data-course-greeting-start/)
 assert.match(launch,/<Link href=\{programDaybookPath/)
 assert.match(read('components/my-coach-featured-courses.jsx'),/<CoachSessionDocumentLink[^>]*data-my-coach-featured-direct/)
 assert.match(read('components/my-coach-catalog.jsx'),/<CoachSessionDocumentLink key=\{id\} className=\{heroStyles.compactCourseCard\}/)
})
test('document-scoped WebSocket CSP stays on the session route',()=>{
 const m=read('middleware.ts'),scope=m.slice(m.indexOf('const geminiCoachLiveSocket'),m.indexOf('const liveAudioPage'))
 assert.match(scope,/coaching\\\/sessions/)
 assert.match(scope,/HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED === 'true'/)
 assert.doesNotMatch(scope,/my-coach\/programs|app\/daybook/)
})

test('all-program comparison and in-session Courses sheet use the same entry rule, and unavailable lessons remain visible',()=>{
 const comparison=read('components/my-coach-program-comparison.jsx')
 assert.match(comparison,/<CoachSessionDocumentLink href=\{coachCourseLaunchHref\(lang,p.id,coach\)\}/)
 assert.match(comparison,/<Link href=\{'\/'\+lang\+'\/my-coach'\}/)
 const sheet=read('components/my-coach-course-sheet.jsx')
 assert.match(sheet,/<CoachSessionDocumentLink className=\{styles.catalogChoose\} href=\{entry.href\}/)
 assert.match(sheet,/session.href\?<CoachSessionDocumentLink href=\{session.href\}[\s\S]*?:<span aria-disabled="true">\{session.title\} · \{labels.unavailable\}/)
 assert.match(sheet,/<CoachSessionDocumentLink className=\{styles.primary\} href=\{clarityCoachHref/)
 assert.match(sheet,/<Link href=\{daybook\}/)
});

test('the shared link renders a document for the selected coach and preserves soft Daybook navigation',()=>{
 const Link=()=>null
 const imports={'next/link':{default:Link},'react/jsx-runtime':jsx,
  '@/lib/coaching/coach-session-document.mjs':{isCoachSessionDocumentHref}}
 const compiled=ts.transpileModule(read('components/app/coach-session-document-link.jsx'),{
  fileName:'coach-session-document-link.jsx',compilerOptions:{
   jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
  }
 })
 const output={}
 runInNewContext(compiled.outputText,{exports:output,require:name=>imports[name]})
 for(const locale of ['en','ru','es']){
  const href=coachCourseEntryHref(locale,'clarity','dion')
  const entry=output.default({href,'data-course-selected-coach':'dion',children:'Start'})
  assert.equal(entry.type,'a')
  assert.equal(entry.props.href,'/'+locale+'/coaching/sessions?coach=dion&clarityDay=1')
  assert.equal(entry.props['data-course-selected-coach'],'dion')
  assert.equal(entry.props.children,'Start')
  assert.equal(entry.props.prefetch,undefined)
  const daybook=output.default({href:coachCourseEntryHref(locale,'anti-stress','dion')})
  assert.equal(daybook.type,Link)
  assert.equal(daybook.props.prefetch,false)
 }
})
