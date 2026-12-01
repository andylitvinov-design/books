import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { authoredProtocolTemplates, seedProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { readProtocolStudio, resolveProtocolTemplate, writeProtocolStudio } from '../lib/app/protocol-template-registry.js'

const connectionString=process.env.HH_PROTOCOL_REGISTRY_TEST_URL
const actor='00000000-0000-4000-8000-000000000001'
test('isolated registry migration, exact reads, immutable pins, seed, publication CAS, rollback and RLS',{skip:!connectionString},async()=>{
  const url=new URL(connectionString)
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/hh_protocol_registry_test')
  const pool=new pg.Pool({connectionString})
  const tx=async(editor,fn)=>{
    const c=await pool.connect()
    try{
      await c.query('begin')
      await c.query('set local role hh_app_backend')
      await c.query("select set_config('request.jwt.claim.sub',$1,true)",[actor])
      if(editor)await c.query("select set_config('hh.protocol_editor','1',true)")
      const value=await fn(c)
      await c.query('commit')
      return value
    }catch(error){await c.query('rollback');throw error}
    finally{c.release()}
  }
  const db=await pool.connect()
  try{
    // New dedicated database only. Existing roles may be shared with another isolated suite.
    for(const role of ['anon','authenticated','hh_app_backend']){
      const r=await db.query('select 1 from pg_roles where rolname=$1',[role])
      if(!r.rowCount)await db.query('create role '+role)
    }
    await db.query(`create schema auth; create schema app_private;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function app_private.session_active() returns boolean language sql stable as $$select auth.uid() is not null$$;
      grant usage on schema auth,app_private to hh_app_backend;`)
    await db.query(await readFile(new URL('../supabase/migrations/20261130183359_protocol_template_registry.sql',import.meta.url),'utf8'))
    const inventory=authoredProtocolTemplates()
    await seedProtocolTemplates(db)
    for(const {template} of inventory){
      const actual=await tx(false,c=>resolveProtocolTemplate(c,template))
      assert.deepEqual(actual,template)
    }
    const key={sessionId:'anti_stress_ground'}
    const initial=await tx(false,c=>resolveProtocolTemplate(c,key))
    assert.equal(initial.stages.length,6)
    assert.equal(initial.durationSeconds,900)
    const calm=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:'anti_stress_calm'}))
    assert.notDeepEqual(calm.fields.map(f=>f.id),initial.fields.map(f=>f.id))
    await assert.rejects(tx(false,c=>resolveProtocolTemplate(c,{...key,templateVersion:'absent'})),/MISSING/)
    const edit={collection:'stages',id:initial.stages[0].id,property:'label',locale:'ru',text:'Контакт с собой'}
    const save={...key,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,edits:[edit]}
    await assert.rejects(tx(false,c=>writeProtocolStudio(c,actor,save)))
    await tx(true,c=>writeProtocolStudio(c,actor,save))
    assert.equal((await tx(false,c=>c.query('select count(*)::int as n from app_private.protocol_template_drafts'))).rows[0].n,0)
    const publish={...key,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}
    const attempts=await Promise.allSettled([0,1].map(()=>tx(true,c=>writeProtocolStudio(c,actor,publish))))
    assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1)
    assert.match(attempts.find(x=>x.status==='rejected').reason.message,/CONFLICT/)
    const current=await tx(false,c=>resolveProtocolTemplate(c,key))
    assert.notEqual(current.templateVersion,initial.templateVersion)
    assert.equal(current.schemaVersion,initial.schemaVersion)
    assert.equal(current.stages[0].label.ru,edit.text)
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,initial)),initial)
    await seedProtocolTemplates(db)
    assert.equal((await tx(false,c=>resolveProtocolTemplate(c,key))).templateVersion,current.templateVersion)
    await tx(true,c=>writeProtocolStudio(c,actor,{...key,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:initial.templateVersion}))
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,key)),initial)
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,current)),current)
    assert.equal((await tx(true,c=>readProtocolStudio(c,key))).audit.length,2)
    await assert.rejects(db.query("update app_private.protocol_templates set version='tampered' where session_id='anti_stress_ground'"),/IMMUTABLE/)
  } finally {
    db.release()
    await pool.end()
  }
})
