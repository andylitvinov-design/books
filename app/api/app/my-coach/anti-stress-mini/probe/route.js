import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate,consumeRateBatch} from '@/lib/app/database'
import {acquaintanceCountry} from '@/lib/app/my-coach-acquaintance-live.js'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access.js'
import {createAntiStressMiniProbeHandler,createMiniGoogleReadToken} from '@/lib/app/anti-stress-mini-probe.mjs'
import {runAntiStressMiniSyntheticSession} from '@/lib/coaching/anti-stress-mini-free-live.mjs'
import {geminiLiveTokenQuota} from '@/lib/coaching/gemini-live-quota.mjs'
import {createAcquaintanceFreeAllowance} from '@/lib/app/acquaintance-free-allowance.js'
import {sharedFreeCoachingAllowanceEnabled} from '@/lib/app/coaching-free-day-quota.js'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=200

export const POST=createAntiStressMiniProbeHandler({getConfig:getAppConfig,sameOrigin:requireSameOrigin,auth:createRequestAuth,
 json:(body,options)=>NextResponse.json(body,options),streamingResponse:(body,options)=>new NextResponse(body,options),
 owner:practitionerEmailAllowed,country:acquaintanceCountry,run:runAntiStressMiniSyntheticSession,
 enabled:config=>process.env.HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED==='true'&&sharedFreeCoachingAllowanceEnabled(config),
 allowance:createAcquaintanceFreeAllowance,
 token:request=>process.env.VERCEL==='1'?createMiniGoogleReadToken({oidc:request.headers.get('x-vercel-oidc-token'),
  wifProjectNumber:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER,
  geminiProjectNumber:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER,
  pool:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_POOL,
  provider:process.env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROVIDER}):null,
 reserve:(config,actor)=>consumeRate(config,{op:'my-coach-mini-synthetic-probe',actor:actor.id},2,3600),
 reserveAttempt:(config,actor)=>consumeRateBatch(config,geminiLiveTokenQuota(actor.id,{ownerTrial:true}).attempts)})
