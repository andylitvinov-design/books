import {NextResponse} from 'next/server'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {createInstagramLoginStore} from '@/lib/growth-studio/instagram-login-store.mjs'
import {buildInstagramLoginAuthorizationUrl} from '@/lib/growth-studio/meta-instagram-login.mjs'
import {instagramReturn,instagramOwnerPost,instagramOAuthRedirect,instagramStoreError,instagramNoStore} from '@/lib/growth-studio/instagram-login-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function POST(request){
 const actor=instagramOwnerPost(request)&&await requireAdminActor()
 if(!actor)return new NextResponse(null,{status:403,headers:instagramNoStore})
 try{
  const form=await request.formData()
  const {state,seal}=await createInstagramLoginStore().start(form.get('account'),actor)
  return instagramOAuthRedirect(buildInstagramLoginAuthorizationUrl({state}),seal)
 }catch(error){return instagramReturn(instagramStoreError(error))}
}
