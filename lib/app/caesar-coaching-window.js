import 'server-only'
import {AppError,requireUUID} from '../assessments/contracts.js'

export async function claimCaesarVoiceWindow(db,actor,{sessionId,protocolId}){
 const values=[requireUUID(actor?.id),requireUUID(sessionId),requireUUID(protocolId)]
 const row=(await db.query(`select reserved_at_ms,expires_at_ms
  from app_private.claim_caesar_paired_voice_window($1,$2,$3)`,values)).rows[0]
 const reservedAtMs=Number(row?.reserved_at_ms),expiresAtMs=Number(row?.expires_at_ms)
 if(!Number.isSafeInteger(reservedAtMs)||reservedAtMs<=0||!Number.isSafeInteger(expiresAtMs)||
   expiresAtMs<=reservedAtMs||expiresAtMs-reservedAtMs>1750000)
  throw new AppError('CAESAR_VOICE_WINDOW_UNAVAILABLE',409)
 return {reservedAtMs,expiresAtMs}
}
