import {NextResponse} from 'next/server'
import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {prepareOwnerNativeDirectToken} from '@/lib/app/owner-native-direct-token.js'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

export async function POST(request){
 try{
  const search=new URL(request.url).search
  const program=search==='?mode=anti-stress-native'?'anti-stress':search==='?mode=clarity-native'?'clarity':search==='?mode=acquaintance-native'?'acquaintance':null
  if(!program)throw new AppError('NATIVE_TOKEN_UNAVAILABLE',404)
  const {auth,token}=await prepareOwnerNativeDirectToken(request,getAppConfig(),program)
  return auth.apply(NextResponse.json(token,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error)
  // Fixed first-party status only. Never log raw exceptions, tokens, audio,
  // user identifiers, provider messages or credential-bearing URLs.
  console.warn('HH_OWNER_NATIVE_DIRECT_TOKEN',safe.code,safe.status)
  return NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
 }
}
