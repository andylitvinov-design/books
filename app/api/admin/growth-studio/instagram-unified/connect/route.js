import {NextResponse} from 'next/server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {buildUnifiedAuthorizationUrl} from '@/lib/growth-studio/meta-instagram-unified.mjs'
import {createUnifiedStore} from '@/lib/growth-studio/instagram-unified-store.mjs'
import {unifiedFail,unifiedHeaders,unifiedPostIsSameOrigin,unifiedStart} from '@/lib/growth-studio/instagram-unified-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function POST(request){
 const actor=unifiedPostIsSameOrigin(request)&&await requireAdminActor()
 if(!actor)return new NextResponse(null,{status:403,headers:unifiedHeaders})
 try{
  const {state,sealed}=await createUnifiedStore().start((await request.formData()).get('account'),actor)
  return unifiedStart(buildUnifiedAuthorizationUrl(state),sealed)
 }catch(error){return unifiedFail(error)}
}
