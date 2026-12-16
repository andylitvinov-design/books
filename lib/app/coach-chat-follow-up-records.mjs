// Owner-scoped projection of committed, editorial check-ins only.
// Never treat a check-in as a clinical protocol, a client response or a
// resumable coaching draft. The caller must supply records from the private
// delivery repository in the verified account's transaction.
import {createHash} from 'node:crypto'
import {CHAT_FOLLOW_UP_RELEASE,CHAT_FOLLOW_UP_EXPIRES_MS,CHAT_FOLLOW_UP_DELAY_MS,chatFollowUpOpening,chatFollowUpInstruction} from '../coaching/scenario-modules/chat-follow-up.mjs'
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v)
const stamp=v=>Number.isSafeInteger(v)&&v>0
const keyOf=(sourceKey,coachId)=>createHash('sha256').update(JSON.stringify(['coach-chat-follow-up-message-v1',sourceKey,coachId,CHAT_FOLLOW_UP_RELEASE])).digest('hex')
// Construct an immutable candidate INSIDE the worker's locked transaction.
// It becomes readable only when the repository commits the exact row.
export function buildChatFollowUpRecord(plan,{sourceSessionId,sentAt,allowedIds}={}){
 const text=chatFollowUpOpening(plan?.coachId,plan?.locale,allowedIds)
 if(!text||plan?.text!==text||plan.scenarioId!=='chat'||plan.release!==CHAT_FOLLOW_UP_RELEASE||
 !hex(plan.sourceKey)||!uuid(sourceSessionId)||!stamp(plan.dueAt)||!stamp(sentAt)||sentAt<plan.dueAt||
 sentAt-plan.dueAt>CHAT_FOLLOW_UP_EXPIRES_MS-CHAT_FOLLOW_UP_DELAY_MS)return null
 return {key:keyOf(plan.sourceKey,plan.coachId),sourceKey:plan.sourceKey,sourceSessionId:sourceSessionId.toLowerCase(),
  coachId:plan.coachId,locale:plan.locale,scenarioId:'chat',release:plan.release,dueAt:plan.dueAt,sentAt,text}
}
export function projectCommittedChatFollowUps(records,group,now=Date.now()){
 if(!Array.isArray(records)||!Array.isArray(group?.sessions)||!stamp(now)||typeof group.coachId!=='string')return []
 const sessions=new Set(group.sessions.map(s=>s.id))
 const found=new Map(),conflicts=new Set()
 for(const r of records){
  if(r?.coachId!==group.coachId||r.state!=='committed'||!sessions.has(r.sourceSessionId)||r.sentAt>now)continue
  const expected=buildChatFollowUpRecord(r,{sourceSessionId:r.sourceSessionId,sentAt:r.sentAt,allowedIds:[group.coachId]})
  if(!expected||expected.key!==r.key)continue
  const prior=found.get(r.key)
  if(prior&&JSON.stringify(prior)!==JSON.stringify(expected))conflicts.add(r.key)
  else found.set(r.key,expected)
 }
 return [...found.values()].filter(r=>!conflicts.has(r.key)).map(r=>({
  key:r.key,role:'assistant',at:new Date(r.sentAt).toISOString(),timeKnown:true,text:r.text,sortAt:r.sentAt,
  kind:'chat-follow-up',scenarioId:r.scenarioId,release:r.release
 }))
}

// Resolve only from a committed row and active grant freshly read by the server.
// A client message key is a selector, never proof of ownership, grant or mode.
export function resolveCoachChatFollowUpReply({
 accountId,coachId,requestedMessageKey,now,allowedIds,delivery,grant,sourceSession,safetyHold
}={}){
 if(!uuid(accountId)||!hex(requestedMessageKey)||!stamp(now)||safetyHold!==false||
  delivery?.state!=='committed'||delivery.accountId!==accountId||delivery.coachId!==coachId||
  delivery.key!==requestedMessageKey||delivery.sentAt>now||
  sourceSession?.accountId!==accountId||sourceSession.id!==delivery.sourceSessionId||
  sourceSession.coachId!==coachId||sourceSession.retained!==true||
  grant?.accountId!==accountId||grant.enabled!==true||!stamp(grant.generation)||
  grant.generation!==delivery.grantGeneration||!stamp(grant.enabledAt))return null
 const expected=buildChatFollowUpRecord(delivery,{
  sourceSessionId:sourceSession.id,sentAt:delivery.sentAt,allowedIds
 })
 if(!expected||expected.key!==requestedMessageKey||
  grant.enabledAt>expected.dueAt-CHAT_FOLLOW_UP_DELAY_MS)return null
 const instructions=chatFollowUpInstruction(expected.locale,coachId,allowedIds)
 if(!instructions)return null
 // No session IDs, event hashes, grants, clinical data or chat transcript
 // enter the compiler through this context.
 return {scenarioId:expected.scenarioId,release:expected.release,coachId,locale:expected.locale,instructions}
}
