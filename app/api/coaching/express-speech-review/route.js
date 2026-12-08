import {NextResponse} from 'next/server'
import {AppError} from '@/lib/assessments/contracts'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access'
import {acquaintanceCountry} from '@/lib/app/my-coach-acquaintance-live'
import {consumeRateBatch} from '@/lib/app/database'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {verifyExpressReviewGrant,transcribeExpressWhisper} from '@/lib/coaching/express-stt-review-server.mjs'
import {isBoundedCoachReviewWav} from '@/lib/coaching/coach-speech-review-wav.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const maxDuration=15
const MAX=384044
async function readWav(request){
 if(request.headers.get('content-type')!=='audio/wav'||Number(request.headers.get('content-length')||0)>MAX)throw new AppError('EXPRESS_STT_INVALID',400)
 const reader=request.body?.getReader()
 if(!reader)throw new AppError('EXPRESS_STT_INVALID',400)
 const chunks=[];let bytes=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   bytes+=value.byteLength
   if(bytes>MAX){await reader.cancel();throw new AppError('EXPRESS_STT_INVALID',413)}
   chunks.push(value)
  }
 }finally{reader.releaseLock()}
 const wav=Buffer.concat(chunks)
 if(!isBoundedCoachReviewWav(wav))throw new AppError('EXPRESS_STT_INVALID',400)
 return wav
}
export async function POST(request){
 let auth
 try{
  const config=getAppConfig()
  requireSameOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(!practitionerEmailAllowed(actor)||actor?.claims?.sub!==actor?.id)throw new AppError('EXPRESS_STT_OWNER_REQUIRED',403)
  const grant=verifyExpressReviewGrant(request.headers.get('x-hh-express-review-ticket'),{owner:actor.id,country:acquaintanceCountry(request)})
  if(!grant||request.headers.get('x-hh-express-review-consent')!=='neutral-owner-practice')throw new AppError('EXPRESS_STT_DISABLED',503)
  const wav=await readWav(request)
  await consumeRateBatch(config,[
   {bucket:{op:'express-stt-review-window',id:grant.claims.jti},limit:6,seconds:86400},
   {bucket:{op:'my-coach-stt-free-global-minute'},limit:8,seconds:60},
   {bucket:{op:'my-coach-stt-free-global-day'},limit:60,seconds:86400}
  ])
  // Recheck expiry/attestation after body read and atomic quota reservation.
  const current=verifyExpressReviewGrant(request.headers.get('x-hh-express-review-ticket'),{owner:actor.id,country:acquaintanceCountry(request)})
  if(!current||request.signal.aborted)throw new AppError('EXPRESS_STT_DISABLED',503)
  try{
   const result=await transcribeExpressWhisper(wav,current,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(7000)])})
   return auth.apply(NextResponse.json({...result,candidateOnly:true},{headers:PRIVATE_HEADERS}))
  }catch(error){
   const status=error?.message==='EXPRESS_STT_QUOTA'?429:error?.message==='EXPRESS_STT_UNCERTAIN'?422:503
   throw new AppError(status===429?'EXPRESS_STT_QUOTA':status===422?'EXPRESS_STT_UNCERTAIN':'EXPRESS_STT_UNAVAILABLE',status)
  }
 }catch(error){
  const safe=safeError(error)
  const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
