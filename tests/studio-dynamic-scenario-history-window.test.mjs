import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
// Exercise the exact bounded-history SELECT against a disposable SQL table;
// existing PostgreSQL integration tests cover registry publication and RLS.
const source=readFileSync(new URL('../lib/app/studio-dynamic-scenario-release-core.mjs',import.meta.url),'utf8')
const start=source.indexOf('export async function readStudioScenarioAdminHistoryInTransaction')
const end=source.indexOf('// Discover registered scenarios',start)
assert.ok(start>=0&&end>start)
const block=source.slice(start,end).replace('export async function','async function')
const owner='fixture-owner',sourceId='fixture-source',slug='fixture_slug',other='other-owner'
const fixture=(activeIndex,change=false)=>{
 const db=new DatabaseSync(':memory:');db.exec("attach database ':memory:' as app_private; create table app_private.studio_scenario_releases(owner_id text, source_id text, slug text, release_id text, revision int, session_id text, template_version text)")
 const ins=db.prepare('insert into app_private.studio_scenario_releases values(?,?,?,?,?,?,?)');for(let i=1;i<=30;i++)ins.run(owner,sourceId,slug,'release-'+i,i,'module_fixture_v'+i,'version-'+i)
 ins.run(other,sourceId,slug,'other-owner-release',100,'other-owner-session','other');ins.run(owner,'other-source',slug,'other-source-release',100,'other-source-session','other');ins.run(owner,sourceId,'other_slug','other-slug-release',100,'other-slug-session','other')
 const head={source_id:sourceId,active_release_id:activeIndex?'release-'+activeIndex:null,revision:31};let reads=0
 const adapter={async query(sql,args){assert.match(sql,/^select /);if(sql.includes('studio_scenario_heads')){assert.deepEqual([...args],[slug,owner]);reads++;return {rows:[change&&reads===2?{...head,revision:32}:head]}}const stmt=db.prepare(sql);const bindings=Object.fromEntries([...args].map((v,i)=>['$'+(i+1),v]));return {rows:stmt.all(bindings)}}}
 const ctx={sourceRow:async(_db,actor,id,revision)=>{assert.equal(actor.id,owner);assert.equal(id,sourceId);assert.equal(revision,30);return {source:{slug}}},build:()=>({row:{slug}}),compileHistorical:()=>{},same:(a,b)=>JSON.stringify(a)===JSON.stringify(b),conflict:()=>Error('STUDIO_SCENARIO_RELEASE_CONFLICT'),readActiveStudioScenarioInTransaction:async()=>({releaseId:head.active_release_id,activeRevision:head.revision,sessionId:'module_fixture_v'+activeIndex,templateVersion:'version-'+activeIndex})}
 const fn=runInNewContext(block+'\nreadStudioScenarioAdminHistoryInTransaction',ctx)
 return {db,run:()=>fn(adapter,{id:owner},{sourceId,revision:30})}
}
for(const activeIndex of [1,30,null]) test('bounded history retains active pointer and excludes unrelated rows: '+activeIndex,async()=>{
 const f=fixture(activeIndex);try{
  const result=await f.run();assert.equal(result.releases.length,25);assert.ok(result.releases.every(r=>r.releaseId.startsWith('release-')))
  if(activeIndex) {assert.equal(result.activeReleaseId,'release-'+activeIndex);assert.equal(result.releases.filter(r=>r.releaseId===result.activeReleaseId).length,1);assert.equal(result.active.admitted,false)}
  else assert.equal(result.active,null)
  const expected=activeIndex===1?[1,...Array.from({length:24},(_,i)=>30-i)]:Array.from({length:25},(_,i)=>30-i);assert.deepEqual(Array.from(result.releases,r=>r.revision),expected)
  const rest=result.releases.filter(r=>r.releaseId!==result.activeReleaseId).map(r=>r.revision);assert.deepEqual([...rest],[...rest].sort((a,b)=>b-a))
 }finally{f.db.close()}
})
test('a concurrent pointer change still fails closed',async()=>{const f=fixture(1,true);try{await assert.rejects(f.run(),/STUDIO_SCENARIO_RELEASE_CONFLICT/)}finally{f.db.close()}})
