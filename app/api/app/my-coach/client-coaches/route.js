import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {clientCoachCommand,clientCoachResponse} from '@/lib/app/client-coach-command.mjs'
import {readClientCoach,saveClientCoach,listClientCoaches,discardClientCoach} from '@/lib/app/client-coach-store.js'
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
  const params=new URL(request.url).searchParams
  // Identity only: no bootstrap of private results or reports.
  if(!write&&params.size===1&&params.get('view')==='scope'){
   if(process.env.HH_CLIENT_COACH_DRAFTS_ENABLED!=='true')throw new AppError('CLIENT_COACH_UNAVAILABLE',503)
   return auth.apply(NextResponse.json({accountId:actor.id},{headers:PRIVATE_HEADERS}))
  }
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if(params.size)throw new AppError('INVALID_QUERY',400)
  const command=write?clientCoachCommand(await readBody(request,32768)):null
  if(command?.action!=='discard'&&process.env.HH_CLIENT_COACH_DRAFTS_ENABLED!=='true')
   throw new AppError('CLIENT_COACH_UNAVAILABLE',503)
  await consumeRate(config,{op:'client-coach-'+(command?.action??'list'),actor:actor.id},command?.action==='save'?30:60,3600)
  const result=await clientCoachResponse(actor,command,{
   list:()=>listClientCoaches(config,actor),
   read:id=>readClientCoach(config,actor,id),
   save:input=>saveClientCoach(config,actor,input),
   discard:(id,revision)=>discardClientCoach(config,actor,id,revision),
  })
  return auth.apply(NextResponse.json({accountId:actor.id,...result},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
