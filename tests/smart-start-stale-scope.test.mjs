import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const raw=readFileSync(new URL('../lib/coaching/smart-start-suggestions.mjs',import.meta.url),'utf8')
const choose=runInNewContext(raw.replace(/^import [^\n]*\n/,'').replace('export function','function')+'\nsmartStartQuickSuggestions',{NEW_YEAR_DREAM_ID:'new-year',NEW_YEAR_DREAM_LIVE_ID:'new-year-live'})
const ui=readFileSync(new URL('../components/my-coach-smart-guide.jsx',import.meta.url),'utf8')
const start=ui.indexOf(' const activeContext='),end=ui.indexOf('\n',ui.indexOf(' const row=',start))
const scope=ui.slice(start,end)
const option=(id,direction,extra={})=>({id,direction,kind:'session',href:'/fixture/'+id,credits:0,...extra})
const relax=option('express-relax','relax'),interview=option('express-coaching','goal'),ny=option('new-year','relax',{sessionId:'new-year-live'}),options=[interview,option('life-coaching','goal'),ny,relax]
const ids=rows=>Array.from(rows,r=>r.id)
const shown=(contextScenarioId,recommendation)=>runInNewContext(scope+'\nrow',{contextScenarioId,recommendation,options,chat:false,message:''})
test('unknown explicit scenario never falls back to unrelated quick or recommended hints',()=>{
 assert.deepEqual(ids(choose(options,{context:'unavailable-course',recommended:interview})),[])
 assert.equal(shown('unavailable-course',interview),null)
})
test('known context and alias retain only appropriate free hints',()=>{
 assert.deepEqual(ids(choose(options,{context:'express-relax'})),['express-relax','new-year'])
 assert.deepEqual(ids(choose(options,{context:'new-year-live'})),['new-year','express-relax'])
 assert.equal(shown('express-relax',interview),null)
 assert.equal(shown('express-relax',ny),ny)
})
test('no explicit context retains introductory default and new topic recommendation',()=>{
 assert.deepEqual(ids(choose(options,{})),['express-relax','new-year'])
 assert.equal(shown(null,interview),interview)
})
