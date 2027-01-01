import {NextResponse} from 'next/server'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {META_ACCOUNT_TARGETS} from '@/lib/growth-studio/meta-instagram.mjs'
import {createInstagramLoginStore,growthInstagramLoginStatus} from '@/lib/growth-studio/instagram-login-store.mjs'
import {instagramNoStore} from '@/lib/growth-studio/instagram-login-http'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function GET(){
 if(!await requireAdminRequest())return NextResponse.json({ok:false,error:'unauthorized'},{status:401,headers:instagramNoStore})
 const configuration=growthInstagramLoginStatus()
 try{
  const store=configuration.authorizationReady?createInstagramLoginStore():null
  const accounts=store?await Promise.all(Object.keys(META_ACCOUNT_TARGETS).map(target=>store.status(target))):[]
  return NextResponse.json({ok:true,configuration,accounts},{headers:instagramNoStore})
 }catch{return NextResponse.json({ok:false,error:'instagram_login_status_unavailable'},{status:503,headers:instagramNoStore})}
}
