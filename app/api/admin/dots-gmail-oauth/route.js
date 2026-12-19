import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {getAppConfig} from '@/lib/app/config.js';
import {consumeRate} from '@/lib/app/database.js';
import {requireAdminActor} from '@/lib/prescriptions/admin.js';
import {beginDotOAuth,finishDotOAuth,dotOAuthOwnerMatches} from '@/lib/practitioners/owner-dot-oauth.mjs';
import {DOT_ORIGIN,DOT_COOKIE,DOT_COOKIE_OPTIONS,DOT_HEADERS,dotOAuthService,normalizedDotActor} from '@/lib/practitioners/owner-dot-oauth-service.js';
import {dotIsCanonicalUrl} from '@/lib/practitioners/owner-dot-oauth-navigation.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const result=(status,code=200)=>NextResponse.json({status},{status:code,headers:DOT_HEADERS});
export async function POST(request){
 // Reject cross-origin writes; owner sessions remain SameSite=Strict.
 if(!dotIsCanonicalUrl(request.url)||request.headers.get('origin')!==DOT_ORIGIN)return result('DENIED',403);
 const actor=normalizedDotActor(await requireAdminActor());
 if(!actor)return result('DENIED',404);
 try{
  const svc=dotOAuthService();
  if(!dotOAuthOwnerMatches(svc.config.sender,actor))return result('DENIED',404);
  await consumeRate(getAppConfig(),'owner-dots-gmail-setup',8,60);
  const raw=await request.text();if(raw.length>1024)return result('DENIED',400);
  const data=JSON.parse(raw);
  if(data.action==='begin'&&data.consent===true){
   const r=await beginDotOAuth({config:svc.config,actor,consent:true,store:svc.store});
   if(r.status!=='CONSENT_REQUIRED')return result(r.status,409);
   const state=new URL(r.authorizationUrl).searchParams.get('state');
   const res=NextResponse.json(r,{headers:DOT_HEADERS});
   res.cookies.set(DOT_COOKIE,svc.sealBrowser({phase:'start',state,at:Date.now()}),DOT_COOKIE_OPTIONS);
   return res;
  }
  if(data.action==='finish'){
   const value=svc.openBrowser((await cookies()).get(DOT_COOKIE)?.value);
   if(value?.phase!=='return'||Date.now()-value.at>600000||Date.now()<value.at)return result('CALLBACK_DENIED',400);
   const r=await finishDotOAuth({config:svc.config,actor,callback:value.callback,store:svc.store});
   const res=result(r.status,r.status==='GMAIL_CONNECTED'?200:409);
   res.cookies.set(DOT_COOKIE,'',{...DOT_COOKIE_OPTIONS,maxAge:0});
   return res;
  }
  if(data.action==='disconnect'){
   const done=await svc.store.disconnect();
   const res=result(done?'LOCAL_GRANT_REMOVED':'NO_GRANT');
   res.cookies.set(DOT_COOKIE,'',{...DOT_COOKIE_OPTIONS,maxAge:0});
   return res;
  }
  return result('DENIED',400);
 }catch{return result('SETUP_UNAVAILABLE',503)}
}
