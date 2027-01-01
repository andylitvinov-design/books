import {attunedNeutralField,isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
// First-party information only, after durable raw acknowledgement and exact
// deterministic review. Never drives Gemini, consent, ratings or practice.
const neutralFields=new Set(['opening_preference','support_focus','coach_reflection','neutral_anchor','practice_feedback'])
// A syntactically valid isolated word is not sufficient evidence for a broad
// narrative checkpoint. Keep the literal candidate available for explicit
// review; do not reject short feelings, named resources or exact numeric values.
const broadClarityFields=new Set(['situation','impact','goal','success','learning','next','plan','options'])
export function nativeBroadReplyNeedsReview(spec,row){
 if(spec?.program!=='clarity'||!broadClarityFields.has(row?.fieldId)||typeof row.value!=='string')return false
 return (row.value.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)||[]).length<2
}
const same=(a,b)=>Boolean(a&&b&&a.fieldId===b.fieldId&&a.label===b.label&&a.status===b.status&&a.value===b.value)
export function nativeVerifiedInformationalField(spec,field){
 if(!field||typeof field.id!=='string'||/permission|consent|readiness|rating|score|tension|safety|risk|completion|finish|credit|reviewed_summary|practice_followup/i.test(field.id))return false
 if(spec?.program==='clarity'&&(/^(?:outer_|inner_)/u.test(field.id)||['confidence','optional_scale_before','optional_scale_after'].includes(field.id)))return false
 if(isAttunedRelaxRatingRelease(spec?.releaseId))return attunedNeutralField(spec,field)
 return spec?.mode==='relax-preferences'?neutralFields.has(field.id)&&Array.isArray(field.options):field.kind==='text'
}
export function nativeVerifiedRawReady(status,raw){
 return raw?.state==='saved'&&raw.fullyRetained===true&&Number.isSafeInteger(raw.eventCount)&&raw.eventCount>0&&
  raw.recheck?.events===raw.eventCount&&raw.eventCount>=(status?.automaticRawEventCount??0)&&
  Boolean(status?.savedEntryCheck)&&status.entryCheck===status.savedEntryCheck&&!status.deleted&&!status.reviewOnly&&Array.isArray(raw.recheck?.rows)&&
  Array.isArray(raw.recheck?.attempts)&&Boolean(raw.recheck?.fieldEvidence)&&typeof raw.recheck.fieldEvidence==='object'&&!Array.isArray(raw.recheck.fieldEvidence)
}
export function nativeVerifiedEvidence(spec,row,raw,validate){
 const field=spec.fields.find(f=>f.id===row?.fieldId),evidence=raw.recheck.fieldEvidence[row?.fieldId],sequence=evidence?.sequence
 // Only deterministic authored/known wording bindings qualify. Historical
 // speculative associations and unknown future binding kinds remain review-only.
 if(evidence?.binding!==undefined&&!['exact','wording_variant'].includes(evidence.binding))return null
 if(row?.status!=='candidate'||!nativeVerifiedInformationalField(spec,field)||nativeBroadReplyNeedsReview(spec,row)||!validate(spec,row)||
   !Number.isSafeInteger(sequence)||sequence<1||sequence>raw.eventCount)return null
 return raw.recheck.attempts.some(a=>a.fieldId===row.fieldId&&a.sequence===sequence&&a.state==='candidate'&&a.settled===true)?sequence:null
}
// Selection only: the existing controller validates scope, rows and CAS.
// Only controller-owned provenance permits another automatic change.
export function selectNativeVerifiedPromotion(spec,snapshot,status,raw,validate){
 if(!nativeVerifiedRawReady(status,raw)||!Array.isArray(snapshot?.rows))return []
 const selected=[]
 for(const row of raw.recheck.rows){
  if(isAttunedRelaxRatingRelease(spec?.releaseId)&&!snapshot.rows.some(x=>same(x,row)))continue
  const sequence=nativeVerifiedEvidence(spec,row,raw,validate)
  // A previous visit may have explicitly declined a candidate. A replay
  // keeps it available for manual review but cannot decide on the owner's behalf.
  if(sequence===null||sequence<=(raw.historicalEventCount??0)||(status.manualFields||[]).includes(row.fieldId)||
   (status.excluded||[]).some(x=>x.fieldId===row.fieldId&&x.status===row.status&&x.value===row.value))continue
  const previous=(status.reviewed||[]).find(x=>x.fieldId===row.fieldId),prior=(status.automatic||[]).find(x=>x.row.fieldId===row.fieldId)
  // An already approved row may be corrected automatically only if it was
  // promoted by this runtime, the source is newer and the current live
  // capture independently agrees. Never overwrite a manual/historical edit.
  if(previous&&(same(previous,row)||!prior||prior.revoked||!same(previous,prior.row)))continue
  if(prior&&(sequence<=prior.sequence||!snapshot.rows.some(x=>same(x,row))))continue
  selected.push({row,sequence})
 }
 return selected
}
