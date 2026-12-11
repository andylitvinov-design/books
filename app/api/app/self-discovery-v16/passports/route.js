import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {createV16CourseRepository} from '@/lib/app/personality-v16-course-repository'
import {createV16CourseHandler} from '@/lib/app/personality-v16-course-handler.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
// Reuse existing verified account header, same-origin, rate-limit and private response handling.
const handle=createV16CourseHandler({getConfig:getAppConfig,origin:requestOrigin,sameOrigin:requireSameOrigin,auth:createRequestAuth,rate:consumeRate,repository:config=>({read:actor=>createV16CourseRepository(config).readPassports(actor)}),json:(body,options)=>NextResponse.json(body,options)})
export const GET=handle
