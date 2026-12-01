import {ANTI_STRESS_MINI_SESSION_ID} from '../coaching/anti-stress-course.mjs'
import {AppError, requireUUID} from '../assessments/contracts.js'
import {PRIVATE_HEADERS, safeError, readBody} from './http.js'

export function createAntiStressMiniReadHandler({getConfig, origin, sameOrigin, auth, rate, read, review, launch, enabled = () => false, json = Response.json}) {
  const respond = (payload, status = 200) => json(payload, {status, headers: PRIVATE_HEADERS})
  return async request => {
    let session
    try {
      const reviewing = request.method === 'PATCH' && typeof review === 'function' && typeof sameOrigin === 'function'
      const launching = request.method === 'POST' && typeof launch === 'function' && typeof sameOrigin === 'function'
      if (!reviewing && !launching && request.method !== 'GET') throw new AppError('METHOD_NOT_ALLOWED', 405)
      const config = getConfig()
      if (reviewing || launching) sameOrigin(request, config)
      else origin(request, config)
      session = auth(request, config)
      const actor = await session.verified()
      if (request.headers.get('x-hh-account-id') !== actor.id) throw new AppError('ACCOUNT_CHANGED', 409)
      if (!enabled()) throw new AppError('MINI_SESSION_UNAVAILABLE', 503)
      if (launching) {
        if (new URL(request.url).search) throw new AppError('MINI_SESSION_INVALID',400)
        const body=await readBody(request,4096)
        await rate(config,actor)
        return session.apply(respond(await launch(config,actor,body,request)))
      }
      if (reviewing) {
        const body = await readBody(request, 8192)
        if (new URL(request.url).search || body.type !== 'review_batch' || body.sessionId !== ANTI_STRESS_MINI_SESSION_ID ||
            Object.keys(body).some(key => !['type','sessionId','runId','protocolId','batchId','eventId','expectedRevision','decisions'].includes(key)) ||
            typeof body.batchId !== 'string' || !Number.isSafeInteger(body.expectedRevision) || body.expectedRevision < 1 ||
            !Array.isArray(body.decisions) || body.decisions.length < 1 || body.decisions.length > 3) throw new AppError('MINI_SESSION_INVALID',400)
        const runId = requireUUID(body.runId), protocolId = requireUUID(body.protocolId), eventId = requireUUID(body.eventId)
        const {batchId,expectedRevision,decisions} = body
        await rate(config, actor)
        const view = await review(config, actor, {action:'owner_review',runId,protocolId,eventId,batchId,expectedRevision,decisions})
        return session.apply(respond({view, review:{runId,protocolId,sessionId:body.sessionId,eventId,batchId,reviewRevision:expectedRevision+1}}))
      }
      const params = new URL(request.url).searchParams
      if ([...params.keys()].length !== 2 || params.getAll('runId').length !== 1 || params.getAll('protocolId').length !== 1) {
        throw new AppError('MINI_SESSION_INVALID', 400)
      }
      const identity = {runId: requireUUID(params.get('runId')), protocolId: requireUUID(params.get('protocolId'))}
      await rate(config, actor)
      const view = await read(config, actor, identity)
      if (!view) throw new AppError('MINI_SESSION_NOT_FOUND', 404)
      return session.apply(respond(view))
    } catch (error) {
      const safe = safeError(error)
      const response = respond({error: safe.code}, safe.status)
      return session ? session.apply(response) : response
    }
  }
}
