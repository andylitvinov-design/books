import {NextResponse} from 'next/server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {createUnifiedStore} from '@/lib/growth-studio/instagram-unified-store.mjs'
import {unifiedFail,unifiedHeaders,unifiedPostIsSameOrigin,unifiedReturn} from '@/lib/growth-studio/instagram-unified-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function POST(request){
 const actor=unifiedPostIsSameOrigin(request)&&await requireAdminActor()
 if(!actor)return new NextResponse(null,{status:403,headers:unifiedHeaders})
 try{
  const input=await request.formData()
  if(input.get('confirm')!=='yes')return unifiedReturn('instagram_unified_confirmation_required')
  await createUnifiedStore().disconnect(input.get('account'))
  return unifiedReturn('instagram_unified_disconnected')
 }catch(error){return unifiedFail(error)}
}
