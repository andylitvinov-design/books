import 'server-only'
import {randomUUID} from 'node:crypto'
import {transaction} from './database.js'
import {reserveExpressClaimInTransaction,confirmExpressClaimInTransaction} from './coach-express-claims.js'
import {COACH_EXPRESS_SECONDS,COACH_EXPRESS_SETUP_SECONDS} from '../coaching/coach-express-intro.mjs'
const unavailable=()=>Error('EXPRESS_RELAY_UNAVAILABLE')

// Express currently has no registered eligible Gemini Live Free admission.
// Product entitlement and a stale sharedAllowance option cannot meter a
// private/null provider; its independent 120s/session and lifetime caps remain.
export function takeExpressConnection(config,actor,{personaId,sessionId,locale},{admin=false}={}){
  return transaction(config,actor,async db=>{
    // Serialize the missing-row case as well as reconnects across server processes.
    await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['coach-express:'+actor.id+':'+personaId])
    const identity=[actor.id,personaId]
    const old=(await db.query(`
      select session_id,locale,connection_id,deadline_at>clock_timestamp() as live
      from app_private.coach_express_relay_sessions where account_id=$1 and persona_id=$2 for update
    `,identity)).rows[0]
    const connectionId=randomUUID()
    let result
    if(old?.session_id===sessionId){
      if(!old.live||old.locale!==locale||old.connection_id)throw unavailable()
      result=await db.query(`
        update app_private.coach_express_relay_sessions set connection_id=$3
        where account_id=$1 and persona_id=$2 and deadline_at>clock_timestamp()
        returning floor(extract(epoch from deadline_at)*1000)::bigint as deadline,activated
      `,[...identity,connectionId])
    }else{
      if(old?.live)throw unavailable()
      const claim=admin?null:await reserveExpressClaimInTransaction(db,actor,personaId)
      if(!admin&&!claim)throw unavailable()
      result=await db.query(`
        insert into app_private.coach_express_relay_sessions(account_id,persona_id,session_id,locale,deadline_at,claim_id,connection_id)
        values($1,$2,$3,$4,clock_timestamp()+$7::integer*interval '1 second',$5,$6)
        on conflict(account_id,persona_id) do update set session_id=excluded.session_id,locale=excluded.locale,
          deadline_at=excluded.deadline_at,claim_id=excluded.claim_id,connection_id=excluded.connection_id,activated=false
        returning floor(extract(epoch from deadline_at)*1000)::bigint as deadline,activated
      `,[...identity,sessionId,locale,claim,connectionId,COACH_EXPRESS_SETUP_SECONDS])
    }
    if(!result.rowCount)throw unavailable()
    const deadlineAt=Number(result.rows[0].deadline)
    if(!Number.isSafeInteger(deadlineAt))throw unavailable()
    return {personaId,sessionId,connectionId,activated:result.rows[0].activated,deadlineAt}
  })
}

export function activateExpressConnection(config,actor,binding){
  return transaction(config,actor,async db=>{
    const ids=[actor.id,binding.personaId,binding.sessionId,binding.connectionId]
    const row=(await db.query(`
      select activated,claim_id,floor(extract(epoch from deadline_at)*1000)::bigint as deadline from app_private.coach_express_relay_sessions
      where account_id=$1 and persona_id=$2 and session_id=$3 and connection_id=$4 and deadline_at>clock_timestamp() for update
    `,ids)).rows[0]
    if(!row)throw unavailable()
    if(row.activated)return Number(row.deadline)
    if(row.claim_id&&!await confirmExpressClaimInTransaction(db,actor,binding.personaId,row.claim_id))throw unavailable()
    // Start the conversation clock only after upstream setup. Reconnects keep the first deadline.
    const started=await db.query(`update app_private.coach_express_relay_sessions
      set activated=true,deadline_at=clock_timestamp()+$5::integer*interval '1 second'
      where account_id=$1 and persona_id=$2 and session_id=$3 and connection_id=$4 and deadline_at>clock_timestamp()
      returning floor(extract(epoch from deadline_at)*1000)::bigint as deadline`,[...ids,COACH_EXPRESS_SECONDS])
    if(!started.rowCount)throw unavailable()
    return Number(started.rows[0].deadline)
  })
}

export function releaseExpressConnection(config,actor,binding){
  return transaction(config,actor,db=>db.query(`
    update app_private.coach_express_relay_sessions set connection_id=null
    where account_id=$1 and persona_id=$2 and session_id=$3 and connection_id=$4
  `,[actor.id,binding.personaId,binding.sessionId,binding.connectionId]))
}
