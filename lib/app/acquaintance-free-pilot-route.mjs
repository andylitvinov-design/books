import {AppError} from '../assessments/contracts.js'
import {PRIVATE_HEADERS, readBody} from './http.js'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {mayRenderPublicGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'

import {ACQUAINTANCE_STAGES} from '../coaching/coach-acquaintance.mjs'
import {supportsPrivateGeminiLiveModel} from '../coaching/gemini-live-provider.mjs'
import {coachingAllowancePresentation} from '../coaching/coaching-allowance-presentation.mjs'

function pilotReceipt(result) {
  if (result?.provider !== 'gemini_live_free' || !supportsPrivateGeminiLiveModel(result.model) ||
      result.resumed !== true || result.stages?.length !== ACQUAINTANCE_STAGES.length) throw Error('INVALID_RECEIPT')
  const stages = result.stages.map((row,index) => {
    if (row.stageId !== ACQUAINTANCE_STAGES[index].id || row.inputVerified !== true ||
        !Number.isSafeInteger(row.latencyMs) || row.latencyMs < 0 || row.latencyMs > 180000 ||
        !Number.isSafeInteger(row.outputBytes) || row.outputBytes < 4800 ||
        typeof row.interrupted !== 'boolean') throw Error('INVALID_RECEIPT')
    return {stageId:row.stageId, latencyMs:row.latencyMs, outputBytes:row.outputBytes, interrupted:row.interrupted}
  })
  if (!stages.some(row => row.interrupted)) throw Error('INVALID_RECEIPT')
  return {model:result.model, resumed:true, stages}
}

function courseSmokeReceipt(result,courseSessionId){
  if(result?.provider!=='gemini_live_free'||!supportsPrivateGeminiLiveModel(result.model)||
    result.courseSessionId!==courseSessionId||result.scope!=='synthetic_transport_only'||result.closed!==true||result.turns?.length!==2)
    throw Error('INVALID_RECEIPT')
  const turns=result.turns.map((turn,index)=>{
    if(turn.stageId!==['first','second'][index]||turn.inputVerified!==true||turn.outputVerified!==true||
      !Number.isSafeInteger(turn.latencyMs)||turn.latencyMs<0||turn.latencyMs>120000||
      !Number.isSafeInteger(turn.outputBytes)||turn.outputBytes<4800)throw Error('INVALID_RECEIPT')
    return {stageId:turn.stageId,inputVerified:true,outputVerified:true,latencyMs:turn.latencyMs,outputBytes:turn.outputBytes}
  })
  return {model:result.model,courseSessionId,scope:'synthetic_transport_only',closed:true,turns}
}

function publicPracticeReceipt(result,body){
 if(result?.provider!=='gemini_live_free'||!supportsPrivateGeminiLiveModel(result.model)||result.scope!=='public_practice'||
   result.courseSessionId!==body.courseSessionId||result.commandId!==body.commandId||result.closed!==true||
   !Number.isSafeInteger(result.outputBytes)||result.outputBytes<4800||
   !Number.isSafeInteger(result.latencyMs)||result.latencyMs<0||result.latencyMs>60000)throw Error('INVALID_RECEIPT')
 return {model:result.model,scope:'public_practice',courseSessionId:body.courseSessionId,commandId:body.commandId,
   closed:true,outputBytes:result.outputBytes,latencyMs:result.latencyMs}
}

function pilotAllowanceSnapshot(value,actor,locale,{active=false,ownerRequired=false}={}) {
  if(!value||typeof active!=='boolean'||(ownerRequired&&(value.accountId!==actor.id||value.available!==true||value.busy!==false)))throw Error('INVALID_ALLOWANCE')
  const snapshot={accountId:actor.id,available:true,remainingSeconds:value.remainingSeconds,
    resetAt:value.resetAt,timezone:value.timezone,busy:value.busy}
  if(!coachingAllowancePresentation(snapshot,actor.id,locale))throw Error('INVALID_ALLOWANCE')
  return {...snapshot,active}
}

function streamFailure(error) {
  if(['COACHING_FREE_DAILY_LIMIT','COACHING_FREE_DAILY_BUSY'].includes(error?.code??error?.message))return error.code??error.message
  if (error?.status === 429 || error?.code === 'RATE_LIMITED' || error?.message === 'GEMINI_LIVE_QUOTA_EXHAUSTED') return 'RATE_LIMITED'
  if (error?.message === 'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED') return 'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED'
  if (error?.message === 'ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED' || error?.message === 'GEMINI_LIVE_RECONNECT_REQUIRED') return 'ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED'
  return 'ACQUAINTANCE_FREE_UNAVAILABLE'
}

// Capability check for the isolated training entry. Never opens Google, reads
// client memory or reserves quota; the existing POST repeats every access gate.
export function acquaintanceFreePilotAvailabilityHandler({getConfig, auth, owner, enabled, country, readiness, json}) {
  return async request => {
    let session
    try {
      const config = getConfig()
      session = auth(request, config)
      const actor = await session.verified()
      if (request.headers.get('x-hh-account-id') !== actor.id) throw new AppError('ACCOUNT_CHANGED', 409)
      const allowed = owner(actor) && enabled() && mayRenderPublicGeminiAudio(country(request))
      const capability = allowed && typeof readiness === 'function' ? readiness(request,config,actor) : null
      return session.apply(json({
        available:capability?.available === true,
        model:capability?.available === true ? capability.model : null,
        reason:capability?.reason || 'training_unavailable',
      }, {headers:PRIVATE_HEADERS}))
    } catch (error) {
      const known = error instanceof AppError
      const result = json({error:known ? error.code : 'ACQUAINTANCE_FREE_UNAVAILABLE'}, {
        status:known ? error.status : 503, headers:PRIVATE_HEADERS
      })
      return session ? session.apply(result) : result
    }
  }
}

export function acquaintanceFreePilotHandler({getConfig, sameOrigin, auth, owner, enabled,
  country, token, reserve, reserveAttempt, createAllowance, run, courseSmokeAllowed=()=>false, runCourseSmoke, publicPracticeAllowed=()=>false, runPublicPractice, reservePractice, json, response}) {
  return async request => {
    let session
    try {
      const config = getConfig()
      sameOrigin(request, config)
      session = auth(request, config)
      const actor = await session.verified()
      if (request.headers.get('x-hh-account-id') !== actor.id) throw new AppError('ACCOUNT_CHANGED', 409)
      if (!owner(actor)) throw new AppError('ACCESS_DENIED', 403)
      const region = country(request)
      if (!enabled() || !mayRenderPublicGeminiAudio(region)) throw new AppError('ACQUAINTANCE_FREE_UNAVAILABLE', 503)
      const body = await readBody(request, 384)
      const practice=Object.hasOwn(body,'commandId')
      const courseSmoke=!practice&&Object.hasOwn(body,'courseSessionId')
      if (Object.keys(body).length !== (practice?5:courseSmoke?4:3) || body.syntheticAudioConsent !== true ||
          !['en','ru','es'].includes(body.locale) || !PUBLIC_COACH_PERSONA_IDS.includes(body.personaId) ||
          (practice&&(!publicPracticeAllowed({courseSessionId:body.courseSessionId,commandId:body.commandId})||
            !['en','ru'].includes(body.locale)||typeof runPublicPractice!=='function'||typeof reservePractice!=='function'))||
          (courseSmoke&&(!courseSmokeAllowed(body.courseSessionId)||typeof runCourseSmoke!=='function'))) {
        throw new AppError('INVALID_PILOT_SELECTION', 400)
      }
      const getAccessToken = token(request)
      if (!getAccessToken) throw new AppError('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED', 503)
      if(typeof createAllowance!=='function')throw new AppError('COACHING_FREE_DAY_UNAVAILABLE',503)
      const allowance=createAllowance(config,actor)
      if(typeof allowance?.reserveConnection!=='function'||typeof allowance?.settleConnection!=='function')
        throw new AppError('COACHING_FREE_DAY_UNAVAILABLE',503)
      const startedAt = Date.now()
      const deadlineAt = startedAt + 180000
      await (practice?reservePractice:reserve)(config, actor)
      const cancel = new AbortController()
      const signal = AbortSignal.any([request.signal, cancel.signal, AbortSignal.timeout(Math.max(1, deadlineAt - Date.now()))])
      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        async start(controller) {
          let clockSent=false
          const send = packet => {
            if (!cancel.signal.aborted && !request.signal.aborted) {
              controller.enqueue(encoder.encode(JSON.stringify(packet) + '\n'))
            }
          }
          try {
            const execute=practice?runPublicPractice:courseSmoke?runCourseSmoke:run
            const result = await execute({country:region, locale:body.locale, personaId:body.personaId,
              ...(practice?{courseSessionId:body.courseSessionId,commandId:body.commandId}:courseSmoke?{courseSessionId:body.courseSessionId}:{})}, {
              getAccessToken, signal, deadlineAt, reserveAttempt:() => reserveAttempt(config, actor),
              reserveConnection:allowance.reserveConnection,settleConnection:allowance.settleConnection,
              onEvent:event => {
                if (signal.aborted) return
                if(event.type==='clock'){
                  if(!Number.isSafeInteger(event.remainingMs)||event.remainingMs<=0||event.remainingMs>180000||typeof event.dailyAllowance?.active!=='boolean')throw Error('INVALID_CLOCK')
                  const dailyAllowance=pilotAllowanceSnapshot(event.dailyAllowance,actor,body.locale,{active:event.dailyAllowance?.active})
                  send({type:clockSent?'clock':'started',remainingMs:event.remainingMs,dailyAllowance})
                  clockSent=true
                  return
                }
                if(!clockSent)throw Error('INVALID_CLOCK')
                // Pilot outputs are fixed synthetic data. Never serialize the engine
                // object (socket metadata, resume handles, credentials) to the browser.
                const {type, stageId, protocol, inputTranscript, outputTranscript, audio} = event
                if (['stage','turn','audio','interrupted'].includes(type)) send({type, stageId, protocol, inputTranscript, outputTranscript, audio})
              }
            })
            if(!clockSent)throw Error('INVALID_CLOCK')
            const settled=typeof allowance.snapshot==='function'?allowance.snapshot():null
            const dailyAllowance=typeof allowance.snapshot==='function'?pilotAllowanceSnapshot(settled,actor,body.locale,{ownerRequired:true}):null
            send({type:'complete', receipt:practice?publicPracticeReceipt(result,body):courseSmoke?courseSmokeReceipt(result,body.courseSessionId):pilotReceipt(result),...(dailyAllowance?{dailyAllowance}:{})})
          } catch (error) {
            send({type:'error', code:streamFailure(error)})
          } finally {
            if (!cancel.signal.aborted) controller.close()
          }
        },
        cancel() { cancel.abort() }
      })
      return session.apply(response(stream, {headers:{...PRIVATE_HEADERS, 'Content-Type':'application/x-ndjson; charset=utf-8'}}))
    } catch (error) {
      const known = error instanceof AppError
      const result = json({error:known ? error.code : 'ACQUAINTANCE_FREE_UNAVAILABLE'}, {
        status:known ? error.status : 503, headers:PRIVATE_HEADERS
      })
      return session ? session.apply(result) : result
    }
  }
}
