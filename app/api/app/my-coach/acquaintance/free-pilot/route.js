import {NextResponse} from 'next/server'
import {getAppConfig, requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate, consumeRateBatch} from '@/lib/app/database'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access.js'
import {acquaintanceCountry} from '@/lib/app/my-coach-acquaintance-live.js'
import {acquaintanceFreePilotHandler, acquaintanceFreePilotAvailabilityHandler} from '@/lib/app/acquaintance-free-pilot-route.mjs'
import {googleFreeProjectReaderForRequest} from '@/lib/coaching/gemini-free-project-read-token.mjs'
import {geminiLiveTokenQuota} from '@/lib/coaching/gemini-live-quota.mjs'
import {createAcquaintanceFreeAllowance} from '@/lib/app/acquaintance-free-allowance.js'
import {sharedFreeCoachingAllowanceEnabled} from '@/lib/app/coaching-free-day-quota.js'
import {runAcquaintanceFreePilot} from '@/lib/coaching/acquaintance-free-pilot.mjs'
import {isCourseFreeSmokeId,runCourseFreeSmoke,runCoursePublicPractice} from '@/lib/coaching/coach-course-free-smoke.mjs'
import {publicLivePracticeSelection} from '@/lib/coaching/coach-public-live-catalog.mjs'
import {acquaintanceFreePilotReadiness} from '@/lib/app/acquaintance-free-pilot-readiness.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export const preferredRegion = 'yul1'
export const maxDuration = 200

const enabled=() => process.env.HH_COACH_ACQUAINTANCE_ENABLED !== 'false' && process.env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED === 'true' && sharedFreeCoachingAllowanceEnabled(getAppConfig())

export const GET = acquaintanceFreePilotAvailabilityHandler({
  getConfig:getAppConfig, auth:createRequestAuth, owner:practitionerEmailAllowed,
  country:acquaintanceCountry, enabled, readiness:acquaintanceFreePilotReadiness,
  json:NextResponse.json.bind(NextResponse),
})

export const POST = acquaintanceFreePilotHandler({
  getConfig:getAppConfig, sameOrigin:requireSameOrigin, auth:createRequestAuth,
  owner:practitionerEmailAllowed, country:acquaintanceCountry,
  enabled,
  token:request => googleFreeProjectReaderForRequest(request),
  // The DB window starts on admission. Duplicate clicks, tabs and reloads
  // cannot open another synthetic session within its full server deadline.
  reserve:(config, actor) => consumeRate(config, {op:'my-coach-acquaintance-free-pilot',actor:actor.id}, 1, 180),
  reserveAttempt:(config, actor) => consumeRateBatch(config, geminiLiveTokenQuota(actor.id,{ownerTrial:true}).attempts),
  createAllowance:createAcquaintanceFreeAllowance,
  publicPracticeAllowed:publicLivePracticeSelection, runPublicPractice:runCoursePublicPractice,
  reservePractice:(config, actor)=>consumeRate(config,{op:'my-coach-public-live-practice',actor:actor.id},3,60),
  run:runAcquaintanceFreePilot, courseSmokeAllowed:isCourseFreeSmokeId, runCourseSmoke:runCourseFreeSmoke,
  json:NextResponse.json.bind(NextResponse),
  response:(stream, init) => new NextResponse(stream, init),
})
