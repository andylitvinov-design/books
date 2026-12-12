import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth,hasAppSessionCookie} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {readMyCoachCatalogPreferences,writeMyCoachCatalogPreferences} from '@/lib/app/personal-coaching'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
async function handle(request,write){
 let auth
 try{
  const expected=request.headers.get('x-hh-account-id')
  if(new URL(request.url).searchParams.size)throw new AppError('MY_COACH_CATALOG_INVALID',400)
  // A guest has no session cookie and no owner-bound request. Return only a
  // public marker without calling the DB/auth service, even if App is disabled.
  // A cookie is NOT authority: every possible session takes the verified path.
  if(!hasAppSessionCookie(request.cookies.getAll())){
   if(write||expected!==null)throw new AppError('SIGN_IN_REQUIRED',401)
   return NextResponse.json({guest:true},{headers:PRIVATE_HEADERS})
  }
  const config=getAppConfig()
  if(write)requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if((write||expected!==null)&&expected!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{op:write?'coach-catalog-preference-write':'coach-catalog-preference-read',actor:actor.id},120,3600)
  const result=write?await writeMyCoachCatalogPreferences(config,actor,await readBody(request,1024)):await readMyCoachCatalogPreferences(config,actor)
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
