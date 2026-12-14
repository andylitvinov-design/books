import {NextResponse} from 'next/server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {META_ACCOUNT_TARGETS} from '@/lib/growth-studio/meta-instagram.mjs'
import {createInstagramLoginStore,IG_ORIGIN} from '@/lib/growth-studio/instagram-login-store.mjs'
import {exchangeInstagramLoginCode} from '@/lib/growth-studio/meta-instagram-login.mjs'
import {instagramReturn,instagramOAuthCookie,instagramStoreError,instagramNoStore} from '@/lib/growth-studio/instagram-login-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function GET(request){
 const url=new URL(request.url)
 const actor=url.origin===IG_ORIGIN&&await requireAdminActor()
 if(!actor)return new NextResponse(null,{status:401,headers:instagramNoStore})
 if(url.searchParams.has('error'))return instagramReturn('instagram_login_authorization_denied')
 if(url.searchParams.getAll('code').length!==1||url.searchParams.getAll('state').length!==1)
  return instagramReturn('instagram_login_invalid_state')
 try{
  const store=createInstagramLoginStore()
  const targetId=await store.consume(url.searchParams.get('state'),instagramOAuthCookie(request),actor)
  const record=await exchangeInstagramLoginCode({code:url.searchParams.get('code'),targetId,expectedUsername:META_ACCOUNT_TARGETS[targetId].handle})
  await store.connect(targetId,record)
  return instagramReturn('instagram_login_connected')
 }catch(error){return instagramReturn(instagramStoreError(error))}
}
