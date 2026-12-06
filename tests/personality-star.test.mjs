import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPersonalityStar,starGeometry,PERSONALITY_STAR_AXES} from '../lib/app/personality-star.mjs'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {v13Progress,v13ReceiptDraft} from '../lib/app/personality-v13-progress.mjs'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
const owner='10000000-0000-4000-8000-000000000001'
const runId='20000000-0000-4000-8000-000000000001'
const id='30000000-0000-4000-8000-000000000001'
const slot=slots.find(s=>s.definitionKey==='gad-7')
const pin=slot.pins.find(p=>p.locale==='en')
const definition=getDefinitionById(pin.id)
const run={id:runId,accountId:owner,...provenance(definition),status:'completed',timezone:'UTC',startedAt:'2026-12-05T12:00:00.000Z'}
const receipt={...v13ReceiptDraft(slot,pin,run,owner),revision:1}
function scored(value){
 const score=scoreAssessment(definition,Object.fromEntries(definition.questions.map(q=>[q.id,value])))
 return {...score,...provenance(definition),id,runId,accountId:owner,measurementAt:'2026-12-05T12:10:00.000Z'}
}
const progress=(results,entries=[receipt])=>v13Progress(entries,results,[],owner,verifiedHistoryResult)
test('fixed 16/48 axes, identical main rays, balanced groups and no fabricated scores',()=>{
 const basic=buildPersonalityStar(null),full=buildPersonalityStar(null,{expanded:true})
 assert.equal(basic.length,16);assert.equal(full.length,48)
 assert.equal(new Set(full.map(a=>a.id)).size,48)
 assert.deepEqual(full.filter(a=>a.main),basic)
 for(let i=0;i<4;i++)assert.equal(full.filter(a=>a.group===i).length,12)
 assert.ok(full.every(a=>a.value===null&&a.raw===null))
 assert.equal(starGeometry(full).segments.length,0)
 assert.equal(starGeometry(full).complete,false)
})
test('canonical real scored GAD result only enters same-owner receipt-bound star, with reverse direction',()=>{
 const result=scored(1)
 assert.equal(verifiedHistoryResult(result),true)
 const run=(rows,entries)=>buildPersonalityStar(progress(rows,entries),{expanded:true}).find(a=>a.key==='gad-7')
 assert.ok(Math.abs(run([result]).value-100*(1-7/21))<1e-9)
 assert.equal(run([result]).raw.value,7)
 assert.equal(run([result]).reference,50)
 assert.equal(run([scored(3)]).value,0)
 assert.equal(run([scored(0)]).value,100)
 assert.equal(run([result],[]).value,null)
 assert.equal(run([{...result,accountId:'other'}]).value,null)
 assert.equal(run([{...result,contentHash:'bad'}]).value,null)
 assert.equal(run([{...result,dimensions:[{...result.dimensions[0],value:99}]}]).value,null)
 const russian=buildPersonalityStar(progress([result]),{expanded:true,instrumentLocale:'ru'})
 assert.ok(russian.every(a=>a.value===null))
})
test('latest verified attempt, native scale and missing breaks in polygon',()=>{
 const p=new Map([[slot.slotId,{measured:[scored(3),{...scored(1),id:'new',measurementAt:'2026-12-06T10:00:00Z'}]}]])
 const rows=buildPersonalityStar(p,{expanded:true})
 assert.equal(rows.find(a=>a.key==='gad-7').source.id,'new')
 const g=starGeometry(rows)
 assert.equal(g.segments.length,0);assert.equal(g.points.filter(a=>a.point!==null).length,1)
 const filled=rows.map(a=>({...a,value:50}))
 assert.equal(starGeometry(filled).segments.length,48)
 assert.equal(starGeometry(filled).complete,true)
})
test('each configured source belongs to its own curriculum lesson',()=>{
 for(const a of PERSONALITY_STAR_AXES.filter(a=>a.key)){
  assert.ok(a.slotId,a.id+' '+a.key)
  assert.ok(slots.some(s=>s.slotId===a.slotId&&s.definitionKey===a.key))
 }
})

test('personal mean excludes current score, incomparable versions and single prior observations',()=>{
 const latest={...scored(1),id:'latest',measurementAt:'2026-12-06T12:00:00Z'}
 const first={...scored(0),id:'first',measurementAt:'2026-12-04T12:00:00Z'}
 const second={...scored(3),id:'second',measurementAt:'2026-12-05T12:00:00Z'}
 const wrong={...first,id:'wrong',contentHash:'different'}
 const get=measured=>buildPersonalityStar(new Map([[slot.slotId,{measured}]]),{expanded:true}).find(a=>a.key==='gad-7')
 assert.equal(get([latest,first]).personalMean,null)
 assert.equal(get([latest,first,second,wrong]).personalMean,50)
 assert.equal(get([latest,first,second,wrong]).meanCount,2)
})
