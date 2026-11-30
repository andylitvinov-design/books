import {renderAuthoredGeminiLiveLine} from './acquaintance-gemini-live.mjs'
import {antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressMiniVoice} from './anti-stress-mini.mjs'
import {geminiFreeLiveConfig} from './gemini-live-free.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

const selectionKeys = new Set(['country', 'locale', 'personaId', 'stageId'])
const contact = {
  en: 'I’m an AI coach. Would you like to try a short grounding practice?',
  ru: 'Я ИИ-коуч. Хотите попробовать короткую практику опоры?',
  es: 'Soy un coach de IA. ¿Quieres probar una práctica breve de anclaje?'
}

// Compare the configured identity with Google's own key lookup, project metadata
// and billing status. All failures are sanitized since lookup URLs contain a key.
async function verifyUnbilledProject({apiKey, projectNumber, projectId, getAccessToken, fetcher, signal}) {
  try {
    const accessToken = await getAccessToken({signal})
    if (typeof accessToken !== 'string' || !accessToken || signal.aborted) throw Error()
    const get = async url => {
      const response = await fetcher(url, {headers: {Authorization: 'Bearer ' + accessToken},
        redirect: 'error', cache: 'no-store', signal})
      if (!response.ok) throw Error()
      return response.json()
    }
    const project = 'projects/' + projectNumber
    const parent = project + '/locations/global'
    const lookup = new URL('https://apikeys.googleapis.com/v2/keys:lookupKey')
    lookup.searchParams.set('keyString', apiKey)
    const key = await get(lookup)
    if (key.parent !== parent || typeof key.name !== 'string' || !key.name.startsWith(parent + '/keys/')) throw Error()
    const metadata = await get('https://cloudresourcemanager.googleapis.com/v3/' + project)
    if (metadata.name !== project || metadata.projectId !== projectId || metadata.state !== 'ACTIVE') throw Error()
    const billingName = 'projects/' + projectId + '/billingInfo'
    const billing = await get('https://cloudbilling.googleapis.com/v1/' + billingName)
    if (billing.name !== billingName || billing.projectId !== projectId || billing.billingEnabled !== false ||
        (billing.billingAccountName !== '' && billing.billingAccountName !== undefined) || signal.aborted) throw Error()
  } catch {
    throw Error('MINI_FREE_PROJECT_UNVERIFIED')
  }
}

// Staff/CI entry point. The input is restricted to identifiers which select
// fixed test material. No supplied prompt, chat history, profile or audio can
// reach Google. All runtime dependencies are server-owned, never request data.
export async function runAntiStressMiniSyntheticLive(selection, {
  env = process.env, signal, getAccessToken, fetcher = globalThis.fetch, connectGemini
} = {}) {
  if (!selection || Object.keys(selection).some(key => !selectionKeys.has(key))) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const {country, locale, personaId, stageId} = selection
  const config = geminiFreeLiveConfig(env)
  const projectId = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID
  const projectNumber = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER
  const voice = antiStressMiniVoice(personaId, locale, {synthetic: true})
  if (env.HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED !== 'true' || !config || config.apiKey === env.HH_GEMINI_API_KEY ||
      !mayRenderPublicGeminiAudio(country) || !voice || typeof getAccessToken !== 'function' || signal?.aborted ||
      typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      typeof projectNumber !== 'string' || !/^\d{6,20}$/.test(projectNumber)) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const scenario = antiStressMiniScenario(locale)
  const line = stageId === 'contact' ? contact[locale] : scenario.fields.find(field => field.stage === stageId)?.question
  if (!line) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')

  const deadline = AbortSignal.timeout(18000)
  const trialSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
  await verifyUnbilledProject({apiKey: config.apiKey, projectId, projectNumber, getAccessToken, fetcher, signal: trialSignal})
  const authorizeTransport = () => { if (trialSignal.aborted) throw Error('MINI_FREE_TRIAL_UNAVAILABLE') }
  authorizeTransport()
  const {audio} = await renderAuthoredGeminiLiveLine(config, {locale, voice, opening: {text: line, continuing: true},
    signal: trialSignal, authorizeTransport, connectGemini})
  return {provider: config.provider, model: config.model, sessionId: scenario.sessionId, stageId, audio}
}
