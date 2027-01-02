import {dotOAuthOwnerMatches} from './owner-dot-oauth.mjs';
import {makeOwnerDotReview,selectOwnerDotText} from './owner-dot-reviewed-text.mjs';

const REF=/^HH-DOT-[A-F0-9]{32}$/;
// Only called by a same-origin admin endpoint after real admin authentication.
// tx must use the existing transaction-local AHR-independent owner-router RLS guard.
export async function previewOwnerDotReview({config,actor,reference,tx,openPayload,sealTicket,now=Date.now()}){
 if(config?.reviewEnabled!==true||!dotOAuthOwnerMatches(config.sender,actor)||
    typeof reference!=='string'||!REF.test(reference))return {status:'DENIED'};
 try{
  const rows=await tx(async db=>(await db.query(`
    SELECT id, payload_ciphertext FROM app_private.telegram_owner_router_drafts
    WHERE practitioner_id=$1 AND dot_reference=$2
    AND status='queued' AND chosen_target='dots' AND kind='text'
    AND dot_delivery_generation=0 AND dot_delivery_state IN ('registered','wait_config')
    AND expires_at>now() AND payload_ciphertext IS NOT NULL
    LIMIT 2`,[config.practitionerId,reference])).rows);
  if(!Array.isArray(rows)||rows.length!==1)return {status:'UNAVAILABLE'};
  const row=rows[0];
  const payload=await openPayload(row.payload_ciphertext,row.id);
  const text=selectOwnerDotText(payload);
  const scope={ownerId:config.practitionerId,draftId:row.id,actorId:actor.id,sessionId:actor.sessionId,reference};
  const approval=makeOwnerDotReview(scope,payload,now);
  if(approval===null||text===null)return {status:'UNAVAILABLE'};
  const t=await sealTicket({phase:'approve-dot-text-v1',approval});
  if(typeof t!=='string'||t.length<16||t.length>3000)return {status:'UNAVAILABLE'};
  // The HTTP layer must move cookie into an HttpOnly, same-origin cookie and not
  // serialize it; text goes only to that authenticated owner's review screen.
  return {status:'REVIEW_READY',text,cookie:t,expiresAt:approval.expiresAt};
 }catch{return {status:'UNAVAILABLE'};}
}
