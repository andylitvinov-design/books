import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lessonCardResult,lessonCardDimensions} from '../lib/app/personality-v13-result-cards.mjs'
test('cards select a real owner-bound result in the requested edition, never combine scores',()=>{
 const r={id:'a',accountId:'owner',instrumentLocale:'en',measurementAt:'2026-12-01T00:00:00Z'}
 const b={...r,id:'b',measurementAt:'2026-12-02T00:00:00Z'}
 const foreign={...b,id:'ru',instrumentLocale:'ru'}
 const other={...b,id:'other',accountId:'other'}
 assert.equal(lessonCardResult([r,foreign,other,b],'owner','en'),b)
 assert.equal(lessonCardResult([r,foreign,other,b],'owner','ru'),foreign)
 assert.equal(lessonCardResult([other],'owner','en'),null)
 assert.equal(lessonCardResult([b],null,'en'),null)
})
test('actual scale bounds and zero are preserved; invalid and missing values are not displayed',()=>{
 const d={key:'gad',value:0,min:0,max:21},z={key:'zest',value:4,min:1,max:5}
 assert.deepEqual(lessonCardDimensions({dimensions:[d,z,{...d,value:22},{...d,value:null},{...d,min:21},{...d,key:null}]}),[d,z])
 assert.deepEqual(lessonCardDimensions(null),[])
})
test('lesson uses the existing verified gauge, source context, all planned slots and PHQ safety notice',()=>{
 const p=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 assert.ok(p.includes('cardRows.map'))
 assert.ok(p.includes('lessonCardResult(item.results,owner,locale)'))
 assert.ok(p.includes('<ScoreGauge dimension={dimension} result={result}'))
 assert.ok(p.includes('<EmptyResultGauge'))
 assert.ok(p.includes('v13SourceQuery(locale,row.number)'))
 assert.ok(p.includes("slot.definitionKey==='phq-9'&&!result"))
 assert.ok(p.includes('onLaunch(slot,launchPin,false)'))
 assert.ok(p.includes('rc.externalNote'))
 assert.ok(p.includes('confirmed?resultsList()'))
})
