import {NextResponse} from 'next/server'
import {AppError} from '@/lib/assessments/contracts'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {getAppConfig,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {createDiscoveryCourseRepository} from '@/lib/app/discovery-course-repository'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export async function GET(request,{params}){
 let session
 try{
  if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
  const {courseId,locale}=await params,config=getAppConfig()
  requestOrigin(request,config)
  session=createRequestAuth(request,config)
  const actor=await session.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{scope:'discovery-course-profile',method:'GET',accountId:actor.id},20,60)
  const profile=await createDiscoveryCourseRepository(config,courseId,locale).profile(actor)
  return session.apply(NextResponse.json(profile,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return session?session.apply(response):response
 }
}
