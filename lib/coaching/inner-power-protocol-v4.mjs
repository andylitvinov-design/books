// V4 evidence transition contract. No DB, network or authorization.
// Caller must authenticate owner and verify actual transcript/consent receipts.
import {validateInnerPowerProtocolDraft} from './inner-power-protocol-v3.mjs'
export const INNER_POWER_PROTOCOL_VERSION='hh-inner-power-protocol-v4'
const phases=['contact','continuity','consent','motif','dialogue','resource','integration','return']
const structural=new Set(['session_consent','practice_variant','practice_consent','practice_status','summary_review','return_readiness'])
const terminal=new Set(['completed','stopped'])
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const confirmed=(map,id)=>map.get(id)?.status==='confirmed'?map.get(id).value:null
export function validateInnerPowerProtocolV4(binding,template,input){
 const base=validateInnerPowerProtocolDraft(binding,template,input)
 if(!base||typeof template.templateVersion!=='string'||!template.templateVersion.startsWith('hh-inner-power-private-v4-'))return null
 const records=new Map(base.fields.map(r=>[r.fieldId,r])),defs=new Map(template.fields.map(f=>[f.id,f]))
 const variant=confirmed(records,'practice_variant'),consent=confirmed(records,'practice_consent'),status=confirmed(records,'practice_status')
 if(['attempted','adapted'].includes(status)&&(consent!==true||!['imagery','external_anchor'].includes(variant)))return null
 for(const record of base.fields){
  const def=defs.get(record.fieldId)
  if(!['candidate','confirmed'].includes(record.status))continue
  if(def.imageryOnly===true&&variant!=='imagery')return null
  if(def.externalOnly===true&&variant!=='external_anchor')return null
  if(base.outcome!=='stopped'&&phases.indexOf(def.stageId)>phases.indexOf(base.stageId))return null
 }
 if(base.outcome==='completed'&&confirmed(records,'return_readiness')!==true)return null
 if(base.outcome==='stopped'&&base.stageId!=='return')return null
 return {...base,version:INNER_POWER_PROTOCOL_VERSION}
}
// Optimistic transition guard; only use within a trusted account-scoped
// transaction. A changed record invalidates the previous final review.
// Stopped/finished attempts are immutable here; correction needs separate
// reviewed amendment or a fresh attempt, never silently overwrite history.
export function innerPowerProtocolTransition(binding,template,previous,input,{freshConsent=false}={}){
 const next=validateInnerPowerProtocolV4(binding,template,input)
 if(!next)return null
 if(!previous)return next.revision===1&&next.stageId==='contact'&&next.outcome==='in_progress'?next:null
 const old=validateInnerPowerProtocolV4(binding,template,previous)
 if(!old||terminal.has(old.outcome)||next.revision!==old.revision+1||
  ['protocolId','runId','sessionId','coachId','locale','templateVersion'].some(k=>old[k]!==next[k]))return null
 if(old.outcome==='paused'&&(next.outcome==='completed'||(next.outcome==='in_progress'&&!freshConsent)))return null
 if(next.outcome!=='stopped'&&next.stageId!=='return'&&phases.indexOf(next.stageId)<phases.indexOf(old.stageId))return null
 if(next.outcome!=='stopped'&&next.stageId!=='return'&&phases.indexOf(next.stageId)>phases.indexOf(old.stageId)+1)return null
 const prev=new Map(old.fields.map(r=>[r.fieldId,r])),curr=new Map(next.fields.map(r=>[r.fieldId,r]))
 if([...prev.keys()].some(id=>!curr.has(id)))return null
 const changed=[...curr.entries()].some(([id,row])=>id!=='summary_review'&&!same(row,prev.get(id)))
 const oldReview=prev.get('summary_review'),newReview=curr.get('summary_review')
 if(changed&&oldReview?.status==='confirmed'&&newReview?.status==='confirmed'&&oldReview.confirmationTurnId===newReview.confirmationTurnId)return null
 return next
}
// Projection for the authenticated private report only. No candidates, skipped
// values or transcript IDs. Do not expose to free model/analytics. Null is not 0.
export function innerPowerPrivateReport(binding,template,input){
 const draft=validateInnerPowerProtocolV4(binding,template,input)
 if(!draft||draft.outcome!=='completed')return null
 const labels=new Map(template.fields.map(f=>[f.id,f.label[draft.locale]]))
 return {sessionId:draft.sessionId,coachId:draft.coachId,locale:draft.locale,outcome:draft.outcome,fields:draft.fields.filter(r=>r.status==='confirmed'&&!structural.has(r.fieldId)).map(r=>({id:r.fieldId,label:labels.get(r.fieldId),value:r.value}))}
}
