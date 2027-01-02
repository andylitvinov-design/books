import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {DOT_COOKIE,DOT_COOKIE_OPTIONS,dotOAuthService} from '@/lib/practitioners/owner-dot-oauth-service.js';
import {dotIsCanonicalUrl,dotOAuthContinuation} from '@/lib/practitioners/owner-dot-oauth-navigation.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
function back(status){
 const response=dotOAuthContinuation(status);
 return new NextResponse(response.body,{status:response.status,headers:response.headers});
}
export async function GET(request){
 // Cross-site callback carries only the dedicated short-lived Lax state
 // cookie. No token exchange or grant mutation. Finalize by same-site POST
 // from the authenticated owner page, with current admin session and DB CAS.
 if(!dotIsCanonicalUrl(request.url))return new NextResponse(null,{status:404,headers:{'Cache-Control':'private, no-store'}});
 try{
  const svc=dotOAuthService();
  if(!svc.config.enabled)return back('unavailable');
  const start=svc.openBrowser((await cookies()).get(DOT_COOKIE)?.value);
  const q=new URL(request.url).searchParams,state=q.get('state')||'',code=q.get('code')||'';
  if(start?.phase!=='start'||start.state!==state||! /^[A-Za-z0-9_-]{43}$/.test(state)||
   Date.now()-start.at>600000||Date.now()<start.at||q.getAll('state').length!==1||
   q.getAll('code').length>1||code.length>512)return back('denied');
  const callback={state,code,error:q.has('error')?'denied':null};
  const res=back('finish');
  res.cookies.set(DOT_COOKIE,svc.sealBrowser({phase:'return',callback,at:start.at}),DOT_COOKIE_OPTIONS);
  return res;
 }catch{return back('denied')}
}
