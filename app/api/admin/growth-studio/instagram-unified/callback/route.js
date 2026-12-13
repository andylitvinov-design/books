import {NextResponse} from 'next/server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {META_ACCOUNT_TARGETS} from '@/lib/growth-studio/meta-instagram.mjs'
import {UNIFIED_ORIGIN,exchangeUnifiedCode} from '@/lib/growth-studio/meta-instagram-unified.mjs'
import {createUnifiedStore} from '@/lib/growth-studio/instagram-unified-store.mjs'
import {unifiedCookie,unifiedFail,unifiedHeaders,unifiedReturn} from '@/lib/growth-studio/instagram-unified-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function GET(request){
 const url=new URL(request.url)
 const actor=url.origin===UNIFIED_ORIGIN&&await requireAdminActor()
 if(!actor)return new NextResponse(null,{status:401,headers:unifiedHeaders})
 if(url.searchParams.getAll('state').length!==1)return unifiedReturn('instagram_unified_invalid_state')
 try{
  const store=createUnifiedStore()
  const targetId=await store.consume(url.searchParams.get('state'),unifiedCookie(request),actor)
  if(url.searchParams.has('error'))return unifiedReturn('instagram_unified_authorization_denied')
  if(url.searchParams.getAll('code').length!==1)return unifiedReturn('instagram_unified_invalid_code')
  await store.connect(targetId,await exchangeUnifiedCode({code:url.searchParams.get('code'),targetId,
    expectedUsername:META_ACCOUNT_TARGETS[targetId].handle}))
  return unifiedReturn('instagram_unified_connected')
 }catch(error){return unifiedFail(error)}
}
