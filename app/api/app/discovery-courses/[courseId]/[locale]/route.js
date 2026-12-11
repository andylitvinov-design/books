import {NextResponse} from 'next/server'
import {AppError} from '@/lib/assessments/contracts'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {createDiscoveryCourseRepository} from '@/lib/app/discovery-course-repository'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
async function handle(request,{params}){
 let session
 try{
  if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
  const {courseId,locale}=await params
  const config=getAppConfig()
  requestOrigin(request,config)
  if(request.method==='POST')requireSameOrigin(request,config)
  session=createRequestAuth(request,config)
  const actor=await session.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{scope:'discovery-courses',method:request.method,accountId:actor.id},request.method==='GET'?60:30,60)
  const repo=createDiscoveryCourseRepository(config,courseId,locale)
  const body=request.method==='GET'?await repo.read(actor):await repo.command(actor,await readBody(request,16000))
  return session.apply(NextResponse.json(body,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return session?session.apply(response):response
 }
}
export const GET=handle
export const POST=handle
