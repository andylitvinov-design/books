// Trusted Dot server boundary only, inside the existing owner-guarded transaction.
// This module has no auth endpoint, network or automatic write-on-read.
const table='app_private.telegram_owner_router_drafts';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const ref=/^HH-DOT-[A-F0-9]{32}$/;
const hash=/^[a-f0-9]{64}$/;
function key({practitionerId,receipt,issue,approvedDigest,runId}){
 if(!uuid.test(practitionerId??'')||!ref.test(receipt??'')||!uuid.test(runId??'')||
    !Number.isSafeInteger(issue)||issue<1||!hash.test(approvedDigest??''))throw Error('INVALID_DOT_EXECUTION_KEY');
 return [practitionerId,receipt,issue,approvedDigest,runId];
}
const row=' practitioner_id=$1 AND dot_reference=$2 AND github_issue_number=$3 AND github_approved_digest=$4'+
 ' AND github_publication_state=\'verified\' AND task_id IS NOT NULL AND status=\'queued\' AND chosen_target=\'dots\'';
const bound=row+' AND dot_execution_run=$5 AND dot_execution_generation=$6';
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
