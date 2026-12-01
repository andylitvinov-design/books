import {NextResponse} from 'next/server'
import {getAppConfig, requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate, consumeRateBatch} from '@/lib/app/database'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access.js'
import {acquaintanceCountry} from '@/lib/app/my-coach-acquaintance-live.js'
import {acquaintanceFreePilotHandler, acquaintanceFreePilotAvailabilityHandler} from '@/lib/app/acquaintance-free-pilot-route.mjs'
import {createGoogleFreeProjectReadToken} from '@/lib/coaching/gemini-free-project-read-token.mjs'
import {geminiLiveTokenQuota} from '@/lib/coaching/gemini-live-quota.mjs'
import {runAcquaintanceFreePilot} from '@/lib/coaching/acquaintance-free-pilot.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export const preferredRegion = 'yul1'
export const maxDuration = 200

const enabled=() => process.env.HH_COACH_ACQUAINTANCE_ENABLED !== 'false' && process.env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED === 'true'

export const GET = acquaintanceFreePilotAvailabilityHandler({
  getConfig:getAppConfig, auth:createRequestAuth, owner:practitionerEmailAllowed,
  country:acquaintanceCountry, enabled, json:NextResponse.json.bind(NextResponse),
})

export const POST = acquaintanceFreePilotHandler({
  getConfig:getAppConfig, sameOrigin:requireSameOrigin, auth:createRequestAuth,
  owner:practitionerEmailAllowed, country:acquaintanceCountry,
  enabled,
  token:request => process.env.VERCEL === '1' && createGoogleFreeProjectReadToken({
    oidc:request.headers.get('x-vercel-oidc-token'),
    wifProjectNumber:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER,
    geminiProjectNumber:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER,
    pool:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_POOL,
    provider:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROVIDER,
  }),
  // The DB window starts on admission. Duplicate clicks, tabs and reloads
  // cannot open another synthetic session within its full server deadline.
  reserve:(config, actor) => consumeRate(config, {op:'my-coach-acquaintance-free-pilot',actor:actor.id}, 1, 180),
  reserveAttempt:(config, actor) => consumeRateBatch(config, geminiLiveTokenQuota(actor.id,{ownerTrial:true}).attempts),
  run:runAcquaintanceFreePilot, json:NextResponse.json.bind(NextResponse),
  response:(stream, init) => new NextResponse(stream, init),
})
