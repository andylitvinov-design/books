import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {EventEmitter} from 'node:events'
import {readFile} from 'node:fs/promises'
import pg from 'pg'
import {closeDatabase,transaction} from '../lib/app/database.js'
import {expressClaimStatus,reserveExpressClaim,confirmExpressClaim} from '../lib/app/coach-express-claims.js'

import {takeExpressConnection,activateExpressConnection,releaseExpressConnection} from '../lib/app/coach-express-relay-session.js'
import {requireDirectCoachRecovery,prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {openMyCoachExpressRelay} from '../lib/app/coach-express-relay.js'

const raw=process.env.HH_COACH_EXPRESS_TEST_DATABASE_URL
const url=raw?new URL(raw):null
const isolated=url?.hostname==='127.0.0.1'&&url.pathname==='/hh_coach_express_claims_test'&&
  url.protocol==='postgres:'&&!url.search&&!url.hash&&!process.env.VERCEL
const migration=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8')

test('PostgreSQL serializes express starts and fences expired attempts without consuming failed sessions',{skip:!isolated},async()=>{
  const db=new pg.Client({connectionString:raw})
  const config={test:true,databaseUrl:raw,encryptionKey:randomBytes(32)}
  const owner={id:randomUUID(),claims:{session_id:randomUUID()}}
  owner.claims.sub=owner.id
  await db.connect()
  try{
    const identity=(await db.query("select current_database() as db,to_regnamespace('app_private') as existing")).rows[0]
    assert.equal(identity.db,'hh_coach_express_claims_test')
    assert.equal(identity.existing,null,'use a fresh isolated database')
    await db.query(`
      do $$ begin
        if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
        if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
        if not exists(select 1 from pg_roles where rolname='hh_app_inbox') then create role hh_app_inbox nologin nobypassrls; end if;
        if not exists(select 1 from pg_roles where rolname='hh_app_backend') then create role hh_app_backend nologin nobypassrls; end if;
      end $$;
      create schema auth;
      create schema app_private;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select (current_setting('request.jwt.claims',true)::jsonb->>'sub')::uuid $$;
      create function app_private.account_active() returns boolean language sql stable as
        $$ select exists(select 1 from auth.users where id=auth.uid()) $$;
      create function app_private.session_active() returns boolean language sql stable as
        $$ select app_private.account_active() $$;
      grant usage on schema auth,app_private to hh_app_backend;
      grant select on auth.users to hh_app_backend;
      -- Quota is an independent subsystem; this fixture exercises the real claim, relay and identity paths.
      create function app_private.consume_rate(text,integer,integer) returns boolean language sql as $$ select true $$;
      grant usage on schema app_private to hh_app_inbox;
    `)
    await db.query('insert into auth.users(id) values($1)',[owner.id])
    await db.query(await migration('20261128144037_hh_coach_express_lifetime_claims.sql'))
    await db.query("insert into app_private.coach_express_claims(account_id,persona_id) values($1,'max')",[owner.id])
    await db.query(await migration('20261201002417_hh_coach_express_reservations.sql'))
    assert.equal(await expressClaimStatus(config,owner,'max'),'used')
    assert.equal(await reserveExpressClaim(config,owner,'max'),null)

    // Each promise uses the actual connection pool. Count only the owner that would call the provider.
    let permissionToMint=0
    const starts=await Promise.all(Array.from({length:8},async()=>{
      const reservation=await reserveExpressClaim(config,owner,'mira')
      if(reservation)permissionToMint++
      return reservation
    }))
    assert.equal(permissionToMint,1)
    const failed=starts.find(Boolean)
    assert.equal(await expressClaimStatus(config,owner,'mira'),'busy')
    assert.equal(await reserveExpressClaim(config,owner,'mira'),null)

    // Simulate a lost response after issuance. Only advance the isolated database clock field.
    await db.query("update app_private.coach_express_claims set reserved_until=now()-interval '1 second' where reservation_id=$1",[failed])
    assert.equal(await expressClaimStatus(config,owner,'mira'),'available')
    const retried=await reserveExpressClaim(config,owner,'mira')
    assert.ok(retried)
    assert.notEqual(retried,failed)
    assert.equal(await confirmExpressClaim(config,owner,'mira',failed),false)
    assert.equal(await confirmExpressClaim(config,owner,'mira',retried),true)
    assert.equal(await expressClaimStatus(config,owner,'mira'),'used')
    assert.equal(await reserveExpressClaim(config,owner,'mira'),null)
    await db.query(await migration('20261201003415_hh_coach_express_relay.sql'))
    const entry={sessionId:randomUUID(),personaId:'alex',locale:'ru'}
    const first=await takeExpressConnection(config,owner,entry)
    const {rows:[clock]}=await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now')
    assert.ok(first.activated===false&&first.deadlineAt-Number(clock.now)>11000&&first.deadlineAt-Number(clock.now)<=12000)
    await assert.rejects(takeExpressConnection(config,owner,entry),/EXPRESS_RELAY_UNAVAILABLE/)
    const activeDeadline=await activateExpressConnection(config,owner,first)
    assert.ok(activeDeadline-first.deadlineAt>=108000)
    assert.equal(await expressClaimStatus(config,owner,'alex'),'used')
    await releaseExpressConnection(config,owner,first)
    const resumed=await takeExpressConnection(config,owner,entry)
    assert.equal(resumed.activated,true)
    assert.equal(resumed.deadlineAt,activeDeadline)
    assert.notEqual(resumed.connectionId,first.connectionId)
    await releaseExpressConnection(config,owner,first)
    await assert.rejects(takeExpressConnection(config,owner,entry),/EXPRESS_RELAY_UNAVAILABLE/)
    assert.equal(await activateExpressConnection(config,owner,resumed),activeDeadline)
    await releaseExpressConnection(config,owner,resumed)
    await db.query("update app_private.coach_express_relay_sessions set deadline_at=now()-interval '1 second' where session_id=$1",[entry.sessionId])
    await assert.rejects(takeExpressConnection(config,owner,entry),/EXPRESS_RELAY_UNAVAILABLE/)
    await assert.rejects(takeExpressConnection(config,owner,{...entry,sessionId:randomUUID()}),/EXPRESS_RELAY_UNAVAILABLE/)

    const scope={sessionId:randomUUID(),personaId:'sofia',mode:'start'}
    const auth={key:config.encryptionKey,actor:owner}
    const challenge=prepareDirectCoachRecovery(scope,auth).challenge
    const proof=confirmDirectCoachRecovery(scope,challenge,{...auth,confirmed:true})
    assert.equal(requireDirectCoachRecovery(scope,proof,auth),true)
    const foreign={id:randomUUID(),claims:{sub:randomUUID(),session_id:randomUUID()}}
    const frame=JSON.stringify({type:'hh_express_enter',sessionId:scope.sessionId,personaId:scope.personaId,locale:'en',recoveryProof:proof,consent:true})
    let providers=0
    await assert.rejects(openMyCoachExpressRelay(config,foreign,{frame,canOpen:()=>true,segmentDeadlineMs:Date.now()+150000,openApprovedExpressProvider:()=>{providers++}}),/COACH_RECOVERY_REQUIRED/)
    assert.equal(providers,0)
    class TestSocket extends EventEmitter{
      readyState=1
      bufferedAmount=0
      sent=[]
      send(raw){this.sent.push(JSON.parse(raw))}
      close(){this.readyState=3;this.emit('close')}
      terminate(){this.close()}
    }
    const ui=new TestSocket(),upstream=new TestSocket()
    const controller=await openMyCoachExpressRelay(config,owner,{client:ui,frame,canOpen:()=>true,segmentDeadlineMs:Date.now()+150000,
      openApprovedExpressProvider:()=>({model:'synthetic-pcm',socket:upstream})})
    upstream.emit('message',JSON.stringify({setupComplete:{}}))
    await controller.settled()
    assert.equal(ui.sent[0]?.type,'hh_express_active')
    assert.equal(ui.sent[0]?.sessionId,scope.sessionId)
    assert.equal(await expressClaimStatus(config,owner,scope.personaId),'used')
    controller.close()
    assert.equal(upstream.readyState,3)
    assert.equal(await expressClaimStatus(config,owner,'iris').catch(error=>error.message),'EXPRESS_PERSONA_INVALID')

    // Verify the actual owner policies as the non-bypass application role,
    // independently of the recovery-proof rejection above.
    const other={id:randomUUID(),claims:{session_id:randomUUID()}}
    other.claims.sub=other.id
    await db.query('insert into auth.users(id) values($1)',[other.id])
    assert.equal(await expressClaimStatus(config,other,'mira'),'available')
    const otherClaim=await reserveExpressClaim(config,other,'mira')
    assert.ok(otherClaim)
    for(const table of ['coach_express_claims','coach_express_relay_sessions']){
      const hidden=await transaction(config,other,conn=>conn.query('select * from app_private.'+table+' where account_id=$1',[owner.id]))
      assert.equal(hidden.rowCount,0,'cross-account rows remain hidden: '+table)
    }
    const foreignUpdate=await transaction(config,other,conn=>conn.query('update app_private.coach_express_relay_sessions set connection_id=null where account_id=$1',[owner.id]))
    assert.equal(foreignUpdate.rowCount,0)
    await assert.rejects(transaction(config,owner,conn=>conn.query('delete from app_private.coach_express_claims where account_id=$1',[owner.id])),error=>error.code==='42501')
    await assert.rejects(transaction(config,other,conn=>conn.query('update app_private.coach_express_claims set account_id=$1 where account_id=$2',[owner.id,other.id])),error=>error.code==='42501')
    await assert.rejects(transaction(config,other,conn=>conn.query("insert into app_private.coach_express_claims(account_id,persona_id) values($1,'iris')",[other.id])),error=>error.code==='23514')
    const meta=(await db.query("select relrowsecurity,relforcerowsecurity from pg_class where oid in ('app_private.coach_express_claims'::regclass,'app_private.coach_express_relay_sessions'::regclass)")).rows
    assert.equal(meta.length,2);assert.ok(meta.every(row=>row.relrowsecurity&&row.relforcerowsecurity))
    const role=(await transaction(config,owner,conn=>conn.query('select current_user as role,rolsuper,rolbypassrls from pg_roles where rolname=current_user'))).rows[0]
    assert.deepEqual(role,{role:'hh_app_backend',rolsuper:false,rolbypassrls:false})
    await db.query('delete from auth.users where id=$1',[owner.id])
    for(const table of ['coach_express_claims','coach_express_relay_sessions']){
      assert.equal((await db.query('select 1 from app_private.'+table+' where account_id=$1',[owner.id])).rowCount,0,'account deletion cascades: '+table)
    }
    assert.equal(await expressClaimStatus(config,other,'mira'),'busy','deleting another account preserves this owner')
  }finally{
    await closeDatabase()
    await db.end()
  }
})
