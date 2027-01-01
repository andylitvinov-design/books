import test from 'node:test'
import assert from 'node:assert/strict'
import {compileStandardScenario} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {publishStudioScenarioInTransaction,readStudioScenarioAdminHistoryInTransaction} from '../lib/app/studio-dynamic-scenario-release-core.mjs'
const actor={id:'11111111-1111-4111-8111-111111111111'},sourceId='22222222-2222-4222-8222-222222222222',reviewId='33333333-3333-4333-8333-333333333333',releaseId='44444444-4444-4444-8444-444444444444',oldRelease='55555555-5555-4555-8555-555555555555'
const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
const fixture=edition=>({slug:'edition_fixture',edition,published:false,title:loc('Title'),description:loc('Description'),stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))})
function testTransaction({edition,maxEdition,active=oldRelease,headRevision=5,priorSlug=null,priorSlugActive=true}){
 const source=fixture(edition),row=compileStandardScenario(source),template=standardScenarioCandidateTemplate(row)
 const base={owner_id:actor.id,source_id:sourceId,revision:7,source,session_id:row.id,template_version:template.templateVersion}
 const calls=[],db={async query(sql,args){calls.push({sql,args});
  if(sql.includes('my_coach_scenario_sources'))return {rows:[{...base,id:sourceId}]}
  if(sql.includes('studio_scenario_reviews'))return {rows:[base]}
  if(sql.includes('pg_advisory_xact_lock'))return {rows:[]}
  if(sql.includes('studio_scenario_heads')&&sql.startsWith('select owner_id')){
   if(priorSlug&&sql.includes('or source_id=$3'))return {rows:[{owner_id:actor.id,source_id:sourceId,slug:priorSlug,active_release_id:priorSlugActive?oldRelease:null,revision:4}]}
   return {rows:headRevision?[{owner_id:actor.id,source_id:sourceId,slug:source.slug,active_release_id:active,revision:headRevision}]:[]}
  }
  if(sql.includes('studio_scenario_releases')&&sql.includes('max(')){assert.deepEqual(args,[actor.id,sourceId,source.slug]);return {rows:[{max_edition:maxEdition}]}}
  if(sql.startsWith('select owner_id,source_id,revision,review_id,release_id')&&sql.includes('studio_scenario_releases'))return {rows:[]}
  if(sql.startsWith('select source_id,source from app_private.studio_scenario_releases'))return {rows:[{source_id:sourceId,source:fixture(1)}]}
  if(sql.startsWith('insert'))throw Error('WRITE_REACHED')
  throw Error('Unexpected SQL '+sql)
 }}
 return {db,calls,input:{sourceId,revision:7,reviewId,releaseId,expectedActiveReleaseId:active,expectedActiveRevision:headRevision}}
}
for(const active of [oldRelease,null])test('new registration cannot backfill an edition after '+(active?'rollback':'unpublish'),async()=>{
 const {db,calls,input}=testTransaction({edition:3,maxEdition:4,active})
 await assert.rejects(publishStudioScenarioInTransaction(db,actor,input),error=>error.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
 assert.ok(calls.every(({sql})=>!sql.startsWith('insert')&&!sql.startsWith('update')))
})
test('newer edition reaches registration while malformed history fails closed',async()=>{
 const good=testTransaction({edition:5,maxEdition:4})
 await assert.rejects(publishStudioScenarioInTransaction(good.db,actor,good.input),/WRITE_REACHED/)
 for(const maxEdition of [null,-1,'4',1000,undefined]){
  const bad=testTransaction({edition:5,maxEdition})
  await assert.rejects(publishStudioScenarioInTransaction(bad.db,actor,bad.input),error=>error.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
  assert.ok(bad.calls.every(({sql})=>!sql.startsWith('insert')))
 }
})

test('first edition may register only without preexisting history or a head',async()=>{
 const first=testTransaction({edition:1,maxEdition:null,active:null,headRevision:0})
 await assert.rejects(publishStudioScenarioInTransaction(first.db,actor,first.input),/WRITE_REACHED/)
 const orphan=testTransaction({edition:2,maxEdition:1,active:null,headRevision:0})
 await assert.rejects(publishStudioScenarioInTransaction(orphan.db,actor,orphan.input),error=>error.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
})

test('admin history does not silently return an unpublish snapshot superseded by a pointer change',async()=>{
 const source=fixture(3),row=compileStandardScenario(source),template=standardScenarioCandidateTemplate(row)
 const head={source_id:sourceId,slug:source.slug,active_release_id:null,revision:5}
 const history=[{release_id:oldRelease,revision:4,session_id:row.id,template_version:template.templateVersion}]
 for(const change of [true,false]){
  let reads=0;const calls=[]
  const db={async query(sql,args){calls.push(sql)
   if(sql.includes('my_coach_scenario_sources'))return {rows:[{owner_id:actor.id,id:sourceId,revision:7,source}]}
   if(sql.startsWith('select source_id,slug,active_release_id,revision from app_private.studio_scenario_heads')){
    assert.deepEqual(args,[source.slug,actor.id,sourceId]);reads++
    return {rows:[change&&reads===2?{...head,active_release_id:oldRelease,revision:6}:head]}
   }
   if(sql.startsWith('select release_id,revision,session_id,template_version'))return {rows:history}
   throw Error('Unexpected SQL '+sql)
  }}
  const pending=readStudioScenarioAdminHistoryInTransaction(db,actor,{sourceId,revision:7})
  if(change)await assert.rejects(pending,error=>error.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
  else{
   const result=await pending
   assert.equal(result.activeReleaseId,null);assert.equal(result.activeRevision,5)
   assert.equal(result.active,null);assert.equal(result.releases.length,1)
  }
  assert.equal(reads,2)
  assert.ok(calls.every(sql=>sql.startsWith('select')))
 }
})

for(const priorSlugActive of [true,false])test('renaming a registered scenario source must not create a second identity '+(priorSlugActive?'while active':'after unpublish'),async()=>{
 const t=testTransaction({edition:2,maxEdition:null,active:null,headRevision:0,priorSlug:'previous_stable_slug',priorSlugActive});
 await assert.rejects(publishStudioScenarioInTransaction(t.db,actor,t.input),error=>error.code==='STUDIO_SCENARIO_SLUG_LOCKED');
 assert.ok(t.calls.every(({sql})=>!sql.startsWith('insert')&&!sql.startsWith('update')));
});

test('registered preview retains Tarot only on the reviewed question in every locale',async()=>{
 const {readRegisteredStudioScenarioRuntimeInTransaction}=await import('../lib/app/studio-dynamic-scenario-release-core.mjs')
 const source={...fixture(1),interactions:[{kind:'tarot-selection-v1',field:'method'}]}
 const row=compileStandardScenario(source),payload=standardScenarioCandidateTemplate(row)
 const release={owner_id:actor.id,slug:source.slug,source_id:sourceId,review_id:reviewId,release_id:releaseId,
  revision:1,session_id:row.id,template_version:payload.templateVersion,source}
 const db={async query(sql){
  assert.match(sql,/^select /)
  if(sql.includes('studio_scenario_heads'))return {rows:[{source_id:sourceId,active_release_id:releaseId,revision:3}]}
  if(sql.includes('protocol_templates'))return {rows:[{version:payload.templateVersion,payload}]}
  assert.match(sql,/studio_scenario_(reviews|releases)/)
  return {rows:[release]}
 }}
 for(const locale of ['ru','en','es']){
  const preview=await readRegisteredStudioScenarioRuntimeInTransaction(db,actor,{
   slug:source.slug,releaseId,activeRevision:3,sessionId:row.id,templateVersion:payload.templateVersion,locale})
  assert.equal(preview.admitted,false)
  const marked=preview.stages.flatMap(stage=>stage.questions).filter(q=>q.interaction)
  assert.deepEqual(marked.map(q=>[q.id,q.interaction,q.question]),[[row.id+'_method','tarot-selection-v1',source.stages[1].fields[0].question[locale]]])
 }
})
