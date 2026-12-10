import test from 'node:test'
import assert from 'node:assert/strict'
import {SD_V16_RANGE_GUIDANCE} from '../data/assessments/sd-v16-range-guidance-20261210.js'
import {selfDiscoveryRangeGuidance} from '../lib/assessments/sd-v16-range-guidance.js'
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
