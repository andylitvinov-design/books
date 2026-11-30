import {AppError, requireUUID} from '../assessments/contracts.js'
import {PRIVATE_HEADERS, safeError} from './http.js'

export function createAntiStressMiniReadHandler({getConfig, origin, auth, rate, read, enabled = () => false, json = Response.json}) {
  const respond = (payload, status = 200) => json(payload, {status, headers: PRIVATE_HEADERS})
  return async request => {
    let session
    try {
      if (request.method !== 'GET') throw new AppError('METHOD_NOT_ALLOWED', 405)
      const config = getConfig()
      origin(request, config)
      session = auth(request, config)
      const actor = await session.verified()
      if (request.headers.get('x-hh-account-id') !== actor.id) throw new AppError('ACCOUNT_CHANGED', 409)
      if (!enabled()) throw new AppError('MINI_SESSION_UNAVAILABLE', 503)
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
