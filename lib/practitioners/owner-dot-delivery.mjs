import {dotMailTextDigest} from './owner-dot-mail-digest.mjs';

// Server-only adapter contract. All query methods require authenticated owner
// routerTx (signed numeric owner pairing, hh.owner_router transaction guard).
// No schedules and no Google credentials obtained here. No retries of a send.
const TABLE='app_private.telegram_owner_router_drafts';
const REF=/^HH-DOT-[A-F0-9]{32}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const PROVIDER_ID=/^[A-Za-z0-9_-]{8,128}$/;
const EMAIL=/^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const PRIVATE=/(?:\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\+?\d[\d() -]{9,}\d|\b(?:sk-|AIza|nvapi-)[A-Za-z0-9_-]{15,}|\b\d{6,16}:[A-Za-z0-9_-]{25,})/i;
const idOk=s=>typeof s==='string'&&PROVIDER_ID.test(s);
const identity=(r,o)=>{if(!REF.test(r||'')||!UUID.test(o||''))throw Error('DOT_DELIVERY_IDENTITY')};
const claimOk=c=>c?.generation===1&&UUID.test(c.claimId||'');
export function gmailBindingReady(binding){
 return binding?.enabled===true&&binding?.senderVerified===true&&binding?.scope==='https://www.googleapis.com/auth/gmail.send'
   &&typeof binding.sender==='string'&&EMAIL.test(binding.sender)&&typeof binding.recipient==='string'&&EMAIL.test(binding.recipient)
   &&binding.sender.toLowerCase()!==binding.recipient.toLowerCase()&&typeof binding.getAccessToken==='function';
}
export function dotRfcMessageId(reference){
 if(!REF.test(reference||''))throw Error('DOT_REFERENCE_INVALID');
 return '<'+reference.toLowerCase()+'@holistichouse.pro>';
}
export async function claimDotDelivery(db,{reference,ownerId,claimId,binding}){
 identity(reference,ownerId);
 if(!gmailBindingReady(binding))return {status:'WAIT_CONFIG'};
 if(!UUID.test(claimId||''))throw Error('DOT_BAD_CLAIM');
 // Exactly one claim for a text task; even lost response never authorizes another send.
 // Caller is the authorized narrow runtime, not generic SQL/Chat export.
 const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state='claimed',dot_delivery_claim=$3,
 dot_delivery_generation=1,dot_delivery_updated_at=now()
 WHERE practitioner_id=$1 AND dot_reference=$2 AND status='queued' AND chosen_target='dots'
 AND kind='text' AND dot_delivery_generation=0 AND dot_delivery_state IN ('registered','wait_config')
 AND expires_at>now()
 AND payload_ciphertext IS NOT NULL
 RETURNING id,payload_ciphertext,dot_delivery_generation`,[ownerId,reference,claimId]);
 const row=r.rows[0];
 return row?{status:'CLAIMED',reference,claimId,generation:row.dot_delivery_generation,
  draftId:row.id,ciphertext:row.payload_ciphertext}:{status:'NOT_CLAIMED'};
}
// No raw body, credentials or attachment data in results. A separately reviewed
// owner-data policy must approve the specific selected text, not just the owner.
export function buildDotMessage({reference,text,binding,redactionApproved}){
 if(!gmailBindingReady(binding)||redactionApproved!==true||typeof text!=='string'
   ||text.trim().length<6||text.length>2000||PRIVATE.test(text)||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))
  throw Error('DOT_PAYLOAD_DENIED');
 const msgId=dotRfcMessageId(reference);
 const body='Task '+reference+'\nACK '+reference+'\n\n'+text.trim();
 const encoded=Buffer.from(body,'utf8').toString('base64').match(/.{1,76}/g).join('\r\n');
 return Object.freeze({messageId:msgId,bodyDigest:dotMailTextDigest(body),raw:Buffer.from([
  'From: '+binding.sender,'To: '+binding.recipient,'Subject: Holistic House '+reference,
  'Message-ID: '+msgId,'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: base64','',encoded,''
 ].join('\r\n'),'utf8').toString('base64url')});
}
async function sendClaimedDotMessage({claim,binding,message,token,fetcher=fetch}){
 if(claim?.status!=='CLAIMED'||!claimOk(claim))return {status:'NOT_CLAIMED'};
 if(!gmailBindingReady(binding))return {status:'SEND_UNKNOWN'};
 try{
  if(!message?.bodyDigest||!message.raw)return {status:'SEND_UNKNOWN'};
  if(typeof token!=='string'||token.length<16||/[\r\n]/.test(token))return {status:'SEND_UNKNOWN'};
  const res=await fetcher('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
   {method:'POST',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({raw:message.raw}),signal:AbortSignal.timeout(10000)});
  if(!res?.ok)return {status:'SEND_UNKNOWN'};
  const data=await res.json();
  if(!idOk(data?.id)||!idOk(data?.threadId))return {status:'SEND_UNKNOWN'};
  return {status:'EMAIL_SENT',messageId:data.id,threadId:data.threadId,rfcMessageId:message.messageId};
 }catch{return {status:'SEND_UNKNOWN'};}
}
async function settleDotDelivery(db,{reference,ownerId,claim,outcome}){
 identity(reference,ownerId);
 if(!claimOk(claim)||claim.reference!==reference)throw Error('DOT_BAD_CLAIM');
 const sent=outcome?.status==='EMAIL_SENT'&&idOk(outcome.messageId)&&idOk(outcome.threadId)&&
   outcome.rfcMessageId===dotRfcMessageId(reference);
 const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state=$4,dot_gmail_message_id=$5,
 dot_gmail_thread_id=$6,dot_delivery_updated_at=now()
 WHERE practitioner_id=$1 AND dot_reference=$2 AND dot_delivery_claim=$3
 AND dot_delivery_generation=1 AND dot_delivery_state='send_unknown' RETURNING dot_delivery_state`,
 [ownerId,reference,claim.claimId,sent?'email_sent':'send_unknown',sent?outcome.messageId:null,sent?outcome.threadId:null]);
 return {status:r.rows[0]?.dot_delivery_state||'STALE_OR_UNCONFIRMED'};
}
// tx must return only AFTER transaction commit. Burn the one send permission
// BEFORE network I/O. A repeated call, crash, uncertain commit, timeout or
// ambiguous provider response cannot send again. No generic plaintext export.
export async function deliverDotClaim({tx,ownerId,claim,binding,openPayload,redactionPolicy,fetcher=fetch}){
 if(claim?.status!=='CLAIMED'||!claimOk(claim)||!gmailBindingReady(binding))return {status:'NOT_CLAIMED'};
 identity(claim.reference,ownerId);
 let payload,message;
 try{
  payload=await openPayload(claim.ciphertext,claim.draftId);
  if(await redactionPolicy(payload)!==true)return {status:'PAYLOAD_HELD'};
  message=buildDotMessage({reference:claim.reference,text:payload,binding,redactionApproved:true});
  if(!message.bodyDigest)return {status:'PAYLOAD_HELD'};
 }catch{return {status:'PAYLOAD_HELD'};}
 // Refresh is not a send. Obtain a usable token before burning the one
 // committed send permit; auth failure leaves the same claim safely held.
 let token;
 try{token=await binding.getAccessToken();}
 catch{return {status:'WAIT_CONFIG'};}
 if(typeof token!=='string'||token.length<16||/[\r\n]/.test(token))return {status:'WAIT_CONFIG'};
 let armed;
 try{
  armed=await tx(async db=>{
   const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state='send_unknown',dot_delivery_updated_at=now(),
     dot_delivery_body_sha256=$4,dot_delivery_armed_at=now()
    WHERE practitioner_id=$1 AND dot_reference=$2 AND dot_delivery_claim=$3
    AND dot_delivery_state='claimed' AND dot_delivery_generation=1 AND expires_at>now()
    AND dot_delivery_body_sha256 IS NULL AND dot_delivery_armed_at IS NULL RETURNING dot_reference`,
    [ownerId,claim.reference,claim.claimId,message.bodyDigest]);
   return r.rows[0]?.dot_reference===claim.reference;
  });
 }catch{return {status:'RECONCILE'};}
 if(armed!==true)return {status:'RECONCILE'};
 const outcome=await sendClaimedDotMessage({claim,binding,message,token,fetcher});
 try{return await tx(db=>settleDotDelivery(db,{reference:claim.reference,ownerId,claim,outcome}));}
 catch{return {status:'RECONCILE'};}
}
// Reconciliation via existing trusted Gmail SENT reader, NOT by a send-only token.
// Unique exact RFC Message-ID + configured sender/recipient + thread verified;
// ambiguous/missing readback keeps SEND_UNKNOWN and never resends.
export async function reconcileDotSent(db,{reference,ownerId,receipt}){
 identity(reference,ownerId);
 if(receipt?.verifiedSent!==true||receipt.matchCount!==1||receipt.rfcMessageId!==dotRfcMessageId(reference)
   ||!idOk(receipt.messageId)||!idOk(receipt.threadId))return {status:'RECONCILE'};
 const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state='email_sent',dot_gmail_message_id=$3,
 dot_gmail_thread_id=$4,dot_delivery_updated_at=now()
 WHERE practitioner_id=$1 AND dot_reference=$2 AND dot_delivery_generation=1
 AND dot_delivery_state='send_unknown' RETURNING dot_delivery_state`,
 [ownerId,reference,receipt.messageId,receipt.threadId]);
 return {status:r.rows[0]?.dot_delivery_state||'STALE_OR_UNCONFIRMED'};
}
// All booleans must be established by trusted inbound reader comparing actual
// provider metadata, configured exact sender, DKIM aligned domain and fresh
// message (not quoted content). Never take them from an email JSON payload.
export async function acknowledgeDotDelivery(db,{reference,ownerId,receipt}){
 identity(reference,ownerId);
 if(receipt?.verifiedSender!==true||receipt?.authenticated!==true||receipt?.freshInbound!==true||
  receipt?.exactAck!==reference||receipt?.inReplyTo!==dotRfcMessageId(reference)||
  !idOk(receipt.messageId)||!idOk(receipt.threadId)||!Number.isSafeInteger(receipt.receivedAt)||
  receipt.receivedAt<=0||receipt.receivedAt>Date.now())return {status:'ACK_REJECTED'};
 const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state='dot_ack',payload_ciphertext=NULL,
 dot_delivery_updated_at=now()
 WHERE practitioner_id=$1 AND dot_reference=$2 AND dot_delivery_state='email_sent'
 AND dot_gmail_thread_id=$3 AND dot_gmail_message_id<>$4
 AND dot_delivery_inbound_sha256 IS NOT NULL AND dot_delivery_inbound_at<=$5
 AND expires_at>$5 RETURNING dot_delivery_state`,
 [ownerId,reference,receipt.threadId,receipt.messageId,new Date(receipt.receivedAt)]);
 return {status:r.rows[0]?.dot_delivery_state||'STALE_OR_UNCONFIRMED'};
}
// Atomic with arming: only definitely unsent rows may be cancelled. Keep any
// spent claim and generation; cancellation is terminal, not permission to retry.
export async function cancelUnsentDotDelivery(db,{reference,ownerId}){
 identity(reference,ownerId);
 const r=await db.query(`UPDATE ${TABLE} SET dot_delivery_state='cancelled',payload_ciphertext=NULL,
 dot_delivery_updated_at=now() WHERE practitioner_id=$1 AND dot_reference=$2
 AND ((dot_delivery_generation=0 AND dot_delivery_state IN ('registered','wait_config'))
      OR (dot_delivery_generation=1 AND dot_delivery_state='claimed'))
 RETURNING dot_delivery_state`,[ownerId,reference]);
 return {status:r.rows[0]?.dot_delivery_state||'CANCELLATION_UNCONFIRMED'};
}
