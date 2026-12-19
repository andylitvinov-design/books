import {NextResponse} from 'next/server';
import {requireAdminActor} from '@/lib/prescriptions/admin.js';
import {getAppConfig} from '@/lib/app/config.js';
import {consumeRate,transaction} from '@/lib/app/database.js';
import {seal,openSealed} from '@/lib/app/crypto.js';
import {PRACTITIONER_ID} from '@/data/app-services.js';
import {dotOAuthOwnerMatches} from '@/lib/practitioners/owner-dot-oauth.mjs';
import {normalizedDotActor} from '@/lib/practitioners/owner-dot-oauth-service.js';
import {previewOwnerDotReview} from '@/lib/practitioners/owner-dot-review-preview.mjs';
import {readOwnerDotReviewRequest,REVIEW_COOKIE,REVIEW_COOKIE_OPTIONS} from '@/lib/practitioners/owner-dot-review-request.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'cache-control':'private, no-store','referrer-policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const result=(status,code)=>NextResponse.json({status},{status:code,headers});
const ctx={accountId:PRACTITIONER_ID,recordId:PRACTITIONER_ID,field:'owner_dot.delivery_review'};

export async function POST(request){
 // Entire interface remains closed unless explicitly enabled. This route never
 // obtains Gmail tokens, dispatches mail or takes a delivery claim.
 if(process.env.VERCEL_ENV!=='production'||process.env.HH_DOTS_GMAIL_REVIEW_ENABLED!=='true')return result('DENIED',404);
 const reference=await readOwnerDotReviewRequest(request);
 if(!reference)return result('DENIED',400);
 try{
  const actor=normalizedDotActor(await requireAdminActor());
  const sender=process.env.HH_DOTS_GMAIL_SENDER;
  if(!dotOAuthOwnerMatches(sender,actor))return result('DENIED',404);
  const dbConfig=getAppConfig();
  await consumeRate(dbConfig,{scope:'hh-owner-dot-review',owner:PRACTITIONER_ID},8,60);
  const r=await previewOwnerDotReview({
   config:{reviewEnabled:true,sender,practitionerId:PRACTITIONER_ID},actor,reference,
   tx:fn=>transaction(dbConfig,null,async db=>{
    await db.query("select set_config('hh.owner_router','1',true)");
    return fn(db);
   },{server:true}),
   openPayload:(v,id)=>openSealed(v,{accountId:PRACTITIONER_ID,recordId:id,field:'owner_router.draft'},dbConfig),
   sealTicket:v=>seal(v,ctx,dbConfig)
  });
  if(r.status!=='REVIEW_READY')return result(r.status,404);
  const response=NextResponse.json({status:r.status,text:r.text,expiresAt:r.expiresAt},{headers});
  response.cookies.set(REVIEW_COOKIE,r.cookie,REVIEW_COOKIE_OPTIONS);
  return response;
 }catch{return result('UNAVAILABLE',503);}
}
