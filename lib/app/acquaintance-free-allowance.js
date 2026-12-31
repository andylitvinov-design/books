import 'server-only'
import {randomUUID} from 'node:crypto'
import {AppError} from '../assessments/contracts.js'
import {isMyCoachProtocolId} from '../personal-coaching/protocol-archive.mjs'
import {consumeVerifiedAcquaintanceFreeProject,consumeNativeOwnerDirectAdmission} from '../coaching/gemini-unbilled-project.mjs'
import {transaction} from './database.js'
import {lockCourseOwner} from './course-access.js'
import {readClarityNativeProgressInTransaction} from './clarity-native-progress.js'
import {STANDARD_MODULE_SEGMENT_SECONDS,standardModuleLiveSeconds} from '../coaching/standard-module-live.mjs'
import {CLARITY_COURSE_IDS} from '../coaching/clarity-course.mjs'
import {CLARITY_NATIVE_SEGMENT_SECONDS,clarityNativeProtocolIds,clarityNativeReservationSeconds} from '../coaching/clarity-native-progress.mjs'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {sharedFreeCoachingAllowanceEnabled,reserveTrustedFreeCoachingTime,reserveUnlimitedOwnerCoachingTime,settleTrustedFreeCoachingTime} from './coaching-free-day-quota.js'

const unavailable=()=>new AppError('COACHING_FREE_DAY_UNAVAILABLE',503)
const setupSeconds=12

// One server-owned synthetic or owner-native protocol on the existing ledger.
// The lane is selected by trusted server code, never request JSON. A direct
// owner admission is not a Cloud billing proof and cannot authorize synthetic use.
export function createAcquaintanceFreeAllowance(config,actor,{env=process.env,nativeClarity=false,nativeProgram=null}={}){
 if(!sharedFreeCoachingAllowanceEnabled(config,env)||!actor?.id||actor.claims?.sub!==actor.id||
  (nativeProgram!==null&&(!['anti-stress','clarity','acquaintance','standard'].includes(nativeProgram)||nativeClarity!==(nativeProgram==='clarity'))))
  throw unavailable()
 const unlimited=nativeProgram!==null&&verifiedCoachingQuotaOwner(actor)
 if(nativeProgram!==null&&!unlimited)throw unavailable()
 let current=null,reserving=false,protocol=null,logicalCourse=null,creditedMs=0,lastSnapshot=null
 const settled=new Map()
 const reserveConnection=async({project,protocolId,maxSeconds,courseSessionId})=>{
  if(nativeClarity){
   const index=CLARITY_COURSE_IDS.indexOf(courseSessionId)
   if(index<0)throw unavailable()
   protocolId=clarityNativeProtocolIds(actor.id)[index]
  }
  if(!isMyCoachProtocolId(protocolId)||
    !Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>(nativeClarity?CLARITY_NATIVE_SEGMENT_SECONDS:nativeProgram==='standard'?STANDARD_MODULE_SEGMENT_SECONDS:180)||
    (protocol!==null&&protocol!==protocolId)||(nativeProgram==='standard'&&logicalCourse!==null&&logicalCourse!==courseSessionId)||current||reserving)throw unavailable()
  const proof=nativeProgram===null?consumeVerifiedAcquaintanceFreeProject(project):
   consumeNativeOwnerDirectAdmission(project,{owner:actor.id,program:nativeProgram})
  if(!proof)throw unavailable()
  reserving=true
  try{
   const operationId=randomUUID()
   const reservation=await transaction(config,actor,async db=>{
    let reservationSeconds=maxSeconds
    if(nativeClarity){
     // Same account lock as daily allowance; no overlapping allocation of remaining logical time.
     await lockCourseOwner(db,actor)
     reservationSeconds=clarityNativeReservationSeconds(await readClarityNativeProgressInTransaction(db,actor),courseSessionId,maxSeconds)
    }
    if(nativeProgram==='standard'){
     // Same account lock, same protocol UUID and same existing allowance ledger.
     // Count ambiguous closed/expired leases conservatively; never reset a logical window.
     await lockCourseOwner(db,actor)
     const used=Number((await db.query('select coalesce(sum(coalesce(verified_seconds,reserved_seconds)),0)::int as seconds from app_private.coaching_free_allowance_leases where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows[0]?.seconds)
     const logicalLimit=standardModuleLiveSeconds(courseSessionId)
     if(!Number.isInteger(used)||used<0||used>=logicalLimit)throw unavailable()
     reservationSeconds=Math.min(maxSeconds,logicalLimit-used)
    }
    const reserved=unlimited?await reserveUnlimitedOwnerCoachingTime(db,actor,operationId,protocolId,reservationSeconds,{startDelaySeconds:setupSeconds}):await reserveTrustedFreeCoachingTime(db,operationId,protocolId,reservationSeconds,{withReservation:true,withSnapshot:true,startDelaySeconds:setupSeconds})
    // Waiting for the owner lock must not outlive the selected lane admission.
    // Throw inside the same transaction so a stale admission rolls back.
    if(Date.now()>proof.expiresAtMs)throw unavailable()
    return reserved
   })
   const startedAtMs=reservation.expiresAtMs-(reservation.reservedSeconds+setupSeconds)*1000
   if(!Number.isSafeInteger(startedAtMs)||startedAtMs<=0)throw unavailable()
   current=Object.freeze({operationId,protocolId,...reservation,startedAtMs,admissionExpiresAtMs:proof.expiresAtMs})
   protocol=protocolId
   if(nativeProgram==='standard')logicalCourse=courseSessionId
   lastSnapshot=Object.freeze(unlimited?{accountId:actor.id,available:true,unlimited:true,remainingSeconds:null,busy:true}:{accountId:actor.id,available:true,
    remainingSeconds:reservation.remainingSeconds+reservation.reservedSeconds,resetAt:reservation.resetAt,timezone:reservation.timezone,busy:true})
   return current
  }finally{reserving=false}
 }
 const settleConnection=async(binding,receipt)=>{
  if(settled.has(binding)){
   const prior=settled.get(binding)
   if(prior.receipt!==JSON.stringify(receipt))throw unavailable()
   return prior.pending
  }
  if(!binding||binding!==current)throw unavailable()
  const pending=(async()=>{
   // A missing/ambiguous actual upstream close cannot authorize a new socket
   // or refund a potentially still active connection.
   if(receipt===null){lastSnapshot=null;return false}
   if(!receipt||Object.keys(receipt).some(key=>!['elapsedMs','observedEndMs'].includes(key))||
     !Number.isSafeInteger(receipt.elapsedMs)||receipt.elapsedMs<0||
     receipt.elapsedMs>binding.reservedSeconds*1000||
     !Number.isSafeInteger(receipt.observedEndMs)||receipt.observedEndMs<binding.startedAtMs||
     receipt.observedEndMs>binding.expiresAtMs)throw unavailable()
   const total=creditedMs+receipt.elapsedMs
   if(!Number.isSafeInteger(total))throw unavailable()
   // Fractional carry is per protocol, not a new rounding charge on reconnect.
   const seconds=Math.ceil(total/1000)-Math.ceil(creditedMs/1000)
   const result=await transaction(config,actor,db=>
    settleTrustedFreeCoachingTime(db,binding.operationId,binding.protocolId,seconds*1000,{observedEndMs:receipt.observedEndMs}))
   if(!['settled','replayed'].includes(result)){lastSnapshot=null;return false}
   creditedMs=total
   current=null
   lastSnapshot=Object.freeze(unlimited?{accountId:actor.id,available:true,unlimited:true,remainingSeconds:null,busy:false}:{accountId:actor.id,available:true,
    remainingSeconds:binding.remainingSeconds+binding.reservedSeconds-seconds,resetAt:binding.resetAt,timezone:binding.timezone,busy:false})
   return true
  })().catch(error=>{lastSnapshot=null;throw error})
  settled.set(binding,{receipt:JSON.stringify(receipt),pending})
  return pending
 }
 return Object.freeze({reserveConnection,settleConnection,snapshot:()=>lastSnapshot&&{...lastSnapshot}})
}
