// Trusted Dot server boundary only, inside the existing owner-guarded transaction.
// This module has no auth endpoint, network or automatic write-on-read.
const table='app_private.telegram_owner_router_drafts';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const ref=/^HH-DOT-[A-F0-9]{32}$/;
const hash=/^[a-f0-9]{64}$/;
function key({practitionerId,receipt,issue,approvedDigest,runId,route='github'}){
 if(!uuid.test(practitionerId??'')||!ref.test(receipt??'')||!uuid.test(runId??''))
  throw Error('INVALID_DOT_EXECUTION_KEY');
 if(route==='private'&&(issue==null&&approvedDigest==null))return [practitionerId,receipt,null,null,runId];
 if(route==='github'&&Number.isSafeInteger(issue)&&issue>0&&hash.test(approvedDigest??''))
  return [practitionerId,receipt,issue,approvedDigest,runId];
 throw Error('INVALID_DOT_EXECUTION_KEY');
}
const ownerReceipt=" practitioner_id=$1 AND dot_reference=$2 AND task_id IS NOT NULL AND status='queued' AND chosen_target='dots'";
const row=ownerReceipt+" AND (($3::bigint IS NOT NULL AND $4::text IS NOT NULL AND github_issue_number=$3 AND github_approved_digest=$4"+
 " AND github_publication_state='verified') OR ($3::bigint IS NULL AND $4::text IS NULL AND github_publication_state IS NULL"+
 " AND dot_private_admitted_at IS NOT NULL AND kind='text'))";
const bound=row+' AND dot_execution_run=$5 AND dot_execution_generation=$6';
export async function ownerDotStartSchemaReady(db){
 const {rows}=await db.query(`SELECT c.relrowsecurity AND c.relforcerowsecurity AND
  (SELECT count(*) FROM pg_constraint k WHERE k.conrelid=c.oid AND k.convalidated AND
   k.conname IN ('owner_router_dot_start_shape','owner_router_dot_private_shape'))=2 AS ready
   FROM pg_class c WHERE c.oid=to_regclass($1)`,[table]);
 return rows[0]?.ready===true;
}
// Call only in the same transaction as a fresh, explicitly owner-confirmed
// private queue write. Never auto-promote old receipts, voice or /github.
export async function admitNewPrivateTelegramTask(db,{practitionerId,receipt,updateId}){
 if(!uuid.test(practitionerId??'')||!ref.test(receipt??'')||!Number.isSafeInteger(updateId)||updateId<0)
  throw Error('INVALID_DOT_PRIVATE_ADMISSION');
 const {rows}=await db.query('UPDATE '+table+
  ' SET dot_private_admitted_at=now() WHERE'+ownerReceipt+
  " AND kind='text' AND github_publication_state IS NULL AND dot_private_admitted_at IS NULL"+
  ' AND dot_execution_run IS NULL AND settled_at=now() AND claimed_update_id=$3 RETURNING dot_reference',
  [practitionerId,receipt,updateId]);
 return rows[0]?.dot_reference===receipt;
}
function active(input){
 if(!Number.isSafeInteger(input.generation)||input.generation<1)throw Error('INVALID_DOT_GENERATION');
 return [...key(input),input.generation];
}
// The consumer invokes this only after fresh exact eligible readback. Losing
// this CAS never grants work. An expired claim is held for reconciliation.
export async function claimOwnerTelegramExecution(db,input){
 const {rows}=await db.query('UPDATE '+table+
  " SET dot_execution_run=$5,dot_execution_generation=1,dot_execution_until=now()+interval '5 minutes' WHERE"+row+
  " AND dot_execution_run IS NULL RETURNING dot_execution_generation AS generation",key(input));
 return rows[0]??null;
}
export async function recordOwnerTelegramStart(db,input){
 const {rows}=await db.query('UPDATE '+table+" SET dot_started_at=now(),dot_start_notice='pending' WHERE"+bound+
  ' AND dot_execution_until>now() AND dot_started_at IS NULL RETURNING dot_started_at',active(input));
 return rows.length===1;
}
export async function reserveOwnerTelegramStartNotice(db,input){
 const {rows}=await db.query('UPDATE '+table+" SET dot_start_notice='posting' WHERE"+bound+
  " AND dot_started_at IS NOT NULL AND dot_start_notice='pending' RETURNING dot_reference",active(input));
 const receipt=rows[0]?.dot_reference;
 return receipt===input.receipt?{text:'✅ Взято в работу\nНомер: '+receipt}:null;
}
// Only the exact positive owner-private Telegram provider receipt may set
// sent. Failure/uncertainty are reconciliation-only, never a resend signal.
export async function settleOwnerTelegramStartNotice(db,input,provider,{pairedChat}={}){
 // The chat binding comes only from the server's existing verified pairing,
 // never from the incoming request or other user-controlled payload.
 const result=typeof pairedChat==='string'&&/^[1-9][0-9]{4,19}$/.test(pairedChat)&&
  provider?.chat?.type==='private'&&String(provider.chat.id)===pairedChat&&
  Number.isSafeInteger(provider.message_id)&&provider.message_id>0?'sent':'unknown';
 const {rows}=await db.query('UPDATE '+table+' SET dot_start_notice=$7 WHERE'+bound+
  " AND dot_start_notice='posting' RETURNING dot_start_notice",[...active(input),result]);
 return rows[0]?.dot_start_notice??null;
}

// Invoked only by the authenticated Dot start handler or a worker reconciling
// an already committed start. The Telegram request never runs inside a DB
// transaction: committed posting state survives a crash or network timeout.
export async function deliverCommittedOwnerTelegramStart(input,{transaction,send,pairedChat}){
 if(typeof pairedChat!=='string'||! /^[1-9][0-9]{4,19}$/.test(pairedChat))
  return {status:'pairing_unavailable'};
 const notice=await transaction(db=>reserveOwnerTelegramStartNotice(db,input));
 if(!notice)return {status:'not_pending'};
 let response=null;
 try{response=await send({text:notice.text});}catch{/* No blind re-send after an ambiguous delivery. */}
 const saved=await transaction(db=>settleOwnerTelegramStartNotice(db,input,response,{pairedChat}));
 return {status:saved??'unknown'};
}

// Trusted owner transaction. Selection reads only identifiers; content is
// opened separately after a successful exact claim by the authorized worker.
export async function newestPrivateTelegramExecution(db,practitionerId){
 if(!uuid.test(practitionerId??''))throw Error('INVALID_DOT_OWNER');
 const {rows}=await db.query("SELECT dot_reference FROM "+table+
  " WHERE practitioner_id=$1 AND status='queued' AND chosen_target='dots' AND kind='text'"+
  " AND github_publication_state IS NULL AND dot_private_admitted_at IS NOT NULL"+
  " AND task_id IS NOT NULL AND dot_execution_run IS NULL"+
  " ORDER BY dot_private_admitted_at DESC,settled_at DESC,dot_reference DESC LIMIT 1",[practitionerId]);
 const next=rows[0]?.dot_reference;
 return typeof next==='string'&&ref.test(next)?{receipt:next,route:'private'}:null;
}

// Payload is opened only for the exact live, not-yet-started private claim.
// Credentials/caller provenance must already have been verified by the host.
export async function readClaimedOwnerTelegramText(db,input,{openPayload}){
 if(input?.route!=='private'||typeof openPayload!=='function')return null;
 const {rows}=await db.query('SELECT id,payload_ciphertext FROM '+table+' WHERE'+bound+
  ' AND dot_execution_until>now() AND dot_started_at IS NULL LIMIT 1',active(input));
 const record=rows[0];
 if(!uuid.test(record?.id??'')||!record.payload_ciphertext)return null;
 const payload=openPayload(record.payload_ciphertext,record.id);
 if(!payload||Object.keys(payload).length!==1||typeof payload.text!=='string'||
    payload.text!==payload.text.trim()||payload.text.length<6||payload.text.length>2000)return null;
 return {text:payload.text};
}
