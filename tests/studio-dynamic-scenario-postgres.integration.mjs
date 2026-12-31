import {studioScenarioStorageBytes} from '../lib/coaching/studio-standard-draft.mjs'
import pg from 'pg'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {prepareStudioRehearsal,runStudioRehearsal} from '../lib/app/studio-director-rehearsal.mjs'
import {randomBytes,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {compileStandardScenario} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {reviewStudioScenarioInTransaction,publishStudioScenarioInTransaction,readActiveStudioScenarioInTransaction,changeStudioScenarioPointerInTransaction,readStudioScenarioAdminHistoryInTransaction,listActiveStudioScenarioCatalogInTransaction,readRegisteredStudioScenarioRuntimeInTransaction} from '../lib/app/studio-dynamic-scenario-release-core.mjs'
const connectionString=process.env.HH_STUDIO_SCENARIO_TEST_URL
test('isolated dynamic studio scenario registry and versioned rollback',{skip:!connectionString},async()=>{
 const url=new URL(connectionString)
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/hh_studio_scenario_test')
 const client=new pg.Client({connectionString})
 await client.connect()
 const db={query:(...args)=>client.query(...args),exec:sql=>client.query(sql),async transaction(fn){
  await client.query('savepoint owner_test')
  try{const value=await fn(db);await client.query('reset role');await client.query('release savepoint owner_test');return value}
  catch(error){await client.query('rollback to savepoint owner_test');await client.query('release savepoint owner_test');throw error}
 }}
 await client.query('begin')
 const actor={id:randomUUID()},other={id:randomUUID()},sourceId=randomUUID(),reviewId=randomUUID(),releaseId=randomUUID()
const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
const source={slug:'synthetic_studio_fresh',edition:1,published:false,title:loc('Title'),description:loc('Description'),stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))}
const read=async name=>readFile(new URL(name,import.meta.url),'utf8')
try{
 const example={...source,title:loc('字🌿\n"привет'),interactions:[]}
 assert.equal(studioScenarioStorageBytes(example),(await client.query('select octet_length($1::jsonb::text) as bytes',[example])).rows[0].bytes)
 for(const role of ['anon','authenticated','service_role','hh_app_inbox','hh_crm_backend','hh_app_backend']){
  if(!(await client.query('select 1 from pg_roles where rolname=$1',[role])).rowCount)
   await client.query('create role '+role+' nologin nobypassrls')
 }
 await db.exec(`create schema app;create schema app_private;create schema auth;create table app.accounts(id uuid primary key,status text);
 create function auth.uid() returns uuid stable language sql as $$select (current_setting('request.jwt.claims',true)::json->>'sub')::uuid$$;
 create function app_private.account_active() returns boolean stable language sql as $$select exists(select 1 from app.accounts where id=auth.uid() and status='active')$$;
 create function app_private.session_active() returns boolean stable language sql as $$select app_private.account_active()$$;
 grant usage on schema app,app_private,auth to hh_app_backend;grant select on app.accounts to hh_app_backend;`)
 for(const name of ['../supabase/migrations/20261220141000_hh_studio_scenario_drafts.sql','../supabase/migrations/20261130183359_protocol_template_registry.sql','../supabase/migrations/20261226133706_hh_studio_scenario_registry.sql'])await db.exec(await read(name))
 for(const name of ['reviews','releases','heads','pointer_operations']){
  const table='app_private.studio_scenario_'+name
  const meta=(await db.query('select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass',[table])).rows[0]
  assert.deepEqual(meta,{relrowsecurity:true,relforcerowsecurity:true})
  for(const role of ['anon','authenticated','service_role','hh_app_inbox','hh_crm_backend']){
   assert.equal((await db.query("select has_any_column_privilege($1,$2,'SELECT,INSERT,UPDATE,REFERENCES') as granted",[role,table])).rows[0].granted,false)
  }
  assert.equal((await db.query("select has_table_privilege('hh_app_backend',$1,'DELETE,TRUNCATE,UPDATE') as mutable",[table])).rows[0].mutable,false)
 }
 await db.query("insert into app.accounts values($1,'active'),($2,'active')",[actor.id,other.id])
 await db.query('insert into app_private.my_coach_scenario_sources(owner_id,id,source) values($1,$2,$3)',[actor.id,sourceId,source])
 const run=(who,fn,editor=true)=>db.transaction(async t=>{
  await t.exec('set local role hh_app_backend')
  await t.query("select set_config('request.jwt.claims',$1,true),set_config('hh.my_coach_studio_access','verified_admin',true),set_config('hh.protocol_editor',$2,true)",[JSON.stringify({sub:who.id}),editor?'1':'0'])
  return fn(t)
 })
 assert.deepEqual(await run(actor,t=>listActiveStudioScenarioCatalogInTransaction(t,actor)),[])
 const history0=await run(actor,t=>readStudioScenarioAdminHistoryInTransaction(t,actor,{sourceId,revision:1}))
 assert.equal(history0.activeReleaseId,null);assert.equal(history0.activeRevision,0);assert.deepEqual(history0.releases,[])
 await assert.rejects(run(other,t=>readStudioScenarioAdminHistoryInTransaction(t,other,{sourceId,revision:1})))
 const review={sourceId,revision:1,reviewId},publish={...review,releaseId}
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,publish)))
 await assert.rejects(run(other,t=>reviewStudioScenarioInTransaction(t,other,review)))
 const proof=await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,review))
 assert.deepEqual(await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,review)),proof)
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,publish),false))
 const saved=await run(actor,t=>publishStudioScenarioInTransaction(t,actor,publish))
 assert.equal(saved.admitted,false)
 assert.equal(saved.sessionId,'module_synthetic_studio_fresh_v1')
 const catalog1=await run(actor,t=>listActiveStudioScenarioCatalogInTransaction(t,actor),false)
 assert.equal(catalog1.length,1);assert.equal(catalog1[0].sessionId,saved.sessionId);assert.equal(catalog1[0].title.ru,source.title.ru);assert.equal(catalog1[0].admitted,false)
 assert.deepEqual(Object.keys(catalog1[0]).sort(),['slug','releaseId','revision','activeRevision','sessionId','templateVersion','title','description','admitted'].sort())
 assert.deepEqual(await run(other,t=>listActiveStudioScenarioCatalogInTransaction(t,other),false),[])
 const previewScope={slug:source.slug,releaseId,activeRevision:1,sessionId:saved.sessionId,templateVersion:saved.templateVersion,locale:'ru'}
 const owner={...actor,claims:{sub:actor.id,session_id:randomUUID()}}
 const key=randomBytes(32)
 for(const locale of ['ru','en']){
  const selection={...previewScope,revision:1,personaId:'mira',locale}
  const receipt=await run(owner,t=>prepareStudioRehearsal(t,owner,selection,key),false)
  const turn=await run(owner,t=>runStudioRehearsal(t,owner,selection,key,receipt),false)
  assert.equal(turn.admitted,false)
  assert.equal(turn.question,source.stages[0].fields[0].question[locale])
  await assert.rejects(run(other,t=>runStudioRehearsal(t,owner,selection,key,receipt),false))
 }
 const preview=await run(actor,t=>readRegisteredStudioScenarioRuntimeInTransaction(t,actor,previewScope),false)
 assert.equal(preview.admitted,false);assert.equal(preview.durationSeconds,1200)
 assert.equal(preview.stages.flatMap(stage=>stage.questions)[0].question,source.stages[0].fields[0].question.ru)
 assert.equal((await run(actor,t=>readRegisteredStudioScenarioRuntimeInTransaction(t,actor,{...previewScope,locale:'en'}),false)).stages.flatMap(stage=>stage.questions)[0].question,source.stages[0].fields[0].question.en)
 await assert.rejects(run(other,t=>readRegisteredStudioScenarioRuntimeInTransaction(t,other,previewScope),false))
 for(const patch of [{releaseId:randomUUID()},{activeRevision:2},{sessionId:'module_wrong_v1'},{templateVersion:'stale'},{locale:'de'}])
  await assert.rejects(run(actor,t=>readRegisteredStudioScenarioRuntimeInTransaction(t,actor,{...previewScope,...patch}),false))
 assert.deepEqual(await run(actor,t=>publishStudioScenarioInTransaction(t,actor,publish)),saved)
 assert.equal((await db.query('select count(*)::int n from app_private.protocol_template_heads')).rows[0].n,0)
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases')).rows[0].n,1)
 assert.equal((await run(other,t=>t.query('select * from app_private.studio_scenario_releases'))).rows.length,0)
 await assert.rejects(run(other,t=>publishStudioScenarioInTransaction(t,other,publish)))
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...publish,releaseId:randomUUID()})))
 await db.query('update app_private.my_coach_scenario_sources set revision=2,source=$3 where owner_id=$1 and id=$2',[actor.id,sourceId,{...source,title:loc('Changed')}])
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,publish)))
 assert.deepEqual(await run(actor,t=>listActiveStudioScenarioCatalogInTransaction(t,actor),false),catalog1)
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases')).rows[0].n,1)
 await assert.rejects(run(actor,t=>t.query('update app_private.studio_scenario_reviews set source=$1 where review_id=$2',[source,reviewId])))
 const secondId=randomUUID(),secondReview=randomUUID(),secondRelease=randomUUID(),secondSource={...source,slug:'synthetic_conflict_fixture'}
 await db.query('insert into app_private.my_coach_scenario_sources(owner_id,id,source) values($1,$2,$3)',[actor.id,secondId,secondSource])
 const conflictScope={sourceId:secondId,revision:1,reviewId:secondReview,releaseId:secondRelease}
 await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,conflictScope))
 const preexisting=standardScenarioCandidateTemplate(compileStandardScenario(secondSource))
 const wrong={...preexisting,fields:preexisting.fields.map((field,index)=>index===0?{...field,question:loc('Wrong')}:field)}
 await db.query('insert into app_private.protocol_templates(session_id,release_id,version,payload) values($1,$2,$3,$4)',[preexisting.sessionId,preexisting.releaseId,preexisting.templateVersion,wrong])
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,conflictScope)))
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases')).rows[0].n,1)
 assert.deepEqual((await db.query('select payload from app_private.protocol_templates where session_id=$1',[preexisting.sessionId])).rows[0].payload,wrong)
 const version2={...source,edition:2,title:loc('Edition two')},version2Review=randomUUID(),version2Release=randomUUID()
 await db.query('update app_private.my_coach_scenario_sources set revision=3,source=$3 where owner_id=$1 and id=$2',[actor.id,sourceId,version2])
 const version2Scope={sourceId,revision:3,reviewId:version2Review,releaseId:version2Release}
 await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,version2Scope))
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,version2Scope)))
 const next=await run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...version2Scope,expectedActiveReleaseId:releaseId,expectedActiveRevision:1}))
 assert.equal(next.activeRevision,2)
 await assert.rejects(run(actor,t=>readRegisteredStudioScenarioRuntimeInTransaction(t,actor,previewScope),false))
 assert.equal(next.sessionId,'module_synthetic_studio_fresh_v2')
 assert.equal((await db.query('select active_release_id from app_private.studio_scenario_heads where slug=$1',[source.slug])).rows[0].active_release_id,version2Release)
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases where slug=$1',[source.slug])).rows[0].n,2)
 assert.equal((await db.query('select count(*)::int n from app_private.protocol_templates where session_id=$1',[saved.sessionId])).rows[0].n,1)
 assert.deepEqual(await run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...version2Scope,expectedActiveReleaseId:releaseId,expectedActiveRevision:1})),next)
 const admin=await run(actor,t=>readStudioScenarioAdminHistoryInTransaction(t,actor,{sourceId,revision:3}))
 assert.equal(admin.activeRevision,2);assert.equal(admin.releases.length,2);assert.equal(admin.active.admitted,false);assert.ok(admin.releases.every(x=>!Object.hasOwn(x,'source')))
 const current=await run(actor,t=>readActiveStudioScenarioInTransaction(t,actor,source.slug))
 assert.equal(current.sessionId,next.sessionId);assert.equal(current.activeRevision,2);assert.equal(current.admitted,false)
 assert.equal(await run(other,t=>readActiveStudioScenarioInTransaction(t,other,source.slug)),null)
 const rollback={slug:source.slug,action:'rollback',operationId:randomUUID(),expectedActiveReleaseId:version2Release,expectedActiveRevision:2,targetReleaseId:releaseId}
 await assert.rejects(run(other,t=>changeStudioScenarioPointerInTransaction(t,other,rollback)))
 const rolled=await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,rollback))
 assert.equal(rolled.activeRevision,3);assert.equal(rolled.activeReleaseId,releaseId)
 assert.deepEqual(await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,rollback)),rolled)
 const back=await run(actor,t=>readActiveStudioScenarioInTransaction(t,actor,source.slug))
 assert.equal(back.sessionId,saved.sessionId);assert.equal(back.activeRevision,3)
 assert.equal((await run(actor,t=>listActiveStudioScenarioCatalogInTransaction(t,actor),false))[0].sessionId,saved.sessionId)
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...version2Scope,expectedActiveReleaseId:releaseId,expectedActiveRevision:1})))
 const remove={slug:source.slug,action:'unpublish',operationId:randomUUID(),expectedActiveReleaseId:releaseId,expectedActiveRevision:3,targetReleaseId:null}
 const removed=await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,remove))
 assert.equal(removed.activeRevision,4);assert.equal(removed.activeReleaseId,null)
 assert.equal(await run(actor,t=>readActiveStudioScenarioInTransaction(t,actor,source.slug)),null)
 assert.deepEqual(await run(actor,t=>listActiveStudioScenarioCatalogInTransaction(t,actor),false),[])
 assert.deepEqual(await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,remove)),removed)
 await assert.rejects(run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,rollback)))
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases where slug=$1',[source.slug])).rows[0].n,2)
 // A skipped edition cannot be registered after rolling back or unpublishing the latest edition.
 const fourth={...source,edition:4,title:loc('Edition four')},fourthScope={sourceId,revision:4,reviewId:randomUUID(),releaseId:randomUUID()}
 await db.query('update app_private.my_coach_scenario_sources set revision=4,source=$3 where owner_id=$1 and id=$2',[actor.id,sourceId,fourth])
 await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,fourthScope))
 const publishedFourth=await run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...fourthScope,expectedActiveReleaseId:null,expectedActiveRevision:4}))
 assert.equal(publishedFourth.activeRevision,5)
 const rolledFourth=await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,{...rollback,operationId:randomUUID(),expectedActiveReleaseId:fourthScope.releaseId,expectedActiveRevision:5}))
 assert.equal(rolledFourth.activeRevision,6)
 const third={...source,edition:3,title:loc('Edition three')},thirdScope={sourceId,revision:5,reviewId:randomUUID(),releaseId:randomUUID()}
 await db.query('update app_private.my_coach_scenario_sources set revision=5,source=$3 where owner_id=$1 and id=$2',[actor.id,sourceId,third])
 await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,thirdScope))
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...thirdScope,expectedActiveReleaseId:releaseId,expectedActiveRevision:6})),e=>e.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
 const removedFourth=await run(actor,t=>changeStudioScenarioPointerInTransaction(t,actor,{...remove,operationId:randomUUID(),expectedActiveReleaseId:releaseId,expectedActiveRevision:6}))
 assert.equal(removedFourth.activeRevision,7)
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,{...thirdScope,expectedActiveReleaseId:null,expectedActiveRevision:7})),e=>e.code==='STUDIO_SCENARIO_RELEASE_CONFLICT')
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases where slug=$1',[source.slug])).rows[0].n,3)
 assert.equal((await db.query('select count(*)::int n from app_private.protocol_templates where session_id=$1',['module_synthetic_studio_fresh_v3'])).rows[0].n,0)
 // Changing the slug after unpublishing must not register another head or
 // protocol for the same authored scenario.
 const renamed={...source,slug:'synthetic_studio_renamed',edition:5},renamedScope={sourceId,revision:6,reviewId:randomUUID(),releaseId:randomUUID()}
 await db.query('update app_private.my_coach_scenario_sources set revision=6,source=$3 where owner_id=$1 and id=$2',[actor.id,sourceId,renamed])
 await run(actor,t=>reviewStudioScenarioInTransaction(t,actor,renamedScope))
 await assert.rejects(run(actor,t=>publishStudioScenarioInTransaction(t,actor,renamedScope)),e=>e.code==='STUDIO_SCENARIO_SLUG_LOCKED')
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_heads where owner_id=$1 and source_id=$2',[actor.id,sourceId])).rows[0].n,1)
 assert.equal((await db.query('select count(*)::int n from app_private.protocol_templates where session_id=$1',['module_synthetic_studio_renamed_v5'])).rows[0].n,0)
 // Account cascade removes owner authoring and active pointers, but preserves nonpersonal registered definitions.
 await db.query('delete from app.accounts where id=$1',[actor.id])
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_heads')).rows[0].n,0)
 assert.equal((await db.query('select count(*)::int n from app_private.studio_scenario_releases')).rows[0].n,0)
 assert.equal((await db.query('select count(*)::int n from app_private.protocol_templates where session_id=$1',[saved.sessionId])).rows[0].n,1)
 console.log('isolated SQL passed: reviewed version advance, active read, rollback/unpublish, idempotency, immutable history, owner RLS, account cascade, no public voice admission')
}finally{await client.query('rollback').catch(()=>{});await client.end()}
})
