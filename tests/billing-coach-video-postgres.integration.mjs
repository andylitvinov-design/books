import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import pg from 'pg'

// Explicit loopback-only test. A single outer transaction ROLLBACK guarantees
// that existing billing suites still receive an EMPTY PostgreSQL 17 fixture.
const requiredEnv={
  CI:'true',HH_APP_TEST_RUNTIME:'isolated',HH_BILLING_TEST_APPLY_PROPOSALS:'synthetic-only',
}
function connection(){
  for(const [key,value] of Object.entries(requiredEnv))
    if(process.env[key]!==value)throw Error('VIDEO_CREDIT_TEST_NOT_ISOLATED')
  if(process.env.VERCEL||process.env.NODE_ENV==='production')
    throw Error('VIDEO_CREDIT_TEST_NOT_ISOLATED')
  const u=new URL(process.env.HH_TEST_ADMIN_DATABASE_URL||'http://invalid')
  if(u.protocol!=='postgres:'||u.hostname!=='127.0.0.1'||(u.port&&u.port!=='5432')||
     u.pathname!=='/hh_app_test'||u.username!=='postgres'||
     u.password!=='synthetic-ci-admin'||u.search||u.hash)
    throw Error('VIDEO_CREDIT_TEST_WRONG_DB')
  return {host:'127.0.0.1',port:5432,user:'postgres',password:'synthetic-ci-admin',
    database:'hh_app_test',ssl:false,connectionTimeoutMillis:1500,statement_timeout:8000}
}
const config=connection()
const {Client}=pg
const claims=id=>({sub:id,session_id:id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})
const codeIs=code=>error=>error?.code===code

test('coach video paid ledger on PG17: verified grant, owner isolation, worker-only holds, immutable settlement and delayed erasure',
  {timeout:90000},async()=>{
  const db=new Client(config)
  await db.connect()
  let begun=false
  try{
    const identity=(await db.query('select current_database() as db,current_user as role,current_setting(\'server_version_num\')::int as ver')).rows[0]
    assert.equal(identity.db,'hh_app_test');assert.equal(identity.role,'postgres')
    assert.ok(identity.ver>=170000&&identity.ver<180000)
    assert.equal((await db.query("select to_regclass('app.accounts') as t")).rows[0].t,null,
      'Reject a shared/nonempty fixture')
    await db.query('BEGIN');begun=true
    await db.query(`create role anon nologin;create role authenticated nologin;
      create role service_role nologin;create schema auth;
      create table auth.users(id uuid primary key,email text);
      create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(auth.jwt()->>'sub','')::uuid $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.jwt(),auth.uid() to authenticated;`)
    const foundation=await readFile(new URL('../supabase/migrations/20261002164037_hh_app_r1_foundation.sql',import.meta.url),'utf8')
    assert.equal((foundation.match(/\bbegin;/gi)||[]).length,1)
    assert.equal((foundation.match(/\bcommit;/gi)||[]).length,1)
    // Remove ONLY the original transaction envelope; test controls rollback.
    const schema=foundation.replace(/\bbegin;\s*/i,'').replace(/\bcommit;\s*$/i,'')
    await db.query(schema)
    const credits=await readFile(new URL('../supabase/migrations/20261106064000_hh_video_credits_initial_monthly.sql',import.meta.url),'utf8')
    await db.query(credits)
    const v2=await readFile(new URL('../supabase/migrations/20261121231000_hh_video_xp_wallet_v2_1900_pricing.sql',import.meta.url),'utf8')
    await db.query(v2.replace(/^\s*begin;\s*$/im,'').replace(/^\s*commit;\s*$/im,''))
    const proposal=await readFile(new URL('../docs/coaching/COACH_VIDEO_COMMERCE.proposal.sql',import.meta.url),'utf8')
    await db.query(proposal.replace(/^\s*begin;\s*$/im,'').replace(/^\s*commit;\s*$/im,''))
    const owner=randomUUID(),stranger=randomUUID()
    for(const id of [owner,stranger]){
      await db.query('insert into auth.users(id,email) values($1,$2)',[id,id+'@example.invalid'])
      await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[id])
      await db.query("insert into app.accounts(id,status,onboarding_state) values($1,'active','active')",[id])
    }
    // RLS checks execute as the ACTUAL application role, not as postgres.
    async function as(role,id,fn){
      assert.ok(['hh_app_backend','anon','authenticated'].includes(role))
      await db.query('SAVEPOINT credit_role')
      try{
        await db.query('SET LOCAL ROLE '+role)
        await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(claims(id))])
        await db.query("select set_config('hh.coach_video_worker','',true)")
        const value=await fn()
        await db.query('SET LOCAL ROLE postgres')
        await db.query('RELEASE SAVEPOINT credit_role')
        return value
      }catch(error){
        await db.query('ROLLBACK TO SAVEPOINT credit_role')
        await db.query('RELEASE SAVEPOINT credit_role')
        throw error
      }
    }
    const pack=randomUUID(),operation=randomUUID(),video=randomUUID()
    const worker=(id,fn)=>as('hh_app_backend',id,async()=>{
      await db.query("select set_config('hh.coach_video_worker','verified',true)")
      return fn()
    })
    await assert.rejects(as('authenticated',owner,()=>db.query('select * from app_private.coach_video_orders')),codeIs('42501'))
    await assert.rejects(as('anon',owner,()=>db.query('select * from app_private.coach_video_credit_purchases')),codeIs('42501'))
    const grant=()=>db.query("insert into app_private.video_credit_grants(account_id,grant_key,kind,credits,coach_purchase_id) values($1,$2,'paid',300,$3)",[owner,'coach-pack:'+pack,pack])
    await assert.rejects(as('hh_app_backend',owner,grant),codeIs('42501'))
    await worker(owner,()=>db.query("insert into app_private.coach_video_credit_purchases(id,account_id,operation_id,pack,credits,cad_minor,locale,environment) values($1,$2,$3,'mini',300,699,'ru','sandbox')",[pack,owner,randomUUID()]))
    await assert.rejects(worker(owner,grant),codeIs('42501'))
    await worker(owner,()=>db.query("update app_private.coach_video_credit_purchases set status='checkout_ready',square_order_id='test-order',square_link_id='test-link',checkout_url='https://sandbox.square.link/u/test1' where id=$1",[pack]))
    await worker(owner,()=>db.query("update app_private.coach_video_credit_purchases set status='paid',square_payment_id='test-payment' where id=$1",[pack]))
    await worker(owner,grant)
    await assert.rejects(worker(owner,grant),codeIs('23505'))
    const hold=()=>db.query("insert into app_private.video_credit_charges(account_id,operation_id,credits,starter_used,monthly_used,paid_used,sku,price_version) values($1,$2,30,0,0,30,'coach_support','coach-video-v1')",[owner,operation])
    await assert.rejects(as('hh_app_backend',owner,hold),codeIs('42501'))
    await assert.rejects(worker(owner,()=>db.query("insert into app_private.video_credit_charges(account_id,operation_id,credits,starter_used,monthly_used,paid_used,sku,price_version) values($1,$2,30,0,0,30,null,'coach-video-v1')",[owner,randomUUID()])),codeIs('23514'))
    await worker(owner,hold)
    await worker(owner,()=>db.query("insert into app_private.coach_video_orders(id,account_id,operation_id,coach_id,format,topic,locale,credits,status) values($1,$2,$3,'mira','support','rest','ru',30,'submitting')",[video,owner,operation]))
    assert.equal((await as('hh_app_backend',stranger,()=>db.query('select count(*)::int n from app_private.coach_video_orders'))).rows[0].n,0)
    assert.equal((await as('hh_app_backend',stranger,()=>db.query('select count(*)::int n from app_private.coach_video_credit_purchases'))).rows[0].n,0)
    const unauthorized=await as('hh_app_backend',owner,()=>db.query("update app_private.video_credit_charges set status='released',updated_at=now() where operation_id=$1 returning status",[operation]))
    assert.equal(unauthorized.rowCount,0)
    const settled=await worker(owner,()=>db.query("update app_private.video_credit_charges set status='completed',artifact_bytes=2048,updated_at=now() where operation_id=$1 returning status",[operation]))
    assert.equal(settled.rows[0].status,'completed')
    assert.equal((await worker(owner,()=>db.query("update app_private.video_credit_charges set status='released',artifact_bytes=null where operation_id=$1 returning status",[operation]))).rowCount,0)
    await db.query('delete from app.accounts where id=$1',[owner])
    assert.equal((await db.query('select count(*)::int n from app_private.coach_video_orders where account_id=$1',[owner])).rows[0].n,0)
    assert.equal((await db.query('select count(*)::int n from app_private.coach_video_cleanup where order_id=$1 and not_before>now()',[video])).rows[0].n,1)
  } finally {
    if(begun)await db.query('ROLLBACK').catch(()=>{})
    await db.end()
  }
})
