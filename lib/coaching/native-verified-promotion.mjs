// First-party information only, after durable raw acknowledgement and exact
// deterministic review. Never drives Gemini, consent, ratings or practice.
const neutralFields=new Set(['opening_preference','support_focus','coach_reflection','neutral_anchor','practice_feedback','practice_followup'])
const same=(a,b)=>Boolean(a&&b&&a.fieldId===b.fieldId&&a.label===b.label&&a.status===b.status&&a.value===b.value)
export function nativeVerifiedInformationalField(spec,field){
 if(!field||typeof field.id!=='string'||/permission|consent|readiness|rating|score|tension|safety|risk|completion|finish|reviewed_summary/i.test(field.id))return false
 return spec?.mode==='relax-preferences'?neutralFields.has(field.id)&&Array.isArray(field.options):field.kind==='text'
}
// Selection only: the existing controller validates scope, rows and CAS.
// Manual decisions from other sources win.
export function selectNativeVerifiedPromotion(spec,snapshot,status,raw,applied,validate){
 if(raw?.state!=='saved'||raw.fullyRetained!==true||raw.recheck?.events!==raw.eventCount||
    !status?.savedEntryCheck||status.deleted||status.reviewOnly||!Array.isArray(snapshot?.rows)||
    !Array.isArray(raw.recheck?.rows)||!Array.isArray(raw.recheck?.attempts)||!(applied instanceof Map))return []
 const selected=[]
 for(const row of raw.recheck.rows){
  const field=spec.fields.find(f=>f.id===row.fieldId),sequence=raw.recheck.fieldEvidence?.[row.fieldId]?.sequence
  if(row.status!=='candidate'||!nativeVerifiedInformationalField(spec,field)||!validate(spec,row)||!Number.isSafeInteger(sequence))continue
  const evidence=raw.recheck.attempts.find(a=>a.fieldId===row.fieldId&&a.sequence===sequence&&a.state==='candidate'&&a.settled===true)
  if(!evidence||(status.excluded||[]).some(x=>x.fieldId===row.fieldId&&x.status===row.status&&x.value===row.value))continue
  const previous=(status.reviewed||[]).find(x=>x.fieldId===row.fieldId),prior=applied.get(row.fieldId)
  // An already approved row may be corrected automatically only if it was
  // promoted by this runtime, the source is newer and the current live
  // capture independently agrees. Never overwrite a manual/historical edit.
  if(previous&&(same(previous,row)||!prior||!same(previous,prior.row)||sequence<=prior.sequence||!snapshot.rows.some(x=>same(x,row))))continue
  selected.push({row,sequence})
 }
 return selected
}
