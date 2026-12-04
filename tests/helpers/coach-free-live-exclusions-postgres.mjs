import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {takeExpressConnection,activateExpressConnection,releaseExpressConnection} from '../../lib/app/coach-express-relay-session.js'
import {expressClaimStatus} from '../../lib/app/coach-express-claims.js'
import {readTrustedFreeCoachingAllowance,runTrustedFreeCoachingRequest} from '../../lib/app/coaching-free-day-quota.js'
import {readPersonalCoaching,savePersonalCoaching} from '../../lib/app/personal-coaching.js'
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
 // These cases intentionally assert full-duration reservations. Choose a safe
 // synthetic account zone from the database clock, not the runner's timezone.
 // Explicit midnight/DST behavior is covered by the isolated allowance SQL.
 const timezone=(await db.query("select case when extract(hour from clock_timestamp() at time zone 'UTC') between 4 and 19 then 'UTC' else 'Pacific/Honolulu' end as zone")).rows[0].zone
 const make=async()=>{
  const id=randomUUID(),actor={id,claims:{sub:id,session_id:randomUUID()}}
  await db.query('insert into auth.users(id) values($1)',[id])
  await db.query("insert into app.accounts(id,status,onboarding_state,timezone) values($1,'active','active',$2)",[id,timezone])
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
   values($1,(clock_timestamp() at time zone $3)::date,$2)`,[owner.id,randomUUID(),timezone])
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
   select $1,$2,$3,(at at time zone $4)::date,at-interval '1 hour',at-interval '15 minutes',2700,2700 from (select clock_timestamp() at) t`,
   [owner.id,randomUUID(),randomUUID(),timezone])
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

  const role=(await transaction(config,other,tx=>tx.query('select current_user as role,rolsuper,rolbypassrls,rolcanlogin from pg_roles where rolname=current_user'))).rows[0]
  assert.deepEqual(role,{role:'hh_app_backend',rolsuper:false,rolbypassrls:false,rolcanlogin:false})
  for(const table of ['coach_express_claims','coach_express_relay_sessions','coaching_free_allowance_leases','personal_coaching_sessions']){
   assert.equal((await transaction(config,other,tx=>tx.query('select 1 from app_private.'+table+' where account_id=$1',[owner.id]))).rowCount,0,table+' owner isolation')
   const meta=(await db.query('select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass',['app_private.'+table])).rows[0]
   assert.equal(meta.relrowsecurity,true,table+' RLS enabled')
   assert.equal(meta.relforcerowsecurity,true,table+' forced RLS')
  }
  // The additive FORCE migration retains the original owner policies and
  // grants. The actual service remains a non-owner, non-bypass backend;
  // privileged DBA bypass is not an application authorization mechanism.
  const personalMeta=(await db.query(`select c.relowner::regrole::text as owner,
   pg_has_role('hh_app_backend',c.relowner,'MEMBER') as backend_is_owner_member,
   exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) acl
    where acl.grantee=0) as public_grants,
   has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') as anon_grants,
   has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE') as authenticated_grants
   from pg_class c where c.oid='app_private.personal_coaching_sessions'::regclass`)).rows[0]
  assert.notEqual(personalMeta.owner,role.role,'backend is not the Personal Coaching table owner')
  assert.equal(personalMeta.backend_is_owner_member,false,'backend cannot inherit the table-owner bypass')
  assert.equal(personalMeta.public_grants,false)
  assert.equal(personalMeta.anon_grants,false)
  assert.equal(personalMeta.authenticated_grants,false)
  const personalRows=async actor=>(await db.query('select * from app_private.personal_coaching_sessions where account_id=$1',[actor.id])).rows
  const personalBefore=await personalRows(owner)
  assert.equal(personalBefore.length,1)
  const deniedUpdate=await transaction(config,other,tx=>tx.query(
   'update app_private.personal_coaching_sessions set revision=revision+1 where account_id=$1',[owner.id]))
  assert.equal(deniedUpdate.rowCount,0,'another owner cannot update the encrypted personal protocol')
  const deniedDelete=await transaction(config,other,tx=>tx.query(
   'delete from app_private.personal_coaching_sessions where account_id=$1',[owner.id]))
  assert.equal(deniedDelete.rowCount,0,'another owner cannot delete the encrypted personal protocol')
  const unowned=await make()
  assert.deepEqual(await personalRows(unowned),[])
  await assert.rejects(()=>transaction(config,other,tx=>tx.query(
   'insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1)',
   [unowned.id,encrypted])),{code:'42501'})
  assert.deepEqual(await personalRows(unowned),[],'owner INSERT policy rejects a valid encrypted row bound to somebody else')
  assert.deepEqual(await personalRows(owner),personalBefore,'denied reads and writes preserve ciphertext, revision and timestamps')

  // Prove encrypted owner CRUD through the existing service under FORCE, not
  // a fabricated ciphertext or a table-owner connection. Each operation uses
  // transaction(config,actor), the normal backend role and the owner's JWT.
  const ownContext={key:config.encryptionKey,actor:unowned}
  const ownInitial=await readPersonalCoaching(config,unowned)
  assert.deepEqual(ownInitial,{course:null,revision:0,updatedAt:null})
  const ownSelection=preparePersonalCoachRecovery({current:ownInitial.course?.current??null,revision:ownInitial.revision},ownContext)
  await assert.rejects(()=>savePersonalCoaching(config,unowned,{action:'start',revision:0},
   {requestRecovery:{}}),{code:'COACH_RECOVERY_REQUIRED'})
  assert.deepEqual(await personalRows(unowned),[],'failed S00 does not insert an owner row')
  const created=await savePersonalCoaching(config,unowned,{action:'start',revision:0},
   {requestRecovery:{challenge:ownSelection.challenge}})
  assert.equal(created.revision,1)
  assert.equal(created.course.current.status,'active')
  assert.equal(typeof created.recoveryProof,'string')
  const readCreated=await readPersonalCoaching(config,unowned)
  assert.deepEqual(readCreated.course,created.course)
  assert.equal(readCreated.revision,created.revision)
  const answerText='Synthetic owner-only encrypted note'
  const answered=await savePersonalCoaching(config,unowned,{
   action:'answer',revision:created.revision,questionId:'topic',answer:answerText,
  },{requestRecovery:{proof:created.recoveryProof}})
  assert.equal(answered.revision,created.revision+1)
  assert.equal(answered.course.current.id,created.course.current.id)
  assert.equal(answered.course.current.answers.topic,answerText)
  const readAnswered=await readPersonalCoaching(config,unowned)
  assert.deepEqual(readAnswered.course,answered.course)
  assert.equal(readAnswered.revision,answered.revision)
  const ownRows=await personalRows(unowned)
  assert.equal(ownRows.length,1)
  assert.equal(ownRows[0].revision,answered.revision)
  assert.equal(ownRows[0].payload_ciphertext.includes(answerText),false)
  assert.equal(ownRows[0].payload_ciphertext.includes(created.course.current.id),false)
  assert.equal((await readPersonalCoaching(config,other)).course,null)
  await assert.rejects(()=>savePersonalCoaching(config,unowned,{
   action:'delete',revision:answered.revision,confirmed:false,
  }),{code:'PERSONAL_COACH_CONFIRMATION_REQUIRED'})
  assert.deepEqual(await personalRows(unowned),ownRows,'unconfirmed delete preserves encrypted owner state')
  const deleted=await savePersonalCoaching(config,unowned,{
   action:'delete',revision:answered.revision,confirmed:true,
  })
  assert.deepEqual(deleted,{course:null,revision:0,updatedAt:null,deleted:true})
  assert.deepEqual(await personalRows(unowned),[])
  assert.deepEqual(await readPersonalCoaching(config,unowned),{course:null,revision:0,updatedAt:null})
  const cascadeSelection=preparePersonalCoachRecovery({current:null,revision:0},ownContext)
  await savePersonalCoaching(config,unowned,{action:'start',revision:0},
   {requestRecovery:{challenge:cascadeSelection.challenge}})
  assert.equal((await personalRows(unowned)).length,1)
  assert.equal((await db.query('delete from app.accounts where id=$1',[unowned.id])).rowCount,1)
  assert.deepEqual(await personalRows(unowned),[],'account deletion cascades through FORCE to its encrypted personal row')
  assert.deepEqual(await personalRows(owner),personalBefore,'owner CRUD leaves the other owner unchanged')
  assert.deepEqual(await ledger(unowned),[],'Personal Coaching CRUD never enters the Free audio ledger')
  assert.deepEqual(await ledger(owner),before,'owner isolation checks cannot debit the independent Free audio allowance')
 }finally{
  await closeDatabase()
  for(const owner of owners){await db.query('delete from auth.users where id=$1',[owner.id]);await db.query('delete from app.accounts where id=$1',[owner.id])}
  if(prior===undefined)delete process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED
  else process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED=prior
 }
}
