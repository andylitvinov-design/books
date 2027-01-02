import {resolveLukasVideoAccess} from './lukas-video-auth.mjs'
import {reconcileExpiredCaesarVideo} from './caesar-video-reconcile.mjs'
import {parseCaesarVideoAction,startCaesarVideoSession,endCaesarVideoSession} from './lukas-video-session-coordinator.mjs'

// Server-only composition for the existing authenticated app route. The
// provider-state reader must be independently verified, never a request field
// or a feature-flag-only approximation. Without it the service cannot mint.
const statuses={INVALID_REQUEST:400,AUTH_REQUIRED:401,CONSENT_REQUIRED:403,BUSY:409,DAILY_QUOTA_EXHAUSTED:409,PERSONAL_QUOTA_EXHAUSTED:409,GLOBAL_QUOTA_EXHAUSTED:409,UNAVAILABLE:503,NOT_FOUND:404}
const result=(body,status=200)=>({status,body})
const denial=(code,noAllocation=false)=>result({allowed:false,code,...(noAllocation?{allocation:'none'}:{})},statuses[code]||503)

export function createCaesarVideoService({auth,config,transaction,consumeRate,sessionDb,ownerEmailAllowed,ownerPractitionerActive,readProviderState,mint,readHistory,readChannel,now,newId}){
  async function accountEligible(access){
    return transaction(config,access.actor,async db=>{
      const row=(await db.query('select status,onboarding_state from app.accounts where id=$1',[access.actor.id])).rows[0]
      return row?.status==='active'&&(access.ownerExempt===true||row.onboarding_state==='active')
    })
  }
  async function consumeAttempt(actor){
    await consumeRate(config,{op:'caesar-video-attempt-actor-minute',actor:actor.id},3,60)
    await consumeRate(config,{op:'caesar-video-attempt-global-minute'},12,60)
  }
  return async function handle(body){
    if(body?.action==='status'&&Object.keys(body).length===1){
      try{
        const access=await resolveLukasVideoAccess(auth,{ownerEmailAllowed,ownerPractitionerActive})
        if(!access)return denial('AUTH_REQUIRED',true)
        if(!await accountEligible(access))return denial('CONSENT_REQUIRED',true)
        const ledgers=await transaction(config,access.actor,async db=>(await db.query(
          "select to_regclass('app_private.lukas_video_reservations') is not null and "+
          "to_regclass('app_private.simli_video_free_approval') is not null as ready"
        )).rows[0]?.ready===true)
        if(!ledgers||typeof readProviderState!=='function')return denial('UNAVAILABLE',true)
        const policy=await readProviderState(access,'status')
        return policy?.approvedForConsent===true?result({allowed:true,approvedForConsent:true}):denial('UNAVAILABLE',true)
      }catch{return denial('UNAVAILABLE',true)}
    }
    const action=parseCaesarVideoAction(body)
    if(!action)return denial('INVALID_REQUEST',true)
    if(typeof readProviderState!=='function'||!sessionDb)return denial('UNAVAILABLE',true)
    let reservationAttempted=false
    try{
      const deps={body,auth,ownerEmailAllowed,ownerPractitionerActive,consumeAttempt,now,newId,mint,readHistory,readChannel,
        accountEligible,
        readProviderState:async access=>{
          if(action.action==='start'){
            const ready=await transaction(config,access.actor,async db=>Boolean((await db.query("select to_regclass('app_private.lukas_video_reservations') as ledger")).rows[0]?.ledger))
            if(!ready)return null
          }
          const state=await readProviderState(access,action.action)
          if(action.action==='start'&&sessionDb.readExpiredCaesarReservation)
            await reconcileExpiredCaesarVideo({access,state,sessionDb,now,readHistory})
          return state
        },
        reserve:async options=>{
          reservationAttempted=true
          const reservation=await sessionDb.reserve(options)
          if(reservation?.allowed===false)reservationAttempted=false
          return reservation
        },
        beginMint:options=>sessionDb.beginMint(options),markUncertain:options=>sessionDb.markUncertain(options),
        readOwnReservation:options=>sessionDb.readOwnReservation(options),reconcile:options=>sessionDb.reconcile(options)}
      const value=action.action==='start'?await startCaesarVideoSession(deps):await endCaesarVideoSession(deps)
      if(value?.allowed===true)return result(value)
      // A provider refusal or lost response after reservation is NOT proof of
      // no allocation, even if the public code is UNAVAILABLE. Keep the lease.
      const code=reservationAttempted?'UNAVAILABLE':Object.hasOwn(statuses,value?.code)?value.code:'UNAVAILABLE'
      return denial(code,action.action==='start'&&!reservationAttempted)
    }catch{
      return denial('UNAVAILABLE',action.action==='start'&&!reservationAttempted)
    }
  }
}
