import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate} from '@/lib/app/database'
import {createAnalysisSubmissionRepository} from '@/lib/app/express-analysis-submission'
import {validAnalysisAttemptId} from '@/lib/coaching/express-analysis-journal-identity.mjs'
import {FREE_EXPRESS_MAX_PHOTO_BYTES,freeExpressMediaStatus,uploadFreeExpressMedia,deleteFreeExpressMedia,downloadFreeExpressMedia} from '@/lib/practitioners/free-express-media'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=40
const kindValid=k=>['portrait','drawing'].includes(k)
async function handle(request){
 let auth
 try{
  if(process.env.HH_FREE_EXPRESS_V2_ENABLED!=='true')throw new AppError('FEATURE_UNAVAILABLE',503)
  const config=getAppConfig()
  if(request.method==='GET')requestOrigin(request,config);else requireSameOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{op:'analysis-submission-media',actor:actor.id,method:request.method},request.method==='GET'?60:12,3600)
  const q=new URL(request.url).searchParams,attempt=q.get('attempt'),kind=q.get('kind')
  if(!validAnalysisAttemptId(attempt)||[...q.keys()].some(k=>!['attempt','kind'].includes(k)||q.getAll(k).length!==1)||
     (kind!==null&&(request.method!=='GET'||!kindValid(kind))))throw new AppError('INVALID_QUERY',400)
  const row=await createAnalysisSubmissionRepository(config).mediaRow(actor,attempt)
  // Account-linked original free-review enquiry; reuse private bucket and
  // existing owner-side authorization/retention. No public file URL.
  let data
  if(request.method==='GET'){
   if(kind!==null){
    const bytes=await downloadFreeExpressMedia(config,row,kind)
    return auth.apply(new NextResponse(bytes,{headers:{...PRIVATE_HEADERS,'Content-Type':'image/jpeg','Content-Disposition':'attachment; filename="'+kind+'.jpg"'}}))
   }
   data=await freeExpressMediaStatus(config,row)
  }else if(request.method==='DELETE'){
   const body=await readBody(request,512)
   if(Object.keys(body).length!==1||!kindValid(body.kind))throw new AppError('INVALID_MEDIA_KIND',400)
   data=await deleteFreeExpressMedia(config,row,body.kind)
  }else{
   if(row.status==='closed')throw new AppError('CONVERSATION_CLOSED',409)
   if(!request.headers.get('content-type')?.startsWith('multipart/form-data'))throw new AppError('INVALID_CONTENT_TYPE',415)
   const length=Number(request.headers.get('content-length')||0)
   if(!Number.isSafeInteger(length)||length<0||length>FREE_EXPRESS_MAX_PHOTO_BYTES+40000)throw new AppError('PHOTO_TOO_LARGE',413)
   const form=await request.formData()
   if([...form.keys()].length!==3||['photo','kind','consent'].some(k=>form.getAll(k).length!==1)||!kindValid(form.get('kind'))||form.get('consent')!=='yes')throw new AppError('INVALID_IMAGE',400)
   data=await uploadFreeExpressMedia(config,row,form.get('kind'),form.get('photo'),true)
  }
  return auth.apply(NextResponse.json(data,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),res=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(res):res
 }
}
export {handle as GET,handle as POST,handle as DELETE}
