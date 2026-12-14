import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {readMyCoachProtocol} from '@/lib/app/personal-coaching'
import {telegramClientSendReady} from '@/lib/app/client-telegram-policy'
import {verifyClientBot} from '@/lib/app/client-telegram-transport'
import {basicGoalSavedReport} from '@/lib/coaching/basic-goal-saved-report.mjs'
import {issueBasicGoalReportCode,basicGoalTelegramStartUrl} from '@/lib/app/basic-goal-telegram-code.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export async function POST(request){
 let auth
 try{
  const config=getAppConfig();requireSameOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  const input=await readBody(request,512)
  if(!input||Object.keys(input).sort().join(',')!=='consent,id'||input.consent!==true||typeof input.id!=='string')throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
  await consumeRate(config,{scope:'basic-goal-report-telegram',accountId:actor.id},8,3600)
  const protocol=await readMyCoachProtocol(config,actor,input.id)
  const report=basicGoalSavedReport(protocol)
  if(!report)throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
  if(!telegramClientSendReady())throw new AppError('TELEGRAM_SEND_NOT_APPROVED',503)
  const bot=await verifyClientBot(process.env,{requireWebhook:true})
  const code=issueBasicGoalReportCode({id:report.id,locale:report.locale},config)
  const url=basicGoalTelegramStartUrl(bot.username,code)
  if(!url)throw new AppError('TELEGRAM_NOT_CONFIGURED',503)
  return auth.apply(NextResponse.json({url},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
