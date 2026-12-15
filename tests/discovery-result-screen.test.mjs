import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13Lesson} from '../lib/app/personality-v13-lesson-flow.mjs'
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('self-discovery reports use an isolated compact screen and actual course metadata',()=>{
 const screen=source('components/app/discovery-result-screen.jsx')
 const workspace=source('components/app/app-workspace.jsx')
 assert.match(workspace,/courseResult = Boolean\(discovery\?\.lesson\)/)
 assert.match(workspace,/<DiscoveryResultScreen result=\{result\}/)
 assert.match(screen,/v13Lesson\(discovery.lesson\)/)
 assert.match(screen,/slots\.length/)
 assert.match(screen,/v13Progress\(journal.entries,candidates,runs,owner,verifiedHistoryResult\)/)
 assert.match(screen,/daybook-journal\?id=/)
 assert.match(screen,/eligible\.every\(i=>measured\[i\]\?\.length>0\)/)
 assert.match(screen,/v13Lesson\(row.number\+1\)/)
 assert.ok(v13Lesson(1).lesson.tests.length>=1)
 assert.equal(v13Lesson(17),null)
})
test('details and professional consultation are separate from the score and course navigation',()=>{
 const screen=source('components/app/discovery-result-screen.jsx')
 const full=source('components/app/compact-assessment-report.jsx')
 assert.match(screen,/Узнать подробности/)
 assert.match(screen,/Обсудить с психологом/)
 assert.match(screen,/Следующая сессия/)
 assert.match(screen,/<details className=\{styles.details\}/)
 assert.match(screen,/overview.reviewNote/)
 assert.match(screen,/Положение в диапазоне возможных баллов, а не сравнение с нормой/)
 assert.equal((full.match(/!inDiscoveryCourse && <FreeCourseBanner/g)||[]).length,2)
 assert.match(screen,/showLegend=\{false\}/)
})
