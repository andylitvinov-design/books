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
const fixture=(activeIndex,change=false,draftSlug=slug,collision=false,noHead=false)=>{
 const db=new DatabaseSync(':memory:');db.exec("attach database ':memory:' as app_private; create table app_private.studio_scenario_releases(owner_id text, source_id text, slug text, release_id text, revision int, session_id text, template_version text); create table app_private.studio_scenario_heads(owner_id text,source_id text,slug text,active_release_id text,revision int)")
 const ins=db.prepare('insert into app_private.studio_scenario_releases values(?,?,?,?,?,?,?)');for(let i=1;i<=30;i++)ins.run(owner,sourceId,slug,'release-'+i,i,'module_fixture_v'+i,'version-'+i)
 ins.run(other,sourceId,slug,'other-owner-release',100,'other-owner-session','other');ins.run(owner,'other-source',slug,'other-source-release',100,'other-source-session','other');ins.run(owner,sourceId,'other_slug','other-slug-release',100,'other-slug-session','other')
 const head={source_id:sourceId,slug,active_release_id:activeIndex?'release-'+activeIndex:null,revision:31};let reads=0
 const insertHead=db.prepare('insert into app_private.studio_scenario_heads values(?,?,?,?,?)')
 if(noHead)db.prepare('delete from app_private.studio_scenario_releases where owner_id=? and source_id=?').run(owner,sourceId)
 else insertHead.run(owner,sourceId,slug,head.active_release_id,31)
 insertHead.run(other,sourceId,draftSlug,'other-owner-release',99)
 if(collision)insertHead.run(owner,'other-source',draftSlug,'other-source-release',99)
 const adapter={async query(sql,args){assert.match(sql,/^select /);if(sql.includes('studio_scenario_heads')&&++reads===2&&change)db.prepare('update app_private.studio_scenario_heads set revision=32 where owner_id=? and source_id=?').run(owner,sourceId)
  const stmt=db.prepare(sql);const bindings=Object.fromEntries([...args].map((v,i)=>['$'+(i+1),v]));return {rows:stmt.all(bindings)}}}
 const ctx={sourceRow:async(_db,actor,id,revision)=>{assert.equal(actor.id,owner);assert.equal(id,sourceId);assert.equal(revision,30);return {source:{slug:draftSlug}}},build:()=>({row:{slug:draftSlug}}),compileHistorical:()=>{},same:(a,b)=>JSON.stringify(a)===JSON.stringify(b),conflict:()=>Error('STUDIO_SCENARIO_RELEASE_CONFLICT'),AppError:class extends Error{constructor(code,status){super(code);this.code=code;this.status=status}},readActiveStudioScenarioInTransaction:async()=>({releaseId:head.active_release_id,activeRevision:head.revision,sessionId:'module_fixture_v'+activeIndex,templateVersion:'version-'+activeIndex})}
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

for(const activeIndex of [1,null])test('renamed registered draft fails closed, instead of pretending the original pointer vanished: '+activeIndex,async()=>{
 const f=fixture(activeIndex,false,'renamed_fixture')
 try{await assert.rejects(f.run(),{code:'STUDIO_SCENARIO_SLUG_LOCKED',status:409})}finally{f.db.close()}
})
test('renaming into a different same-owner registered slug also fails closed',async()=>{
 const f=fixture(1,false,'renamed_fixture',true)
 try{await assert.rejects(f.run(),/STUDIO_SCENARIO_RELEASE_CONFLICT/)}finally{f.db.close()}
})

test('a genuinely new owner source remains unregistered despite another owner using the same slug',async()=>{
 const f=fixture(null,false,slug,false,true)
 try{const result=await f.run();assert.equal(result.activeReleaseId,null);assert.equal(result.activeRevision,0);assert.equal(result.active,null);assert.equal(result.releases.length,0)}finally{f.db.close()}
})
