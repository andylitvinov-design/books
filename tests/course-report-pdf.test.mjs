import test from 'node:test'
import assert from 'node:assert/strict'
import {deepPassportPdfOptions,psychosomaticsPassportPdfOptions} from '../lib/coaching/course-report-pdf.mjs'
import {DEEP_ANTI_STRESS_SESSION_IDS} from '../lib/coaching/deep-anti-stress-product.mjs'
const run={id:'run',revision:4,programType:'therapy',days:DEEP_ANTI_STRESS_SESSION_IDS.map((sessionId,i)=>({sessionId,protocolId:'p'+i,status:i===0?'time_limit':'not_started'}))}
const rows=run.days.map((day,i)=>({day,result:i===0?{sessionId:day.sessionId,programType:'therapy',stress:{before:0,after:null,selfReported:true},meditation:{status:'saved',courseRunId:'run',protocolId:'p0',body:'Моя практика'},practiceStatus:'attempted'}:null,runRevision:4,reviewRevision:3}))
test('Deep course export marks partial results, preserves zero and omits stale or unbound artifacts',()=>{
 for(const locale of ['en','ru','es']){
  const o=deepPassportPdfOptions(run,rows,locale,1)
  assert.equal(o.entryKind,'course');assert.equal(o.entries.length,3)
  assert.ok(o.protocolOverview.includes('1/3'));assert.ok(o.entries[0].answer.includes('0/10'));assert.ok(o.entries[0].answer.includes('—'))
  assert.ok(o.entries[0].answer.includes('Моя практика'))
 }
 assert.equal(deepPassportPdfOptions(run,[{...rows[0],runRevision:3},...rows.slice(1)]),null)
 assert.equal(deepPassportPdfOptions(run,[{...rows[0],error:true},...rows.slice(1)]),null)
 assert.equal(deepPassportPdfOptions(run,rows.map(r=>({...r,result:null}))),null)
 assert.doesNotMatch(deepPassportPdfOptions(run,[{...rows[0],result:{...rows[0].result,meditation:{...rows[0].result.meditation,courseRunId:'other'}}},...rows.slice(1)]).entries[0].answer,/Моя практика/)
})
test('Psychosomatics export only accepts an ordered reviewed-report shape and marks missing sessions',()=>{
 const sections=['body','emotions','stress','resources','relationships','conflicts','integration'].map((key,i)=>({sessionId:'psychosomatics_'+key,protocolId:'p'+i,title:key,status:i===0?'finalized':'not_finalized',reviewRevision:2,observations:[]}))
 const report={programId:'psychosomatics',locale:'en',medicalDiagnosis:false,total:7,finalized:1,sections}
 const o=psychosomaticsPassportPdfOptions(report)
 assert.equal(o.entries.length,7);assert.match(o.protocolOverview,/1\/7/)
 assert.equal(psychosomaticsPassportPdfOptions({...report,finalized:7}),null)
 assert.equal(psychosomaticsPassportPdfOptions({...report,medicalDiagnosis:true}),null)
})
