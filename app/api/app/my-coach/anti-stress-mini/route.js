import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {readSavedMyCoachMini} from '@/lib/app/personal-coaching'
import {createAntiStressMiniReadHandler} from '@/lib/app/anti-stress-mini-read.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

export const GET=createAntiStressMiniReadHandler({getConfig:getAppConfig,origin:requestOrigin,auth:createRequestAuth,
 json:(body,options)=>NextResponse.json(body,options),
 rate:(config,actor)=>consumeRate(config,{op:'my-coach-mini-private-result',actor:actor.id},60,3600),read:readSavedMyCoachMini,
 enabled:()=>process.env.HH_MY_COACH_ANTI_STRESS_MINI_RESULTS_ENABLED==='true'})
