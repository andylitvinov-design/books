import {createGoogleFreeProjectReadToken} from '../coaching/gemini-free-project-read-token.mjs'
import {AppError} from '../assessments/contracts.js'
import {PRIVATE_HEADERS, readBody, safeError} from './http.js'
import {mayRenderPublicGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'

// Keep the Mini probe's public error contract while sharing the Google STS exchange.
export function createMiniGoogleReadToken(options) {
  return createGoogleFreeProjectReadToken(options, 'MINI_FREE_PROJECT_UNVERIFIED')
}

export function createAntiStressMiniProbeHandler({getConfig,sameOrigin,auth,owner,country,token,reserve,reserveAttempt,allowance,run,enabled=()=>false,
  json=Response.json, streamingResponse=(body,options)=>new Response(body,options)}) {
  return async request => {
    let session
    try {
      if (request.method!=='POST') throw new AppError('METHOD_NOT_ALLOWED',405)
      const config = getConfig()
      sameOrigin(request,config)
      session = auth(request,config)
      const actor = await session.verified()
      if (request.headers.get('x-hh-account-id')!==actor.id) throw new AppError('ACCOUNT_CHANGED',409)
      if (!owner(actor)) throw new AppError('ACCESS_DENIED',403)
      if (!enabled(config) || typeof allowance!=='function') throw new AppError('MINI_FREE_TRIAL_UNAVAILABLE',503)
      const body = await readBody(request,384)
      if (Object.keys(body).length!==2 || !['en','ru','es'].includes(body.locale) || !PUBLIC_COACH_PERSONA_IDS.includes(body.personaId)) {
        throw new AppError('MINI_FREE_TRIAL_INPUT_INVALID',400)
      }
      const region = country(request), getAccessToken = token(request)
      if (!mayRenderPublicGeminiAudio(region) || !getAccessToken) throw new AppError('MINI_FREE_TRIAL_UNAVAILABLE',503)
      const shared=allowance(config,actor)
      if (typeof shared?.reserveConnection!=='function'||typeof shared?.settleConnection!=='function') throw new AppError('MINI_FREE_TRIAL_UNAVAILABLE',503)
      await reserve(config,actor)
      const cancel = new AbortController()
      const abort = () => cancel.abort()
      const signal = AbortSignal.any([request.signal,cancel.signal])
      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        async start(controller) {
          const send = event => { if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event)+'\n')) }
          let flushTimer
          const stage = ({stageId,remainingMs,audio}) => {
            send({type:'stage',stageId,remainingMs,audio})
            clearTimeout(flushTimer)
            // WebKit can retain the last network chunk until the next write.
            // One JSON whitespace byte releases the audio before the next stage.
            flushTimer=setTimeout(()=>{
              if(!signal.aborted)controller.enqueue(encoder.encode(' '))
            },100)
          }
          try {
            const result = await run({country:region,locale:body.locale,personaId:body.personaId},{getAccessToken,signal,
              reserveAttempt:()=>reserveAttempt?.(config,actor),
              reserveConnection:shared.reserveConnection,settleConnection:shared.settleConnection,
              onStage:stage})
            send({type:'complete',sessionId:result.sessionId,stageCount:result.stages.length})
          } catch (error) {
            const safe = ['MINI_FREE_PROJECT_UNVERIFIED','MINI_FREE_TRIAL_EXPIRED','MINI_FREE_TRIAL_UNAVAILABLE','GEMINI_LIVE_UNAVAILABLE','COACHING_FREE_DAILY_LIMIT','COACHING_FREE_DAILY_BUSY','COACHING_FREE_DAY_UNAVAILABLE']
            send({type:'error',code:safe.includes(error?.message)?error.message:'MINI_FREE_TRIAL_FAILED'})
          } finally { clearTimeout(flushTimer); if (!cancel.signal.aborted) controller.close() }
        },
        cancel:abort,
      })
      return session.apply(streamingResponse(stream,{headers:{...PRIVATE_HEADERS,'Cache-Control':PRIVATE_HEADERS['Cache-Control']+', no-transform','Content-Type':'application/x-ndjson; charset=utf-8'}}))
    } catch (error) {
      const safe=safeError(error)
      const response=json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
      return session?session.apply(response):response
    }
  }
}
