import test from 'node:test'
import assert from 'node:assert/strict'
import {studioDynamicScenarioProjection} from '../lib/coaching/studio-dynamic-scenario-projection.mjs'
import {compileStandardScenario} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS} from '../lib/coaching/scenario-modules/runtime-index.mjs'
const sourceId='a1b2c3d4-0000-4000-8000-000000000001',releaseId='a1b2c3d4-0000-4000-8000-000000000002'
const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
const source=()=>({slug:'fresh_studio_fixture',edition:1,published:false,title:loc('Title'),description:loc('Description'),stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))})
const fixture=()=>{
 const src=source(),row=compileStandardScenario(src),template=standardScenarioCandidateTemplate(row)
 return {snapshot:{sourceId,releaseId,revision:7,reviewedRevision:7,source:src},active:{status:'published',sourceId,releaseId,revision:7,sessionId:row.id,templateVersion:template.templateVersion},registered:{version:template.templateVersion,payload:template}}
}
test('fresh scenario ID absent from static code compiles same exact RU/EN/ES runtime and topic without voice admission',()=>{
 const input=fixture(),r=studioDynamicScenarioProjection(input)
 assert.equal(r.status,'compiled');assert.equal(r.admitted,false)
 assert.equal(r.sessionId,'module_fresh_studio_fixture_v1')
 assert.ok(!STANDARD_SCENARIO_RUNTIME_ROWS.some(x=>x.id===r.sessionId))
 for(const locale of ['ru','en','es']){
  const blueprint=r.blueprints[locale];assert.equal(blueprint.id,r.sessionId);assert.equal(blueprint.durationSeconds,1200)
  assert.equal(blueprint.checkpoints[0].question,input.snapshot.source.stages[0].fields[0].question[locale])
  assert.equal(blueprint.checkpoints[0].scenarioVersion,input.registered.version)
 }
})
test('stale, unreviewed, future active pointer, wrong ID and altered template do not project',()=>{
 const f=fixture()
 for(const patched of [{snapshot:{...f.snapshot,revision:6}},{snapshot:{...f.snapshot,reviewedRevision:6}},{active:{...f.active,releaseId:sourceId}},{active:{...f.active,status:'withdrawn'}},{active:{...f.active,sessionId:'module_other_v1'}},{registered:{...f.registered,payload:{...f.registered.payload,title:loc('changed')}}},{registered:null}]){
  assert.notEqual(studioDynamicScenarioProjection({...f,...patched}).status,'compiled')
 }
})
test('reject executable/paid/unsupported fields and static slug collision across any edition',()=>{
 const f=fixture()
 for(const patch of [{published:true},{script:'console.log(1)'},{price:20},{interactions:[{kind:'dynamic-js',field:'situation'}]}]){
  assert.notEqual(studioDynamicScenarioProjection({...f,snapshot:{...f.snapshot,source:{...f.snapshot.source,...patch}}}).status,'compiled')
 }
 const reserved=STANDARD_SCENARIO_RUNTIME_ROWS[0]
 assert.notEqual(studioDynamicScenarioProjection({...f,snapshot:{...f.snapshot,source:{...f.snapshot.source,slug:reserved.slug,edition:999}}}).status,'compiled')
})
