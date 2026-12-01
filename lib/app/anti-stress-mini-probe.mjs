import {AppError} from '../assessments/contracts.js'
import {PRIVATE_HEADERS, readBody, safeError} from './http.js'
import {mayRenderPublicGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'

const tokenType = 'urn:ietf:params:oauth:token-type:'
const id = value => typeof value === 'string' && /^[a-z][a-z0-9-]{3,31}$/.test(value)
const googleProjectNumber = value => typeof value === 'string' && /^\d{6,20}$/.test(value)

// Use Vercel's workload identity, exchanged for a short-lived Google token.
// Google requires billing on the project that hosts the identity pool. The
// Gemini key is verified against a separate unbilled project by the cost guard.
export function createMiniGoogleReadToken({oidc, wifProjectNumber, geminiProjectNumber, pool, provider, fetcher = globalThis.fetch}) {
  if (typeof oidc !== 'string' || !oidc || oidc.length > 8192 || !googleProjectNumber(wifProjectNumber) ||
      !googleProjectNumber(geminiProjectNumber) || wifProjectNumber === geminiProjectNumber || !id(pool) || !id(provider)) return null
  const audience = `//iam.googleapis.com/projects/${wifProjectNumber}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`
  let token, expiresAt = 0
  return async ({signal}) => {
    if (signal?.aborted) throw Error('MINI_FREE_PROJECT_UNVERIFIED')
    if (token && expiresAt > Date.now() + 30000) return token
    const body = new URLSearchParams({audience, grant_type:'urn:ietf:params:oauth:grant-type:token-exchange',
      requested_token_type:tokenType+'access_token', subject_token_type:tokenType+'jwt', subject_token:oidc,
      scope:'https://www.googleapis.com/auth/cloud-platform'})
    try {
      const response = await fetcher('https://sts.googleapis.com/v1/token', {method:'POST',redirect:'error',cache:'no-store',body,signal})
      if (!response.ok) throw Error()
      const data = await response.json()
      if (typeof data.access_token !== 'string' || !data.access_token || data.access_token.length > 8192 ||
          !Number.isFinite(data.expires_in) || data.expires_in <= 0 || signal?.aborted) throw Error()
      token = data.access_token
      expiresAt = Date.now() + Math.min(3600, data.expires_in) * 1000
      return token
    } catch { throw Error('MINI_FREE_PROJECT_UNVERIFIED') }
  }
}

export function createAntiStressMiniProbeHandler({getConfig,sameOrigin,auth,owner,country,token,reserve,reserveAttempt,run,enabled=()=>false,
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
      if (!enabled()) throw new AppError('MINI_FREE_TRIAL_UNAVAILABLE',503)
      const body = await readBody(request,384)
      if (Object.keys(body).length!==2 || !['en','ru','es'].includes(body.locale) || !PUBLIC_COACH_PERSONA_IDS.includes(body.personaId)) {
        throw new AppError('MINI_FREE_TRIAL_INPUT_INVALID',400)
      }
      const region = country(request), getAccessToken = token(request)
      if (!mayRenderPublicGeminiAudio(region) || !getAccessToken) throw new AppError('MINI_FREE_TRIAL_UNAVAILABLE',503)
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
              onStage:stage})
            send({type:'complete',sessionId:result.sessionId,stageCount:result.stages.length})
          } catch (error) {
            const safe = ['MINI_FREE_PROJECT_UNVERIFIED','MINI_FREE_TRIAL_EXPIRED','MINI_FREE_TRIAL_UNAVAILABLE','GEMINI_LIVE_UNAVAILABLE']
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
