import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {celebrationLessonProgress,celebrationElapsed} from '../lib/app/test-completion-celebration.mjs'
test('counts completed lesson slots once even on retake, not history or unrelated attempts',()=>{
 const slots=['a','b','c'].map(slotId=>({slotId}))
 const p=new Map([['a',{measured:[{},{}]}],['b',{history:[{}]}],['outside',{measured:[{}]}]])
 assert.deepEqual(celebrationLessonProgress(slots,p,'b'),{done:2,total:3})
 assert.deepEqual(celebrationLessonProgress(slots,p,'a'),{done:1,total:3})
})
test('elapsed time is based on actual timestamps and never fabricated',()=>{
 assert.equal(celebrationElapsed('2026-12-08T12:00:00Z',Date.parse('2026-12-08T12:02:18Z')),'2:18')
 assert.equal(celebrationElapsed(null,Date.now()),null)
})
test('completion screen is gated by persisted inline result and has a single continue action',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const workspace=read('components/app/app-workspace.jsx')
 assert.match(workspace,/pending.result = result[\s\S]*?if \(embeddedOwner && discoveryExercise\?\.lesson && !result\?\.id\) throw Error\('V13_RESULT_UNVERIFIED'\)\s*if \(!completionReady\) \{\s*if \(!result\?\.id\) throw Error\('RESULT_UNVERIFIED'\)\s*setCompletionScreen[\s\S]*?else await onComplete\(result, pending.destination\)/)
 assert.match(workspace,/await onComplete\(completionScreen.result, completionScreen.destination\)/)
 const screen=read('components/app/test-completion-celebration.jsx')
 assert.equal((screen.match(/<button\b/g)||[]).length,1)
 assert.match(screen,/onClick=\{onContinue\}/)
 assert.match(read('components/app/personality-assessment-v13-hub.jsx'),/lessonProgress=\{inlineRun.lessonProgress\}/)
})
