import {buildChatFollowUpRecord,CHAT_CHECKIN_VISIBLE_MS} from './coach-chat-follow-up-records.mjs'
import {chatFollowUpOpening} from '../coaching/scenario-modules/chat-follow-up.mjs'

const ownerIdRe=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const validTime=n=>Number.isSafeInteger(n)&&n>0

// Only call with the already verified actor in the normal owner-RLS transaction.
// Do not dispatch or persist anything; this source is not registered as a route.
export async function readVisibleCoachCheckins(db,{enabled=false,verifiedAccountId,allowedIds,coachId=null,now=Date.now()}={}){
 if(enabled!==true||!ownerIdRe.test(verifiedAccountId??'')||!Array.isArray(allowedIds)||
   !allowedIds.length||allowedIds.length>30||!validTime(now)||
   (coachId!==null&&!allowedIds.includes(coachId)))return []
 const {rows}=await db.query(`SELECT r.account_id,r.source_key,r.message_key,r.source_session_id,
  r.coach_id,r.locale,r.release,r.due_at,r.committed_at
  FROM app_private.coach_checkin_receipts r
  JOIN app_private.coach_checkin_consent c ON c.account_id=r.account_id
   AND c.generation=r.grant_generation
  WHERE r.account_id=$1 AND r.coach_id=ANY($2::text[])
  AND c.revoked_at IS NULL AND c.enabled_at<=r.due_at-interval '24 hours'
  AND r.committed_at<=$3 AND r.committed_at>=$4::timestamptz
  ORDER BY r.committed_at DESC,r.message_key DESC LIMIT 50`,
  [verifiedAccountId,coachId===null?allowedIds:[coachId],new Date(now),new Date(now-CHAT_CHECKIN_VISIBLE_MS)])
 if(!Array.isArray(rows)||rows.length>50)return []
 return rows.flatMap(r=>{
  if(r?.account_id!==verifiedAccountId||!allowedIds.includes(r.coach_id)||(coachId!==null&&r.coach_id!==coachId))return []
  const plan={scenarioId:'chat',release:r.release,sourceKey:r.source_key,coachId:r.coach_id,
   locale:r.locale,dueAt:new Date(r.due_at).getTime(),text:chatFollowUpOpening(r.coach_id,r.locale,allowedIds)}
  const candidate=buildChatFollowUpRecord(plan,{sourceSessionId:r.source_session_id,sentAt:new Date(r.committed_at).getTime(),allowedIds})
  return candidate&&candidate.sentAt<=now&&candidate.sentAt>=now-CHAT_CHECKIN_VISIBLE_MS&&candidate.key===r.message_key?
   [{...candidate,accountId:verifiedAccountId,state:'committed'}]:[]
 })
}
