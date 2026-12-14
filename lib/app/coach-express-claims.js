import 'server-only'
import {randomUUID} from 'node:crypto'
import {transaction} from './database.js'
import {PUBLIC_COACH_RAIL_IDS} from '../coaching/persona-registry.mjs'

function requirePersona(personaId){
  if(!PUBLIC_COACH_RAIL_IDS.includes(personaId))throw Error('EXPRESS_PERSONA_INVALID')
}

export async function expressClaimStatus(config,actor,personaId){
  requirePersona(personaId)
  return transaction(config,actor,async db=>{
    const result=await db.query(`
      select case when reservation_id is null then 'used'
             when reserved_until > clock_timestamp() then 'busy'
             else 'available' end as status
      from app_private.coach_express_claims where account_id=$1 and persona_id=$2
    `,[actor.id,personaId])
    return result.rows[0]?.status??'available'
  })
}

export async function reserveExpressClaim(config,actor,personaId){
  return transaction(config,actor,db=>reserveExpressClaimInTransaction(db,actor,personaId))
}

export async function reserveExpressClaimInTransaction(db,actor,personaId){
  requirePersona(personaId)
  const values=[actor.id,personaId,randomUUID()]
    // Outlast the 12s mint timeout and the entire 120s possible token window.
    // No database transaction stays open while a provider is contacted.
    const inserted=await db.query(`
      insert into app_private.coach_express_claims(account_id,persona_id,reservation_id,reserved_until)
      values($1,$2,$3,clock_timestamp()+interval '150 seconds')
      on conflict(account_id,persona_id) do nothing returning reservation_id
    `,values)
    if(inserted.rowCount)return inserted.rows[0].reservation_id
    const recovered=await db.query(`
      update app_private.coach_express_claims
      set reservation_id=$3,reserved_until=clock_timestamp()+interval '150 seconds'
      where account_id=$1 and persona_id=$2 and reserved_until<=clock_timestamp()
      returning reservation_id
    `,values)
    return recovered.rows[0]?.reservation_id??null
}

export async function confirmExpressClaim(config,actor,personaId,reservationId){
  return transaction(config,actor,db=>confirmExpressClaimInTransaction(db,actor,personaId,reservationId))
}

export async function confirmExpressClaimInTransaction(db,actor,personaId,reservationId){
  requirePersona(personaId)
  return Boolean((await db.query(`
    update app_private.coach_express_claims set reservation_id=null,reserved_until=null
    where account_id=$1 and persona_id=$2 and reservation_id=$3 and reserved_until>clock_timestamp()
    returning persona_id
  `,[actor.id,personaId,reservationId])).rowCount)
}
