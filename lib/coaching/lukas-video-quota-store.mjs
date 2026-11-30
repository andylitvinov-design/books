import {planVideoStart,settleVideoReservation} from './lukas-video-quota.mjs'
import {SIMLI_TOKEN_TTL_SECONDS} from './lukas-simli-lifecycle.mjs'
/** Adapter to existing lib/app/database.js transaction(config,actor,fn).
 * Never expose these functions as unauthenticated endpoints. Actor and verified
 * provider evidence must come from trusted server integrations, not request JSON.
 * Every avatar (including owner/coach) must share this lock before activation.
 */
const LOCK_SQL="select pg_advisory_xact_lock(740125, 5638)"
const validId=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
export async function reserveLukasVideo({transaction,config,actor,googleVerified,ownerExempt=false,sessionId,providerCycle,providerEvidence,flags,overheadSeconds,issueDeadlineSeconds=null,availableWindow=null,sharedAllowance=false,target=null}) {
 if(!actor||!validId(actor.id)||googleVerified!==true)return {allowed:false,code:'AUTH_REQUIRED'}
 if(!validId(sessionId)||typeof providerCycle!=='string'||!providerCycle||providerCycle.length>100||!providerEvidence||providerEvidence.verified!==true)return {allowed:false,code:'UNAVAILABLE'}
 if(sharedAllowance&&issueDeadlineSeconds===null)return {allowed:false,code:'UNAVAILABLE'}
 return transaction(config,actor,async db=>{
   await db.query(LOCK_SQL)
   if(issueDeadlineSeconds!==null){
     const account=(await db.query('select status,onboarding_state from app.accounts where id=$1 for share',[actor.id])).rows[0]
     if(!account||account.status!=='active'||(ownerExempt!==true&&account.onboarding_state!=='active'))return {allowed:false,code:'AUTH_REQUIRED'}
   }
   const clock=(await db.query(`with c as (select clock_timestamp() as ts)
     select to_char(ts at time zone 'America/Toronto','YYYY-MM') as month_key,
     greatest(0, floor(extract(epoch from (((date_trunc('month',ts at time zone 'America/Toronto') + interval '1 month') at time zone 'America/Toronto') - ts))))::int as seconds_left,
     floor(extract(epoch from ts))::bigint as now_seconds from c`)).rows[0]
   // Reject stale, mismatched or missing provider evidence after the DB lock.
   const nowSeconds=Number(clock.now_seconds)
   if(providerEvidence.cycle!==providerCycle||!Number.isSafeInteger(providerEvidence.observedAtSeconds)||!Number.isSafeInteger(nowSeconds)||providerEvidence.observedAtSeconds>nowSeconds||nowSeconds-providerEvidence.observedAtSeconds>30||!Number.isSafeInteger(providerEvidence.cycleEndSeconds))return {allowed:false,code:'UNAVAILABLE'}
   // An unresolved reservation blocks every new provider session, across months.
   const summary=(await db.query(`select
     coalesce(sum(case when actor_id=$1 and month_key=$2 and kind='customer' then case when state='settled' then video_charged else video_reserved end else 0 end),0)::int as personal_used,
     coalesce(sum(case when provider_cycle=$3 and kind='customer' then case when state='settled' then provider_charged else provider_reserved end else 0 end),0)::int as customer_used,
     coalesce(sum(case when provider_cycle=$3 then case when state='settled' then provider_charged else provider_reserved end else 0 end),0)::int as total_used,
     coalesce(bool_or(state in ('reserved','uncertain')),false) as busy,
     coalesce(bool_or(overrun),false) as overrun
     from app_private.lukas_video_reservations`,[actor.id,clock.month_key,providerCycle])).rows[0]
   let plan=planVideoStart({...flags,googleVerified,ownerExempt,providerCycleVerified:providerEvidence.verified===true&&summary.overrun===false,busy:summary.busy,personalUsed:summary.personal_used,customerUsed:summary.customer_used,totalUsed:summary.total_used,providerRemaining:providerEvidence.remainingSeconds,secondsToMonthEnd:clock.seconds_left,secondsToCycleEnd:Math.max(0,providerEvidence.cycleEndSeconds-nowSeconds),overheadSeconds})
   if(!plan.allowed)return plan
   if(issueDeadlineSeconds!==null){
     if(!Number.isSafeInteger(issueDeadlineSeconds)||issueDeadlineSeconds<=nowSeconds||issueDeadlineSeconds>nowSeconds+30||!Number.isSafeInteger(availableWindow)||availableWindow<1)return {allowed:false,code:'UNAVAILABLE'}
     const maxWindow=Math.min(availableWindow,clock.seconds_left-(issueDeadlineSeconds-nowSeconds)-SIMLI_TOKEN_TTL_SECONDS,
       providerEvidence.cycleEndSeconds-issueDeadlineSeconds-SIMLI_TOKEN_TTL_SECONDS)
     const seconds=Math.min(plan.videoSeconds,maxWindow-overheadSeconds)
     if(seconds<1)return {allowed:false,code:'UNAVAILABLE'}
     plan={allowed:true,videoSeconds:seconds,providerReserved:seconds+overheadSeconds}
   }
   const duplicate=(await db.query(`select 1 from app_private.lukas_video_reservations where session_id=$1`,[sessionId])).rows[0]
   if(duplicate)return {allowed:false,code:'UNAVAILABLE'}
   if(sharedAllowance){
     const delay=issueDeadlineSeconds-nowSeconds+SIMLI_TOKEN_TTL_SECONDS+overheadSeconds
     const hold=(await db.query(`select result,reserved_seconds,remaining_seconds,floor(extract(epoch from expires_at))::bigint as expires_seconds
       from app_private.reserve_coaching_free_allowance($1,$1,$2,$3)`,
       [sessionId,plan.videoSeconds,delay])).rows[0]
     if(hold?.result==='busy')return {allowed:false,code:'BUSY'}
     if(hold?.result==='exhausted')return {allowed:false,code:'DAILY_QUOTA_EXHAUSTED'}
     const seconds=hold?.reserved_seconds
     const expiry=Number(hold?.expires_seconds)
     const remaining=hold?.remaining_seconds
     if(hold?.result!=='reserved'||!Number.isSafeInteger(seconds)||seconds<1||seconds>plan.videoSeconds||
       !Number.isSafeInteger(remaining)||remaining<0||remaining>2700-seconds||
       !Number.isSafeInteger(expiry)||expiry<issueDeadlineSeconds+SIMLI_TOKEN_TTL_SECONDS+seconds+overheadSeconds)
       throw Error('VIDEO_ALLOWANCE_UNVERIFIED')
     plan={allowed:true,videoSeconds:seconds,providerReserved:seconds+overheadSeconds,dailyAllowanceEnds:remaining===0}
   }
   if(issueDeadlineSeconds!==null){
     await db.query(`insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,video_reserved,provider_reserved,issue_deadline,latest_possible_end,target) values($1,$2,$3,$4,$5,'reserved',$6,$7,to_timestamp($8),to_timestamp($9),$10)`,[sessionId,actor.id,clock.month_key,providerCycle,ownerExempt===true?'owner':'customer',plan.videoSeconds,plan.providerReserved,issueDeadlineSeconds,issueDeadlineSeconds+SIMLI_TOKEN_TTL_SECONDS+plan.providerReserved,target])
   }else{
     // Legacy isolated tests / foundation only; never mint using these rows.
     await db.query(`insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,video_reserved,provider_reserved) values($1,$2,$3,$4,$5,'reserved',$6,$7)`,[sessionId,actor.id,clock.month_key,providerCycle,ownerExempt===true?'owner':'customer',plan.videoSeconds,plan.providerReserved])
   }
   return {...plan,sessionId,month:clock.month_key}
 })
}
/** Trusted provider reconciliation only; the browser stop action is not a receipt.
 * For disconnects, leave the reservation uncertain until provider end is proved.
 * A trusted server reconciler must cover logout/deleted accounts separately.
 */
export async function reconcileLukasVideo({transaction,config,actor,sessionId,receipt,sharedAllowance=false}) {
 if(!actor||!validId(actor.id)||!validId(sessionId))throw Error('AUTH_REQUIRED')
 return transaction(config,actor,async db=>{
   await db.query(LOCK_SQL)
   const row=(await db.query(`select * from app_private.lukas_video_reservations where session_id=$1 and actor_id=$2 for update`,[sessionId,actor.id])).rows[0]
   if(!row)throw Error('NOT_FOUND')
   if(row.state==='settled')return {state:'settled',videoCharged:row.video_charged,providerCharged:row.provider_charged,overrun:row.overrun}
   const next=settleVideoReservation({sessionId:row.session_id,state:row.state,videoSeconds:row.video_reserved,providerReserved:row.provider_reserved},receipt)
   if(next.state==='uncertain'){
     await db.query(`update app_private.lukas_video_reservations set state='uncertain' where session_id=$1`,[sessionId]);return {state:'uncertain'}
   }
   if(sharedAllowance&&!next.overrun&&Number.isFinite(receipt.providerEndedAtSeconds)){
     await db.query('select app_private.settle_coaching_free_allowance($1,$1,$2,to_timestamp($3))',
       [sessionId,next.videoCharged,receipt.providerEndedAtSeconds])
   }
   await db.query(`update app_private.lukas_video_reservations set state='settled',video_charged=$2,provider_charged=$3,overrun=$4,settled_at=now() where session_id=$1`,[sessionId,next.videoCharged,next.providerCharged,next.overrun])
   return {state:'settled',videoCharged:next.videoCharged,providerCharged:next.providerCharged,overrun:next.overrun}
 })
}
