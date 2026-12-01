import {confirmsUnbilledGoogleKey, validGoogleProjectIdentity} from './google-unbilled-project.mjs'
import {GEMINI_FREE_LIVE_MODEL} from './gemini-live-free.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {supportsPrivateGeminiLiveModel} from './gemini-live-provider.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

// Recheck the key's project and its billing status on every provider connection,
// including a resumed session. All URLs and credentials are server-owned.
export async function authorizedAcquaintanceFreeProject({
  env = process.env, country, getAccessToken, fetcher = globalThis.fetch, signal
} = {}) {
  const apiKey = env.HH_GEMINI_FREE_API_KEY
  const model = env.HH_MY_COACH_ACQUAINTANCE_FREE_MODEL ?? GEMINI_FREE_LIVE_MODEL
  const projectId = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID
  const projectNumber = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER
  if (env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED !== 'true' ||
      env.HH_COACH_ACQUAINTANCE_ENABLED === 'false' || !validGeminiCoachApiKey(apiKey) ||
      !supportsPrivateGeminiLiveModel(model) || apiKey === env.HH_GEMINI_PAID_API_KEY ||
      apiKey === env.HH_GEMINI_API_KEY || !mayRenderPublicGeminiAudio(country) ||
      signal?.aborted) throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
  if (typeof getAccessToken !== 'function' || !validGoogleProjectIdentity(projectId, projectNumber)) {
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }

  const timeout = AbortSignal.timeout(10000)
  const verificationSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  if (!await confirmsUnbilledGoogleKey({apiKey, projectId, projectNumber, getAccessToken, fetcher, signal: verificationSignal})) {
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }
  return {apiKey, model}
}
