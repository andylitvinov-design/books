import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {journeyCards,journeyCurrent,journeyMeasurementSummary} from '../lib/app/personality-v13-course-path.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '../lib/app/personality-assessment-v13.mjs'
const slots=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
const ready=new Map(slots.map(s=>[s.slotId,{measured:[],started:[]}]))
const build=(progress=ready,confirmed=true,eligible=()=>true)=>journeyCards(modules,progress,confirmed,eligible)
test('4 modules, 16 globally ordered lesson nodes; no invented completion',()=>{
 const cards=build()
 assert.deepEqual(cards.map(m=>m.lessons.length),[4,4,4,4])
 assert.deepEqual(cards.flatMap(m=>m.lessons.map(l=>l.number)),Array.from({length:16},(_,i)=>i+1))
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.done).length,0)
 assert.equal(journeyCurrent(cards).number,1)
 assert.equal(journeyCurrent(build(ready,false)),null)
 assert.equal(journeyCurrent(build(ready,true,()=>false)),null)
 assert.equal(build()[0].lessons[0].unavailable,0)
 assert.equal(build(ready,true,()=>false)[0].lessons[0].unavailable,modules[0].lessons[0].tests.length)
})
test('only full verified, nonprovisional lessons count; active saved run takes priority',()=>{
 const p=new Map(ready)
 for(const s of modules[0].lessons[0].tests)p.set(s.slotId,{measured:[{}],started:[]})
 const active=modules[1].lessons[1].tests[0];p.set(active.slotId,{measured:[],started:['run']})
 assert.equal(build(p)[0].lessons[0].done,true)
 assert.equal(journeyCurrent(build(p)).number,6)
 assert.equal(build(p,false)[0].lessons[0].done,false)
 const all=new Map(slots.map(s=>[s.slotId,{measured:[{}],started:[]}]))
 for(const [i,m] of modules.entries())for(const [j,l] of m.lessons.entries())assert.equal(build(all)[i].lessons[j].done,!l.provisional)
})
test('approved layout, actual receipts, separate history and direct canonical launch',()=>{
 const h=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/app/personality-v13-path.module.css',import.meta.url),'utf8')
 for(const s of ['data-v13-course-path','data-lesson-status','journeyCards(modules,progress,confirmed','launchV13Measurement','v13OwnedHistory(slots,state.results,state.id,verifiedHistoryResult)','data-v13-results-tab','/app/messages?section=ai','scrollIntoView'])assert.ok(h.includes(s),s)
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/)
 assert.match(css,/position:sticky/)
 assert.match(css,/data-lesson-status=current/)
 assert.doesNotMatch(h,/localStorage|sessionStorage|appFetch\('runs'/)
})

test('available measurements are distinct from full completion; PHQ-9 stays in the canonical lesson flow',()=>{
 const first=modules[0].lessons[0].tests[1]
 const p=new Map(ready);p.set(first.slotId,{measured:[{}],started:[]})
 const allowed=s=>s.slotId===first.slotId
 const cards=journeyCards(modules,p,true,allowed,true)
 assert.equal(cards[0].lessons[0].native,true)
 assert.equal(cards[0].lessons[0].done,false)
 assert.equal(journeyCurrent(cards),null)
 assert.deepEqual(journeyMeasurementSummary(cards),{total:slots.length,measured:1,remaining:0,unavailable:slots.length-1})
 const unmeasured=journeyCards(modules,ready,true,allowed,true)
 assert.equal(journeyCurrent(unmeasured).number,1)
 assert.equal(journeyMeasurementSummary(unmeasured).remaining,1)
 const hub=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 const player=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(hub,/if\(number===1&&locale==='ru'\)\{window\.location\.assign/)
 assert.match(hub,/data-v13-available-measurements/)
 assert.match(player,/const action=pin=>onLaunch\(next.slot,pin,false\)/)
 assert.match(player,/next.slot.definitionKey==='phq-9'/)
 assert.match(player,/Includes a safety question/)
})

test('lesson preview is a compact non-launching list and footer opens selected lesson',()=>{
 const hub=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/app/personality-v13-path.module.css',import.meta.url),'utf8')
 const preview=hub.slice(hub.indexOf('data-v13-lesson-preview'),hub.indexOf("  {tab==='results'"))
 assert.ok(preview.startsWith('data-v13-lesson-preview'))
 assert.doesNotMatch(preview,/<button|<Link|onClick=|void launch\(/)
 assert.match(preview,/l.tests.map/)
 assert.match(preview,/data-v13-measured/)
 assert.match(hub,/footerLesson=selectedLesson\|\|current/)
 assert.match(hub,/setLessonNumber\(footerLesson.number\)/)
 assert.match(hub,/\{v.next\} \{footerLesson.number\}/)
 assert.match(css,/\.tests li\{display:flex/)
 assert.match(hub,/onLaunch=\{\(s,p,audio\)=>launch\(s,p,true,audio\)\}/)
})


test('V13 lesson keeps canonical assessment inline and refreshes exact owner data without leaving the course',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const hub=read('components/app/personality-assessment-v13-hub.jsx'),runner=read('components/app/app-workspace.jsx'),progress=read('lib/app/personality-v13-progress.mjs')
 for(const s of ['inline:lessonFlow','else window.location.assign(target)','inlineRun?.owner===state.id&&inlineRun.lesson===activeLesson?.number','setPracticeLesson(activeLesson.number)','practiceLesson===activeLesson.number','boot.account.id!==owner','collectJournalExport(appFetch,owner'])assert.ok(hub.includes(s),s)
 assert.ok(progress.includes("if(inline&&lessonFlow)return {runId:run.id,definitionId:pin.id,completed:run.status==='completed'}"))
 for(const s of ['export function V13InlineRunner(','value.accountId!==embeddedOwner||value.definitionId!==embeddedDefinition','initialMode="guided" discoveryExercise={{lesson,locale:displayLocale,audio,lessonProgress}} embeddedOwner={owner}','onExit={onReturn} onComplete={onReturn}'])assert.ok(runner.includes(s),s)
})
