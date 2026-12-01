import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {takeExpressConnection,activateExpressConnection,releaseExpressConnection} from '../../lib/app/coach-express-relay-session.js'
import {expressClaimStatus} from '../../lib/app/coach-express-claims.js'
import {readTrustedFreeCoachingAllowance,runTrustedFreeCoachingRequest} from '../../lib/app/coaching-free-day-quota.js'
import {savePersonalCoaching} from '../../lib/app/personal-coaching.js'
import {myCoachGenerativeTurn,personalCoachingBrainTurn} from '../../lib/app/coaching-brain.js'
import {preparePersonalCoachRecovery,prepareDirectCoachRecovery,confirmDirectCoachRecovery,requireDirectCoachRecovery} from '../../lib/coaching/coach-session-recovery.mjs'

// Only called by the existing isolated loopback memory harness. This exercises
// real encrypted owner storage, S00 HMAC, Express lifetime fences and forced
// RLS. No provider is opened; the independent Free audio ledger is exhausted.
export async function verifyCoachFreeLiveExclusions(db,url){
 const parsed=new URL(url)
 assert.ok(['127.0.0.1','localhost'].includes(parsed.hostname)&&parsed.pathname==='/hh_client_memory_test')
 assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
 assert.equal(process.env.HH_CLIENT_MEMORY_TEST_APPLY_PROPOSALS,'synthetic-only')
 assert.ok(!process.env.VERCEL)
 const prior=process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED
 process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED='true'
 const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic'}
 const owners=[]
 const make=async()=>{
  const id=randomUUID(),actor={id,claims:{sub:id,session_id:randomUUID()}}
  await db.query('insert into auth.users(id) values($1)',[id])
  await db.query("insert into app.accounts(id,status,onboarding_state,timezone) values($1,'active','active','UTC')",[id])
  owners.push(actor);return actor
 }
 const now=async()=>Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now')).rows[0].now)
 const ledger=async actor=>(await db.query('select * from app_private.coaching_free_allowance_leases where account_id=$1 order by operation_id',[actor.id])).rows
 try{
  assert.ok((await db.query("select to_regprocedure('app_private.read_coaching_free_allowance()') as fn")).rows[0].fn)
  if(!(await db.query("select to_regclass('auth.users') as present")).rows[0].present)await db.query('create table auth.users(id uuid primary key)')
  assert.equal((await db.query("select to_regclass('app_private.coach_express_claims') as present")).rows[0].present,null)
  for(const name of ['20261128144037_hh_coach_express_lifetime_claims.sql','20261201002417_hh_coach_express_reservations.sql','20261201003415_hh_coach_express_relay.sql'])
   await db.query(await readFile(new URL('../../supabase/migrations/'+name,import.meta.url),'utf8'))
  const owner=await make(),other=await make()
  // Legacy rows contain no verified Free-provider identity. Even live private
  // windows remain independent of this provider-specific allowance.
  const legacyAt=await now()
  await db.query(`insert into app_private.coaching_free_session_days(account_id,calendar_day,protocol_id)
   values($1,(clock_timestamp() at time zone 'UTC')::date,$2)`,[owner.id,randomUUID()])
  await db.query(`insert into app_private.clarity_live_credential_windows
   (account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms)
   values($1,$2,$3,1,$4,$5,$6)`,[owner.id,randomUUID(),randomUUID(),randomUUID(),legacyAt,legacyAt+1200000])
  await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2)',[owner.id,legacyAt+1200000])
  const legacyRows=async()=>Promise.all(['coaching_free_session_days','clarity_live_credential_windows','coaching_direct_live_windows']
   .map(table=>db.query('select * from app_private.'+table+' where account_id=$1',[owner.id]).then(result=>result.rows)))
  const independentBefore=await legacyRows()
  const untouched=await readTrustedFreeCoachingAllowance(config,owner)
  assert.equal(untouched.remainingSeconds,2700)
  assert.equal(untouched.busy,false,'private/unknown provider windows cannot block Free audio')
  assert.deepEqual(await ledger(owner),[],'reading independent history cannot import Free usage')
  const freeOperation=randomUUID(),freeProtocol=randomUUID()
  const reserved=(await transaction(config,owner,tx=>tx.query('select * from app_private.reserve_coaching_free_allowance($1,$2,180)',[freeOperation,freeProtocol]))).rows[0]
  assert.equal(reserved.result,'reserved','synthetic verified-Free reservation is independent of private fences')
  assert.equal(reserved.remaining_seconds,2520)
  const settled=(await transaction(config,owner,tx=>tx.query('select app_private.settle_coaching_free_allowance($1,$2,0) as result',[freeOperation,freeProtocol]))).rows[0]
  assert.equal(settled.result,'settled')
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,2700)
  assert.deepEqual(await legacyRows(),independentBefore,'Free reserve/settle preserves private clock fences byte-for-byte')
  // Synthetic already verified Free usage belongs to this local calendar day.
  await db.query(`insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
   select $1,$2,$3,(at at time zone 'UTC')::date,at-interval '1 hour',at-interval '15 minutes',2700,2700 from (select clock_timestamp() at) t`,
   [owner.id,randomUUID(),randomUUID()])
  const before=await ledger(owner)
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,0)

  const entry={personaId:'mira',sessionId:randomUUID(),locale:'en'}
  const first=await takeExpressConnection(config,owner,entry,{sharedAllowance:true})
  assert.equal(first.activated,false)
  assert.equal(first.allowance,undefined)
  const start=await now(),deadline=await activateExpressConnection(config,owner,first),end=await now()
  assert.ok(deadline>=start+120000&&deadline<=end+120000,'independent Express120 starts after setup')
  assert.equal(await expressClaimStatus(config,owner,'mira'),'used')
  await releaseExpressConnection(config,other,first,{receipt:{elapsedMs:1,observedEndMs:await now()}})
  assert.equal((await db.query('select connection_id from app_private.coach_express_relay_sessions where account_id=$1 and persona_id=$2',[owner.id,entry.personaId])).rows[0].connection_id,first.connectionId)
  await releaseExpressConnection(config,owner,first,{receipt:{elapsedMs:1,observedEndMs:await now()}})
  const resumed=await takeExpressConnection(config,owner,entry,{sharedAllowance:true})
  assert.equal(resumed.deadlineAt,deadline)
  assert.notEqual(resumed.connectionId,first.connectionId)
  assert.equal(await activateExpressConnection(config,owner,resumed),deadline,'reconnect cannot reset120')
  await releaseExpressConnection(config,owner,first)
  assert.equal((await db.query('select connection_id from app_private.coach_express_relay_sessions where account_id=$1 and persona_id=$2',[owner.id,entry.personaId])).rows[0].connection_id,resumed.connectionId,'stale close cannot release the current transport')
  await releaseExpressConnection(config,owner,resumed)

  const context={key:config.encryptionKey,actor:owner}
  const scope={personaId:'mira',sessionId:randomUUID()}
  const preview=prepareDirectCoachRecovery(scope,context)
  const proof=confirmDirectCoachRecovery(scope,preview.challenge,{...context,confirmed:true})
  let recoveryChecks=0
  const textBody={personaId:'mira',locale:'en',consent:true,
   openingHistory:['yes','call me Maya','challenge','I am a little tired','sure'],
   message:'I feel overwhelmed by the deadlines on my project and want to decide what to do first.',
   turns:[{role:'assistant',content:'What would you like to work on today?'}]}
  const textOptions={env:{},fetcher:()=>assert.fail('this fixture must never open a provider'),
   requireRecovery:()=>{recoveryChecks++;return requireDirectCoachRecovery(scope,proof,context)}}
  const answer=await runTrustedFreeCoachingRequest(config,owner,scope.sessionId,
   signal=>myCoachGenerativeTurn(textBody,{...textOptions,signal}))
  assert.equal(recoveryChecks,1)
  assert.equal(answer.mode,'offline')
  assert.notEqual(answer.offlineReason,'daily_allowance_exhausted')
  await assert.rejects(()=>myCoachGenerativeTurn(textBody,{...textOptions,
   requireRecovery:()=>requireDirectCoachRecovery(scope,proof,{...context,actor:other})}),/COACH_RECOVERY_REQUIRED/)

  const selection=preparePersonalCoachRecovery({current:null,revision:0},context)
  const saved=await savePersonalCoaching(config,owner,{action:'start',revision:0},{requestRecovery:{challenge:selection.challenge}})
  assert.equal(saved.course.current.status,'active')
  assert.equal(typeof saved.recoveryProof,'string')
  const personalBody={sessionId:saved.course.current.id,locale:'en',consent:true,message:textBody.message,turns:[]}
  const personal=await personalCoachingBrainTurn(config,owner,personalBody,
   {env:{},recoveryProof:saved.recoveryProof,fetcher:()=>assert.fail('personal text fixture opened provider')})
  assert.equal(personal.mode,'offline')
  assert.notEqual(personal.offlineReason,'daily_allowance_exhausted')
  await assert.rejects(()=>personalCoachingBrainTurn(config,owner,personalBody,{env:{},recoveryProof:'stale'}),{code:'COACH_RECOVERY_REQUIRED'})
  await assert.rejects(()=>personalCoachingBrainTurn(config,other,personalBody,{env:{},recoveryProof:saved.recoveryProof}),{code:'PERSONAL_COACH_NOT_STARTED'})
  const encrypted=(await db.query('select payload_ciphertext from app_private.personal_coaching_sessions where account_id=$1',[owner.id])).rows[0].payload_ciphertext
  assert.ok(!encrypted.includes(saved.course.current.id),'owner protocol remains encrypted')
  assert.deepEqual(await ledger(owner),before,'text and a private Express session do not change exhausted Free audio usage')
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,0)
  assert.deepEqual(await ledger(other),[])

  const role=(await transaction(config,other,tx=>tx.query('select current_user as role,rolsuper,rolbypassrls from pg_roles where rolname=current_user'))).rows[0]
  assert.deepEqual(role,{role:'hh_app_backend',rolsuper:false,rolbypassrls:false})
  for(const table of ['coach_express_claims','coach_express_relay_sessions','coaching_free_allowance_leases','personal_coaching_sessions']){
   assert.equal((await transaction(config,other,tx=>tx.query('select 1 from app_private.'+table+' where account_id=$1',[owner.id]))).rowCount,0,table+' owner isolation')
   const meta=(await db.query('select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass',['app_private.'+table])).rows[0]
   assert.equal(meta.relrowsecurity&&meta.relforcerowsecurity,true,table+' forced RLS')
  }
 }finally{
  await closeDatabase()
  for(const owner of owners){await db.query('delete from auth.users where id=$1',[owner.id]);await db.query('delete from app.accounts where id=$1',[owner.id])}
  if(prior===undefined)delete process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED
  else process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED=prior
 }
}
