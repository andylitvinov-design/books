import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {readMyCoachCommunicationStyle,writeMyCoachCommunicationStyle} from '@/lib/app/personal-coaching'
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
  const expected=request.headers.get('x-hh-account-id')
  if((write||expected)&&expected!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if([...new URL(request.url).searchParams.keys()].length)throw new AppError('MY_COACH_STYLE_INVALID',400)
  await consumeRate(config,{op:write?'coach-communication-style-write':'coach-communication-style-read',actor:actor.id},write?20:60,3600)
  const result=write?await writeMyCoachCommunicationStyle(config,actor,await readBody(request,1024)):await readMyCoachCommunicationStyle(config,actor)
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
