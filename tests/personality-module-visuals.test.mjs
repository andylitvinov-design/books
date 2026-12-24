import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moduleScoreRows,moduleJourneyProgress,moduleRadarPoints,personalityReportSelection} from '../lib/app/personality-module-visuals.mjs'
const d={key:'scale.a',label:'A',min:1,max:5,value:3,unit:'score',direction:'neutral'}
const result={id:'r',measurementAt:'2026-12-05T00:00:00Z',dimensions:[d]}
const old={id:'old',measurementAt:'2026-12-01T00:00:00Z',dimensions:[{...d,value:2}]}
const lesson={row:{id:'lesson1',title:{en:'Lesson'}},state:{locale:'en'},status:'finished',result}
const verify=r=>r===result||r===old
test('module map shows only verified finished scores; never fabricates missing data',()=>{
 assert.deepEqual(moduleScoreRows({lessons:[{...lesson,status:'draft'}]},[],verify),[])
 assert.deepEqual(moduleScoreRows({lessons:[lesson]}),[])
 const rows=moduleScoreRows({lessons:[lesson]},[old],verify,()=>old)
 assert.equal(rows.length,1);assert.equal(rows[0].position,.5);assert.equal(rows[0].previous,2)
 assert.equal(moduleScoreRows({lessons:[lesson]},[],verify)[0].previous,null)
 assert.equal(moduleScoreRows({lessons:[{...lesson,result:{...result,dimensions:[{...d,value:99}]}}]},[],()=>true).length,0)
})
test('progress counts saved finishes only, resumes drafts, and has consistent denominator',()=>{
 const progress=moduleJourneyProgress([{lessons:[lesson,{...lesson,row:{id:'l2'},status:'not-started'},{...lesson,row:{id:'l3'},status:'draft'},{...lesson,row:{id:'l4'},status:'unknown'}]}])
 assert.deepEqual(progress,{total:4,done:1,current:'l3',percent:25})
 assert.equal(moduleJourneyProgress([]).percent,0)
})
test('radar needs at least three real values and is bounded to six visible axes',()=>{
 assert.deepEqual(moduleRadarPoints([{id:'a',position:0}]),[])
 const rows=Array.from({length:9},(_,i)=>({id:String(i),position:.5}))
 const points=moduleRadarPoints(rows);assert.equal(points.length,6)
 assert.ok(points.every(p=>Math.abs(Math.hypot(p.point.x-100,p.point.y-100)-37)<1e-8))
})
test('private module report routes are allowlisted and distinct from practice',()=>{
 assert.equal(personalityReportSelection('all'),'all');for(let n=1;n<=4;n++)assert.equal(personalityReportSelection(String(n)),n)
 for(const v of [null,'0','5','1/2','01','other'])assert.equal(personalityReportSelection(v),null)
 const ui=readFileSync(new URL('../components/app/personality-assessment-v8-overview.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes("phase==='ready'&&Boolean(accountId&&entries)&&!failed"))
 assert.ok(ui.includes("moduleScoreRows(report,results,verifiedHistoryResult,verifiedPreviousResult)"))
 assert.ok(ui.includes("discoveryV4Href(lang,row.id)"))
 assert.ok(ui.includes("data-personality-module-reports"))
 assert.ok(ui.includes("report.hasMaterial?<Passport"))
})
