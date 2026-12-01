import {renderAuthoredGeminiLiveLine} from './acquaintance-gemini-live.mjs'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import voiceFixtures from './anti-stress-mini-voice-fixtures.json' with {type:'json'}
import {antiStressMiniScenario} from './anti-stress-course.mjs'
import {applyAntiStressMiniSessionEvent, readAntiStressMiniSession, startAntiStressMiniSession} from './anti-stress-mini-session.mjs'
import {antiStressMiniVoice} from './anti-stress-mini.mjs'
import {GEMINI_FREE_LIVE_MODEL} from './gemini-live-free.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

const selectionKeys = new Set(['country', 'locale', 'personaId', 'stageId'])
const contact = {
  en: 'I’m an AI coach. Would you like to try a short grounding practice?',
  ru: 'Я ИИ-коуч. Хотите попробовать короткую практику опоры?',
  es: 'Soy un coach de IA. ¿Quieres probar una práctica breve de anclaje?'
}

// The bundled speaker explicitly agrees to try the chair. These public,
// scripted responses belong to that fixture only, never to a client protocol.
const demoLines = {
  en: {
    contact: 'I am an AI coach. Thank you for choosing to try the chair as your support. Take a moment to get comfortable.',
    resource: 'Where can you feel the chair supporting you?',
    ground: 'If it feels comfortable, notice where the chair supports you. You can keep your eyes open and breathe naturally. When you like, look around the room again.',
    integration: 'Take a look around you. What do you notice now, if anything? Thank you for these few minutes.'
  },
  ru: {
    contact: 'Я виртуальный коуч. Спасибо, что согласились попробовать практику со стулом. Устройтесь так, как вам удобно.',
    resource: 'Где вы чувствуете, как стул вас поддерживает?',
    ground: 'Если вам удобно, почувствуйте, как стул вас поддерживает. Можно оставить глаза открытыми и дышать как обычно. Когда захочется, снова посмотрите вокруг.',
    integration: 'Оглянитесь вокруг. Что вы замечаете сейчас? Спасибо за эти несколько минут.'
  },
  es: {
    contact: 'Soy un coach virtual. Gracias por elegir la silla como apoyo para esta práctica. Tómate un momento para acomodarte.',
    resource: '¿Dónde sientes el apoyo de la silla?',
    ground: 'Si te resulta cómodo, nota cómo te sostiene la silla. Puedes mantener los ojos abiertos y respirar a tu ritmo. Cuando quieras, vuelve a mirar a tu alrededor.',
    integration: 'Mira a tu alrededor. ¿Qué notas ahora? Gracias por estos minutos.'
  }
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
export function runAntiStressMiniSyntheticLive(selection, options) {
  return runMiniFixture(selection, options)
}

function bundledSpeech(locale) {
  if (!Object.hasOwn(voiceFixtures.fixtures, locale)) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const {phrase, pcmGzip} = voiceFixtures.fixtures[locale]
  const pcm = gunzipSync(Buffer.from(pcmGzip.join(''), 'base64'), {maxOutputLength: 64000})
  return {phrase, pcm}
}

export async function runAntiStressMiniSyntheticDuplex(selection, options) {
  if (!selection || Object.keys(selection).some(key => key === 'stageId' || !selectionKeys.has(key))) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const reply=await runMiniFixture({...selection,stageId:'state'},options,bundledSpeech(selection.locale))
  return {provider:reply.provider,model:reply.model,sessionId:reply.sessionId,mode:'synthetic_duplex',
    transcriptionVerified:true,audioBytes:Buffer.byteLength(reply.audio.data,'base64')}
}

async function runMiniFixture(selection, {
  env = process.env, signal, getAccessToken, fetcher = globalThis.fetch, connectGemini, resumption, clockGuard, reserveAttempt
} = {}, fixture) {
  if (!selection || Object.keys(selection).some(key => !selectionKeys.has(key))) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const {country, locale, personaId, stageId} = selection
  const apiKey = env.HH_GEMINI_FREE_API_KEY
  const projectId = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID
  const projectNumber = env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER
  const voice = antiStressMiniVoice(personaId, locale, {synthetic: true})
  if (env.HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED !== 'true' || !validGeminiCoachApiKey(apiKey) ||
      apiKey === env.HH_GEMINI_API_KEY || apiKey === env.HH_GEMINI_PAID_API_KEY ||
      !mayRenderPublicGeminiAudio(country) || !voice || typeof getAccessToken !== 'function' || signal?.aborted ||
      typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      typeof projectNumber !== 'string' || !/^\d{6,20}$/.test(projectNumber)) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const scenario = antiStressMiniScenario(locale)
  const config = {provider: 'gemini_live_free', model: GEMINI_FREE_LIVE_MODEL, apiKey}
  const authored = stageId === 'contact' ? contact[locale] : scenario.fields.find(field => field.stage === stageId)?.question
  const line = (resumption && demoLines[locale]?.[stageId]) || authored
  if (!line) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')

  const deadline = AbortSignal.timeout(Math.min(18000, clockGuard?.() ?? 18000))
  const trialSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
  const authorizeTransport = () => {
    clockGuard?.()
    if (trialSignal.aborted) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  }
  authorizeTransport()
  await reserveAttempt?.()
  authorizeTransport()
  await verifyUnbilledProject({apiKey: config.apiKey, projectId, projectNumber, getAccessToken, fetcher, signal: trialSignal})
  authorizeTransport()
  const {audio, resumeHandle} = await renderAuthoredGeminiLiveLine(config, {locale, voice, opening: {text: line, continuing: true},
    resumption, signal: trialSignal, authorizeTransport, connectGemini, fixture})
  authorizeTransport()
  return {provider: config.provider, model: config.model, sessionId: scenario.sessionId, stageId, audio,
    ...(resumption?{resumeHandle}:{})}
}

// Staff-only reconnect probe. Use one server clock and the Google-issued
// handle, rechecking the free project at each scheduled connection.
export async function runAntiStressMiniSyntheticSession(selection, {now = Date.now, wait = sleep, signal, onStage, ...transport} = {}) {
  if (!selection || Object.keys(selection).some(key => key === 'stageId' || !selectionKeys.has(key))) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const {sessionId, stages} = antiStressMiniScenario(selection.locale)
  const ids = {ownerId: randomUUID(), runId: randomUUID(), protocolId: randomUUID()}
  let record
  try {
    record = startAntiStressMiniSession({...ids, personaId: selection.personaId, locale: selection.locale, atMs: now(), consent: 'synthetic_trial_only'})
  } catch { throw Error('MINI_FREE_TRIAL_UNAVAILABLE') }
  const {startedAt, deadlineAt} = record
  const transition = (action, connectionId) => {
    record = applyAntiStressMiniSessionEvent(record, {...ids, action, connectionId, expectedRevision: record.revision, atMs: now()})
  }
  const receipts = []
  let handle = null
  let groundAudioEnd = null
  let provider, model
  for (const [index, stage] of stages.entries()) {
    const stageStart = startedAt + stage.from * 1000
    const waitMs = stageStart - now()
    if (waitMs > 0) await wait(waitMs, undefined, {signal})
    const clockGuard = () => {
      const stamp = now()
      const remainingStageMs = startedAt + stage.to * 1000 - stamp
      if (signal?.aborted || stamp < stageStart || remainingStageMs <= 0) throw Error('MINI_FREE_TRIAL_EXPIRED')
      return remainingStageMs
    }
    clockGuard()
    const connectionId = randomUUID()
    transition('connect', connectionId)
    const {remainingMs} = readAntiStressMiniSession(record, ids, now()).progress
    // Speak the fixed test phrase on the fresh connection. Its final input
    // transcript and the coach's audible, transcribed reply must both match
    // before its Google handle can be used for the following five stages.
    const fixture = index === 0 ? bundledSpeech(selection.locale) : undefined
    const reply = await runMiniFixture({...selection, stageId: stage.id}, {...transport, signal, clockGuard,
      resumption: {handle, requireHandle: index < stages.length - 1}}, fixture)
    handle = reply.resumeHandle
    provider = reply.provider
    model = reply.model
    const deliveredAt = now()
    const audioBytes = Buffer.byteLength(reply.audio.data, 'base64')
    const audioEnd = deliveredAt + Math.ceil(audioBytes / 48) // 24 kHz, signed 16-bit mono PCM
    if (audioEnd >= startedAt + stage.to * 1000) throw Error('MINI_FREE_TRIAL_EXPIRED')
    if (stage.id === 'ground') groundAudioEnd = audioEnd
    const quietMs = stage.id === 'integration' ? deliveredAt - groundAudioEnd : null
    if (quietMs !== null && quietMs < 6000) throw Error('MINI_FREE_TRIAL_EXPIRED')
    receipts.push({stageId: stage.id, remainingMs, audioBytes,
      ...(quietMs !== null ? {scheduledGroundQuietMs: quietMs} : {}),
      ...(fixture ? {inputPcmBytes: fixture.pcm.length, inputTranscriptionVerified: true} : {})})
    onStage?.({stageId:stage.id,remainingMs,audio:reply.audio})
    transition('disconnect', connectionId)
  }
  const remaining = deadlineAt - now()
  if (remaining > 0) await wait(remaining, undefined, {signal})
  if (signal?.aborted) throw Error('MINI_FREE_TRIAL_EXPIRED')
  transition('expire')
  return {sessionId, provider, model, startedAt, deadlineAt, endedAt:record.endedAt, stages: receipts}
}
