import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {businessLessonReturn,businessResultHref,parseCourseLesson,requestedCourseLesson} from '../lib/app/business-course-navigation.mjs'
import {V14_COURSE_MODULES as modules} from '../lib/app/personality-v14-course.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {programDaybookPath} from '../lib/app/program-daybook-entry.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('catalogue, modular list, archive, lesson screens and report use the same current course',()=>{
 const landing=read('components/self-discovery-course.jsx')
 const catalog=read('components/my-coach-program-comparison.jsx')
 const page=read('app/[locale]/app/daybook/courses/[courseId]/page.jsx')
 assert.match(landing,/V14_COURSE_MODULES as MODULES/)
 assert.equal(modules.flatMap(m=>m.lessons.flatMap(l=>l.tests)).length,56)
 assert.match(landing,/self-discovery\?version=13&lesson='\+n/)
 assert.doesNotMatch(landing,/n===1&&<Link/)
 assert.match(landing,/archiveHref=.*version=13&tab=results/)
 assert.match(page,/redirect\('\/'\+locale\+'\/app\/daybook\/self-discovery\?version=13'\)/)
 assert.match(read('components/app/discovery-result-screen.jsx'),/v14Lesson as v13Lesson/)
 assert.match(read('components/app/personality-assessment-v13-hub.jsx'),/initialResults\?'results':'feed'/)
 for(const route of ['/app/daybook/courses/business-efficiency','/my-coach/programs/professional-discovery','/my-coach/programs/professional-discovery/organization'])assert.ok(catalog.includes(route+"'"))
 for(const locale of ['ru','en','es']){
  const root=programDaybookPath(locale,'self-discovery-v13')
  for(const suffix of ['&tab=results',...modules.flatMap(m=>m.lessons).map((_,i)=>'&lesson='+(i+1))])
   assert.equal(safePageAuthReturnPath(root+suffix,'self-discovery-v13-daybook',locale),true)
 }
})

test('each business report returns to its own lesson via the existing cabinet, without carrying test data',()=>{
 for(const locale of ['en','ru','es'])for(let n=1;n<=16;n++){
  const url=new URL(businessResultHref(locale,'saved',n),'https://example.test')
  const accountLocale=locale==='es'?'en':locale
  assert.equal(url.pathname,'/'+accountLocale+'/app/results/saved')
  const back=businessLessonReturn(url.searchParams,accountLocale)
  assert.equal(back.href,programDaybookPath(locale,'business-efficiency')+'?lesson='+n)
  assert.ok(safePageAuthReturnPath(back.href,'business-efficiency-daybook',locale))
  const row={lesson:{number:n},action:'review'}
  const view={lessons:new Map([['stable-placement',row]])}
  assert.equal(requestedCourseLesson(view,back.lesson),row)
  row.action='unavailable'
  assert.equal(requestedCourseLesson(view,n),null)
  url.searchParams.append('courseLesson',String(n))
  assert.equal(businessLessonReturn(url.searchParams,accountLocale),null)
 }
 for(const bad of [null,undefined,1,['1'],'0','01','17','-1','1.0','1&redirect=evil'])assert.equal(parseCourseLesson(bad),null)
 const source='from=business-efficiency&courseLocale=ru&courseLesson=1'
 for(const suffix of ['&from=self-discovery','&courseLocale=en','&courseLesson=2'])assert.equal(businessLessonReturn(new URLSearchParams(source+suffix),'ru'),null)
 assert.equal(businessLessonReturn(new URLSearchParams(source),'en'),null)
 const workspace=read('components/app/app-workspace.jsx')
 assert.match(workspace,/lessonReturn\s+\? <Link href=\{lessonReturn.href\}/)
 assert.match(workspace,/courseResult && !businessReturn/)
 for(const file of ['discovery-course-hub','discovery-course-profile'])assert.match(read('components/app/'+file+'.jsx'),/businessResultHref\(locale,/)
})
