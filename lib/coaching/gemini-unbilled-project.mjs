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
  if (typeof getAccessToken !== 'function' || typeof projectId !== 'string' ||
      !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      typeof projectNumber !== 'string' || !/^\d{6,20}$/.test(projectNumber)) {
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }

  const timeout = AbortSignal.timeout(10000)
  const verificationSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  try {
    const token = await getAccessToken({signal: verificationSignal})
    if (typeof token !== 'string' || !token || /\s/.test(token)) throw Error()
    const readGoogle = async url => {
      verificationSignal.throwIfAborted()
      const response = await fetcher(url, {
        method: 'GET', headers: {Authorization: 'Bearer ' + token},
        redirect: 'error', cache: 'no-store', signal: verificationSignal
      })
      if (!response.ok) throw Error()
      return response.json()
    }
    const project = 'projects/' + projectNumber
    const keyParent = project + '/locations/global'
    const lookup = new URL('https://apikeys.googleapis.com/v2/keys:lookupKey')
    lookup.searchParams.set('keyString', apiKey)
    const key = await readGoogle(lookup)
    const prefix = keyParent + '/keys/'
    if (key.parent !== keyParent || typeof key.name !== 'string' ||
        !key.name.startsWith(prefix) || !/^[a-zA-Z0-9_-]+$/.test(key.name.slice(prefix.length))) throw Error()

    const metadata = await readGoogle('https://cloudresourcemanager.googleapis.com/v3/' + project)
    if (metadata.name !== project || metadata.projectId !== projectId || metadata.state !== 'ACTIVE') throw Error()
    const billingName = 'projects/' + projectId + '/billingInfo'
    const billing = await readGoogle('https://cloudbilling.googleapis.com/v1/' + billingName)
    if (billing.name !== billingName || billing.projectId !== projectId || billing.billingEnabled !== false ||
        (billing.billingAccountName !== undefined && billing.billingAccountName !== '')) throw Error()
    verificationSignal.throwIfAborted()
    return {apiKey, model}
  } catch {
    // Google's lookup requires the key in the query string. Do not forward a
    // fetch exception, its URL, response body, token or underlying cause.
    throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
  }
}
