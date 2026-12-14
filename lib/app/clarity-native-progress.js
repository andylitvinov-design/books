import 'server-only'
import {transaction} from './database.js'
import {clarityNativeProtocolIds,clarityNativeProgress} from '../coaching/clarity-native-progress.mjs'

// Existing private RLS-protected Gemini allowance ledger stores provider-
// verified seconds across dates. Never credit an unknown reservation.
export async function readClarityNativeProgressInTransaction(db,actor){
 const ids=clarityNativeProtocolIds(actor.id)
 const {rows}=await db.query(`
  select protocol_id,coalesce(sum(verified_seconds),0)::int as seconds
  from app_private.coaching_free_allowance_leases
  where account_id=$1 and protocol_id=any($2::uuid[])
  group by protocol_id`,[actor.id,ids])
 return clarityNativeProgress(ids,rows)
}
export async function readClarityNativeProgress(config,actor){
 return transaction(config,actor,db=>readClarityNativeProgressInTransaction(db,actor))
}
