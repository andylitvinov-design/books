import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {readMyCoachSkillPreference,writeMyCoachSkillPreference} from '@/lib/app/personal-coaching'
import {validCoachSkillScope} from '@/lib/personal-coaching/coach-skill-preferences.mjs'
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
  if(expected!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  const params=new URL(request.url).searchParams,personaId=params.get('personaId'),mode=params.get('mode')
  if([...params.keys()].length!==2||!validCoachSkillScope(personaId,mode))throw new AppError('MY_COACH_SKILLS_INVALID',400)
  await consumeRate(config,{op:write?'coach-skill-preference-write':'coach-skill-preference-read',actor:actor.id},write?30:120,3600)
  let result
  if(write){
   const raw=await readBody(request,2048)
   if(raw?.personaId!==personaId||raw?.mode!==mode)throw new AppError('MY_COACH_SKILLS_INVALID',400)
   result=await writeMyCoachSkillPreference(config,actor,raw)
  }else result=await readMyCoachSkillPreference(config,actor,personaId,mode)
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
