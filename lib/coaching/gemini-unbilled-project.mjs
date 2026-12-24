import {confirmsUnbilledGoogleKey, validGoogleProjectIdentity} from './google-unbilled-project.mjs'
import {GEMINI_FREE_LIVE_MODEL} from './gemini-live-free.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {supportsPrivateGeminiLiveModel} from './gemini-live-provider.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

const verifiedProjects=new WeakMap()
const nativeOwnerDirectAdmissions=new WeakMap()

// Identity is issued only after actual ownership, billing and region checks.
// A provider label, course entitlement or copied client object is insufficient.
export const isVerifiedAcquaintanceFreeProject=value=>{
 const checkedAt=value&&typeof value==='object'?verifiedProjects.get(value):undefined
 const age=Date.now()-checkedAt
 return Number.isSafeInteger(checkedAt)&&age>=0&&age<=30000
}

export function consumeVerifiedAcquaintanceFreeProject(value){
 if(!isVerifiedAcquaintanceFreeProject(value))return false
 const expiresAtMs=verifiedProjects.get(value)+30000
 verifiedProjects.delete(value)
 return Object.freeze({expiresAtMs})
}

// Fixed, credential-free reason codes; never return a key or the request country.
function freeProjectUnavailableReason(env,country,model) {
  const apiKey = env.HH_GEMINI_FREE_API_KEY
  if (!validGeminiCoachApiKey(apiKey)) return 'free_key_unavailable'
  if (apiKey === env.HH_GEMINI_PAID_API_KEY || apiKey === env.HH_GEMINI_API_KEY ||
      apiKey === env.HH_GEMINI_API_KEY_Paid) return 'free_key_conflict'
  if (!supportsPrivateGeminiLiveModel(model)) return 'free_model_unavailable'
  if (!country) return 'region_unknown'
  if (!mayRenderPublicGeminiAudio(country)) return 'region_unavailable'
  return null
}
function configuredFreeProject(env,country,model) {
  if (freeProjectUnavailableReason(env,country,model)) return null
  return {apiKey:env.HH_GEMINI_FREE_API_KEY,model}
}

export function configuredAcquaintanceFreeProject(env,country) {
  if (env.HH_COACH_ACQUAINTANCE_ENABLED === 'false') return null
  return configuredFreeProject(env,country,env.HH_MY_COACH_ACQUAINTANCE_FREE_MODEL ?? GEMINI_FREE_LIVE_MODEL)
}

// The two staff rehearsals have independent rollout switches. Both use the
// same one-use proof of actual key ownership, region and disabled billing.
export async function authorizedAcquaintanceFreeProject({env = process.env, ...options} = {}) {
  if (env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED !== 'true') throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
  return verifyAcquaintanceFreeProject({env, ...options})
}

export async function verifyAcquaintanceFreeProject({
  env = process.env, country, ...options
} = {}) {
  return verifyFreeProject(configuredAcquaintanceFreeProject(env,country),{env,...options},
    'ACQUAINTANCE_FREE_UNAVAILABLE','ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
}

export async function authorizedAntiStressMiniFreeProject({
  env = process.env, country, ...options
} = {}) {
  if (env.HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED !== 'true') throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const configured=configuredFreeProject(env,country,GEMINI_FREE_LIVE_MODEL)
  const config=configured?{provider:'gemini_live_free',...configured}:null
  return verifyFreeProject(config,{env,...options},'MINI_FREE_TRIAL_UNAVAILABLE','MINI_FREE_PROJECT_UNVERIFIED')
}

// Owner-only rehearsal rollouts are independently enabled for each program.
export function nativeFreeProjectUnavailableReason(env,country,program,{detailed=program==='standard'}={}){
 const flag=program==='anti-stress'?'HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED':
   program==='clarity'?'HH_MY_COACH_CLARITY_PUBLIC_LIVE_ENABLED':
   program==='acquaintance'?'HH_MY_COACH_ACQUAINTANCE_NATIVE_LIVE_ENABLED':
   program==='standard'?'HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED':null
 if(detailed&&flag&&env[flag]==='true'&&env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED==='true'){
  if(env.HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED!=='true')return 'free_tier_unconfirmed'
  if(env.HH_MY_COACH_GEMINI_FREE_DATA_APPROVED!=='true')return 'audio_processing_unapproved'
 }
 if(!flag||env[flag]!=='true'||
   env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED!=='true'||
   env.HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED!=='true'||
   env.HH_MY_COACH_GEMINI_FREE_DATA_APPROVED!=='true')return 'feature_disabled'
 return freeProjectUnavailableReason(env,country,GEMINI_FREE_LIVE_MODEL)
}
export function configuredCoachNativeFreeProject(env,country,program){
 if(nativeFreeProjectUnavailableReason(env,country,program))return null
 return {apiKey:env.HH_GEMINI_FREE_API_KEY,model:GEMINI_FREE_LIVE_MODEL}
}
export async function authorizedCoachNativeFreeProject({env=process.env,country,program,...options}={}){
 return verifyFreeProject(configuredCoachNativeFreeProject(env,country,program),{env,...options},
   'ANTI_STRESS_NATIVE_UNAVAILABLE','MINI_FREE_PROJECT_UNVERIFIED')
}

// The owner explicitly chose the original API-key-only connection for the
// nonpersonal microphone rehearsal. The existing server Free Tier approval
// is an operator attestation, NOT a live Google Cloud billing verification.
// Keep this admission separate from actual verified-project proofs used by
// synthetic/private adapters; never let a direct admission grant those lanes.
export function authorizeNativeOwnerDirectFreeProject({env=process.env,country,program,owner,signal}={}){
 const config=configuredCoachNativeFreeProject(env,country,program)
 if(!config||typeof owner!=='string'||!owner||signal?.aborted)throw Error('ANTI_STRESS_NATIVE_UNAVAILABLE')
 Object.freeze(config)
 nativeOwnerDirectAdmissions.set(config,{owner,program,issuedAtMs:Date.now()})
 return config
}
export function consumeNativeOwnerDirectAdmission(value,{owner,program}={}){
 if(!value||typeof value!=='object')return false
 const admission=nativeOwnerDirectAdmissions.get(value)
 const age=Date.now()-admission?.issuedAtMs
 if(!admission||admission.owner!==owner||admission.program!==program||!Number.isSafeInteger(age)||age<0||age>30000)return false
 nativeOwnerDirectAdmissions.delete(value)
 return Object.freeze({expiresAtMs:admission.issuedAtMs+30000})
}

async function verifyFreeProject(config,{
  env, getAccessToken, fetcher = globalThis.fetch, signal
},unavailable,unverified) {
  if (!config || signal?.aborted) throw Error(unavailable)
  const projectId = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID
  const projectNumber = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER
  if (typeof getAccessToken !== 'function' || !validGoogleProjectIdentity(projectId, projectNumber)) {
    throw Error(unverified)
  }

  const timeout = AbortSignal.timeout(10000)
  const verificationSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  if (!await confirmsUnbilledGoogleKey({apiKey:config.apiKey, projectId, projectNumber, getAccessToken, fetcher, signal: verificationSignal})) {
    throw Error(unverified)
  }
  Object.freeze(config)
  verifiedProjects.set(config,Date.now())
  return config
}
