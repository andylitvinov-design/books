import test from 'node:test'
import assert from 'node:assert/strict'
import {V16_RU_EDITIONS} from '../lib/app/personality-v16-russian-release.mjs'
import {v16EnrollmentReadiness} from '../lib/app/personality-v16-course-state.mjs'
import {v16InlineRunMatches} from '../lib/app/personality-v16-inline-runner.mjs'
const fixture=V16_RU_EDITIONS.map(e=>({definitionKey:e.key,requestedLanguageAvailable:e.stage!=='source-review-hold',editions:[{definitionId:e.pin.id,locale:'ru',status:e.stage==='source-review-hold'?'definition-unavailable':'available'}]}))
const battery=tests=>({modules:[{lessons:[{tests}]}]})
test('all 43 reviewed RU tests are required for enrollment; the five holds including ERQ never count',()=>{
 const held=V16_RU_EDITIONS.filter(e=>e.stage==='source-review-hold').map(e=>e.key).sort()
 assert.deepEqual(held,['brief-maia-2','erq','mhc-sf','mspss','scs-sf'])
 const expected={configured:48,required:43,available:43,held:5,unknown:0,ready:true}
 assert.deepEqual(v16EnrollmentReadiness(battery(fixture)),expected)
 const incorrectlyAvailable=fixture.map(t=>({...t,requestedLanguageAvailable:true,editions:t.editions.map(e=>({...e,status:'available'}))}))
 assert.deepEqual(v16EnrollmentReadiness(battery(incorrectlyAvailable)),expected)
 for(const test of fixture.filter(t=>!held.includes(t.definitionKey))){
  for(const change of [{requestedLanguageAvailable:false},{editions:[{...test.editions[0],locale:'en'}]},{editions:[{...test.editions[0],definitionId:'other'}]}]){
   const missing=fixture.map(t=>t===test?{...t,...change}:t)
   assert.deepEqual(v16EnrollmentReadiness(battery(missing)),{...expected,available:42,ready:false},test.definitionKey)
  }
 }
 assert.equal(v16EnrollmentReadiness(battery([...fixture,{definitionKey:'unknown',editions:[]}])).ready,false)
})
test('inline runner accepts only the exact owner, placement, version, language and hash',()=>{
 const e=V16_RU_EDITIONS.find(e=>e.key==='gad-7'),p=e.pin,placementId='sd16:'+e.key,owner='a'
 const run={accountId:owner,id:'r',definitionId:p.id,definitionKey:e.key,instrumentLocale:'ru',definitionVersion:p.version,translationVersion:p.translationVersion,scoringVersion:p.scoringVersion,contentHash:p.contentHash}
 const context={runId:'r',placementId,definitionKey:e.key,edition:{definitionId:p.id,locale:'ru',definitionVersion:p.version,translationVersion:p.translationVersion,scoringVersion:p.scoringVersion,contentHash:p.contentHash},navigation:{activePlacementId:placementId,steps:[{kind:'test',placementId}]}}
 assert.equal(v16InlineRunMatches(run,context,owner),true)
 for(const patch of [{accountId:'b'},{id:'other'},{instrumentLocale:'en'},{definitionId:'other'},{definitionVersion:'v2'},{translationVersion:'other'},{scoringVersion:'v2'},{contentHash:'other'}])assert.equal(v16InlineRunMatches({...run,...patch},context,owner),false)
 assert.equal(v16InlineRunMatches(run,{...context,navigation:{activePlacementId:'wrong',steps:[]}},owner),false)
})
