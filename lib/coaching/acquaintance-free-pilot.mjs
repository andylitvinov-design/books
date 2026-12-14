import {randomUUID} from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'
import {gunzipSync} from 'node:zlib'
import speech from './fixtures/acquaintance-speech.json' with {type:'json'}
import {
  ACQUAINTANCE_STAGES, COACH_ACQUAINTANCE_TARGET_SECONDS, acquaintanceStageQuestions,
  advanceAcquaintanceProtocolStage, createAcquaintanceSessionProtocol, markAcquaintanceProtocolReview,
  recordVolunteeredAcquaintanceFact
} from './coach-acquaintance.mjs'
import {buildCoachAcquaintanceLiveSetup} from './coach-session-director.mjs'
import {coachOpeningNameCandidate} from './coach-opening-protocol.mjs'
import {selectGeminiCoachVoice} from './gemini-voice-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'
import {openAcquaintanceFreeDuplex} from './acquaintance-free-duplex.mjs'
import {authorizedAcquaintanceFreeProject} from './gemini-unbilled-project.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'

// The bundled synthetic speech follows the six-stage edition shipped with this pilot.
const speechScenarioVersion = 'hh-coach-acquaintance-v5'
const localeNames = {en:'English', ru:'Russian', es:'Spanish'}
// The review speaker asks about an earlier, pre-reconnect turn. Neither the
// resume setup nor the review directive includes this expected answer.
const rememberedTopic = {en:/\btomato(?:es)?\b/iu, ru:/(?:помидор|томат)/iu, es:/\btomates?\b/iu}
const words = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
  .match(/[\p{L}\p{N}]+/gu) || []

// All incoming speech belongs to an offline synthetic speaker. Personal audio,
// account IDs, stored transcripts and model output never become fixture inputs.
function fixture(locale, stageId) {
  const {phrase, pcmGzip} = speech[locale][stageId]
  return {phrase, pcm:gunzipSync(Buffer.from(pcmGzip,'base64'), {maxOutputLength:256000})}
}

function checkTranscript(actual, expected) {
  const heard = new Set(words(actual))
  const keyWords = words(expected).filter(word => word.length >= 3)
  if (!keyWords.length || !heard.has(keyWords.at(-1)) ||
      keyWords.filter(word => heard.has(word)).length < Math.ceil(keyWords.length * .6)) {
    throw Error('ACQUAINTANCE_FREE_SPEECH_MISMATCH')
  }
}

// The staff endpoint can select a registered voice and language only. The same
// protocol reducers and Director used in the introduction operate in memory.
// No synthetic answer is written into an account or confirmed on its behalf.
export async function runAcquaintanceFreePilot(selection, {
  env = process.env, getAccessToken, signal:callerSignal, onEvent, reserveAttempt,reserveConnection,settleConnection,
  deadlineAt:requestDeadline, now = Date.now, wait = sleep,
  verifyProject = authorizedAcquaintanceFreeProject, openSession = openAcquaintanceFreeDuplex
} = {}) {
  if (!selection || Object.keys(selection).some(k => !['personaId','locale','country'].includes(k)) ||
      !PUBLIC_COACH_PERSONA_IDS.includes(selection.personaId) || !Object.hasOwn(localeNames, selection.locale) ||
      !mayRenderPublicGeminiAudio(selection.country) || env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED !== 'true' ||
      typeof reserveAttempt !== 'function'||typeof reserveConnection!=='function'||typeof settleConnection!=='function') throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')

  const {personaId,locale,country} = selection
  // Reject a module with no approved locale before reserving any provider work.
  if(!selectGeminiCoachVoice(personaId,locale))throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
  const startedAt = now()
  const limitMs = COACH_ACQUAINTANCE_TARGET_SECONDS * 1000
  const deadlineAt = Math.min(requestDeadline ?? startedAt + limitMs, startedAt + limitMs)
  if (!Number.isSafeInteger(deadlineAt) || deadlineAt <= startedAt) throw Error('ACQUAINTANCE_FREE_EXPIRED')
  const deadline = AbortSignal.timeout(deadlineAt - startedAt)
  const signal = callerSignal ? AbortSignal.any([callerSignal,deadline]) : deadline
  const receipts = []
  let protocol = createAcquaintanceSessionProtocol({protocolId:randomUUID(), startedAt, locale, scenarioVersion:speechScenarioVersion})
  let session, model, resumeHandle, recoveryUsed = false,completed=false

  async function connect(handle) {
    signal.throwIfAborted()
    await reserveAttempt()
    const config = await verifyProject({env, country, getAccessToken, signal})
    if (model && config.model !== model) throw Error('ACQUAINTANCE_FREE_MODEL_CHANGED')
    model = config.model
    signal.throwIfAborted()
    const binding=await reserveConnection({project:config,protocolId:protocol.protocolId,
      maxSeconds:Math.min(COACH_ACQUAINTANCE_TARGET_SECONDS,Math.ceil((deadlineAt-now())/1000))})
    if(!binding||!Number.isSafeInteger(binding.expiresAtMs)||!Number.isSafeInteger(binding.admissionExpiresAtMs)||!Number.isInteger(binding.reservedSeconds)||
      binding.reservedSeconds<1||binding.reservedSeconds>COACH_ACQUAINTANCE_TARGET_SECONDS)throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
    const providerDeadline=Math.min(deadlineAt,binding.expiresAtMs)
    if(providerDeadline<=now()||now()>binding.admissionExpiresAtMs){
      // No socket was constructed, so the server can prove zero audio.
      await settleConnection(binding,{elapsedMs:0,observedEndMs:Math.min(now(),binding.expiresAtMs)})
      throw Error(providerDeadline<=now()?'COACHING_FREE_DAILY_LIMIT':'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
    }
    let releaseDone
    const released=new Promise(resolve=>{releaseDone=resolve})
    const onClosed=async receipt=>{
      try{return await settleConnection(binding,receipt)}
      finally{releaseDone()}
    }
    const publishClock=active=>onEvent?.({type:'clock',remainingMs:Math.max(0,
      Math.min(deadlineAt,active?.deadlineAt??Math.min(providerDeadline,now()+binding.reservedSeconds*1000))-now()),
      dailyAllowance:{remainingSeconds:binding.remainingSeconds+binding.reservedSeconds,
        resetAt:binding.resetAt,timezone:binding.timezone,busy:true,active:Boolean(active)}})
    try{
      const opened=await openSession({...config,signal,handle,deadlineAt:providerDeadline,
        admissionExpiresAtMs:binding.admissionExpiresAtMs,activeSeconds:binding.reservedSeconds,onClosed,onActive:publishClock,
        setup:buildCoachAcquaintanceLiveSetup({model,personaId,locale,scenarioVersion:speechScenarioVersion})})
      if(typeof opened?.finish!=='function'||typeof opened?.closed!=='function')throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
      publishClock()
      return opened
    }catch(error){
      // Setup failure still waits for the actual close/zero-media receipt.
      // Never mint a second connection while this reservation is ambiguous.
      let timer
      await Promise.race([released,new Promise(resolve=>{timer=setTimeout(resolve,2200)})])
      clearTimeout(timer)
      throw error
    }
  }
  try {
    for (const [index,stage] of ACQUAINTANCE_STAGES.entries()) {
      const stageStart = startedAt + stage.start * 1000
      if (now() < stageStart) await wait(stageStart - now(), undefined, {signal})
      const stageEnd = Math.min(deadlineAt, startedAt + stage.end * 1000)
      const checkStage = () => {
        signal.throwIfAborted()
        if (now() < stageStart || now() >= stageEnd) throw Error('ACQUAINTANCE_FREE_EXPIRED')
      }
      checkStage()
      protocol = advanceAcquaintanceProtocolStage(protocol, now())
      if (index === 0 || stage.id === 'direction') {
        if (session) {
          if (!resumeHandle) throw Error('ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED')
          if(!await session.finish())throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
        }
        session = await connect(resumeHandle)
      }
      checkStage()
      onEvent?.({type:'stage',stageId:stage.id,startedAt,deadlineAt,protocol})
      const stageSignal = AbortSignal.any([signal, AbortSignal.timeout(stageEnd - now())])
      const sample = fixture(locale, stage.id)
      const bargeIn = stage.id === 'support'
      const firstQuestion = acquaintanceStageQuestions(stage.id)[0]
      const turnOptions = {
        pcm:bargeIn ? fixture(locale,'direction').pcm : sample.pcm,
        ...(bargeIn ? {interrupt:sample.pcm} : {}), requireHandle:stage.id === 'priorities',
        signal:stageSignal,
        directive:'The current introduction stage is '+stage.title[locale]+'. Respond briefly in '+localeNames[locale]+
          ' to what the speaker actually says. '+(stage.id === 'review' ? 'Answer the speaker from your recollection of this conversation, then close briefly.' :
          'Propose the supported '+firstQuestion.field+' fact through the existing fact tool, quoting the speaker exactly. '+
          'Use one short acknowledgment and at most one relevant follow-up.'),
        onAudio:audio => {checkStage(); onEvent?.({type:'audio',stageId:stage.id,audio})},
        onInterrupted:() => onEvent?.({type:'interrupted',stageId:stage.id})
      }
      let result
      try {
        result = await session.speak(turnOptions)
      } catch (error) {
        // Replay only this uncommitted synthetic turn, once, from a checkpoint
        // obtained for the preceding completed turn. Never retry a quota error.
        if (error?.message !== 'GEMINI_LIVE_RECONNECT_REQUIRED' || !resumeHandle || recoveryUsed) throw error
        checkStage()
        recoveryUsed = true
        if(!await session.closed())throw error
        onEvent?.({type:'interrupted',stageId:stage.id})
        session = await connect(resumeHandle)
        checkStage()
        result = await session.speak(turnOptions)
      }
      checkStage()
      checkTranscript(result.inputTranscript, sample.phrase)
      if (!result.outputTranscript?.trim() || !result.audio?.data ||
          (bargeIn && !result.interrupted)) throw Error('ACQUAINTANCE_FREE_TURN_UNVERIFIED')
      resumeHandle = result.handle || null
      if (stage.id === 'priorities' && !resumeHandle) throw Error('ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED')
      if (stage.id === 'review' && !rememberedTopic[locale].test(result.outputTranscript)) {
        throw Error('ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED')
      }
      if (firstQuestion) {
        // Apply the same transcript-grounded proposal checks as a native turn.
        // The fixture verifies speech recognition; it must never create the fact for Google.
        const proposal = result.proposals?.find(item => item?.field === firstQuestion.field)
        if (!proposal || typeof proposal.evidenceQuote !== 'string' || proposal.evidenceQuote.length > 400 ||
            typeof proposal.normalizedValue !== 'string' || (proposal.field === 'preferred_name' &&
            coachOpeningNameCandidate(proposal.normalizedValue) !== proposal.normalizedValue)) {
          throw Error('ACQUAINTANCE_FREE_EVIDENCE_UNVERIFIED')
        }
        const fact = recordVolunteeredAcquaintanceFact(protocol, {
          sourceTurn:{id:randomUUID(),role:'user',content:result.inputTranscript.trim()}, at:now(),
          check:{...proposal,questionId:firstQuestion.id,status:'matched',confidence:'high'}})
        if (!fact) throw Error('ACQUAINTANCE_FREE_EVIDENCE_UNVERIFIED')
        protocol = fact.protocol
      } else {
        protocol = markAcquaintanceProtocolReview(protocol,{notSharedTurnIds:protocol.answers.map(row => row.id)})
      }
      receipts.push({stageId:stage.id,inputVerified:true,outputBytes:Buffer.byteLength(result.audio.data,'base64'),
        latencyMs:result.latencyMs,interrupted:result.interrupted === true})
      onEvent?.({type:'turn',stageId:stage.id,protocol,inputTranscript:result.inputTranscript,outputTranscript:result.outputTranscript})
    }
    completed=true
    return {provider:'gemini_live_free',model,startedAt,deadlineAt,resumed:true,stages:receipts}
  } finally {
    if(session){
      const closed=await session.finish()
      if(completed&&!closed)throw Error('ACQUAINTANCE_FREE_UNAVAILABLE')
    }
  }
}
