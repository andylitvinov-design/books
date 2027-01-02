import {createHmac,timingSafeEqual} from 'node:crypto'

// Only called after owner authentication, native consent, scenario resolution,
// quota reservation and a successful locked voice mint. Never a Simli token.
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_PACING} from './express-relax-guided-immersion.mjs'

// Use the verified voice duration for Simli, excluding transport padding.
// Keep the earlier five-minute guided edition during rolling deployments.
const guidedSeconds=new Set([300,GUIDED_IMMERSION_PACING.durationSeconds])
const transportWindows=[180,...guidedSeconds].map(seconds=>seconds+90)
function signature(key,owner,expiry,seconds){
  return createHmac('sha256',key).update(JSON.stringify(['hh/owner/caesar/mini/video/v1',owner,expiry,seconds])).digest('base64url')
}
export function issueCaesarVideoGrant({key,owner,program,selection,token,grant}){
  const seconds=token.sessionSeconds
  if(!owner||!Buffer.isBuffer(key)||key.length!==32||program!=='anti-stress'||selection.personaId!=='caesar'||
    selection.courseSessionId!=='anti_stress_mini'||token.courseSessionId!==selection.courseSessionId||
    !['ru','en'].includes(selection.locale)||token.voiceName!==(selection.locale==='ru'?'Algenib':'Alnilam')||
    token.schema!=='HH_OWNER_NATIVE_DIRECT_V1'||token.turnDirector||token.audition||
    token.scenarioReleaseId!==selection.scenarioReleaseId||
    (seconds!==180&&!(guidedSeconds.has(seconds)&&selection.scenarioReleaseId===GUIDED_IMMERSION_RELEASE))||
    token.transportSeconds!==seconds+90||grant.reservedSeconds!==token.transportSeconds||
    !Number.isSafeInteger(grant.expiresAtMs))return null
  return signature(key,owner,grant.expiresAtMs,grant.reservedSeconds)
}

// Bind both DB reads to the exact owner reservation. A changed expiry, even
// another shorter active voice window, invalidates the proof. The 60s launch
// interval expires well before the shared 840s non-refundable reuse hold.
export function verifyCaesarVideoGrant(key,owner,row,proof){
  return verifiedCaesarVideoSeconds(key,owner,row,proof)>0
}
export function verifiedCaesarVideoSeconds(key,owner,row,proof){
  const expiry=Number(row?.possible_expires_at_ms),now=Number(row?.now_ms)
  if(!owner||typeof proof!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(proof)||
    !Number.isSafeInteger(expiry)||!Number.isSafeInteger(now)||now<=0)return 0
  const windowSeconds=transportWindows.find(seconds=>{
    const age=now-(expiry-seconds*1000)
    return age>=0&&age<60000&&timingSafeEqual(Buffer.from(proof),Buffer.from(signature(key,owner,expiry,seconds)))
  })
  return windowSeconds?windowSeconds-90:0
}
