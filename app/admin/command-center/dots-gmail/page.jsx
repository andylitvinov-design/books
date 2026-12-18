import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {requireAdminActor} from '@/lib/prescriptions/admin';
import {uiLocaleCookie} from '@/lib/ui-locale';
import {dotOAuthService,normalizedDotActor} from '@/lib/practitioners/owner-dot-oauth-service.js';
import {dotOAuthOwnerMatches} from '@/lib/practitioners/owner-dot-oauth.mjs';
import DotGmailSetup from './setup';
import DotGmailReview from './review';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const metadata={title:'Dots · Gmail · Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function Page({searchParams}){
 const actor=normalizedDotActor(await requireAdminActor());
 if(!actor)redirect('/admin/login');
 if(process.env.HH_DOTS_GMAIL_SENDER&&!dotOAuthOwnerMatches(process.env.HH_DOTS_GMAIL_SENDER,actor))notFound();
 const lang=(await cookies()).get(uiLocaleCookie)?.value;
 const returning=(await searchParams)?.dots_gmail==='finish';
 let configured=false,stored=null;
 try{const svc=dotOAuthService();
  if(dotOAuthOwnerMatches(svc.config.sender,actor)){
   configured=Boolean(svc.config.enabled&&svc.config.clientId&&svc.config.clientSecret&&svc.config.recipient);
   stored=(await svc.store.readiness()).stored;
  }
 }
 catch{/* Unknown backend state, never fake connected. */}
 const reviewEnabled=process.env.VERCEL_ENV==='production'&&process.env.HH_DOTS_GMAIL_REVIEW_ENABLED==='true'&&
  dotOAuthOwnerMatches(process.env.HH_DOTS_GMAIL_SENDER,actor);
 return <DotGmailSetup lang={lang} configured={configured} stored={stored} returning={returning}>
  {reviewEnabled&&<DotGmailReview lang={lang}/>}
 </DotGmailSetup>;
}
