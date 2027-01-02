import {verifyDotInboundReceipt} from './owner-dot-inbound-proof.mjs';

const OWNER=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const REF=/^HH-DOT-[A-F0-9]{32}$/;
const TABLE='app_private.telegram_owner_router_drafts';
const wait=()=>({status:'INBOUND_UNCONFIRMED'});

// Private bridge only. The caller supplies server-owned configuration and the
// complete envelope from authenticated Dot Email, never inbound request JSON.
export async function recordDotInbound({tx,config,mail,now=Date.now()}={}){
 const {ownerId,sender,recipient,inboxId}=config??{};
 const ref=typeof mail?.subject==='string'?mail.subject.slice('Holistic House '.length):null;
 if(config?.receiptEnabled!==true||!OWNER.test(ownerId??'')||!REF.test(ref??'')||
  `Holistic House ${ref}`!==mail.subject||typeof tx!=='function')return wait();
 return tx(async db=>{
  const key=[ownerId,ref];
  const {rows:[row]}=await db.query(`SELECT dot_delivery_body_sha256 AS digest,
   dot_delivery_armed_at AS armed,expires_at AS expires
   FROM ${TABLE} WHERE practitioner_id=$1 AND dot_reference=$2
   AND status='queued' AND chosen_target='dots' AND dot_delivery_state='email_sent'
   AND dot_delivery_generation=1 AND dot_delivery_inbound_sha256 IS NULL
   AND dot_delivery_body_sha256 IS NOT NULL AND expires_at>now()
   FOR UPDATE`,key);
  if(!row)return wait();
  const verified=verifyDotInboundReceipt({expected:{reference:ref,purpose:'telegram_owner_delivery',
   sendRecorded:true,sentAt:new Date(row.armed).getTime(),expiresAt:new Date(row.expires).getTime(),
   sender,recipient,inboxId,textDigest:row.digest},mail,now});
  if(!verified)return wait();
  const {rows:[record]}=await db.query(`UPDATE ${TABLE} SET dot_delivery_inbound_sha256=$3,
   dot_delivery_inbound_at=$4,dot_delivery_updated_at=now()
   WHERE practitioner_id=$1 AND dot_reference=$2 AND dot_delivery_state='email_sent'
   AND dot_delivery_inbound_sha256 IS NULL AND dot_delivery_body_sha256=$5
   AND dot_delivery_armed_at<=$4 AND expires_at>$4 AND expires_at>now()
   RETURNING dot_reference`,[...key,verified.receiptDigest,new Date(verified.receivedAt),row.digest]);
  return record?.dot_reference===ref?{status:'DOT_INBOUND_RECORDED',reference:ref}:wait();
 });
}
