import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {openSealed} from '../../lib/app/crypto.js'
import {updateClientMemoryConsent} from '../../lib/app/client-memory-store.js'
import {withMyCoachMini,readSavedMyCoachMini} from '../../lib/app/personal-coaching.js'
import {reserveTrustedFreeCoachingTime,settleTrustedFreeCoachingTime,directCoachingWindowActive,readTrustedFreeCoachingAllowance} from '../../lib/app/coaching-free-day-quota.js'
import {createMiniLiveService} from '../../lib/coaching/anti-stress-mini-live-service.mjs'
import {authoredProtocolTemplates} from '../../lib/coaching/protocol-template-seed.mjs'
import {AppError} from '../../lib/assessments/contracts.js'

// Called only by the existing disposable loopback PostgreSQL/RLS harness.
// Provider admission and observations are synthetic. The sealed writer,
// registry, HMAC S00, account locks and RLS are production code. The Free ledger
// is seeded only as a negative fixture: private Mini must leave it unchanged.
// This helper cannot open a provider connection or modify a production DB.
export async function verifyAntiStressMiniLive(db,url){
 const parsed=new URL(url)
 assert.equal(process.env.CI,'true')
 assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
 assert.equal(process.env.HH_CLIENT_MEMORY_TEST_APPLY_PROPOSALS,'synthetic-only')
 assert.equal(Boolean(process.env.VERCEL),false)
 assert.ok(['127.0.0.1','localhost'].includes(parsed.hostname))
 assert.equal(parsed.pathname,'/hh_client_memory_test')
 const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic-mini-live'}
 const oldRegistry=process.env.HH_PROTOCOL_REGISTRY_ENABLED
 const oldAllowance=process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED
 process.env.HH_PROTOCOL_REGISTRY_ENABLED='true'
 process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED='true'
 const template=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='anti_stress_mini').template
 let passes=0
 const check=(label,actual,expected)=>{assert.deepEqual(actual,expected,label);passes++}
 const rejects=async(label,work,code)=>{await assert.rejects(work,{code},label);passes++}
 const owners=[]
 async function fixture(){
  const actor={id:randomUUID(),claims:{session_id:randomUUID()}}
  actor.claims.sub=actor.id;owners.push(actor.id)
  await db.query("insert into app.accounts(id,status,onboarding_state,timezone) values($1,'active','active','UTC')",[actor.id])
  const saved=await updateClientMemoryConsent(config,actor,{operationId:randomUUID(),expectedRevision:0,
   values:{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:true}})
  let eligible=true,consentRevision=saved.settings.revision
  const serviceFor=(who=actor)=>createMiniLiveService({actor:who,sharedAllowance:true,key:config.encryptionKey,uuid:randomUUID,
   withRecord:(selection,work,options)=>withMyCoachMini(config,who,selection,work,options),
   admit:()=>{if(!eligible)throw new AppError('MINI_SESSION_UNAVAILABLE',503);return {provider:'gemini_live',model:'gemini-3.8-live',apiKey:'synthetic-never-sent'}},
   reserve:()=>{throw Error('PRIVATE_MINI_FREE_RESERVE')},
   settle:()=>{throw Error('PRIVATE_MINI_FREE_SETTLE')},
   hasWindow:()=>{throw Error('PRIVATE_MINI_FREE_READ')},directWindow:directCoachingWindowActive})
  const service=serviceFor()
  const prepare=()=>service.prepare({action:'prepare',personaId:'mira',locale:'en'})
  const confirm=async()=>{
   const {recovery}=await prepare()
   return service.start({action:'start',recovery,consent:true,voiceConsent:true})
  }
  async function optout(){
   const saved=await updateClientMemoryConsent(config,actor,{operationId:randomUUID(),expectedRevision:consentRevision,values:{memory_enabled:false}})
   consentRevision=saved.settings.revision
  }
  async function regrant(values={memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:true}){
   const saved=await updateClientMemoryConsent(config,actor,{operationId:randomUUID(),expectedRevision:consentRevision,values})
   consentRevision=saved.settings.revision
  }
  return {actor,service,serviceFor,prepare,confirm,optout,regrant,eligible:value=>{eligible=value}}
 }
 const counts=async actor=>{
  const {rows:[row]}=await db.query('select (select count(*)::int from app_private.personal_coaching_sessions where account_id=$1) as records,(select count(*)::int from app_private.coaching_free_allowance_leases where account_id=$1) as leases,(select count(*)::int from app_private.coaching_free_allowance_accounts where account_id=$1) as accounts',[actor.id])
  return row
 }
 const row=async actor=>(await db.query('select revision,payload_ciphertext from app_private.personal_coaching_sessions where account_id=$1',[actor.id])).rows[0]??null
 const encryptedRecord=async(actor,protocolId)=>{
  const stored=await row(actor)
  if(!stored)return null
  const envelope=openSealed(stored.payload_ciphertext,{accountId:actor.id,recordId:actor.id,field:'personal.coaching'},config)
  const ciphertext=envelope.myCoachMiniCiphertexts?.[protocolId]
  return ciphertext?openSealed(ciphertext,{accountId:actor.id,recordId:protocolId,field:'my_coach.anti_stress_mini'},config):null
 }
 const freeRows=async actor=>({
  accounts:(await db.query('select * from app_private.coaching_free_allowance_accounts where account_id=$1 order by account_id',[actor.id])).rows,
  leases:(await db.query('select * from app_private.coaching_free_allowance_leases where account_id=$1 order by operation_id',[actor.id])).rows
 })
 try{
  const denied=await fixture()
  denied.eligible(false)
  await rejects('closed provider admission before owner storage',denied.prepare,'MINI_SESSION_UNAVAILABLE')
  check('closed admission creates no row, clock or quota',await counts(denied.actor),{records:0,leases:0,accounts:0})
  denied.eligible(true)
  const ready=await denied.confirm()
  check('S00 confirm has no deadline',ready.deadlineAt,null)
  check('S00 confirm has no protocol result',ready.view,null)
  check('S00 and confirmation remain metadata-only',await counts(denied.actor),{records:0,leases:0,accounts:0})
  check('S00 pins the actual published Mini180 template',ready.templateVersion,template.templateVersion)
  await rejects('untrusted forged S00 cannot create a row',()=>denied.service.start({action:'start',
   recovery:{...ready.recovery,proof:ready.recovery.proof.replace(/.$/,ready.recovery.proof.endsWith('0')?'1':'0')},consent:true,voiceConsent:true}),'MINI_SESSION_CONFLICT')

  const busyId=randomUUID(),busyProtocol=randomUUID()
  await transaction(config,denied.actor,tx=>reserveTrustedFreeCoachingTime(tx,busyId,busyProtocol,180))
  const busyBefore=await freeRows(denied.actor),privateBusyConnection={...ready,connectionId:randomUUID()}
  await denied.service.reserveConnection(privateBusyConnection)
  await denied.service.authorize(privateBusyConnection,{opening:true})
  check('an active Free lease does not block the private Mini clock',(await encryptedRecord(denied.actor,ready.protocolId)).connectionId,privateBusyConnection.connectionId)
  await denied.service.finish(privateBusyConnection)
  await denied.service.releaseConnection(privateBusyConnection,{elapsedMs:0})
  check('private begin and verified close leave active Free rows byte-identical',await freeRows(denied.actor),busyBefore)
  await transaction(config,denied.actor,tx=>settleTrustedFreeCoachingTime(tx,busyId,busyProtocol,0))

  const exhausted=await fixture(),exhaustedEntry=await exhausted.confirm(),usedId=randomUUID(),usedProtocol=randomUUID()
  // Seed completed historical use, not a new live reservation. The real
  // reservation correctly caps seconds at local midnight, so it cannot
  // reliably manufacture an exhausted 2700s fixture late in the day.
  // This disposable DB pattern is shared with the Free exclusions test.
  await db.query("insert into app_private.coaching_free_allowance_accounts(account_id,timezone) values($1,'UTC')",[exhausted.actor.id])
  await db.query(`insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
   select $1,$2,$3,(at at time zone 'UTC')::date,at-interval '1 hour',at-interval '15 minutes',2700,2700 from (select clock_timestamp() at) t`,
   [exhausted.actor.id,usedId,usedProtocol])
  check('exhausted fixture has zero remaining Free seconds',(await readTrustedFreeCoachingAllowance(config,exhausted.actor)).remainingSeconds,0)
  const usedBefore=await freeRows(exhausted.actor),privateExhaustedConnection={...exhaustedEntry,connectionId:randomUUID()}
  check('fixture has consumed the full Free daily balance',Number(usedBefore.leases[0].verified_seconds),2700)
  await exhausted.service.reserveConnection(privateExhaustedConnection)
  const exhaustedBinding=await exhausted.service.authorize(privateExhaustedConnection,{opening:true})
  check('exhausted Free balance leaves private Mini180 unchanged',exhaustedBinding.deadlineAt-(await encryptedRecord(exhausted.actor,exhaustedEntry.protocolId)).startedAt,180000)
  await exhausted.service.releaseConnection(privateExhaustedConnection,{elapsedMs:0})
  const exhaustedContinue=await exhausted.confirm(),exhaustedNext={...exhaustedContinue,connectionId:randomUUID()}
  await exhausted.service.reserveConnection(exhaustedNext)
  check('private reconnect preserves the first independent deadline',(await exhausted.service.authorize(exhaustedNext)).deadlineAt,exhaustedBinding.deadlineAt)
  await exhausted.service.finish(exhaustedNext);await exhausted.service.releaseConnection(exhaustedNext,{elapsedMs:0})
  check('private start, reconnect and close cannot mutate exhausted Free rows',await freeRows(exhausted.actor),usedBefore)

  const cancelled=await fixture(),cancelledEntry=await cancelled.confirm()
  let checks=0
  await rejects('client loss during private begin rolls back owner transaction',()=>cancelled.service.reserveConnection({...cancelledEntry,connectionId:randomUUID()},{canOpen:()=>++checks<3}),'MINI_SESSION_CONFLICT')
  check('rollback leaves no Mini clock or Free ledger rows',await counts(cancelled.actor),{records:0,leases:0,accounts:0})

  const owner=await fixture(),entry=await owner.confirm(),connection={...entry,connectionId:randomUUID()}
  const before=Date.now()
  const window=await owner.service.reserveConnection(connection)
  const binding=await owner.service.authorize(connection,{opening:true})
  const record=await encryptedRecord(owner.actor,entry.protocolId)
  check('real encrypted record retains the canonical owner',record.ownerId,owner.actor.id)
  check('real encrypted record retains the actual template',record.binding.templateVersion,template.templateVersion)
  check('real encrypted begin is exactly180 seconds',record.deadlineAt-record.startedAt,180000)
  assert.ok(record.startedAt>=before&&record.startedAt<=Date.now());passes++
  check('first actual ACK exposes that same deadline',binding.deadlineAt,record.deadlineAt)
  check('private connection retains the original Mini deadline',window.providerDeadlineAt,record.deadlineAt)
  check('private connection has no Free daily stop',window.dailyAllowanceDeadlineAtMs,null)
  check('the sealed record holds unresolved private provider closure',record.live.providerClosure,'pending')
  check('one private begin creates no Free allowance rows',await counts(owner.actor),{records:1,leases:0,accounts:0})
  check('no raw turns are exposed by the owner view',Object.hasOwn(binding.view,'turns'),false)
  check('unanswered Mini has no invented Daybook result',binding.view.daybook,null)
  const savedRow=await row(owner.actor)
  await rejects('replaying start cannot allocate a second owner clock',()=>owner.service.reserveConnection({...entry,connectionId:randomUUID()}),'MINI_SESSION_BUSY')
  check('replay leaves the sealed row byte-identical',await row(owner.actor),savedRow)

  const other=await fixture()
  const visible=await transaction(config,other.actor,tx=>tx.query('select account_id from app_private.personal_coaching_sessions where account_id=$1',[owner.actor.id]))
  check('RLS hides another owner sealed Mini',visible.rows,[])
  const hiddenQuota=await transaction(config,other.actor,tx=>tx.query('select operation_id from app_private.coaching_free_allowance_leases where account_id=$1',[exhausted.actor.id]))
  check('RLS hides another owner common allowance',hiddenQuota.rows,[])
  check('public owner reader cannot resolve another owner Mini',await readSavedMyCoachMini(config,other.actor,{runId:entry.runId,protocolId:entry.protocolId}),null)
  await rejects('different login cannot reuse the active binding',()=>owner.serviceFor({...owner.actor,claims:{...owner.actor.claims,session_id:randomUUID()}}).authorize(connection),'MINI_SESSION_CONFLICT')
  await rejects('another owner cannot reuse the signed S00',()=>other.service.start({action:'start',recovery:entry.recovery,consent:true,voiceConsent:true}),'MINI_SESSION_CONFLICT')

  await owner.service.releaseConnection(connection,{elapsedMs:0})
  check('verified native close clears only the private connection hold',(await encryptedRecord(owner.actor,entry.protocolId)).live.providerClosure,'verified')
  check('verified native close never allocates Free rows',await counts(owner.actor),{records:1,leases:0,accounts:0})
  const continued=await owner.confirm()
  check('fresh owner S00 offers continuation',continued.recovery.mode,'continue')
  check('continuation uses the exact same protocol',continued.protocolId,entry.protocolId)
  check('continuation preserves the original server deadline',continued.deadlineAt,record.deadlineAt)
  assert.ok(continued.recovery.remainingSeconds<=180);passes++
  const next={...continued,connectionId:randomUUID()}
  await owner.service.reserveConnection(next)
  check('new socket does not reset the saved deadline',(await encryptedRecord(owner.actor,entry.protocolId)).deadlineAt,record.deadlineAt)
  await owner.service.releaseConnection(next,null)
  check('ambiguous native close retains its private hold',(await encryptedRecord(owner.actor,entry.protocolId)).live.providerClosure,'pending')
  const afterAmbiguous=await owner.prepare(),held=await row(owner.actor)
  await rejects('held ambiguous private capacity blocks continuation',()=>owner.service.start({action:'start',recovery:afterAmbiguous.recovery,consent:true,voiceConsent:true}),'MINI_SESSION_BUSY')
  check('blocked continuation leaves encrypted history unchanged',await row(owner.actor),held)
  await owner.service.releaseConnection(next,{elapsedMs:0})
  check('late verified close releases that same private hold',(await encryptedRecord(owner.actor,entry.protocolId)).live.providerClosure,'verified')
  check('ambiguous and normal closure never touch Free accounting',await freeRows(owner.actor),{accounts:[],leases:[]})

  const toggled=await fixture(),oldEpochEntry=await toggled.confirm(),oldEpochConnection={...oldEpochEntry,connectionId:randomUUID()}
  await toggled.service.reserveConnection(oldEpochConnection)
  await toggled.service.recordTurn(oldEpochConnection,{operationId:randomUUID(),input:'Synthetic old-epoch private answer',output:''})
  await toggled.service.releaseConnection(oldEpochConnection,null)
  await toggled.optout()
  await toggled.regrant({memory_enabled:true})
  await rejects('memory-only regrant does not restore sensitive or third-party consent',toggled.prepare,'MEMORY_CONSENT_REQUIRED')
  // This synthetic owner explicitly re-approves all three required purposes.
  // Re-enabling memory alone must never imply the two additional consents.
  await toggled.regrant()
  const freshEpoch=await toggled.prepare()
  check('new consent never exposes an old private Mini in recovery',freshEpoch.recovery.mode,'start')
  assert.doesNotMatch(JSON.stringify(freshEpoch),/Synthetic old-epoch private answer/);passes++
  await rejects('regrant cannot erase ambiguous private capacity',()=>toggled.service.start({action:'start',recovery:freshEpoch.recovery,consent:true,voiceConsent:true}),'MINI_SESSION_BUSY')
  check('private capacity survives consent change without Free rows',await freeRows(toggled.actor),{accounts:[],leases:[]})

  const revoked=await fixture(),revokedEntry=await revoked.confirm(),revokedConnection={...revokedEntry,connectionId:randomUUID()}
  await revoked.service.reserveConnection(revokedConnection)
  const beforeRevoke=await row(revoked.actor)
  await revoked.optout()
  await rejects('revoked memory vetoes active native authorization',()=>revoked.service.authorize(revokedConnection),'MEMORY_CONSENT_REQUIRED')
  await rejects('revoked consent cannot append observed private turns',()=>revoked.service.recordTurn(revokedConnection,{operationId:randomUUID(),input:'Synthetic private answer',output:''}),'MEMORY_CONSENT_REQUIRED')
  check('revocation creates no new private content',await row(revoked.actor),beforeRevoke)
  check('revoked Mini is hidden from the owner result reader',await readSavedMyCoachMini(config,revoked.actor,{runId:revokedEntry.runId,protocolId:revokedEntry.protocolId}),null)
  await revoked.service.abandonBeforeProvider(revokedConnection)
  check('known pre-provider abandonment after opt-out removes only that pristine Mini',await encryptedRecord(revoked.actor,revokedEntry.protocolId),null)
  check('known pre-provider abandonment never touches Free accounting',await freeRows(revoked.actor),{accounts:[],leases:[]})
  console.log('Mini180 PostgreSQL acceptance PASS '+passes+' assertions; actual encrypted writer, canonical registry, independent private closure and unchanged Free allowance/RLS; synthetic private admission only; actual MyCoach admission remains unavailable; no provider calls')
  return passes
 }finally{
  if(oldRegistry===undefined)delete process.env.HH_PROTOCOL_REGISTRY_ENABLED;else process.env.HH_PROTOCOL_REGISTRY_ENABLED=oldRegistry
  if(oldAllowance===undefined)delete process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED;else process.env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED=oldAllowance
  await closeDatabase()
 }
}
