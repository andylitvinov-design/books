import {validGoogleProjectIdentity} from './google-unbilled-project.mjs'
import {authorizedAntiStressMiniFreeProject} from './gemini-unbilled-project.mjs'
import {renderAuthoredGeminiLiveLine} from './acquaintance-gemini-live.mjs'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import voiceFixtures from './anti-stress-mini-voice-fixtures.json' with {type:'json'}
import {antiStressMiniScenario} from './anti-stress-course.mjs'
import {applyAntiStressMiniSessionEvent, readAntiStressMiniSession, startAntiStressMiniSession} from './anti-stress-mini-session.mjs'
import {antiStressMiniVoice} from './anti-stress-mini.mjs'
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
  env = process.env, signal, getAccessToken, fetcher = globalThis.fetch, connectGemini, resumption, clockGuard, reserveAttempt,
  reserveConnection,settleConnection,protocolId=randomUUID(),now=Date.now,deadlineAt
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
      !validGoogleProjectIdentity(projectId, projectNumber)||typeof reserveAttempt!=='function'||
      typeof reserveConnection!=='function'||typeof settleConnection!=='function') throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  const scenario = antiStressMiniScenario(locale)
  const authored = stageId === 'contact' ? contact[locale] : scenario.fields.find(field => field.stage === stageId)?.question
  const line = (resumption && demoLines[locale]?.[stageId]) || authored
  if (!line) throw Error('MINI_FREE_TRIAL_UNAVAILABLE')

  const openedAt=now()
  const callDeadline=Math.min(openedAt+18000,openedAt+(clockGuard?.()??18000),deadlineAt??Infinity)
  if(!Number.isSafeInteger(openedAt)||!Number.isSafeInteger(callDeadline)||callDeadline<=openedAt)throw Error('MINI_FREE_TRIAL_EXPIRED')
  const deadline = AbortSignal.timeout(callDeadline-openedAt)
  const trialSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
  const authorizeTransport = () => {
    clockGuard?.()
    if (trialSignal.aborted||now()>=callDeadline) throw Error('MINI_FREE_TRIAL_EXPIRED')
  }
  authorizeTransport()
  await reserveAttempt()
  authorizeTransport()
  const config=await authorizedAntiStressMiniFreeProject({env,country,getAccessToken,fetcher,signal:trialSignal})
  authorizeTransport()
  const binding=await reserveConnection({project:config,protocolId,
    maxSeconds:Math.min(180,Math.ceil((callDeadline-now())/1000))})
  if(!binding||!Number.isSafeInteger(binding.expiresAtMs)||!Number.isSafeInteger(binding.admissionExpiresAtMs)||
    !Number.isInteger(binding.reservedSeconds)||binding.reservedSeconds<1||binding.reservedSeconds>180){
    if(binding)await settleConnection(binding,null)
    throw Error('MINI_FREE_TRIAL_UNAVAILABLE')
  }
  const providerDeadline=Math.min(callDeadline,binding.expiresAtMs)
  let enteredRenderer=false,closed=false
  const onClosed=async receipt=>{
    if(closed)return false
    closed=true
    return settleConnection(binding,receipt)
  }
  try{
    authorizeTransport()
    if(providerDeadline<=now()||now()>binding.admissionExpiresAtMs)throw Error('MINI_FREE_PROJECT_UNVERIFIED')
    enteredRenderer=true
    const {audio,resumeHandle}=await renderAuthoredGeminiLiveLine(config,{locale,voice,opening:{text:line,continuing:true},
      resumption,signal:trialSignal,authorizeTransport,connectGemini,fixture,
      lifecycle:{now,deadlineAt:providerDeadline,admissionExpiresAtMs:binding.admissionExpiresAtMs,
        activeSeconds:binding.reservedSeconds,onClosed}})
    authorizeTransport()
    return {provider:config.provider,model:config.model,sessionId:scenario.sessionId,stageId,audio,
      ...(resumption?{resumeHandle}:{})}
  }catch(error){
    // No constructor attempt proves zero. Any missing renderer close receipt
    // after entry is ambiguous and must keep the account's shared reserve.
    if(!closed)await onClosed(enteredRenderer?null:{elapsedMs:0,observedEndMs:Math.min(now(),binding.expiresAtMs)})
    throw error
  }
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
    const reply = await runMiniFixture({...selection, stageId: stage.id}, {...transport, signal, clockGuard,now,deadlineAt,protocolId:ids.protocolId,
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
