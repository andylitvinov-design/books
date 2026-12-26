import test from 'node:test'
import assert from 'node:assert/strict'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {exactInterpretationDefinition} from '../lib/assessments/interpretation-context.js'
import {verifiedHistoryResult,verifiedHistoryView} from '../lib/assessments/verified-history.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'

const core=(locale,p=4,m=2,a=3)=>scoreAssessment(getAssessmentDefinition('cdc-hrqol-4','v1',locale),{
  'hrqol4.01':3,'hrqol4.02':p,'hrqol4.03':m,'hrqol4.04':a
})
const change=(result,key,value)=>({...result,dimensions:result.dimensions.map(row=>row.key===key?{...row,value}:row)})
const U='symptoms.hrqol4.unhealthy_days_index',H='resources.hrqol4.healthy_days_index',A='function.hrqol4.activity_limitation_days'
for(const locale of ['en','ru']){
 test('HRQOL-4 '+locale+' rejects in-range but impossible saved results and does not promote old data',()=>{
  const valid=core(locale), zero=core(locale,0,0,0), capped=core(locale,29,30,30)
  assert.equal(valid.instrumentLocale,locale)
  for(const r of [valid,zero,capped]){
   assert.ok(exactInterpretationDefinition(r))
   assert.equal(buildAssessmentResultReport(r,locale).verified,true)
  }
  for(const bad of [change(valid,U,29),change(valid,H,23),change(change(valid,U,5),H,25),change(zero,A,1)]){
   assert.equal(exactInterpretationDefinition(bad),null)
   assert.equal(verifiedHistoryResult(bad),false)
   const report=buildAssessmentResultReport(bad,locale)
   assert.equal(report.verified,false)
   assert.ok(report.sections.every(s=>s.bandBasis==='unavailable'&&s.primarySupport===null))
   const older={...valid,id:'old',accountId:'synthetic',measurementAt:'2026-01-01T00:00:00.000Z'}
   const newer={...bad,id:'new',accountId:'synthetic',measurementAt:'2026-01-02T00:00:00.000Z'}
   const history=verifiedHistoryView([older,newer])
   assert.deepEqual(history.current,[])
   assert.deepEqual(history.rejected.map(r=>r.id),['new'])
  }
  const forgedRow={...valid.dimensions.find(d=>d.key===U),value:7}
  assert.equal(exactInterpretationDefinition(valid,forgedRow),null)
 })
 test('HRQOL-4 '+locale+' accepts all feasible day-count combinations without imposing a new limitation cap',()=>{
  for(let p=0;p<=30;p++)for(let m=0;m<=30;m++)for(let a=0;a<=(p||m?30:0);a++){
   const r=core(locale,p,m,a)
   assert.equal(r.dimensions.find(d=>d.key===U).value,Math.min(30,p+m))
   assert.equal(r.dimensions.find(d=>d.key===H).value,30-Math.min(30,p+m))
   assert.ok(verifiedHistoryResult(r))
  }
 })
}
test('CDC Symptoms separate module is not subject to the HRQOL-4 cross-dimension rules',()=>{
 const d=getAssessmentDefinition('cdc-healthy-days-symptoms','v1','en')
 const r=scoreAssessment(d,{'hrqols.01':0,'hrqols.02':30,'hrqols.03':5,'hrqols.04':2,'hrqols.05':17})
 assert.equal(verifiedHistoryResult(r),true)
})

import {syntheticInterpretationPoint} from '../lib/assessments/interpretation-synthetic-fixture.mjs'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {STORED_INTERPRETATION_VERSION,STORED_INTERPRETATION_RULES_VERSION,storedResultInterpretation} from '../lib/assessments/interpretation-resolution.js'
import {storedInterpretationForDimension} from '../lib/assessments/interpretation-storage.js'
const semantic=model=>Object.fromEntries(Object.entries(model).filter(([k])=>!['registrySource','interpretationVersion','interpretationSourceCommit'].includes(k)))
for(const locale of ['en','ru'])test('CDC '+locale+' stored templates reject impossible combined values; every finite point uses a real score witness',()=>{
 const d=getAssessmentDefinition('cdc-hrqol-4','v1',locale),baseline=core(locale,0,0,0)
 const identity={assessmentVersionId:baseline.definitionId,definitionKey:baseline.definitionKey,definitionVersion:baseline.definitionVersion,instrumentLocale:baseline.instrumentLocale,translationVersion:baseline.translationVersion,scoringKey:baseline.scoringKey,scoringVersion:baseline.scoringVersion,resultVersion:baseline.resultVersion,contentHash:baseline.contentHash}
 const witnesses=[]
 const payload={
  schemaVersion:'hh-interpretation.v1',interpretationVersion:STORED_INTERPRETATION_VERSION,reportLocale:locale,
  rulesEngineVersion:STORED_INTERPRETATION_RULES_VERSION,rendererStrategy:'finite-domain-template.v1',sourceCommit:'synthetic',timeframe:baseline.timeframe,provenance:identity,
  dimensions:baseline.dimensions.map(row=>{
   const {value:_,...signature}=row
   const allowedValues=Array.from({length:row.max-row.min+1},(_,i)=>row.min+i)
   return {signature,allowedValues,variants:allowedValues.map(value=>{
    const {result,dimension}=syntheticInterpretationPoint(d,baseline,row.key,value,scoreAssessment)
    assert.equal(dimension.value,value)
    const template=semantic(interpretationBandModel(result,dimension,locale))
    assert.ok(template.verified)
    witnesses.push({result,dimension,template})
    return {values:[value],template}
   })}
  })
 }
 assert.equal(witnesses.length,160)
 for(const {result,dimension,template} of witnesses){
  assert.deepEqual(storedInterpretationForDimension(payload,result,dimension,locale,STORED_INTERPRETATION_VERSION),template)
 }
 const invalid=change(baseline,'symptoms.hrqol4.physically_unhealthy_days',1)
 const enriched={...invalid,interpretationRecords:{[locale]:payload}}
 assert.equal(storedInterpretationForDimension(payload,invalid,invalid.dimensions[1],locale,STORED_INTERPRETATION_VERSION),null)
 assert.equal(storedResultInterpretation(enriched,enriched.dimensions[1],locale),null)
 assert.equal(interpretationBandModel(enriched,enriched.dimensions[1],locale).basis,'unavailable')
 const report=buildAssessmentResultReport(enriched,locale)
 assert.equal(report.verified,false)
 assert.ok(report.sections.every(row=>row.bandBasis==='unavailable'))
})
