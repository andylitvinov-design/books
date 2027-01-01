import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate} from '@/lib/app/database'
import {createDaybookJournalRepository} from '@/lib/app/daybook-journal'
import {readAnalysisJournal,analysisReviewProblems} from '@/lib/coaching/express-analysis-voice.mjs'
import {validAnalysisAttemptId} from '@/lib/coaching/express-analysis-journal-identity.mjs'
import {analysisProtocolUrl,createAnalysisProtocolToken} from '@/lib/coaching/express-analysis-protocol-link.mjs'
import {analysisProtocolTelegramReady} from '@/lib/app/express-analysis-protocol-delivery'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export async function GET(request){
 let auth
 try{
  const config=getAppConfig();requestOrigin(request,config)
  auth=createRequestAuth(request,config);const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  await consumeRate(config,{op:'analysis-protocol-link',actor:actor.id},20,60)
  const q=new URL(request.url).searchParams,attempt=q.get('attempt'),revision=Number(q.get('revision'))
  if([...q.keys()].length!==2||q.getAll('attempt').length!==1||q.getAll('revision').length!==1||
    !validAnalysisAttemptId(attempt)||!/^[1-9][0-9]{0,9}$/.test(q.get('revision')||'')||!Number.isSafeInteger(revision)||revision>0xffffffff)
   throw new AppError('INVALID_QUERY',400)
  const row=await createDaybookJournalRepository(config).read(actor,attempt)
  const record=readAnalysisJournal(row?.entry,{id:attempt})
  if(!record||record.revision!==revision||record.protocol.status!=='reviewed'||
     analysisReviewProblems(record.protocol.answers,record.protocol.locale).length)
    throw new AppError('ANALYSIS_HANDOFF_CHANGED',409)
  const scope={attemptId:record.protocol.id,revision,locale:record.protocol.locale,personaId:record.protocol.personaId}
  const telegramUrl=analysisProtocolTelegramReady()?'https://t.me/holistichouse_bot?start='+createAnalysisProtocolToken(scope,config.encryptionKey):null
  return auth.apply(NextResponse.json({schema:'HH_ANALYSIS_PROTOCOL_LINK_V1',...scope,url:analysisProtocolUrl(scope),telegramUrl},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),res=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(res):res
 }
}
