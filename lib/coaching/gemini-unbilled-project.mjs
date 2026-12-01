import {confirmsUnbilledGoogleKey, validGoogleProjectIdentity} from './google-unbilled-project.mjs'
import {GEMINI_FREE_LIVE_MODEL} from './gemini-live-free.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {supportsPrivateGeminiLiveModel} from './gemini-live-provider.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

const verifiedProjects=new WeakMap()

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

export function configuredAcquaintanceFreeProject(env,country) {
  const apiKey = env.HH_GEMINI_FREE_API_KEY
  const model = env.HH_MY_COACH_ACQUAINTANCE_FREE_MODEL ?? GEMINI_FREE_LIVE_MODEL
  if (env.HH_COACH_ACQUAINTANCE_ENABLED === 'false' || !validGeminiCoachApiKey(apiKey) ||
      !supportsPrivateGeminiLiveModel(model) || apiKey === env.HH_GEMINI_PAID_API_KEY ||
      apiKey === env.HH_GEMINI_API_KEY || !mayRenderPublicGeminiAudio(country)) return null
  return {apiKey, model}
}

// The staff rehearsal has its own rollout switch. Public editorial playback and
// every rehearsal connection share the same key ownership and billing proof.
export async function authorizedAcquaintanceFreeProject({env = process.env, ...options} = {}) {
  if (env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED !== 'true') throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
  return verifyAcquaintanceFreeProject({env, ...options})
}

export async function verifyAcquaintanceFreeProject({
  env = process.env, country, getAccessToken, fetcher = globalThis.fetch, signal
} = {}) {
  const config = configuredAcquaintanceFreeProject(env,country)
  if (!config || signal?.aborted) throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
  const projectId = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID
  const projectNumber = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER
  if (typeof getAccessToken !== 'function' || !validGoogleProjectIdentity(projectId, projectNumber)) {
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }

  const timeout = AbortSignal.timeout(10000)
  const verificationSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  if (!await confirmsUnbilledGoogleKey({apiKey:config.apiKey, projectId, projectNumber, getAccessToken, fetcher, signal: verificationSignal})) {
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }
  Object.freeze(config)
  verifiedProjects.set(config,Date.now())
  return config
}
