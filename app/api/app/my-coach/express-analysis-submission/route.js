import {NextResponse,after} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate} from '@/lib/app/database'
import {createAnalysisSubmissionRepository} from '@/lib/app/express-analysis-submission'
import {dispatchPublicServiceEnquiryTelegram} from '@/lib/app/public-enquiry-telegram'
import {sendClientTelegramAnalysisNotice} from '@/lib/app/client-telegram-transport'
import {dispatchAnalysisClientNotice} from '@/lib/coaching/express-analysis-client-notice.mjs'
import {validAnalysisAttemptId} from '@/lib/coaching/express-analysis-journal-identity.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
async function handle(request){
 let auth
 try{
  const config=getAppConfig()
  if(request.method==='POST')requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{op:'express-analysis-submission',actor:actor.id,method:request.method},request.method==='GET'?60:12,3600)
  const repo=createAnalysisSubmissionRepository(config)
  const query=new URL(request.url).searchParams
  let result
  if(request.method==='GET'){
   if([...query.keys()].length!==1||!validAnalysisAttemptId(query.get('attempt')))throw new AppError('INVALID_QUERY',400)
   result=await repo.status(actor,query.get('attempt'))
  }else{
   if([...query.keys()].length)throw new AppError('INVALID_QUERY',400)
   const raw=await readBody(request,4096)
   if(raw?.action==='deliver'){
    if(Object.keys(raw).length!==2||!validAnalysisAttemptId(raw.attemptId))throw new AppError('INVALID_QUERY',400)
    result=await repo.status(actor,raw.attemptId)
    if(!result.receipt)throw new AppError('NOT_FOUND',404)
    after(async()=>{await dispatchAnalysisClientNotice(repo,actor,raw.attemptId,sendClientTelegramAnalysisNotice)})
   }else{
    const value=await repo.submit(actor,raw)
    // Independent one-shot owner and verified customer notices. Neither
    // notification includes answers or claims physical device delivery.
    after(async()=>{await Promise.allSettled([
     dispatchPublicServiceEnquiryTelegram(config,value.id,value.operationId),
     dispatchAnalysisClientNotice(repo,actor,value.attemptId,sendClientTelegramAnalysisNotice)
    ])})
    result={schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:value.receipt,reportReady:false,drawingRecorded:null,mediaEnabled:false,ready:false,messengerVerified:true}
   }
  }
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export {handle as GET,handle as POST}
