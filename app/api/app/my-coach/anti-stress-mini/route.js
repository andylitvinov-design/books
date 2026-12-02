import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {readSavedMyCoachMini,writeTrustedMyCoachMini} from '@/lib/app/personal-coaching'
import {createAntiStressMiniReadHandler} from '@/lib/app/anti-stress-mini-read.mjs'
import {launchMiniLive} from '@/lib/app/anti-stress-mini-live'
import {acquaintanceCountry} from '@/lib/app/my-coach-acquaintance-live'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

const miniHandler=createAntiStressMiniReadHandler({getConfig:getAppConfig,origin:requestOrigin,sameOrigin:requireSameOrigin,auth:createRequestAuth,
 json:(body,options)=>NextResponse.json(body,options),
 rate:(config,actor)=>consumeRate(config,{op:'my-coach-mini-private-result',actor:actor.id},60,3600),read:readSavedMyCoachMini,review:writeTrustedMyCoachMini,
 launch:(config,actor,body,request)=>launchMiniLive(config,actor,body,acquaintanceCountry(request)),
 enabled:()=>process.env.HH_MY_COACH_ANTI_STRESS_MINI_RESULTS_ENABLED==='true'})

export const GET=miniHandler
export const PATCH=miniHandler
export const POST=miniHandler
