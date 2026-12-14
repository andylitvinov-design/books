import {NextResponse} from 'next/server'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {createInstagramLoginStore} from '@/lib/growth-studio/instagram-login-store.mjs'
import {instagramReturn,instagramOwnerPost,instagramStoreError,instagramNoStore} from '@/lib/growth-studio/instagram-login-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function POST(request){
 if(!instagramOwnerPost(request)||!await requireAdminRequest())
  return new NextResponse(null,{status:403,headers:instagramNoStore})
 try{
  const form=await request.formData()
  if(form.get('confirm')!=='yes')return instagramReturn('instagram_login_confirmation_required')
  await createInstagramLoginStore().disconnect(form.get('account'))
  return instagramReturn('instagram_login_disconnected')
 }catch(error){return instagramReturn(instagramStoreError(error))}
}
