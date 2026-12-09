import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {transaction} from '../../lib/app/database.js'
import {seal,openSealed} from '../../lib/app/crypto.js'
import {bindClarityRunTemplates} from '../../lib/app/clarity-protocol-templates.js'
import {clarityRunLiveEnabled,reserveClarityCredentialInTransaction,retireClarityCredentialInTransaction,readClarityBoundStart} from '../../lib/app/clarity-course-runs.js'
import {createClarityRun,beginFreeClarityRun,advanceClarityRun} from '../../lib/coaching/clarity-course-runs.mjs'
import {normalizeMyCoachDraft,processCoachDraftReview} from '../../lib/personal-coaching/protocol-draft.mjs'
import {resumeCoachDraft} from '../../lib/app/my-coach-protocol-drafts.js'
import {deriveClarityRelayReview} from '../../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointConfirmation} from '../../lib/coaching/coach-course-question-binding.mjs'

// Runs inside the existing disposable loopback PostgreSQL harness. Source
// observations are synthetic; owner/session RLS, crypto, HMAC and recovery CAS
// use the actual repositories. No real provider, production DDL or client data.
export async function verifyClarityOwnerRecovery(db,url,ownerId,otherOwnerId){
 const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic-owner-recovery'}
 const actor={id:ownerId,claims:{sub:ownerId,session_id:randomUUID()}}
 const other={id:otherOwnerId,claims:{sub:otherOwnerId,session_id:randomUUID()}}
 const envKeys=['HH_CLARITY_RUNS_ENABLED','HH_CLIENT_MEMORY_ENABLED'],prior=envKeys.map(key=>process.env[key])
 for(const key of envKeys)process.env[key]='true'
 try{
  // The registered shared-credential migration supplies the program
  // discriminator used by both Clarity and Therapy; no test-only schema.
  const present=(await db.query("select exists(select 1 from information_schema.columns where table_schema='app_private' and table_name='clarity_live_credential_windows' and column_name='program_kind') as present")).rows[0].present
  if(!present)await db.query(await readFile(new URL('../../supabase/migrations/20261130162459_hh_anti_stress_shared_credential_storage.sql',import.meta.url),'utf8'))
  assert.equal(clarityRunLiveEnabled(),false)
  const now=Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0].now_ms)
  const start=now-600000,runId=randomUUID(),protocolIds=Array.from({length:3},()=>randomUUID())
  const protocolId=protocolIds[0],connectionId=randomUUID(),segmentId=randomUUID(),courseSessionId='clarity_day_1'
  const event=(type,atMs,expectedRevision)=>({courseRunId:runId,protocolId,day:1,type,atMs,expectedRevision,
   segmentId,connectionId,coachId:'mira',...(type==='begin'?{consent:{kind:'explicit_client_session_consent',decision:'start',
    protocolId,connectionId,coachId:'mira',atMs,turnId:'owner-recovery:start'}}:{evidence:'server_observed_connected'})})
  let run=beginFreeClarityRun({id:runId,protocolIds,ordinal:1,access:'free',createdAt:start},event('begin',start,0))
  for(let ms=10000;ms<=420000;ms+=10000)run=advanceClarityRun(run,event('observe',start+ms,run.clock.revision))
  run=await bindClarityRunTemplates(db,run,{required:true})
  const template=run.protocolTemplates[0],question=template.fields.find(field=>field.id==='situation').question.en
  const pending=template.fields.find(field=>field.id==='priority').question.en,quote='I am choosing a calmer work schedule.'
  const turn=(role,content)=>({role,content,coachId:'mira',visitId:segmentId,...(role==='assistant'?{authorPersonaId:'mira'}:{})})
  const draft=normalizeMyCoachDraft({courseSessionId,protocol:{id:protocolId,personaId:'mira',locale:'en',
   startedAt:new Date(start).toISOString(),completedAt:new Date(start+420000).toISOString(),durationSeconds:1,
   turnLayout:'chronological',courseSessionId,courseScenarioVersion:template.schemaVersion,dialogueRelease:run.dialogueRelease,
   turns:[turn('assistant',question),turn('user',quote),turn('assistant',checkpointConfirmation(question,quote,'en')),turn('user','Yes'),turn('assistant',pending)]}})
  draft.draftCourseReview=deriveClarityRelayReview(courseSessionId,draft.protocol.turns,-1,run.dialogueRelease)
  const encrypt=(value,id,field)=>seal(value,{accountId:ownerId,recordId:id,field},config)
  await transaction(config,actor,async tx=>{
   await tx.query("insert into app_private.clarity_course_runs(account_id,id,ordinal,access,revision,payload_ciphertext,live_active) values($1,$2,1,'free',$3,$4,true)",[ownerId,runId,run.clock.revision,encrypt(run,runId,'clarity.course.run')])
   for(const [index,id] of protocolIds.entries())await tx.query('insert into app_private.clarity_course_run_sessions(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[ownerId,runId,index+1,id])
   await tx.query('insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext) values($1,$2,1,$3)',[ownerId,protocolId,encrypt(draft,protocolId,'my_coach.draft')])
   await tx.query("insert into app_private.clarity_live_credential_windows(account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,program_kind) values($1,$2,$3,1,$4,$5,$6,'clarity')",[ownerId,connectionId,runId,protocolId,start-1000,start+500000])
  })
  const snapshot=async()=>Promise.all(['clarity_course_runs','clarity_course_run_sessions','clarity_live_credential_windows',
   'coaching_free_session_days','coaching_free_allowance_leases','coaching_direct_live_windows','my_coach_protocol_drafts']
   .map(table=>db.query('select to_jsonb(t) as row from app_private.'+table+' t where account_id=$1 order by to_jsonb(t)::text',[ownerId]).then(result=>result.rows)))
  const scope={id:protocolId,courseRunId:runId,coachId:'max',revision:1}
  const prepare=()=>resumeCoachDraft(config,actor,{...scope,action:'prepare-resume'})
  const confirm=proof=>resumeCoachDraft(config,actor,{...scope,action:'resume',confirmed:true,recoveryMode:'continue',recoveryProof:proof})
  const unchangedAfterReject=async(work)=>{
   const before=await snapshot()
   await assert.rejects(work,error=>error.status===409||error.status===404||error.status===403)
   assert.deepEqual(await snapshot(),before)
  }
  const initial=await snapshot(),offered=await prepare()
  assert.deepEqual(await snapshot(),initial,'S00 preparation must remain byte-for-byte read-only')
  await prepare()
  assert.deepEqual(await snapshot(),initial,'repeated S00 preparation cannot migrate legacy review metadata')
  assert.deepEqual([offered.recovery.elapsedSeconds,offered.recovery.remainingSeconds],[420,780])
  assert.equal(offered.recovery.previousCoach,'mira')
  assert.equal(offered.recovery.previousMeetingAt,new Date(start+420000).toISOString())
  assert.equal(offered.recovery.pendingQuestion,pending)
  assert.equal(offered.protocolTemplate.templateVersion,template.templateVersion)
  assert.deepEqual(offered.recovery.modes,['continue','restart'])
  await unchangedAfterReject(()=>confirm(offered.recovery.proof.slice(0,-1)+(offered.recovery.proof.endsWith('a')?'b':'a')))
  await unchangedAfterReject(()=>resumeCoachDraft(config,other,{...scope,action:'prepare-resume'}))
  await unchangedAfterReject(()=>resumeCoachDraft(config,actor,{...scope,courseRunId:randomUUID(),action:'prepare-resume'}))
  await unchangedAfterReject(()=>resumeCoachDraft(config,{...actor,claims:{...actor.claims,session_id:randomUUID()}},
   {...scope,action:'resume',confirmed:true,recoveryMode:'continue',recoveryProof:offered.recovery.proof}))
  const actualNow=Date.now
  try{
   Date.now=()=>actualNow()+3600000
   await unchangedAfterReject(()=>confirm(offered.recovery.proof))
  }finally{Date.now=actualNow}

  // A valid changed expiry keeps the observation proof usable but invalidates
  // the previously signed lease binding even without a clock revision change.
  await db.query('update app_private.clarity_live_credential_windows set possible_expires_at_ms=possible_expires_at_ms+1 where account_id=$1',[ownerId])
  await unchangedAfterReject(()=>confirm(offered.recovery.proof))
  await db.query('update app_private.clarity_live_credential_windows set possible_expires_at_ms=$2 where account_id=$1',[ownerId,start+500000])
  for(const [sql,args] of [
   ["update app_private.clarity_live_credential_windows set program_kind='therapy' where account_id=$1",[ownerId]],
   ['update app_private.clarity_live_credential_windows set lease_id=$2 where account_id=$1',[ownerId,randomUUID()]],
   ['update app_private.clarity_live_credential_windows set possible_expires_at_ms=$2 where account_id=$1',[ownerId,now+10000]]
  ]){
   await db.query(sql,args)
   await unchangedAfterReject(prepare)
   await db.query("update app_private.clarity_live_credential_windows set program_kind='clarity',lease_id=$2,possible_expires_at_ms=$3 where account_id=$1",[ownerId,connectionId,start+500000])
  }
  const lease=(await db.query('select * from app_private.clarity_live_credential_windows where account_id=$1',[ownerId])).rows[0]
  await db.query('delete from app_private.clarity_live_credential_windows where account_id=$1',[ownerId])
  await unchangedAfterReject(prepare)
  await db.query("insert into app_private.clarity_live_credential_windows(account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,provider_closed_at_ms,program_kind) values($1,$2,$3,$4,$5,$6,$7,$8,$9)",[ownerId,lease.lease_id,lease.course_run_id,lease.course_day,lease.protocol_id,lease.reserved_at_ms,lease.possible_expires_at_ms,lease.provider_closed_at_ms,lease.program_kind])
  await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2)',[ownerId,now+30000])
  await unchangedAfterReject(prepare)
  await db.query('delete from app_private.coaching_direct_live_windows where account_id=$1',[ownerId])

  // Synthetic fixture mutation models a later trusted observation. It cannot
  // be used by the production API and never resets production time.
  const advanced=advanceClarityRun(run,event('observe',start+430000,run.clock.revision))
  await db.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',[ownerId,runId,advanced.clock.revision,encrypt(advanced,runId,'clarity.course.run')])
  await unchangedAfterReject(()=>confirm(offered.recovery.proof))
  await db.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',[ownerId,runId,run.clock.revision,encrypt(run,runId,'clarity.course.run')])
  const consent=(await db.query('select revision from app_private.client_ai_memory_settings where account_id=$1',[ownerId])).rows[0]
  assert.ok(consent,'fixture owner has existing consent')
  await db.query('update app_private.client_ai_memory_settings set revision=revision+1 where account_id=$1',[ownerId])
  await unchangedAfterReject(()=>confirm(offered.recovery.proof))

  // A deferred deterministic review is still raw source. Merely offering
  // S00 must not persist a repaired projection or rotate its ciphertext.
  const beforeOffer=await snapshot()
  await prepare()
  assert.deepEqual(await snapshot(),beforeOffer,'repeated preparation after consent revision changes still cannot reseal a draft')
  const pendingDraft={...draft,draftReviewProcessing:{version:'hh-coach-draft-review-processing-v1',state:'pending',
   sourceRevision:1,sourceTurnCount:draft.protocol.turns.length,processedTurnCount:0,reason:'review_unavailable'}}
  await db.query('update app_private.my_coach_protocol_drafts set payload_ciphertext=$3 where account_id=$1 and protocol_id=$2',
   [ownerId,protocolId,encrypt(pendingDraft,protocolId,'my_coach.draft')])
  const pendingBefore=await snapshot(),fresh=await prepare(),beforeConfirm=await snapshot()
  assert.deepEqual(beforeConfirm,pendingBefore,'S00 cannot persist pending review reprocessing')
  await prepare()
  assert.deepEqual(await snapshot(),pendingBefore,'pending review stays byte-for-byte intact until confirmation')
  const results=await Promise.all([confirm(fresh.recovery.proof),confirm(fresh.recovery.proof)])
  assert.deepEqual(results[0],results[1],'concurrent confirmation returns one committed owner decision')
  assert.deepEqual([results[0].clarityTime.elapsedSeconds,results[0].clarityTime.remainingSeconds],[420,780])
  assert.equal(results[0].draft.revision,2)
  assert.equal(results[0].draft.protocol.id,protocolId)
  assert.deepEqual(results[0].draft.protocol.turns,draft.protocol.turns)
  assert.equal(results[0].draft.template.templateVersion,template.templateVersion)
  const storedDraft=(await db.query('select revision,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,protocolId])).rows[0]
  const recoveredDraft=openSealed(storedDraft.payload_ciphertext,{accountId:ownerId,recordId:protocolId,field:'my_coach.draft'},config)
  assert.equal(Number(storedDraft.revision),2)
  const expectedProcessing=processCoachDraftReview(pendingDraft,template,{revision:2}).draftReviewProcessing
  assert.deepEqual(recoveredDraft.protocol.turns,draft.protocol.turns,'explicit continuation never edits retained literal source')
  assert.equal(recoveredDraft.draftReviewProcessing.sourceRevision,Number(storedDraft.revision))
  assert.deepEqual(recoveredDraft.draftReviewProcessing,expectedProcessing,'review reprocessing is committed with the acknowledged decision revision')
  assert.deepEqual(results[0].draft.draftReviewProcessing,recoveredDraft.draftReviewProcessing)
  const saved=(await db.query('select revision,payload_ciphertext,live_active from app_private.clarity_course_runs where account_id=$1 and id=$2',[ownerId,runId])).rows[0]
  const recovered=openSealed(saved.payload_ciphertext,{accountId:ownerId,recordId:runId,field:'clarity.course.run'},config)
  assert.equal(Number(saved.revision),run.clock.revision+1)
  assert.equal(saved.live_active,false)
  assert.equal(recovered.clock.days[0].status,'paused')
  assert.equal(recovered.clock.days[0].elapsedMs,420000)
  assert.deepEqual(recovered.protocolIds,run.protocolIds)
  assert.deepEqual(recovered.protocolTemplates,run.protocolTemplates)
  const after=await snapshot()
  assert.deepEqual(after.slice(1,6),beforeConfirm.slice(1,6),'no credential, quota, run binding or direct window mutation')
  assert.deepEqual(await confirm(fresh.recovery.proof),results[0])
  assert.deepEqual(await snapshot(),after,'exact replay cannot write either clock or draft again')

  // A separate synthetic owner already exhausted verified Free audio. The
  // dormant/unverified Clarity credential retains its own fences and cannot
  // debit, read or settle that provider ledger through a stale caller option.
  const probeId=randomUUID(),probe={id:probeId,claims:{sub:probeId,session_id:randomUUID()}}
  await db.query("insert into app.accounts(id,status,onboarding_state,timezone) values($1,'active','active','UTC')",[probeId])
  try{
   await db.query(`insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
    select $1,$2,$3,(at at time zone 'UTC')::date,at-interval '1 hour',at-interval '15 minutes',2700,2700 from (select clock_timestamp() at) t`,
    [probeId,randomUUID(),randomUUID()])
   const quotaRows=async()=>(await db.query('select * from app_private.coaching_free_allowance_leases where account_id=$1 order by operation_id',[probeId])).rows
   const beforeQuota=await quotaRows()
   const run=createClarityRun({id:randomUUID(),protocolIds:Array.from({length:3},()=>randomUUID()),ordinal:1,access:'free',createdAt:Date.now()-1000})
   const selection={day:1,protocolId:run.protocolIds[0],sharedAllowance:true}
   const lease=await transaction(config,probe,tx=>reserveClarityCredentialInTransaction(tx,probe,run,selection))
   assert.equal(lease.allowanceExpiresAtMs,undefined)
   assert.equal(lease.dailyAllowanceDeadlineAtMs,null)
   assert.ok(Date.parse(lease.expiresAt)>lease.now)
   assert.ok(Date.parse(lease.expiresAt)-lease.now<=1200000)
   assert.deepEqual(await quotaRows(),beforeQuota)
   await assert.rejects(()=>transaction(config,probe,tx=>reserveClarityCredentialInTransaction(tx,probe,run,selection)),{code:'CLARITY_CREDENTIAL_BUSY'})
   assert.equal((await transaction(config,actor,tx=>tx.query('select 1 from app_private.clarity_live_credential_windows where account_id=$1',[probeId]))).rowCount,0)
   const binding={leaseId:lease.leaseId,courseRunId:run.id,day:1,protocolId:run.protocolIds[0],sharedAllowance:true}
   const retire=b=>transaction(config,probe,tx=>retireClarityCredentialInTransaction(tx,probe,config,b))
   assert.equal(await retire({...binding,leaseId:randomUUID()}),false)
   assert.equal(await retire(binding),true)
   const closed=(await db.query('select * from app_private.clarity_live_credential_windows where account_id=$1',[probeId])).rows
   assert.equal(await retire(binding),true)
   assert.deepEqual((await db.query('select * from app_private.clarity_live_credential_windows where account_id=$1',[probeId])).rows,closed)
   assert.deepEqual(await quotaRows(),beforeQuota,'exact Clarity retirement cannot refund or debit unrelated Free audio')
   assert.equal(clarityRunLiveEnabled(),false,'internal storage proof cannot enable an actual provider')
   // A reviewed prior day must remain discoverable at an exhausted Free
   // audio balance; discovery changes neither the clock nor the ledger.
   const boundStart=Date.now()-86400000,boundId=randomUUID(),boundProtocols=Array.from({length:3},()=>randomUUID())
   const boundConnection=randomUUID(),boundSegment=randomUUID()
   const boundEvent=(type,atMs,expectedRevision)=>({courseRunId:boundId,protocolId:boundProtocols[0],day:1,type,atMs,expectedRevision,
    segmentId:boundSegment,connectionId:boundConnection,coachId:'mira',...(type==='begin'?{consent:{kind:'explicit_client_session_consent',
     decision:'start',protocolId:boundProtocols[0],connectionId:boundConnection,coachId:'mira',atMs,turnId:'bound:synthetic-consent'}}:{evidence:'server_observed_connected'})})
   let completedRun=beginFreeClarityRun({id:boundId,protocolIds:boundProtocols,ordinal:1,access:'free',createdAt:boundStart},boundEvent('begin',boundStart,0))
   for(let ms=10000;ms<=1200000;ms+=10000)completedRun=advanceClarityRun(completedRun,boundEvent('observe',boundStart+ms,completedRun.clock.revision))
   completedRun=await bindClarityRunTemplates(db,completedRun,{required:true})
   await transaction(config,probe,async tx=>{
    await tx.query("insert into app_private.clarity_course_runs(account_id,id,ordinal,access,revision,payload_ciphertext) values($1,$2,1,'free',$3,$4)",
     [probeId,boundId,completedRun.clock.revision,seal(completedRun,{accountId:probeId,recordId:boundId,field:'clarity.course.run'},config)])
    for(const [index,id] of boundProtocols.entries())await tx.query('insert into app_private.clarity_course_run_sessions(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[probeId,boundId,index+1,id])
    await tx.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[probeId,boundProtocols[0],
     seal({id:boundProtocols[0],reviewed:true,turns:[]},{accountId:probeId,recordId:boundProtocols[0],field:'my_coach.protocol'},config)])
   })
   const beforeBound=(await db.query('select revision,payload_ciphertext,live_active from app_private.clarity_course_runs where account_id=$1 and id=$2',[probeId,boundId])).rows
   const bound=await transaction(config,probe,tx=>readClarityBoundStart(tx,probe,config,boundId,2))
   assert.equal(bound.courseRunId,boundId)
   assert.equal(bound.protocolId,boundProtocols[1])
   assert.equal(bound.day,2)
   assert.deepEqual((await db.query('select revision,payload_ciphertext,live_active from app_private.clarity_course_runs where account_id=$1 and id=$2',[probeId,boundId])).rows,beforeBound)
   assert.deepEqual(await quotaRows(),beforeQuota)
  }finally{await db.query('delete from app.accounts where id=$1',[probeId])}
 }finally{
  envKeys.forEach((key,index)=>{if(prior[index]===undefined)delete process.env[key];else process.env[key]=prior[index]})
 }
}
