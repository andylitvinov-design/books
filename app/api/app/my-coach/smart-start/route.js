import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {verifiedCoachingQuotaOwner} from '@/lib/app/practitioner-access'
import {consumeRateBatch} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {smartStartTextTurn} from '@/lib/coaching/smart-start-text.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=25

export async function POST(request){
 let auth
 try{
  const config=getAppConfig()
  requireSameOrigin(request,config)
  if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  const result=await smartStartTextTurn(await readBody(request,8192),{
   actor,headers:request.headers,key:config.encryptionKey,signal:request.signal,
   nativeOwner:verifiedCoachingQuotaOwner(actor),
   reserve:entries=>consumeRateBatch(config,entries)
  })
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error)
  const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
