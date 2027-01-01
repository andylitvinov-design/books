import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('current and archived lesson results expand the same private report without routing away',()=>{
 const lesson=read('components/app/personality-v13-lesson-player.jsx')
 assert.doesNotMatch(lesson,/resultHref|\/app\/results\//)
 assert.match(lesson,/aria-controls=\{panelId\} aria-expanded=\{opened\?\.id===result.id\}/)
 assert.match(lesson,/aria-controls=\{panelId\} aria-expanded=\{opened\?\.id===r.id\}/)
 assert.match(lesson,/r\?\.accountId===owner&&scope\+r.id===openedResult/)
 assert.match(lesson,/data-v13-inline-report[\s\S]*?<InlineResultReport key=\{opened.id\} result=\{opened\}/)
 assert.match(lesson,/className=\{styles.lessonResultAction\} disabled=\{busy\|\|!v13CanLaunchPin/)
})
test('all ranges use an accessible disclosure with a score-specific reading even for a continuous scale',()=>{
 const report=read('components/app/compact-assessment-report.jsx')
 const css=read('components/app/compact-assessment-report.module.css')
 assert.match(report,/data-score-range-descriptions[\s\S]*?<summary className=\{styles.rangeToggle\}>\{copy.ranges\}/)
 assert.match(report,/rows.length > 0 && <ol className=\{styles.rangeDetailsList\}>/)
 assert.match(report,/data-score-range-description=\{band.code\}[\s\S]*?<p>\{band.note\}<\/p>/)
 assert.match(css,/summary.rangeToggle\{[^}]*min-height:44px/)
})
