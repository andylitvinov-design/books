import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {normalizeCompanionRequest} from '@/lib/app/coach-companion.mjs'
import {readCoachCompanion} from '@/lib/app/coach-companion-server.js'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export async function POST(request){
 let auth
 try{
  const config=getAppConfig()
  requireSameOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if(new URL(request.url).searchParams.size)throw new AppError('INVALID_QUERY',400)
  const body=normalizeCompanionRequest(await readBody(request,512),PUBLIC_COACH_PERSONA_IDS)
  if(!body)throw new AppError('INVALID_REQUEST',400)
  await consumeRate(config,{op:'coach-companion-preview',actor:actor.id},10,3600)
  const data=await readCoachCompanion(config,actor,body)
  return auth.apply(NextResponse.json(data,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
