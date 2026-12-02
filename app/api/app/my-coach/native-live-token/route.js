import {NextResponse} from 'next/server'
import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {prepareOwnerPracticeToken} from '@/lib/app/owner-practice-direct-token.js'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const maxDuration=30

export async function POST(request){
 try{
  const {auth,token}=await prepareOwnerPracticeToken(request,getAppConfig())
  return auth.apply(NextResponse.json(token,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const {status,code}=safeError(error)
  return NextResponse.json({error:code},{status,headers:PRIVATE_HEADERS})
 }
}
