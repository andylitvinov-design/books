import test from 'node:test'
import assert from 'node:assert/strict'
import {SD_V16_RANGE_GUIDANCE} from '../data/assessments/sd-v16-range-guidance-20261210.js'
import {selfDiscoveryRangeGuidance,withSelfDiscoveryRangeAction} from '../lib/assessments/sd-v16-range-guidance.js'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {scopedInterpretationDefinitions} from '../scripts/interpretation-export-scope.mjs'

test('exact editorial range copy covers every attainable value once in both languages',()=>{
 const seen=new Set()
 for(const [id,hash,key,locale,min,max,values,ranges] of SD_V16_RANGE_GUIDANCE){
  const identity=JSON.stringify([id,key,locale])
  assert(!seen.has(identity));seen.add(identity)
  assert.equal(ranges.length,3)
  assert.equal(new Set(ranges.map(r=>r.meaning)).size,3)
  assert.equal(new Set(ranges.map(r=>r.action)).size,3)
  const def={id,contentHash:hash}
  for(const value of values){
   const matches=ranges.filter(r=>r.min<=value&&value<=r.max)
   assert.equal(matches.length,1)
   assert.deepEqual(selfDiscoveryRangeGuidance(def,{key,min,max,value},locale),{meaning:matches[0].meaning,action:matches[0].action})
  }
  assert.equal(selfDiscoveryRangeGuidance(def,{key,min,max,value:min-1},locale),null)
  assert.equal(selfDiscoveryRangeGuidance({...def,contentHash:'other'},{key,min,max,value:min},locale),null)
  assert.equal(selfDiscoveryRangeGuidance(def,{key,min,max:max+1,value:min},locale),null)
  assert.equal(selfDiscoveryRangeGuidance(def,{key,min,max,value:min},'es'),null)
 }
 assert.equal(seen.size,100)
})
test('exact additive export rejects missing definitions, stale identities, partial locale and approval collisions',()=>{
 const hash='sha256:'+'a'.repeat(64),version='2026-10-17.v3'
 const definition={id:'id',contentHash:hash,key:'gse-10',instrumentLocale:'ru'}
 const entry={id:'id',contentHash:hash,definitionKey:'gse-10',instrumentLocale:'ru'}
 const scope={schema:'hh-interpretation-exact-scope.v1',targetInterpretationVersion:version,entries:[entry]}
 const row={definition,status:'published',missing_report_locales:['en','ru']}
 const input={definitions:[definition],db:[row],scope,version,approvedDigests:{}}
 assert.deepEqual(scopedInterpretationDefinitions(input),[definition])
 assert.throws(()=>scopedInterpretationDefinitions({...input,db:[{...row,missing_report_locales:['ru']}]}),/SCOPE_DB/)
 assert.throws(()=>scopedInterpretationDefinitions({...input,db:[row,row]}),/SCOPE_DB/)
 assert.throws(()=>scopedInterpretationDefinitions({...input,definitions:[{...definition,contentHash:'different'}]}),/SCOPE_DEFINITION/)
 assert.throws(()=>scopedInterpretationDefinitions({...input,scope:{...scope,entries:[entry,entry]}}),/DUPLICATE/)
 assert.throws(()=>scopedInterpretationDefinitions({...input,approvedDigests:{[JSON.stringify(['id',hash,version,'en'])]:'existing'}}),/APPROVAL_COLLISION/)
})

test('range-specific guidance preserves the two-action score-linked report contract',()=>{
 const original=['For 12 on the measured tendency, consider a situation and an exception.','Preserve the existing source guidance and safety notes.']
 for(const [, , , , , , ,ranges] of SD_V16_RANGE_GUIDANCE)for(const range of ranges){
  const next=withSelfDiscoveryRangeAction(original,{action:range.action})
  assert.equal(next.length,2)
  assert.equal(next[0],original[0])
  assert.ok(next[1].startsWith(original[1]))
  assert.ok(next[1].includes(range.action))
  assert.deepEqual(withSelfDiscoveryRangeAction(next,{action:range.action}),next)
 }
 assert.equal(withSelfDiscoveryRangeAction(original,null),original)
 const empty=[]
 assert.equal(withSelfDiscoveryRangeAction(empty,{action:'Do not add to trauma guidance.'}),empty)
 // Exact regression for the failing isolated-verification CI example.
 const definition=getAssessmentDefinition('ipip-emotion-decision-making-9','v1','en')
 for(const position of [0,.5,1]){
  const answers=Object.fromEntries(definition.questions.map(q=>{
   const min=q.min??definition.answerScale.min,max=q.max??definition.answerScale.max
   return [q.id,Math.round(min+(max-min)*position)]
  }))
  const result=scoreAssessment(definition,answers)
  const dimension=result.dimensions[0]
  for(const locale of ['en','ru']){
   const copy=selfDiscoveryRangeGuidance(definition,dimension,locale)
   assert.ok(copy,'expected exact range copy')
   const model=interpretationBandModel(result,dimension,locale)
   assert.equal(model.verified,true)
   assert.equal(model.actions.length,2)
   assert.ok(model.actions[0].includes(String(dimension.value)))
   assert.ok(model.actions[1].includes(copy.action))
   assert.ok(model.meaning.includes(copy.meaning))
   assert.equal(model.code,'continuous')
   assert.deepEqual(model.bands,[])
  }
 }
})
