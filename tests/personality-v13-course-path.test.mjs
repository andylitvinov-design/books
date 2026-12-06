import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {journeyCards,journeyCurrent} from '../lib/app/personality-v13-course-path.mjs'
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
 for(const s of ['data-v13-course-path','data-lesson-status','journeyCards(modules,progress,confirmed','launchV13Measurement','v13OwnedHistory(slots,state.results,state.id,verifiedHistoryResult)','data-v13-results-tab','/app/messages?section=ai','scrollIntoView','/ru/app/daybook/self-discovery/wellbeing'])assert.ok(h.includes(s),s)
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/)
 assert.match(css,/position:sticky/)
 assert.match(css,/data-lesson-status=current/)
 assert.doesNotMatch(h,/localStorage|sessionStorage|appFetch\('runs'/)
})
