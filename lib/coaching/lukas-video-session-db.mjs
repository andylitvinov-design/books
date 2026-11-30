import {reserveLukasVideo,reconcileLukasVideo} from './lukas-video-quota-store.mjs'
const lock='select pg_advisory_xact_lock(740125, 5638)'
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
const safe=(access,sessionId)=>access?.googleVerified===true&&uuid(access.actor?.id)&&uuid(sessionId)
/** Bind the coordinator to the existing server transaction and the private
 * migration. No browser can call these adapters directly. A start marks its
 * one-time mint attempt atomically, before the provider receives a request. */
export function createLukasSessionDb({transaction,config,sharedAllowance=true,target=null}){
 async function owned(access,sessionId,fn){
   if(!safe(access,sessionId))throw Error('AUTH_REQUIRED')
   return transaction(config,access.actor,async db=>{await db.query(lock);return fn(db)})
 }
 function settleExpiredCaesarReservation({access,sessionId,receipt}){
   if(!safe(access,sessionId))throw Error('AUTH_REQUIRED')
   if(receipt!==null&&(receipt?.verified!==true||receipt.ended!==true||receipt.sessionId!==sessionId))throw Error('INVALID_PROVIDER_RECEIPT')
   return transaction(config,access.actor,db=>db.query(`select app_private.reconcile_expired_caesar_video(
     $1,$2,$3,to_timestamp($4::float8))`,[sessionId,receipt?.videoSeconds??null,receipt?.providerSeconds??null,receipt?.providerEndedAtSeconds??null]))
 }
 function readOwnReservation({access,sessionId}){
   return owned(access,sessionId,async db=>{
     const r=(await db.query(`select session_id,state,video_reserved,provider_reserved,video_charged,provider_charged,floor(extract(epoch from created_at))::bigint as created_seconds,floor(extract(epoch from latest_possible_end))::bigint as latest_seconds,mint_attempted_at is not null as mint_attempted from app_private.lukas_video_reservations where session_id=$1 and actor_id=$2 and ($3::text is null or target=$3)`,[sessionId,access.actor.id,target])).rows[0]
     if(!r)return null
     return {sessionId:r.session_id,state:r.state,videoSeconds:r.video_reserved,providerReserved:r.provider_reserved,videoCharged:r.video_charged,providerCharged:r.provider_charged,createdAtSeconds:Number(r.created_seconds),latestPossibleEndSeconds:r.latest_seconds==null?null:Number(r.latest_seconds),mintAttempted:r.mint_attempted===true}
   })
 }
 return {
   reserve:({access,sessionId,providerState,issueDeadlineSeconds,availableWindow})=>reserveLukasVideo({transaction,config,actor:access.actor,googleVerified:access.googleVerified,ownerExempt:access.ownerExempt===true,sessionId,providerCycle:providerState.providerCycle,
     providerEvidence:{verified:providerState.providerCycleVerified===true,cycle:providerState.providerCycle,observedAtSeconds:providerState.observedAtSeconds,cycleEndSeconds:providerState.cycleEndSeconds,remainingSeconds:providerState.providerRemaining},
     flags:{enabled:providerState.freeOnly===true,privacyApproved:providerState.contract?.privacyApproved===true,hardStopVerified:providerState.contract?.freeHardStopVerified===true,sharedLedgerVerified:providerState.contract?.sharedStartsVerified===true},overheadSeconds:providerState.overheadSeconds,issueDeadlineSeconds,availableWindow,sharedAllowance,target}),
   beginMint:({access,sessionId,issueDeadlineSeconds})=>owned(access,sessionId,async db=>{
     const check=sharedAllowance?` and exists(select 1 from app_private.coaching_free_allowance_leases hold
       where hold.account_id=$2 and hold.operation_id=$1 and hold.protocol_id=$1 and hold.verified_seconds is null
        and hold.expires_at>=video.latest_possible_end and hold.reserved_seconds>=video.video_reserved)`:''
     const r=await db.query(`update app_private.lukas_video_reservations video set mint_attempted_at=clock_timestamp(),state='uncertain' where session_id=$1 and actor_id=$2 and state='reserved' and mint_attempted_at is null and issue_deadline=to_timestamp($3) and issue_deadline>clock_timestamp()${check} returning session_id`,[sessionId,access.actor.id,issueDeadlineSeconds])
     return r.rows[0]?.session_id===sessionId
   }),
   readExpiredCaesarReservation:({access})=>{
     if(access?.googleVerified!==true||!uuid(access.actor?.id))throw Error('AUTH_REQUIRED')
     return transaction(config,access.actor,async db=>{
       const row=(await db.query(`select session_id,video_reserved,provider_reserved,
         floor(extract(epoch from created_at))::float8 as created_seconds,
         ceil(extract(epoch from latest_possible_end))::float8 as latest_seconds,
         mint_attempted_at is not null as mint_attempted
         from app_private.lukas_video_reservations
         where target='coach' and state in ('reserved','uncertain') and latest_possible_end<=clock_timestamp()`)).rows[0]
       return row?{sessionId:row.session_id,videoSeconds:row.video_reserved,providerReserved:row.provider_reserved,
         createdAtSeconds:row.created_seconds,latestPossibleEndSeconds:row.latest_seconds,mintAttempted:row.mint_attempted}:null
     })
   },
   settleExpiredCaesarReservation,
   markUncertain:({access,sessionId,tokenIssued=false,stopRequested=false})=>owned(access,sessionId,async db=>{
     if(target==='coach'&&tokenIssued){
       const {rows}=await db.query(`update app_private.lukas_video_reservations
         set simli_token_issued_at=clock_timestamp()
         where session_id=$1 and actor_id=$2 and target='coach' and state='uncertain'
           and mint_attempted_at is not null and simli_token_issued_at is null and client_stop_requested_at is null
           and issue_deadline>=clock_timestamp()
         returning session_id`,[sessionId,access.actor.id])
       if(rows[0]?.session_id!==sessionId)throw Error('MINT_RECEIPT_UNAVAILABLE')
       return
     }
     if(target==='coach'&&stopRequested){
       await db.query(`update app_private.lukas_video_reservations set state='uncertain',
         client_stop_requested_at=coalesce(client_stop_requested_at,clock_timestamp())
         where session_id=$1 and actor_id=$2 and target='coach' and state in ('reserved','uncertain')`,[sessionId,access.actor.id])
       return
     }
     // Keep the original conservative deadline and any mint evidence intact.
     await db.query(`update app_private.lukas_video_reservations set state='uncertain' where session_id=$1 and actor_id=$2 and state in ('reserved','uncertain')`,[sessionId,access.actor.id])
   }),
   readOwnReservation,
   async reconcile({access,sessionId,receipt}){
     if(!safe(access,sessionId))throw Error('AUTH_REQUIRED')
     if(target!=='coach')return reconcileLukasVideo({transaction,config,actor:access.actor,sessionId,receipt,sharedAllowance})
     await settleExpiredCaesarReservation({access,sessionId,receipt})
     return await readOwnReservation({access,sessionId})??{state:'uncertain'}
   }
 }
}
