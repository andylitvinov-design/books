import {NextResponse} from 'next/server'
import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {prepareOwnerNativeDirectToken} from '@/lib/app/owner-native-direct-token.js'
import {createRequestAuth} from '@/lib/app/session.js'
import {verifiedCoachingQuotaOwner} from '@/lib/app/practitioner-access.js'
import {stagedCoachAuditionChoices} from '@/lib/coaching/staged-coach-audition.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

// Read-only discovery; no provider, reservation or customer data.
export async function GET(request){
 try{
  if(new URL(request.url).search!=='?mode=coach-audition')throw new AppError('NATIVE_TOKEN_UNAVAILABLE',404)
  const auth=createRequestAuth(request,getAppConfig()),actor=await auth.verified()
  if(!verifiedCoachingQuotaOwner(actor))throw new AppError('NATIVE_TOKEN_OWNER_REQUIRED',403)
  return auth.apply(NextResponse.json({accountId:actor.id,choices:{ru:stagedCoachAuditionChoices('ru'),en:stagedCoachAuditionChoices('en')}},{headers:PRIVATE_HEADERS}))
 }catch(error){const safe=safeError(error);return NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})}
}

export async function POST(request){
 try{
  const search=new URL(request.url).search
  const stagedAudition=search==='?mode=coach-audition'
  const paidEntryVoice=search==='?mode=paid-course-entry-native'
  const program=search==='?mode=anti-stress-native'?'anti-stress':search==='?mode=clarity-native'?'clarity':search==='?mode=acquaintance-native'||stagedAudition||paidEntryVoice?'acquaintance':null
  if(!program)throw new AppError('NATIVE_TOKEN_UNAVAILABLE',404)
  const {auth,token}=await prepareOwnerNativeDirectToken(request,getAppConfig(),program,{stagedAudition,paidEntryVoice})
  return auth.apply(NextResponse.json(token,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error)
  // Fixed first-party status only. Never log raw exceptions, tokens, audio,
  // user identifiers, provider messages or credential-bearing URLs.
  console.warn('HH_OWNER_NATIVE_DIRECT_TOKEN',safe.code,safe.status)
  return NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
 }
}
