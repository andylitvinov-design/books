import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {createDiscoveryRevisionRepository} from '@/lib/app/discovery-course-revision-store'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
async function handle(request,{params}){
 try{
  if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
  const {courseId}=await params,config=getAppConfig()
  requestOrigin(request,config)
  if(request.method==='POST')requireSameOrigin(request,config)
  const actor=await requireAdminActor()
  if(!actor?.id)throw new AppError('ACCESS_DENIED',403)
  await consumeRate(config,{scope:'owner-discovery-revision',accountId:actor.id,method:request.method},request.method==='GET'?30:8,60)
  const repo=createDiscoveryRevisionRepository(config,courseId)
  return Response.json(request.method==='GET'?await repo.read(actor):await repo.publish(actor,await readBody(request,18000)),{headers:PRIVATE_HEADERS})
 }catch(error){const safe=safeError(error);return Response.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})}
}
export const GET=handle
export const POST=handle
