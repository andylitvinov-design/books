import {createHmac,timingSafeEqual} from 'node:crypto'
import {CAESAR_VIDEO_MAX_SECONDS} from './lukas-simli-lifecycle.mjs'

const id=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)
const usableKey=key=>Buffer.isBuffer(key)&&key.length===32
const sign=(key,account,content)=>createHmac('sha256',key).update(JSON.stringify(['hh/caesar/motion/v1',account,content])).digest('base64url')

// Created only by a locked Caesar voice admission. A ticket does not approve
// vendor use or permit any speech to be sent. It never enters a URL.
export function caesarVoiceTicket({key,account,selection,binding,remainingMs,enabled,now=Date.now()}){
 if(enabled!==true||selection?.personaId!=='caesar'||!usableKey(key)||!id(account)||
    !id(binding?.operationId)||!id(binding.protocolId)||!Number.isSafeInteger(binding.expiresAtMs)||
    !Number.isSafeInteger(binding.reservedSeconds)||binding.reservedSeconds<1||
    !Number.isSafeInteger(remainingMs)||remainingMs<1000||remainingMs>binding.reservedSeconds*1000||
    remainingMs>CAESAR_VIDEO_MAX_SECONDS*1000||!Number.isSafeInteger(now))return null
 const deadline=Math.min(now+remainingMs,binding.expiresAtMs)
 if(deadline<=now)return null
 const content=[binding.operationId,binding.protocolId,deadline].join('.')
 return content+'.'+sign(key,account,content)
}

export async function readCaesarVoiceWindow(db,key,account,ticket,now=Date.now()){
 if(!usableKey(key)||!id(account)||typeof ticket!=='string'||ticket.length>160||!Number.isSafeInteger(now))return null
 const [operation,protocol,expiry,mac,...extra]=ticket.split('.')
 if(extra.length||!id(operation)||!id(protocol)||!/^\d{13}$/.test(expiry)||!mac||!/^[A-Za-z0-9_-]{43}$/.test(mac))return null
 const deadline=Number(expiry)
 if(deadline<=now||deadline-now>CAESAR_VIDEO_MAX_SECONDS*1000||
    !timingSafeEqual(Buffer.from(mac),Buffer.from(sign(key,account,[operation,protocol,expiry].join('.')))))return null
 const row=(await db.query(`select floor(least(
   extract(epoch from expires_at), $4::float8/1000) - extract(epoch from clock_timestamp()))::int as remaining
   from app_private.coaching_free_allowance_leases
   where account_id=$1 and operation_id=$2 and protocol_id=$3
    and verified_seconds is null and started_at<=clock_timestamp() and expires_at>clock_timestamp()`,
   [account,operation,protocol,deadline])).rows[0]
 if(!Number.isInteger(row?.remaining)||row.remaining<1||row.remaining>CAESAR_VIDEO_MAX_SECONDS)return null
 return {seconds:Math.min(row.remaining,Math.ceil((deadline-now)/1000)),deadline,operation}
}
