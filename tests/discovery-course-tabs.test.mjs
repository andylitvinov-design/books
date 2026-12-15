import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {courseTabs,COURSE_TAB_COPY,courseChoices,discoveryCourseHref,parseDiscoveryTab} from '../lib/app/discovery-course-tabs.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('owner navigation has exactly four correctly ordered localized controls',()=>{
 for(const locale of ['ru','en','es']){
  for(const professional of [false,true]){
   const tabs=courseTabs(locale,professional)
   assert.deepEqual(tabs.map(t=>t.id),['feed','tests','results','analysis'])
   assert.equal(new Set(tabs.map(t=>t.label)).size,4)
   assert.ok(tabs.every(t=>t.label.length))
  }
  assert.equal(COURSE_TAB_COPY[locale].analysisSteps.length,3)
 }
 assert.deepEqual(courseTabs('ru').map(t=>t.label),['Описание','Тесты','Результаты','Рекомендации'])
 assert.deepEqual(courseTabs('ru',true),courseTabs('ru',false))
 assert.deepEqual(courseTabs('en').map(t=>t.label),['Description','Tests','Results','Recommendations'])
 assert.deepEqual(courseTabs('es').map(t=>t.label),['Descripción','Pruebas','Resultados','Recomendaciones'])
})
test('both canonical course hubs use real tab panels without changing assessment links',()=>{
 const self=read('components/app/personality-assessment-v13-hub.jsx')
 const business=read('components/app/discovery-course-hub.jsx')
 const shared=read('components/app/discovery-course-tabs.jsx')
 assert.match(self,/<CourseTabs locale=/)
 assert.match(self,/data-v13-course-path/)
 assert.match(self,/data-v13-results-tab/)
 assert.match(self,/tests:l.tests.map/)
 assert.match(self,/data-v14-shared-x/)
 assert.doesNotMatch(self,/<span>\{v\.(dialog|description)\}<\/span>/)
 assert.match(business,/<CourseTabs locale=\{locale\} courseId=\{outline.courseId\}/)
 assert.match(business,/filter\(a=>a.kind==='assessment'\)/)
 assert.match(business,/<CourseProfile[^>]+ embedded/)
 assert.match(business,/businessResultHref\(locale,/)
 assert.match(shared,/aria-pressed=\{tab===id\}/)
 assert.match(shared,/data-course-about-tests/)
 assert.match(shared,/data-course-about-analysis/)
})

test('one shared course switch retains the active tab and never changes the four labels',()=>{
 for(const locale of ['ru','en','es']){
  const courses=courseChoices(locale)
  assert.deepEqual(courses.map(x=>x.id),['self-discovery','business-efficiency'])
  for(const {id} of courses)for(const {id:tab} of courseTabs(locale)){
   const href=discoveryCourseHref(locale,id,tab)
   const url=new URL(href,'https://example.test')
   assert.equal(url.pathname,id==='self-discovery'?'/'+locale+'/app/daybook/self-discovery':'/'+locale+'/app/daybook/courses/business-efficiency')
   assert.equal(url.searchParams.get('tab'),tab==='feed'?null:tab)
   assert.equal(url.searchParams.get('version'),id==='self-discovery'?'13':null)
  }
 }
 for(const value of [null,undefined,[],['results'],'bad','results&redirect=evil'])assert.equal(parseDiscoveryTab(value),null)
 assert.equal(discoveryCourseHref('ru','other','results'),null)
 assert.equal(discoveryCourseHref('other','self-discovery','results'),null)
 const shared=read('components/app/discovery-course-tabs.jsx')
 assert.match(shared,/data-discovery-course-switch/)
 assert.match(shared,/courseTabs\(locale\)\.map/)
 assert.match(shared,/discoveryCourseHref\(locale,event.target.value,tab\)/)
 assert.match(read('app/[locale]/app/daybook/self-discovery/page.jsx'),/initialV13Tab=/)
 assert.match(read('app/[locale]/app/daybook/courses/[courseId]/page.jsx'),/initialTab=\{tab\}/)
 assert.match(read('components/app/discovery-course-hub.jsx'),/resume&&tabIntent.current==='feed'/)
})
