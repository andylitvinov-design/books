import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {courseTabs,COURSE_TAB_COPY} from '../lib/app/discovery-course-tabs.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('owner navigation has exactly four correctly ordered localized controls',()=>{
 for(const locale of ['ru','en','es']){
  for(const professional of [false,true]){
   const tabs=courseTabs(locale,professional)
   assert.deepEqual(tabs.map(t=>t.id),['feed','results','tests','analysis'])
   assert.equal(new Set(tabs.map(t=>t.label)).size,4)
   assert.ok(tabs.every(t=>t.label.length))
  }
  assert.equal(COURSE_TAB_COPY[locale].analysisSteps.length,3)
 }
 assert.deepEqual(courseTabs('ru').map(t=>t.label),['Самопознание','Результаты','Про тесты','Про анализ'])
 assert.equal(courseTabs('ru',true)[0].label,'Компетенции')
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
 assert.match(business,/<CourseTabs locale=\{locale\} professional/)
 assert.match(business,/filter\(a=>a.kind==='assessment'\)/)
 assert.match(business,/<CourseProfile[^>]+ embedded/)
 assert.match(business,/businessResultHref\(locale,/)
 assert.match(shared,/aria-pressed=\{tab===id\}/)
 assert.match(shared,/data-course-about-tests/)
 assert.match(shared,/data-course-about-analysis/)
})
