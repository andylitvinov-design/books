import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {normalizeInboxCommand} from '@/lib/app/coach-companion-inbox.mjs'
import {readCompanionInbox,changeCompanionInbox} from '@/lib/app/coach-companion-inbox-store.js'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
async function handle(request,write){
 let auth
 try{
  const config=getAppConfig()
  if(write)requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if(new URL(request.url).searchParams.size)throw new AppError('INVALID_QUERY',400)
  const command=write?normalizeInboxCommand(await readBody(request,1024),PUBLIC_COACH_PERSONA_IDS):null
  if(write&&!command)throw new AppError('INVALID_REQUEST',400)
  // Revocation and deletion have an independent rate bucket.
  await consumeRate(config,{op:write?'coach-companion-inbox-'+command.action:'coach-companion-inbox-read',actor:actor.id},write?20:60,3600)
  const data=write?await changeCompanionInbox(config,actor,command):await readCompanionInbox(config,actor)
  return auth.apply(NextResponse.json({accountId:actor.id,...data},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
