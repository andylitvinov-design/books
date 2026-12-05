import {NextResponse,after} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate} from '@/lib/app/database'
import {createAnalysisSubmissionRepository} from '@/lib/app/express-analysis-submission'
import {dispatchPublicServiceEnquiryTelegram} from '@/lib/app/public-enquiry-telegram'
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
   const value=await repo.submit(actor,await readBody(request,4096))
   // Existing one-shot durable owner notification dispatcher, no client
   // data in Telegram. Retry may claim a previously unclaimed intent.
   after(async()=>{try{await dispatchPublicServiceEnquiryTelegram(config,value.id,value.operationId)}catch{}})
   result={schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:value.receipt,reportReady:false,mediaEnabled:process.env.HH_FREE_EXPRESS_V2_ENABLED==='true',ready:false,messengerVerified:true}
  }
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export {handle as GET,handle as POST}
