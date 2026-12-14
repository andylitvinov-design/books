import {NextResponse} from 'next/server'
import {getAppConfig, requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS, safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {readBusinessCourseLesson} from '@/lib/app/business-course-runs.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export const preferredRegion = 'yul1'

export async function GET(request) {
  let auth
  try {
    const config = getAppConfig()
    requestOrigin(request, config)
    auth = createRequestAuth(request, config)
    const actor = await auth.verified()
    if (request.headers.get('x-hh-account-id') !== actor.id) throw new AppError('ACCOUNT_CHANGED', 409)
    const query = new URL(request.url).searchParams
    if ([...query.keys()].some(key => !['run', 'lesson', 'view'].includes(key) || query.getAll(key).length !== 1) ||
        !/^[1-8]$/.test(query.get('lesson') || '') || !['entry', 'report'].includes(query.get('view'))) {
      throw new AppError('INVALID_QUERY', 400)
    }
    await consumeRate(config, {op: 'business-course-lesson-read', actor: actor.id}, 120, 3600)
    const result = await readBusinessCourseLesson(config, actor, query.get('run'), Number(query.get('lesson')), query.get('view') === 'report')
    return auth.apply(NextResponse.json(result, {headers: PRIVATE_HEADERS}))
  } catch (error) {
    const safe = safeError(error)
    const result = NextResponse.json({error: safe.code}, {status: safe.status, headers: PRIVATE_HEADERS})
    return auth ? auth.apply(result) : result
  }
}
