import {ownerSimliDialogueReady,ownerSimliDialogueRequestAllowed,ownerSimliStartBudget} from './live-avatar-pilot.mjs'

export function ownerCaesarVideoIntent(body){
  if(body&&Object.keys(body).length===1&&body.action==='status')return 'status'
  return ownerSimliDialogueRequestAllowed(body)&&body.target==='coach'?'start':null
}

// This is a conservative prerequisite, not proof that a Gemini socket is
// connected. The browser also binds the exact current fresh Caesar Mini run.
export function validOwnerCaesarWindow(row){
  if(row?.possible_expires_at_ms==null||row?.now_ms==null)return false
  const expiry=Number(row.possible_expires_at_ms),now=Number(row.now_ms)
  return Number.isSafeInteger(expiry)&&Number.isSafeInteger(now)&&now>0&&expiry-now>1000&&expiry-now<=300000
}

const unavailable=()=>({status:503,data:{error:'AVATAR_UNAVAILABLE'}})
export async function handleOwnerCaesarVideo(body,{env=process.env,verifyOwner,readWindow,reserve,readChannel,mint}){
  const action=ownerCaesarVideoIntent(body)
  if(!action)return {status:400,data:{error:'INVALID_PILOT_REQUEST'}}
  // Only the dedicated production owner scope. No admin-cookie fallback,
  // request-supplied identity, generic customer entitlement or paid provider.
  if(env.VERCEL_ENV!=='production'||env.HH_SIMLI_OWNER_DIALOGUE_PILOT!=='owner-caesar-non-sensitive-only'||!ownerSimliDialogueReady(env,'coach'))
    return {status:403,data:{error:'FREE_PILOT_DISABLED'}}
  try{
    if(await verifyOwner()!==true)return {status:403,data:{error:'ACCESS_DENIED'}}
    if(!validOwnerCaesarWindow(await readWindow()))return {status:409,data:{error:'OWNER_VOICE_WINDOW_REQUIRED'}}
    if(action==='status')return {status:200,data:{coach:true}}
    await reserve(ownerSimliStartBudget())
    // The shared durable hold survives any refusal, dropped response or stop.
    if((await readChannel())?.activeCount!==0||!validOwnerCaesarWindow(await readWindow()))return unavailable()
    const result=await mint(body)
    if(result?.provider!=='simli'||result.target!=='coach'||typeof result.sessionToken!=='string'||!result.sessionToken.trim()||result.sessionToken.length>16384)return unavailable()
    return {status:200,data:{provider:'simli',target:'coach',sessionToken:result.sessionToken}}
  }catch(e){return e?.code==='RATE_LIMITED'?{status:429,data:{error:'RATE_LIMITED'}}:unavailable()}
}
