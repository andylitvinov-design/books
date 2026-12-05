// Runs destructive setup ONLY on a deliberately created empty local test DB.
// It must never connect to a shared, remote, Vercel or production database.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const raw=process.env.HH_TEST_ADMIN_DATABASE_URL||''
let isolated=false
try {
  const url=new URL(raw)
  const local=url.port==='55439'
  const ci=url.port==='5432' && process.env.CI==='true' && process.env.GITHUB_ACTIONS==='true' &&
    process.env.NODE_ENV==='test' && raw==='postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/hh_coaching_rls_test'
  isolated=process.env.HH_APP_TEST_RUNTIME==='isolated' &&
    process.env.HH_COACHING_RLS_TEST==='synthetic-only' && !process.env.VERCEL &&
    ['postgres:','postgresql:'].includes(url.protocol) && url.hostname==='127.0.0.1' &&
    (local||ci) && url.pathname==='/hh_coaching_rls_test' && !url.search && !url.hash
} catch {}

const A='10000000-0000-4000-8000-000000000001'
const B='10000000-0000-4000-8000-000000000002'

if(!isolated){
  test('personal coaching RLS requires an explicitly isolated synthetic Postgres database',{skip:true},()=>{})
}else{
  test('Postgres enforces coaching owner isolation, writes and inactive-account denial',async()=>{
    const {default:pg}=await import('pg')
    const db=new pg.Client({connectionString:raw})
    await db.connect()
    try {
      const identity=(await db.query("select current_database() as db, inet_server_addr()::text as host, current_setting('port')::int as port, to_regnamespace('app') as app")).rows[0]
      assert.equal(identity.db,'hh_coaching_rls_test')
      const ci=process.env.CI==='true'&&process.env.GITHUB_ACTIONS==='true'&&identity.port===5432
      if(!ci)assert.equal(identity.host,'127.0.0.1/32')
      assert.ok(ci||identity.port===55439)
      assert.equal(identity.app,null,'refuse a nonempty application database')
      await db.query(`
        do $roles$ begin
          if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
          if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
          if not exists(select 1 from pg_roles where rolname='hh_app_backend') then create role hh_app_backend nologin nobypassrls; end if;
        end $roles$;
        create schema auth; create schema app; create schema app_private;
        create function auth.uid() returns uuid language sql stable as
          $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
        create table app.accounts(id uuid primary key,status text not null,onboarding_state text not null,display_name text,timezone text not null default 'UTC');
        create function app_private.account_active() returns boolean language sql stable as
          $$ select exists(select 1 from app.accounts where id=auth.uid() and status='active' and onboarding_state='active') $$;
        grant usage on schema auth,app,app_private to hh_app_backend;
        grant select on app.accounts to hh_app_backend;
        -- Mirror the production profile-column update privilege needed for
        -- SELECT FOR UPDATE; do not grant changes to account IDs or status.
        grant update(display_name) on app.accounts to hh_app_backend;
        grant execute on function auth.uid(),app_private.account_active() to hh_app_backend;
      `)
      const role=(await db.query("select rolsuper,rolbypassrls from pg_roles where rolname='hh_app_backend'")).rows[0]
      assert.equal(role.rolsuper,false)
      assert.equal(role.rolbypassrls,false)
      await db.query('insert into app.accounts(id,status,onboarding_state) values ($1,$3,$3),($2,$3,$3)',[A,B,'active'])
      const migration=await readFile(new URL('../supabase/migrations/20261023183700_hh_personal_coaching_sessions.sql',import.meta.url),'utf8')
      await db.query(migration)

      // Apply the additive protection separately from the immutable historical
      // CREATE. Its only catalog effect is FORCE; policies, grants and rows
      // must remain exact on both the first apply and a nonempty replay.
      const personalSnapshot=async()=>({
        relation:(await db.query(`select relowner::regrole::text as owner,relacl::text as acl,
          relrowsecurity,relforcerowsecurity from pg_class
          where oid='app_private.personal_coaching_sessions'::regclass`)).rows[0],
        policies:(await db.query(`select policyname,permissive,roles,cmd,qual,with_check
          from pg_policies where schemaname='app_private' and tablename='personal_coaching_sessions'
          order by policyname`)).rows,
        rows:(await db.query('select * from app_private.personal_coaching_sessions order by account_id')).rows,
      })
      const beforeForce=await personalSnapshot()
      assert.equal(beforeForce.relation.relrowsecurity,true)
      assert.equal(beforeForce.relation.relforcerowsecurity,false)
      assert.equal(beforeForce.policies.length,4)
      const forceMigration=await readFile(new URL('../supabase/migrations/20261201173000_hh_personal_coaching_force_rls.sql',import.meta.url),'utf8')
      await db.query(forceMigration)
      assert.deepEqual(await personalSnapshot(),{
        ...beforeForce,relation:{...beforeForce.relation,relforcerowsecurity:true},
      },'FORCE changes no owner, ACL, policies or rows')
      const as=async(actor,fn)=>{
        await db.query('begin')
        try {
          await db.query('set local role hh_app_backend')
          await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:actor})])
          const result=await fn(db)
          await db.query('commit')
          return result
        }catch(error){await db.query('rollback');throw error}
      }
      await as(A,c=>c.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext) values($1,$2)',[A,'a'.repeat(80)]))
      assert.equal((await as(A,c=>c.query('select account_id from app_private.personal_coaching_sessions'))).rowCount,1)
      assert.equal((await as(B,c=>c.query('select account_id from app_private.personal_coaching_sessions'))).rowCount,0)
      assert.equal((await as(B,c=>c.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2 where account_id=$1',[A,'x'.repeat(80)]))).rowCount,0)
      assert.equal((await as(B,c=>c.query('delete from app_private.personal_coaching_sessions where account_id=$1',[A]))).rowCount,0)
      await assert.rejects(()=>as(B,c=>c.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext) values($1,$2)',[A,'x'.repeat(80)])),/row-level security/i)
      await assert.rejects(()=>as(A,c=>c.query('update app_private.personal_coaching_sessions set account_id=$2 where account_id=$1',[A,B])),/row-level security/i)
      await as(B,c=>c.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext) values($1,$2)',[B,'b'.repeat(80)]))
      assert.equal((await as(B,c=>c.query('select account_id from app_private.personal_coaching_sessions'))).rows[0].account_id,B)
      assert.equal((await as(A,c=>c.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2 where account_id=$1',[A,'c'.repeat(80)]))).rowCount,1)
      assert.equal((await as(A,c=>c.query('delete from app_private.personal_coaching_sessions where account_id=$1',[A]))).rowCount,1)
      const beforeForceReplay=await personalSnapshot()
      assert.equal(beforeForceReplay.rows.length,1)
      await db.query(forceMigration)
      assert.deepEqual(await personalSnapshot(),beforeForceReplay,'FORCE replay preserves nonempty stored rows and policy metadata')
      await db.query("update app.accounts set status='inactive' where id=$1",[B])
      assert.equal((await as(B,c=>c.query('select account_id from app_private.personal_coaching_sessions'))).rowCount,0)
      assert.equal((await as(B,c=>c.query('delete from app_private.personal_coaching_sessions where account_id=$1',[B]))).rowCount,0)
      // Exercise the actual coaching service and transactional lock on this disposable DB.
      await db.query("update app.accounts set status='active' where id=$1",[B])
      await db.query('delete from app_private.personal_coaching_sessions')
      await db.query(`create function app_private.session_active() returns boolean language sql stable as
        $$ select app_private.account_active() $$;
        grant execute on function app_private.session_active() to hh_app_backend;`)
      for(const file of ['20261023183000_hh_coaching_model_catalog_schema.sql','20261023183100_hh_coaching_model_catalog_seed.sql','20261108140500_hh_coaching_overload_session_v1.sql']){
        await db.query(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
      }
      const {randomBytes}=await import('node:crypto')
      const {savePersonalCoaching,readPersonalCoaching,personalCoachingRecoveryPreview}=await import('../lib/app/personal-coaching.js')
      const {loadSchemeQuestions}=await import('../lib/app/personal-coaching-catalog.js')
      const {closeDatabase}=await import('../lib/app/database.js')
      const config={databaseUrl:raw,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'isolated-test-v1'}
      const actorA={id:A,claims:{sub:A}},actorB={id:B,claims:{sub:B}}
      try{
        const scheme=await loadSchemeQuestions(db,'grow_overload_20_v1',{publishedOnly:true})
        assert.ok(scheme?.questions.length>1,'real migrated catalog must contain pilot questions')
        const start={action:'start',revision:0,schemeKey:'grow_overload_20_v1',clientQuestion:'I need to plan a calmer week',turnId:'90000000-0000-4000-8000-000000000001'}
        {
          const owner={id:B,claims:{sub:B,session_id:'coaching-login-b'}}
          const otherLogin={...owner,claims:{...owner.claims,session_id:'other-login'}}
          const read=()=>readPersonalCoaching(config,owner)
          const save=(input,requestRecovery={})=>savePersonalCoaching(config,owner,input,{requestRecovery})
          const prepare=async()=>personalCoachingRecoveryPreview(config,owner,await read())
          await assert.rejects(()=>save(start),{code:'COACH_RECOVERY_REQUIRED'})
          const initial=await save(start,await prepare())
          assert.ok(initial.recoveryProof)
          const active=initial.course.current
          const {personalCoachingBrainTurn}=await import('../lib/app/coaching-brain.js')
          const turn={sessionId:active.id,locale:'en',consent:true,message:'I want more time to rest',turns:[]}
          const offline={env:{},fetcher:()=>assert.fail('No provider should be called')}
          await assert.rejects(()=>personalCoachingBrainTurn(config,owner,turn,offline),{code:'COACH_RECOVERY_REQUIRED'})
          const urgent=await personalCoachingBrainTurn(config,owner,{...turn,message:'I want to kill myself'},offline)
          assert.equal(urgent.mode,'safety')
          const reply=await personalCoachingBrainTurn(config,owner,turn,{...offline,recoveryProof:initial.recoveryProof})
          assert.equal(reply.mode,'offline')
          const first=scheme.questions[0]
          const answer={action:'answer',revision:initial.revision,questionId:first.id,answer:'I want more time to rest',
            turnId:'90000000-0000-4000-8000-000000000011'}
          await assert.rejects(()=>save(answer),{code:'COACH_RECOVERY_REQUIRED'})
          const marked=await save(answer,{proof:initial.recoveryProof})
          const updated=await prepare()
          assert.deepEqual(updated.preview.answeredIds,[first.id])
          const decide={action:'continue',revision:marked.revision}
          await assert.rejects(()=>savePersonalCoaching(config,otherLogin,decide,{requestRecovery:updated}),{code:'COACH_RECOVERY_REQUIRED'})
          const continued=await save(decide,updated)
          assert.equal(continued.course.current.id,active.id)
          assert.deepEqual(continued.course.current.pendingFollowup,marked.course.current.pendingFollowup)
          const paused=await save({action:'pause',revision:continued.revision,
            turnId:'90000000-0000-4000-8000-000000000012'},{proof:continued.recoveryProof})
          assert.equal(paused.course.current.status,'paused')
          const resumed=await save({action:'continue',revision:paused.revision},await prepare())
          assert.equal(resumed.course.current.id,active.id)
          assert.equal(resumed.course.current.status,'active')
          assert.deepEqual(resumed.course.current.pendingFollowup,marked.course.current.pendingFollowup)
          await assert.rejects(()=>personalCoachingBrainTurn(config,owner,turn,
            {...offline,recoveryProof:continued.recoveryProof}),{code:'COACH_RECOVERY_REQUIRED'})
          const restart={action:'restart',revision:resumed.revision}
          const restartChallenge=await prepare()
          const startedOver=await save(restart,restartChallenge)
          assert.equal(startedOver.course.current.id,active.id)
          assert.equal(startedOver.course.current.startedAt,active.startedAt)
          assert.equal(startedOver.course.current.traversalRevision,2)
          assert.deepEqual(startedOver.course.current.answers,{})
          assert.equal(startedOver.course.current.pendingFollowup,undefined)
          assert.equal(startedOver.course.history.length,0)
          const [prior]=startedOver.course.current.previousTraversals
          assert.equal(prior.answers[first.id],answer.answer)
          assert.deepEqual(prior.pendingFollowup,marked.course.current.pendingFollowup)
          assert.equal(prior.traversalRevision,1)
          await assert.rejects(()=>save({...answer,revision:startedOver.revision},{proof:resumed.recoveryProof}),{code:'COACH_RECOVERY_REQUIRED'})
          const replay=await save(restart,restartChallenge)
          assert.equal(replay.revision,startedOver.revision)
          assert.deepEqual(replay.course.current,startedOver.course.current)
          await assert.rejects(()=>savePersonalCoaching(config,otherLogin,restart,{requestRecovery:restartChallenge}),{code:'COACH_RECOVERY_REQUIRED'})
          const another=await save({action:'restart',revision:startedOver.revision},await prepare())
          assert.equal(another.course.current.id,active.id)
          assert.deepEqual(another.course.current.previousTraversals.map(old=>old.traversalRevision),[2,1])
          assert.ok(another.course.current.previousTraversals.every(old=>!old.previousTraversals))
          await assert.rejects(()=>save(restart,restartChallenge),{code:'PERSONAL_COACH_REVISION_CONFLICT'})
          await save({action:'delete',revision:another.revision,confirmed:true})
        }
        const starts=await Promise.allSettled([savePersonalCoaching(config,actorA,start),savePersonalCoaching(config,actorA,start)])
        assert.ok(starts.some(result=>result.status==='fulfilled'))
        for(const result of starts.filter(result=>result.status==='rejected'))assert.equal(result.reason.code,'PERSONAL_COACH_REVISION_CONFLICT')
        const session=await savePersonalCoaching(config,actorA,start)
        assert.equal(session.revision,1)
        assert.equal((await readPersonalCoaching(config,actorB)).course,null)
        const answer={action:'answer',revision:session.revision,questionId:scheme.questions[0].id,answer:'A calmer week with less pressure',turnId:'90000000-0000-4000-8000-000000000002'}
        // Hold the row until both actual service transactions are waiting, so this
        // is a real lock contention test rather than two possibly serial calls.
        await db.query('begin')
        await db.query('select account_id from app_private.personal_coaching_sessions where account_id=$1 for update',[A])
        const racing=Promise.all([savePersonalCoaching(config,actorA,answer),savePersonalCoaching(config,actorA,answer)])
        let waiting=0
        try{
          for(let attempt=0;attempt<100&&waiting<2;attempt++){
            waiting=Number((await db.query("select count(*) from pg_stat_activity where datname=current_database() and application_name='holistic-house-app' and wait_event_type='Lock'")).rows[0].count)
            if(waiting<2)await new Promise(resolve=>setTimeout(resolve,20))
          }
        }finally{await db.query('commit')}
        const [one,two]=await racing
        assert.ok(waiting>=2,'both service transactions must contend on the same row lock')
        assert.equal(one.revision,2)
        assert.equal(two.revision,2)
        assert.equal(one.course.current.answers[answer.questionId],answer.answer)
        assert.equal(one.course.current.answerTurns.filter(turn=>turn.id===answer.turnId).length,1)
        assert.equal(two.course.current.answerTurns.filter(turn=>turn.id===answer.turnId).length,1)
        assert.ok(one.course.current.pendingFollowup,'the persisted server phase must be present')
        const pending=one.course.current.pendingFollowup
        const skip={action:'skip_followup',revision:2,questionId:pending.questionId,followupKey:pending.key}
        const contenders=await Promise.allSettled([
          savePersonalCoaching(config,actorA,{...skip,turnId:'90000000-0000-4000-8000-000000000003'}),
          savePersonalCoaching(config,actorA,{...skip,turnId:'90000000-0000-4000-8000-000000000004'}),
        ])
        assert.equal(contenders.filter(result=>result.status==='fulfilled').length,1)
        assert.equal(contenders.find(result=>result.status==='rejected').reason.code,'PERSONAL_COACH_REVISION_CONFLICT')
        const stored=(await db.query('select payload_ciphertext,revision from app_private.personal_coaching_sessions where account_id=$1',[A])).rows[0]
        assert.equal(stored.revision,3)
        assert.equal(stored.payload_ciphertext.includes(answer.answer),false)
        assert.equal((await readPersonalCoaching(config,actorA)).course.current.pendingFollowup,undefined)
        // Rehearse the NEW Clarity SQL proposal on the same deliberately
        // disposable local database. This is not a registered deployment
        // migration, provider acceptance or flag activation.
        await db.query(await readFile(new URL('../docs/coaching/clarity-course-runs.proposal.sql',import.meta.url),'utf8'))
        const {claimTrustedFreeCoachingDays,assertFreeCoachingDayAvailable}=await import('../lib/app/coaching-free-day-quota.js')
        const {transaction}=await import('../lib/app/database.js')
        const C='10000000-0000-4000-8000-000000000003'
        const runA='20000000-0000-4000-8000-000000000001',runB='20000000-0000-4000-8000-000000000002',runC='20000000-0000-4000-8000-000000000003'
        const p1='30000000-0000-4000-8000-000000000001',p2='30000000-0000-4000-8000-000000000002',p3='30000000-0000-4000-8000-000000000003'
        const date='2000-01-01',nextDate='2000-01-02'
        const claim=(actor,calendarDay,protocolId)=>transaction(config,actor,c=>claimTrustedFreeCoachingDays(c,actor,[{calendarDay,protocolId}]))
        const freeRuns='app_private.clarity_course_runs',bindings='app_private.clarity_course_run_sessions',quota='app_private.coaching_free_session_days',leases='app_private.clarity_live_credential_windows'
        await db.query('insert into app.accounts(id,status,onboarding_state) values ($1,$2,$2)',[C,'active'])
        const addRun=(actor,id)=>as(actor,c=>c.query('insert into '+freeRuns+'(account_id,id,ordinal,access,revision,payload_ciphertext) values($1,$2,1,\'free\',1,\'synthetic ciphertext\')',[actor,id]))
        const bind=(actor,run,day,protocol)=>as(actor,c=>c.query('insert into '+bindings+'(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[actor,run,day,protocol]))
        await addRun(A,runA);await addRun(B,runB);await addRun(C,runC)
        await bind(A,runA,1,p1);await bind(B,runB,1,p2);await bind(C,runC,1,p3)
        assert.equal((await as(A,c=>c.query('select id from '+freeRuns))).rows[0].id,runA)
        assert.equal((await as(B,c=>c.query('select id from '+freeRuns+' where id=$1',[runA]))).rowCount,0)
        assert.equal((await as(B,c=>c.query('select protocol_id from '+bindings+' where protocol_id=$1',[p1]))).rowCount,0)
        await assert.rejects(()=>as(B,c=>c.query('insert into '+bindings+'(account_id,course_run_id,course_day,protocol_id) values($1,$2,2,$3)',[A,runA,p3])),/row-level security/i)
        await assert.rejects(()=>bind(B,runA,2,p3),/foreign key/i)
        await assert.rejects(()=>bind(A,runA,2,p1),/unique constraint/i)
        await assert.rejects(()=>as(A,c=>c.query('update '+bindings+' set protocol_id=$1 where account_id=$2',[p3,A])),/permission denied/i)
        await assert.rejects(()=>as(A,c=>c.query('update '+freeRuns+' set ordinal=2 where id=$1',[runA])),/permission denied/i)
        assert.equal((await as(B,c=>c.query('update '+freeRuns+' set live_active=true where id=$1',[runA]))).rowCount,0)
        await as(A,c=>c.query('update '+freeRuns+' set live_active=true where id=$1',[runA]))
        const paid='20000000-0000-4000-8000-000000000004'
        await as(A,c=>c.query('insert into '+freeRuns+'(account_id,id,ordinal,access,revision,payload_ciphertext,payment_key) values($1,$2,2,\'paid\',0,\'synthetic ciphertext\',$3)',[A,paid,'d'.repeat(64)]))
        await assert.rejects(()=>as(A,c=>c.query('update '+freeRuns+' set live_active=true where id=$1',[paid])),/unique constraint/i)
        assert.equal((await as(A,c=>c.query('select id from '+freeRuns+' where live_active'))).rowCount,1)
        // Race two distinct logical sessions through the actual transaction and
        // shared quota function. Unique account/date + row visibility decides
        // one winner; the loser never consumes another day's slot.
        const quotaRace=await Promise.allSettled([claim(actorA,date,p1),claim(actorA,date,p2)])
        assert.equal(quotaRace.filter(x=>x.status==='fulfilled').length,1)
        assert.equal(quotaRace.find(x=>x.status==='rejected').reason.code,'COACHING_FREE_DAILY_LIMIT')
        const winner=(await as(A,c=>c.query('select protocol_id from '+quota+' where calendar_day=$1',[date]))).rows[0].protocol_id
        assert.ok([p1,p2].includes(winner))
        await claim(actorA,date,winner)
        await assert.rejects(()=>claim(actorA,date,winner===p1?p2:p1),{code:'COACHING_FREE_DAILY_LIMIT'})
        await claim(actorB,date,p2)
        assert.equal((await as(B,c=>c.query('select account_id from '+quota+' where account_id=$1',[A]))).rowCount,0)
        await assert.rejects(()=>as(B,c=>c.query('insert into '+quota+'(account_id,calendar_day,protocol_id) values($1,$2,$3)',[A,nextDate,p3])),/row-level security/i)
        await assert.rejects(()=>as(A,c=>c.query('update '+quota+' set protocol_id=$1 where account_id=$2',[p3,A])),/permission denied/i)
        await assert.rejects(()=>as(A,c=>c.query('delete from '+quota+' where account_id=$1',[A])),/permission denied/i)
        // A failure after a successful claim rolls the slot back atomically.
        await assert.rejects(()=>transaction(config,actorA,async c=>{
          await claimTrustedFreeCoachingDays(c,actorA,[{calendarDay:nextDate,protocolId:p3}])
          throw Error('synthetic rollback')
        }),/synthetic rollback/)
        assert.equal((await as(A,c=>c.query('select protocol_id from '+quota+' where calendar_day=$1',[nextDate]))).rowCount,0)
        await claim(actorA,nextDate,p3)
        // Real owner-lock + durable reservation race; no token mint, time
        // credit or enrollment. Synthetic candidates deliberately precede consent.
        const {reserveClarityCredentialInTransaction,retireClarityCredentialInTransaction,reserveOrdinaryGeminiWindowInTransaction}=await import('../lib/app/clarity-course-runs.js')
        const {createClarityRun}=await import('../lib/coaching/clarity-course-runs.mjs')
        const candidate=(n)=>createClarityRun({id:'60000000-0000-4000-8000-00000000000'+n,ordinal:1,access:'free',createdAt:0,protocolIds:[p1,p2,p3]})
        const reserve=(actor,run)=>transaction(config,actor,c=>reserveClarityCredentialInTransaction(c,actor,run,{day:1,protocolId:p1}))
        // Use the database UTC date rather than a fixed date for preflight.
        const today=(await db.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD') as day")).rows[0].day
        await claim(actorB,today,p2)
        await assert.rejects(()=>reserve(actorB,candidate(4)),{code:'COACHING_FREE_DAILY_LIMIT'})
        assert.equal((await as(B,c=>c.query('select lease_id from '+leases))).rowCount,0)
        assert.equal(await transaction(config,actorB,c=>assertFreeCoachingDayAvailable(c,actorB,{calendarDay:today,protocolId:p2})),true)
        assert.equal(await transaction(config,actorA,c=>assertFreeCoachingDayAvailable(c,actorA,{calendarDay:today,protocolId:p1})),true)
        assert.equal((await as(A,c=>c.query('select protocol_id from '+quota+' where calendar_day=$1',[today]))).rowCount,0)
        const leaseRace=await Promise.allSettled([reserve(actorA,candidate(1)),reserve(actorA,candidate(2))])
        assert.equal(leaseRace.filter(x=>x.status==='fulfilled').length,1)
        assert.equal(leaseRace.find(x=>x.status==='rejected').reason.code,'CLARITY_CREDENTIAL_BUSY')
        const lease=leaseRace.find(x=>x.status==='fulfilled').value
        assert.equal((await as(A,c=>c.query('select protocol_id from '+quota+' where calendar_day=$1',[today]))).rowCount,0,'mint reservation never claims a day')
        assert.equal(Date.parse(lease.expiresAt)-lease.now,1200000)
        assert.equal(Date.parse(lease.newSessionExpireTime)-lease.now,45000)
        assert.equal((await as(A,c=>c.query('select lease_id from '+leases))).rows[0].lease_id,lease.leaseId)
        await assert.rejects(()=>reserve(actorA,candidate(3)),{code:'CLARITY_CREDENTIAL_BUSY'})
        const candidateB=createClarityRun({id:candidate(4).id,ordinal:1,access:'free',createdAt:0,protocolIds:[p2,p1,p3]})
        await transaction(config,actorB,c=>reserveClarityCredentialInTransaction(c,actorB,candidateB,{day:1,protocolId:p2}))
        assert.equal((await as(B,c=>c.query('select lease_id from '+leases+' where account_id=$1',[A]))).rowCount,0)
        assert.equal((await as(B,c=>c.query('update '+leases+' set possible_expires_at_ms=reserved_at_ms+1 where account_id=$1',[A]))).rowCount,0)
        await assert.rejects(()=>as(A,c=>c.query('delete from '+leases+' where account_id=$1',[A])),/permission denied/i)
        await assert.rejects(()=>as(A,c=>c.query('update '+leases+' set possible_expires_at_ms=reserved_at_ms+1200001 where account_id=$1',[A])),/check constraint/i)
        // Synthetic trusted normal-close binding (no external provider calls).
        const retire=(actor,binding)=>transaction(config,actor,c=>retireClarityCredentialInTransaction(c,actor,config,binding))
        const binding={leaseId:lease.leaseId,courseRunId:lease.run.id,day:1,protocolId:p1}
        assert.equal(await retire(actorB,binding),false)
        assert.equal(await retire(actorA,{...binding,protocolId:p2}),false)
        assert.equal(await retire(actorA,binding),true)
        assert.equal(await retire(actorA,binding),true)
        await db.query(await readFile(new URL('../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql',import.meta.url),'utf8'))
        // Unverified/private credentials retain their own windows and owner
        // exclusion. A stale option cannot turn them into Gemini Live Free.
        const E='10000000-0000-4000-8000-000000000005'
        const F='10000000-0000-4000-8000-000000000006'
        await db.query('insert into app.accounts(id,status,onboarding_state,timezone) values ($1,$3,$3,$4),($2,$3,$3,$4)',[E,F,'active','UTC'])
        await db.query(`insert into app_private.coaching_free_allowance_leases
          (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
          values ($1,$2,$2,(now() at time zone 'UTC')::date,now()-interval '2701 seconds',now()-interval '1 second',2700,2700)`,[F,p3])
        const allowanceRows=owner=>as(owner,c=>c.query('select * from app_private.coaching_free_allowance_leases order by operation_id')).then(result=>result.rows)
        const withoutFreeLedger=(actor,work)=>transaction(config,actor,c=>work({
          query(sql,values){
            assert.doesNotMatch(String(sql?.text??sql),/coaching_free_allowance/i,
              'private credential storage cannot read or mutate the Free Live ledger')
            return c.query(sql,values)
          },
        }))
        for(const owner of [E,F]){
          const actor={id:owner,claims:{sub:owner}}
          const beforeAllowance=await allowanceRows(owner)
          assert.equal(beforeAllowance.length,owner===E?0:1)
          if(owner===F)assert.equal(beforeAllowance[0].verified_seconds,2700)
          const beforeBalance=(await as(owner,c=>c.query('select remaining_seconds,busy from app_private.read_coaching_free_allowance()'))).rows[0]
          assert.deepEqual(beforeBalance,{remaining_seconds:owner===E?2700:0,busy:false})
          const privateRace=await Promise.allSettled([7,8].map(n=>withoutFreeLedger(actor,c=>
            reserveClarityCredentialInTransaction(c,actor,candidate(n),{day:1,protocolId:p1,sharedAllowance:true}))))
          assert.equal(privateRace.filter(result=>result.status==='fulfilled').length,1)
          assert.equal(privateRace.find(result=>result.status==='rejected').reason.code,'CLARITY_CREDENTIAL_BUSY')
          const privateLease=privateRace.find(result=>result.status==='fulfilled').value
          assert.equal(Date.parse(privateLease.expiresAt)-privateLease.now,1200000)
          assert.equal(Date.parse(privateLease.newSessionExpireTime)-privateLease.now,45000)
          assert.equal(privateLease.dailyAllowanceDeadlineAtMs,null)
          assert.equal(Object.hasOwn(privateLease,'allowanceExpiresAtMs'),false)
          const storedPrivate=(await as(owner,c=>c.query('select lease_id,possible_expires_at_ms,provider_closed_at_ms from '+leases))).rows[0]
          assert.equal(storedPrivate.lease_id,privateLease.leaseId)
          assert.equal(Number(storedPrivate.possible_expires_at_ms),Date.parse(privateLease.expiresAt))
          assert.equal(storedPrivate.provider_closed_at_ms,null)
          await assert.rejects(()=>withoutFreeLedger(actor,c=>reserveOrdinaryGeminiWindowInTransaction(c,actor)),
            {code:'CLARITY_CREDENTIAL_BUSY'})

          // An arbitrary protocol UUID supplies no provider proof: reject it
          // before even taking an owner lock, for empty and exhausted balances.
          let unverifiedQueries=0
          await assert.rejects(()=>reserveOrdinaryGeminiWindowInTransaction({
            query(){unverifiedQueries++;assert.fail('unverified Free admission reached SQL')},
          },actor,{allowanceProtocolId:p2}),{code:'MY_COACH_GEMINI_LIVE_ELIGIBLE_ENTRY_REQUIRED',status:503})
          assert.equal(unverifiedQueries,0)
          assert.equal((await as(owner,c=>c.query('select * from app_private.coaching_direct_live_windows'))).rowCount,0)

          const privateBinding={leaseId:privateLease.leaseId,courseRunId:privateLease.run.id,day:1,protocolId:p1,sharedAllowance:true}
          const retirePrivate=()=>withoutFreeLedger(actor,c=>retireClarityCredentialInTransaction(c,actor,config,privateBinding))
          assert.equal(await retirePrivate(),true)
          const retiredPrivate=(await as(owner,c=>c.query('select * from '+leases))).rows
          assert.notEqual(retiredPrivate[0].provider_closed_at_ms,null)
          const closedAt=Number(retiredPrivate[0].provider_closed_at_ms)
          assert.ok(Number.isSafeInteger(closedAt)&&closedAt>=privateLease.now&&closedAt<=Date.parse(privateLease.expiresAt))
          assert.equal(await retirePrivate(),true)
          assert.deepEqual((await as(owner,c=>c.query('select * from '+leases))).rows,retiredPrivate,'normal-close replay never changes the credential again')

          // The existing unmetered direct-window tracker remains independent:
          // no provider is called, no Free deadline is borrowed, and Clarity
          // cannot overlap its full original 21-minute possible credential.
          const directAt=await withoutFreeLedger(actor,c=>reserveOrdinaryGeminiWindowInTransaction(c,actor))
          assert.ok(Number.isSafeInteger(directAt))
          const directWindow=(await as(owner,c=>c.query('select possible_expires_at_ms from app_private.coaching_direct_live_windows'))).rows[0]
          assert.equal(Number(directWindow.possible_expires_at_ms),directAt+21*60*1000)
          await assert.rejects(()=>withoutFreeLedger(actor,c=>
            reserveClarityCredentialInTransaction(c,actor,candidate(8),{day:1,protocolId:p1,sharedAllowance:true})),
            {code:'CLARITY_CREDENTIAL_BUSY'})
          assert.deepEqual(await allowanceRows(owner),beforeAllowance,'reserve, denied admission, close/replay and direct tracking preserve every Free ledger byte')
          assert.deepEqual((await as(owner,c=>c.query('select remaining_seconds,busy from app_private.read_coaching_free_allowance()'))).rows[0],beforeBalance,'private credential fences never change Free remaining minutes or busy state')
        }
        assert.equal((await as(A,c=>c.query('select operation_id from app_private.coaching_free_allowance_leases'))).rowCount,0)
        const earlyReplacement=await reserve(actorA,candidate(3))
        assert.notEqual(earlyReplacement.leaseId,lease.leaseId)
        assert.equal(await retire(actorA,binding),false)
        assert.equal((await as(A,c=>c.query('select provider_closed_at_ms from '+leases))).rows[0].provider_closed_at_ms,null)
        // Test an expired window without waiting for wall time: admin only
        // on the disposable database.
        await db.query('update '+leases+' set reserved_at_ms=0,possible_expires_at_ms=1 where account_id=$1',[A])
        const replacement=await reserve(actorA,candidate(3))
        assert.notEqual(replacement.leaseId,lease.leaseId)
        assert.equal(replacement.previousCredentialExpiresAt,1)
        await reserve({id:C,claims:{sub:C}},candidate(5))
        await db.query("update app.accounts set status='inactive' where id=$1",[B])
        for(const table of [freeRuns,bindings,quota,leases])assert.equal((await as(B,c=>c.query('select * from '+table))).rowCount,0)
        await db.query("update app.accounts set status='active' where id=$1",[B])
        await claim({id:C,claims:{sub:C}},date,p3)
        await db.query('delete from app.accounts where id=$1',[C])
        for(const table of [freeRuns,bindings,quota,leases])assert.equal((await db.query('select * from '+table+' where account_id=$1',[C])).rowCount,0)
        // Anonymous and ordinary authenticated roles receive no table grants.
        for(const table of [freeRuns,bindings,quota,leases]){
          const privileges=(await db.query("select has_table_privilege('anon',$1,'SELECT') as anon_read,has_table_privilege('authenticated',$1,'SELECT') as authenticated_read,has_table_privilege('authenticated',$1,'INSERT') as authenticated_write",[table])).rows[0]
          assert.deepEqual(privileges,{anon_read:false,authenticated_read:false,authenticated_write:false})
        }
        // Cross-transport exclusion uses the same account lock in both directions.
        const directTable='app_private.coaching_direct_live_windows'
        const D='10000000-0000-4000-8000-000000000004'
        const actorD={id:D,claims:{sub:D}}
        const direct=actor=>transaction(config,actor,c=>reserveOrdinaryGeminiWindowInTransaction(c,actor))
        await db.query('insert into app.accounts(id,status,onboarding_state) values ($1,$2,$2)',[D,'active'])
        const directAt=await direct(actorD)
        const directExpiry=(await as(D,c=>c.query('select possible_expires_at_ms from '+directTable))).rows[0].possible_expires_at_ms
        assert.equal(Number(directExpiry),directAt+21*60*1000)
        assert.equal((await as(A,c=>c.query('select * from '+directTable+' where account_id=$1',[D]))).rowCount,0)
        await assert.rejects(()=>reserve(actorD,candidate(6)),{code:'CLARITY_CREDENTIAL_BUSY'})
        await assert.rejects(()=>direct(actorA),{code:'CLARITY_CREDENTIAL_BUSY'})
        assert.equal((await as(A,c=>c.query('select * from '+directTable))).rowCount,0)
        await db.query('update '+directTable+' set possible_expires_at_ms=1 where account_id=$1',[D])
        const crossRace=await Promise.allSettled([direct(actorD),reserve(actorD,candidate(6))])
        assert.equal(crossRace.filter(x=>x.status==='fulfilled').length,1)
        assert.equal(crossRace.find(x=>x.status==='rejected').reason.code,'CLARITY_CREDENTIAL_BUSY')
        await assert.rejects(()=>as(D,c=>c.query('delete from '+directTable)),/permission denied/i)
        await db.query("update app.accounts set status='inactive' where id=$1",[D])
        assert.equal((await as(D,c=>c.query('select * from '+directTable))).rowCount,0)
        await db.query('delete from app.accounts where id=$1',[D])
        assert.equal((await db.query('select * from '+directTable+' where account_id=$1',[D])).rowCount,0)
        const directPrivileges=(await db.query("select has_table_privilege('anon',$1,'SELECT') as anon_read,has_table_privilege('authenticated',$1,'INSERT') as authenticated_write",[directTable])).rows[0]
        assert.deepEqual(directPrivileges,{anon_read:false,authenticated_write:false})
        // Rehearse Goal's exact proposed schema with the real reviewed archive migration.
        // No production connections or real client data are used.
        await db.query(await readFile(new URL('../supabase/migrations/20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql',import.meta.url),'utf8'))
        await db.query(await readFile(new URL('../docs/coaching/goal-course-storage.proposal.sql',import.meta.url),'utf8'))
        const goals='app_private.goal_course_runs',goalDays='app_private.goal_course_run_sessions',goalResults='app_private.goal_course_result_records',archive='app_private.my_coach_protocol_records'
        const gA='71000000-0000-4000-8000-000000000001',gB='71000000-0000-4000-8000-000000000002'
        const eA='72000000-0000-4000-8000-000000000001',eB='72000000-0000-4000-8000-000000000002'
        const resultId='73000000-0000-4000-8000-000000000001'
        const addGoal=(owner,run,entitlement)=>as(owner,c=>c.query('insert into '+goals+'(account_id,id,goal_id,entitlement_id,revision,payload_ciphertext) values($1,$2,$2,$3,0,$4)',[owner,run,entitlement,'synthetic sealed run']))
        const bindGoal=(owner,run,day,protocol)=>as(owner,c=>c.query('insert into '+goalDays+'(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[owner,run,day,protocol]))
        const saveSource=(owner,protocol)=>as(owner,c=>c.query('insert into '+archive+'(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[owner,protocol,'synthetic sealed archive']))
        const saveResult=(owner,run,day,protocol)=>as(owner,c=>c.query('insert into '+goalResults+'(account_id,id,course_run_id,course_day,protocol_id,revision,source_hash,payload_ciphertext) values($1,$2,$3,$4,$5,1,$6,$7)',[owner,resultId,run,day,protocol,'a'.repeat(64),'synthetic sealed result']))
        await addGoal(A,gA,eA);await addGoal(B,gB,eB)
        await assert.rejects(()=>addGoal(B,gA,eA),/unique constraint/i)
        await bindGoal(A,gA,1,p1);await bindGoal(B,gB,1,p2)
        await assert.rejects(()=>bindGoal(B,gA,2,p3),/foreign key/i)
        await assert.rejects(()=>bindGoal(A,gA,9,p3),/check constraint/i)
        await assert.rejects(()=>saveResult(A,gA,1,p1),/foreign key/i)
        await saveSource(A,p1);await saveSource(B,p2)
        await assert.rejects(()=>saveResult(A,gA,1,p2),/foreign key/i)
        await assert.rejects(()=>saveResult(B,gA,1,p1),/foreign key/i)
        await saveResult(A,gA,1,p1);await saveResult(B,gB,1,p2)
        await assert.rejects(()=>saveResult(A,gA,1,p1),/unique constraint/i)
        for(const table of [goals,goalDays,goalResults]){
          assert.equal((await as(B,c=>c.query('select * from '+table+' where account_id=$1',[A]))).rowCount,0)
          const privileges=(await db.query("select has_table_privilege('anon',$1,'SELECT') as anon_read,has_table_privilege('authenticated',$1,'SELECT') as authenticated_read,has_table_privilege('authenticated',$1,'INSERT') as authenticated_write",[table])).rows[0]
          assert.deepEqual(privileges,{anon_read:false,authenticated_read:false,authenticated_write:false})
        }
        assert.equal((await as(A,c=>c.query('select protocol_id from '+goalResults))).rows[0].protocol_id,p1)
        await assert.rejects(()=>as(A,c=>c.query('update '+goalResults+' set payload_ciphertext=$1',['tamper'])),/permission denied/i)
        await assert.rejects(()=>as(A,c=>c.query('update '+goals+' set entitlement_id=$1',[eB])),/permission denied/i)
        await db.query("update app.accounts set status='inactive' where id=$1",[B])
        for(const table of [goals,goalDays,goalResults])assert.equal((await as(B,c=>c.query('select * from '+table))).rowCount,0)
        await db.query("update app.accounts set status='active' where id=$1",[B])
        // Removing the reviewed source removes its derived result, but not the course.
        assert.equal((await as(A,c=>c.query('delete from '+archive+' where protocol_id=$1',[p1]))).rowCount,1)
        assert.equal((await as(A,c=>c.query('select * from '+goalResults))).rowCount,0)
        assert.equal((await as(A,c=>c.query('select * from '+goals))).rowCount,1)
        assert.equal((await as(B,c=>c.query('select * from '+goalResults))).rowCount,1)
        // Account deletion cascades through the run, day bindings, result and source.
        await db.query('delete from app.accounts where id=$1',[B])
        for(const table of [goals,goalDays,goalResults,archive])assert.equal((await db.query('select * from '+table+' where account_id=$1',[B])).rowCount,0)

        // #6009 reuses the existing isolated DB and actual signed-in reader.
        // This source-only fixture contains no user content or remote DB URL.
        await db.query(`
          do $roles$ begin
            if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
          end $roles$;
          grant usage on schema app_private to service_role;
          create table public.life_registry_fixture(
            entry_id text primary key,topic text,tags text[],content_type text default 'aphorism',
            origin text default 'holistic_editorial',attribution text default 'modern_editorial',
            coach_enabled boolean default true,review_status text default 'curated',
            text_ru text default 'Учебная мысль о заботе о себе и собственных силах.',
            text_en text default 'A synthetic thought about taking care of your own energy.',
            text_es text default 'Una reflexión sintética para cuidar tu propia energía.',
            coach_question_ru text default 'Что сейчас поддержит вас?',
            coach_question_en text default 'What supports you right now?',
            coach_question_es text default '¿Qué te apoya ahora?',
            source_title text,source_locator text,source_url text,
            avoid_when text[] default ARRAY['crisis','acute_distress']
          );
          create view public.hh_coach_wisdom_catalog_v1 as select * from public.life_registry_fixture;
          grant select on public.hh_coach_wisdom_catalog_v1 to hh_app_backend,service_role;
          insert into public.life_registry_fixture(entry_id,topic,tags) values
            ('mira.wisdom.0001','resources',ARRAY['character_wisdom','persona:mira','friend','therapy','coaching','life:wellbeing','goal:support']),
            ('max.wisdom.0001','resources',ARRAY['character_wisdom','persona:max','friend','therapy','coaching','life:wellbeing','goal:action']),
            ('shared-resources-example','resources',ARRAY['resources']);
        `)
        const {readCoachLifeWisdom,readCoachLifeBundle,withCoachLifeCheckpoint}=await import('../lib/app/coach-life-registry.js')
        const input={locale:'en',message:'Give me a quote about resources.',turns:[]}
        assert.equal(await readCoachLifeWisdom({...config},actorA,{...input,personaKey:'mira'}),null)
        const lifeSql=await readFile(new URL('../supabase/migrations/20261201042500_coach_life_registry_v1.sql',import.meta.url),'utf8')
        await db.query(lifeSql)
        const lifeCount=async table=>Number((await db.query('select count(*) as n from app_private.'+table)).rows[0].n)
        assert.equal(await lifeCount('hh_coach_life_registry'),94)
        assert.equal(await lifeCount('hh_coach_persona_reactions'),128)
        const countBefore=await lifeCount('hh_coach_wisdom_registry_links')
        await db.query(lifeSql)
        assert.equal(await lifeCount('hh_coach_wisdom_registry_links'),countBefore)
        await assert.rejects(()=>db.query("update app_private.hh_coach_life_registry set stable_code='life:replaced' where id=101"),/immutable/i)
        await assert.rejects(()=>db.query('delete from app_private.hh_coach_life_registry where id=101'),/retire/i)
        await assert.rejects(()=>db.query('update app_private.hh_coach_life_registry set parent_id=424 where id=101'),/parent cycle/i)
        await assert.rejects(()=>db.query("insert into app_private.hh_coach_wisdom_registry_links values('foreign-wisdom',101,1,'phrase_review','curated')"),/unregistered/i)
        const lifeConfig={...config}
        const own=await readCoachLifeWisdom(lifeConfig,actorA,{...input,personaKey:'mira'})
        assert.ok(own)
        assert.notEqual(own.entry_id,'max.wisdom.0001')
        const noAccount=await readCoachLifeWisdom(lifeConfig,actorB,{...input,personaKey:'mira'})
        assert.equal(noAccount,null)
        for(const locale of ['ru','en','es']) {
          const samples={ru:'Подбери афоризм про ресурсы.',en:'Give me a quote about resources.',es:'Dame una cita sobre recursos.'}
          assert.ok(await readCoachLifeWisdom(lifeConfig,actorA,{locale,message:samples[locale],turns:[],personaKey:'mira'}))
        }
        const lifeBundle=await readCoachLifeBundle(lifeConfig,actorA,'mira',{locale:'en',message:'My wellbeing matters.',turns:[]})
        assert.ok(lifeBundle?.empathy)
        const checkpoint={openingProgress:{completed:true},guidance:'Use the same approved Director.'}
        const enriched=await withCoachLifeCheckpoint(lifeConfig,actorA,checkpoint,{personaId:'mira',locale:'en',message:'My wellbeing matters.',turns:[]})
        assert.ok(enriched.guidance.startsWith(checkpoint.guidance))
        assert.ok(enriched.guidance.includes(lifeBundle.empathy))
        assert.ok(enriched.guidance.length<=620)
        const opening={openingProgress:{completed:false},guidance:'Required consent.'}
        assert.equal(await withCoachLifeCheckpoint(lifeConfig,actorA,opening,{personaId:'mira',...input}),opening)
        for(const message of ['I do not want advice.','I want to kill myself.','What is wellbeing?','Tell me a parable about resources.'])assert.equal(await readCoachLifeBundle(lifeConfig,actorA,'mira',{locale:'en',message,turns:[]}),null)
        await db.query("update public.life_registry_fixture set coach_enabled=false where entry_id='mira.wisdom.0001'")
        assert.equal((await as(A,c=>c.query("select * from app_private.hh_coach_wisdom_registry_links where wisdom_id='mira.wisdom.0001'"))).rowCount,0)
        await db.query("update app_private.hh_coach_life_registry set active=false where id=101")
        assert.equal((await as(A,c=>c.query('select * from app_private.hh_coach_life_registry where id=101'))).rowCount,0)
        await assert.rejects(()=>as(A,c=>c.query('update app_private.hh_coach_life_registry set active=true where id=101')),/permission denied/i)
        for(const table of ['hh_coach_life_registry','hh_coach_life_edges','hh_coach_persona_reactions','hh_coach_wisdom_registry_links','hh_coach_reaction_registry_links']) {
          const target='app_private.'+table
          const permissions=(await db.query("select has_table_privilege('anon',$1,'SELECT') as anon_read,has_table_privilege('authenticated',$1,'SELECT') as authenticated_read,has_table_privilege('hh_app_backend',$1,'INSERT') as app_write",[target])).rows[0]
          assert.deepEqual(permissions,{anon_read:false,authenticated_read:false,app_write:false})
        }
        const {verifyCoachEmotionPostgres}=await import('./helpers/coach-emotion-postgres.mjs')
        await verifyCoachEmotionPostgres({db,as,config,actor:actorA})
      }finally{await closeDatabase()}
    }finally{await db.end()}
  })
}
