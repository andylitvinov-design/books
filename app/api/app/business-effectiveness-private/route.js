import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {createWorkHistoryRepository} from '@/lib/app/professional-discovery-storage.js'
import {createWorkHistoryHandler} from '@/lib/app/professional-discovery-storage-handler.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
const handle=createWorkHistoryHandler({getConfig:getAppConfig,origin:requestOrigin,sameOrigin:requireSameOrigin,auth:createRequestAuth,rate:consumeRate,repository:createWorkHistoryRepository,json:(body,options)=>NextResponse.json(body,options)})
export const GET=handle
export const POST=handle
