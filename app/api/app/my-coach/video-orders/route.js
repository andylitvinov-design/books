import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {readCoachVideoCommerce,createCoachPack,resumeCoachPack,refreshCoachPack,orderCoachVideo,refreshCoachVideo,deleteCoachVideo} from '@/lib/app/coach-video-commerce-store'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=90
async function handle(request,write){
 let auth
 try{
  const config=getAppConfig(),origin=write?requireSameOrigin(request,config):requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  const body=write?await readBody(request,1024):null
  if(write&&!['buy','order','resume-pack','refresh-pack','refresh-video','delete-video'].includes(body?.action))throw new AppError('INVALID_REQUEST',400)
  await consumeRate(config,{op:'coach-video-'+(body?.action||'list'),actor:actor.id},write?(['buy','order'].includes(body.action)?8:60):60,3600)
  let data
  if(!write)data=await readCoachVideoCommerce(config,actor)
  else if(body.action==='buy')data=await createCoachPack(config,actor,body,origin)
  else if(body.action==='order')data={order:await orderCoachVideo(config,actor,body)}
  else{
   if(Object.keys(body).some(k=>!['action','id'].includes(k)))throw new AppError('INVALID_REQUEST',400)
   if(body.action==='resume-pack')data=await resumeCoachPack(config,actor,body.id,origin)
   else if(body.action==='refresh-pack'){await refreshCoachPack(config,actor,body.id);data=await readCoachVideoCommerce(config,actor)}
   else if(body.action==='delete-video')data={order:await deleteCoachVideo(config,actor,body.id)}
   else data={order:await refreshCoachVideo(config,actor,body.id)}
  }
  return auth.apply(NextResponse.json({accountId:actor.id,...data},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
