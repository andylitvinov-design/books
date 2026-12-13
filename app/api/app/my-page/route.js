import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {getMyPage,changeMyPage} from '@/lib/app/my-page'
import {AppError} from '@/lib/assessments/contracts'
import {isMyCoachProtocolId} from '@/lib/personal-coaching/protocol-archive.mjs'
import {listStartedBusinessCourseRuns} from '@/lib/app/business-course-runs.js'
import {readMyPageCourses} from '@/lib/app/my-page-courses-server.js'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
async function handle(request){
 let auth
 try{
  const config=getAppConfig()
  if(request.method==='POST')requireSameOrigin(request,config)
  else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const query=new URL(request.url).searchParams
  const actor=request.method==='GET'&&!query.has('view')?await auth.verified({includeProfilePhoto:true}):await auth.verified()
  if((request.method==='POST'||request.headers.has('x-hh-account-id'))&&request.headers.get('x-hh-account-id')!==actor.id)
    throw new AppError('ACCOUNT_CHANGED',403)
  await consumeRate(config,{op:'my-page-'+request.method,accountId:actor.id},request.method==='POST'?15:60,60)
  if(request.method==='GET'&&query.has('view')){
    const view=query.get('view')
    if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('INVALID_QUERY',400)
    if(view==='enrollments'&&query.has('beforeBusiness')){
      const before=query.get('beforeBusiness')
      if(query.size!==2||!isMyCoachProtocolId(before))throw new AppError('INVALID_QUERY',400)
      const page=await listStartedBusinessCourseRuns(config,actor,before)
      return auth.apply(NextResponse.json({accountId:actor.id,courses:page.courses,businessNextCursor:page.nextCursor},{headers:PRIVATE_HEADERS}))
    }
    if(!['courses','enrollments'].includes(view)||query.size!==1)
      throw new AppError('INVALID_QUERY',400)
    return auth.apply(NextResponse.json(await readMyPageCourses(config,actor,{enrollmentsOnly:view==='enrollments'}),{headers:PRIVATE_HEADERS}))
  }
  const data=request.method==='GET'
    ?{...await getMyPage(config,actor),accountId:actor.id,profilePhotoUrl:actor.profilePhotoUrl??null}
    :await changeMyPage(config,actor,await readBody(request,2600))
  return auth.apply(NextResponse.json(data,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error)
  const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=handle
export const POST=handle
