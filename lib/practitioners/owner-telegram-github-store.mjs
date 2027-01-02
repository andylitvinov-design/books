import {createHash} from 'node:crypto';
import {approvedGithubIssueRequest,verifiedGithubPublication} from './owner-telegram-github-publication.mjs';
import {publicOwnerGithubSummary} from './owner-telegram-github-intent.mjs';
const TABLE='app_private.telegram_owner_router_drafts';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const REF=/^HH-GH-[A-F0-9]{32}$/;
export async function ownerGithubQueueReady(env,query){
 if(env?.HH_OWNER_TELEGRAM_GITHUB_INTAKE!=='true')return false;
 try{
  const data=await query("SELECT c.relrowsecurity AND c.relforcerowsecurity AND EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid=c.oid AND k.conname='owner_router_github_receipt_shape' AND k.convalidated) AS ready FROM pg_class c WHERE c.oid=to_regclass('app_private.telegram_owner_router_drafts')");
  return data.rows[0]?.ready===true;
 }catch{return false;}
}
// Called only inside the already paired owner transaction. It never writes
// to GitHub and never reads a legacy /task as an approved public draft.
export async function confirmOwnerGithubDraft(db,{draftId,updateId,practitionerId},{openPreview,queueTask,randomUUID}){
 if(!UUID.test(draftId)||!UUID.test(practitionerId)||!Number.isSafeInteger(updateId)||updateId<0)throw Error('OWNER_GITHUB_INVALID');
 const row=(await db.query('SELECT status,kind,payload_ciphertext,github_publication_ref,github_publication_state, github_issue_number,expires_at<=now() AS expired FROM '+TABLE+' WHERE id=$1 AND practitioner_id=$2 FOR UPDATE',[draftId,practitionerId])).rows[0];
 if(!row)return {status:'missing'};
 if(row.status==='queued'&&REF.test(row.github_publication_ref??''))
  return {status:row.github_publication_state,reference:row.github_publication_ref,duplicate:true};
 if(row.status!=='pending'||row.kind!=='text'||row.expired||!row.payload_ciphertext)return {status:'not_available'};
 const preview=openPreview(row.payload_ciphertext,draftId);
 if(preview?.purpose!=='github_public_summary_v1'||typeof preview.summary!=='string'||publicOwnerGithubSummary(preview.summary)!==preview.summary)return {status:'missing'};
 const digest=createHash('sha256').update(preview.summary,'utf8').digest('hex');
 const ref='HH-GH-'+randomUUID().replaceAll('-','').toUpperCase();
 if(!REF.test(ref))throw Error('OWNER_GITHUB_REF_INVALID');
 const saved=await queueTask(db,{draftId,updateId,practitionerId});
 if(saved?.status!=='queued'||saved.duplicate!==false)throw Error('OWNER_GITHUB_QUEUE_UNCONFIRMED');
 const added=await db.query('UPDATE '+TABLE+" SET github_approved_digest=$3,github_publication_ref=$4,github_publication_state='pending' WHERE id=$1 AND practitioner_id=$2 AND status='queued' AND github_publication_state IS NULL RETURNING github_publication_ref",[draftId,practitionerId,digest,ref]);
 if(added.rows[0]?.github_publication_ref!==ref)throw Error('OWNER_GITHUB_APPROVAL_NOT_SAVED');
 return {status:'pending',reference:ref,duplicate:false};
}

// The caller runs this in the private owner-scoped transaction, commits it,
// then uses the existing GitHub connector at most once. Once armed, a crash
// or ambiguous response may only be reconciled by readback, not retried.
async function lockOwnerGithubRow(db,{draftId,practitionerId}){
 if(!UUID.test(draftId)||!UUID.test(practitionerId))throw Error('OWNER_GITHUB_INVALID');
 return (await db.query("SELECT github_approved_digest,github_publication_ref,github_publication_state,github_issue_number,payload_ciphertext FROM "+TABLE+
  " WHERE id=$1 AND practitioner_id=$2 AND status='queued' AND chosen_target='dots' FOR UPDATE",[draftId,practitionerId])).rows[0]??null;
}
function approvalFrom(row,id,openPreview){
 if(!row?.payload_ciphertext)return null;
 const p=openPreview(row.payload_ciphertext,id);
 if(p?.purpose!=='github_public_summary_v1')return null;
 return {summary:p.summary,approvedDigest:row.github_approved_digest,reference:row.github_publication_ref,state:'posting'};
}
export async function armOwnerGithubPublication(db,input,{openPreview}){
 const row=await lockOwnerGithubRow(db,input);
 if(row?.github_publication_state!=='pending')return {status:row?.github_publication_state??'missing'};
 const approval=approvalFrom(row,input.draftId,openPreview);
 const request=approvedGithubIssueRequest(approval);
 if(!request)return {status:'approval_unverified'};
 const saved=await db.query("UPDATE "+TABLE+" SET github_publication_state='posting' WHERE id=$1 AND practitioner_id=$2 AND github_publication_state='pending' RETURNING id",[input.draftId,input.practitionerId]);
 if(!saved.rows.length)throw Error('OWNER_GITHUB_ARM_NOT_SAVED');
 return {status:'armed_once',request};
}
export async function settleOwnerGithubPublication(db,input,observed,{openPreview,actorId}){
 const row=await lockOwnerGithubRow(db,input);
 if(!row||!['posting','unknown'].includes(row.github_publication_state))
  return {status:row?.github_publication_state??'missing',issue:row?.github_issue_number??null};
 const receipt=verifiedGithubPublication(approvalFrom(row,input.draftId,openPreview),observed,{actorId});
 const saved=await db.query("UPDATE "+TABLE+" SET github_publication_state=$3,github_issue_number=$4 WHERE id=$1 AND practitioner_id=$2 AND github_publication_state IN ('posting','unknown') RETURNING id",
  [input.draftId,input.practitionerId,receipt?'verified':'unknown',receipt?.issue??null]);
 if(!saved.rows.length)throw Error('OWNER_GITHUB_RECEIPT_NOT_SAVED');
 return receipt??{status:'unknown',issue:null};
}
