import test from 'node:test'
import assert from 'node:assert/strict'
import {V16_RU_EDITIONS} from '../data/assessments/v16-ru-edition-release.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {compileV16RuCourseRelease,prepareV16RuCourseRegistration,readV16CourseSeedGroups,v16DefinitionDigest} from '../scripts/compile-v16-ru-course-release.mjs'
const expected=V16_RU_EDITIONS.filter(e=>e.stage==='dependency'||e.stage==='review-candidate')
const approval={release:'hh-self-discovery-v16-ru-20261209-r1',approved:true,definitionIds:expected.map(e=>e.pin.id)}
test('all and only 43 staged RU methods, 329 original item positions, exact runtime hashes and no held editions',async()=>{
 const result=await compileV16RuCourseRelease(approval)
 assert.equal(result.definitions.length,43)
 assert.equal(result.definitions.reduce((n,d)=>n+d.questionCount,0),329)
 assert.deepEqual(result.definitions.map(d=>d.id),approval.definitionIds)
 for(const e of V16_RU_EDITIONS.filter(e=>e.stage==='source-review-hold'))assert.ok(!result.sql.includes(e.pin.id))
 assert.match(result.sql,/Conflicting Russian ID/)
})
test('refuse absent, partial, extra or duplicate approval',async()=>{
 for(const a of [null,{...approval,approved:false},{...approval,definitionIds:approval.definitionIds.slice(1)},{...approval,definitionIds:[...approval.definitionIds,approval.definitionIds[0]]},{...approval,definitionIds:[...approval.definitionIds,V16_RU_EDITIONS.find(e=>e.stage==='source-review-hold').pin.id]}])await assert.rejects(compileV16RuCourseRelease(a),/APPROVAL_REQUIRED/)
})
test('refuse conflicting seed, missing canonical registry or changed full content hash',async()=>{
 const seeds=await readV16CourseSeedGroups()
 const prepare=(s,lookup=getDefinitionById,hash=v16DefinitionDigest)=>prepareV16RuCourseRegistration(V16_RU_EDITIONS,s,approval,lookup,canonicalJSON,hash)
 assert.throws(()=>prepare([...seeds,seeds[1]]),/AMBIGUOUS/)
 assert.throws(()=>prepare(seeds,()=>null),/CANONICAL_MISMATCH/)
 assert.throws(()=>prepare(seeds,getDefinitionById,()=>'bad'),/HASH_MISMATCH/)
})
