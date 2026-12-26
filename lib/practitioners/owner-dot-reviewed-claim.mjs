import {dotOAuthOwnerMatches} from './owner-dot-oauth.mjs';
import {verifyOwnerDotReview} from './owner-dot-reviewed-text.mjs';
import {buildDotMessage,claimDotDelivery,gmailBindingReady} from './owner-dot-delivery.mjs';

const REF=/^HH-DOT-[A-F0-9]{32}$/i;
// No mail I/O. This accepts only a ticket opened from the authenticated
// owner's HttpOnly cookie by the eventual canonical-origin send endpoint.
// The caller must supply the same transaction-local router guard as preview.
export async function claimReviewedDotDelivery({
 config,actor,reference,approved,openedTicket,tx,openPayload,redactionPolicy,binding,newClaimId,now=Date.now
}){
 if(config?.deliveryEnabled!==true||approved!==true||!dotOAuthOwnerMatches(config.sender,actor)||
    typeof reference!=='string'||!REF.test(reference)||openedTicket?.phase!=='approve-dot-text-v1')return {status:'DENIED'};
 if(!gmailBindingReady(binding)||binding.sender.toLowerCase()!==config.sender.toLowerCase()||
    typeof config.recipient!=='string'||binding.recipient.toLowerCase()!==config.recipient.toLowerCase())return {status:'WAIT_CONFIG'};
 try{
  return await tx(async db=>{
   const ownerId=config.practitionerId;
   const {rows}=await db.query(`
    SELECT id, payload_ciphertext FROM app_private.telegram_owner_router_drafts
    WHERE practitioner_id=$1 AND dot_reference=$2 AND kind='text'
      AND status='queued' AND chosen_target='dots' AND dot_delivery_generation=0
      AND dot_delivery_state IN ('registered','wait_config') AND expires_at>now()
      AND payload_ciphertext IS NOT NULL
    FOR UPDATE`,[ownerId,reference]);
   if(!Array.isArray(rows)||rows.length!==1)return {status:'NOT_CLAIMED'};
   const row=rows[0];
   const payload=await openPayload(row.payload_ciphertext,row.id);
   const scope={ownerId,draftId:row.id,actorId:actor.id,sessionId:actor.sessionId,reference};
   const text=verifyOwnerDotReview(scope,payload,openedTicket.approval,now());
   if(text===null)return {status:'REVIEW_REQUIRED'};
   // Confirmation is required but isn't a substitute for private-data review.
   if(typeof redactionPolicy!=='function'||await redactionPolicy(text)!==true)return {status:'PAYLOAD_HELD'};
   try{buildDotMessage({reference,text,binding,redactionApproved:true});}
   catch{return {status:'PAYLOAD_HELD'};}
   if(verifyOwnerDotReview(scope,payload,openedTicket.approval,now())===null)return {status:'REVIEW_REQUIRED'};
   return claimDotDelivery(db,{reference,ownerId,claimId:newClaimId(),binding});
  });
 }catch{return {status:'RECONCILE'};}
}
