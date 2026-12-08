// Pure selection of already consented, reviewed and fresh acquaintance facts.
// The caller owns account/recipient consent; this module never grants access.
export const ACQUAINTANCE_COACH_CONTEXT_FIELDS=Object.freeze([
 'boundaries','current_needs','support_preferences','communication_preferences',
 'conversation_style','current_concerns','current_challenges','personal_goals',
 'priorities','expectations','preferred_name','address_style','preferred_language',
 'life_context','occupation','life_stage','values','aspirations','hopes','resources',
 'strengths','self_description','current_feelings','social_support'
])
const maxValue=id=>id==='preferred_name'?60:400
const label=id=>id.replaceAll('_',' ')+': '
export function selectAcquaintanceCoachFacts(rows){
 if(!Array.isArray(rows))return []
 return ACQUAINTANCE_COACH_CONTEXT_FIELDS.flatMap(id=>{
  const row=rows.find(row=>row?.id===id&&row.source==='client_reviewed_acquaintance'&&
   row.historical===true&&typeof row.recordedAt==='string'&&Number.isFinite(Date.parse(row.recordedAt))&&
   typeof row.value==='string'&&row.value.trim()&&row.value.length<=maxValue(id))
  // Keep reviewed values whole; the final byte-bounded packet may omit a row.
  return row?[{id,value:row.value,recordedAt:row.recordedAt,source:row.source,historical:true}]:[]
 }).slice(0,6)
}
// A server-owned projection tag, not client consent or model instructions.
// Consumers drop the tag after validating the fixed field label and full value.
export function isAcquaintanceCoachContextItem(item){
 if(item?.kind!=='preferences'||item.sourceKind!=='client_preference'||
  !ACQUAINTANCE_COACH_CONTEXT_FIELDS.includes(item.acquaintanceField)||typeof item.text!=='string')return false
 const prefix=label(item.acquaintanceField)
 if(!item.text.startsWith(prefix))return false
 const value=item.text.slice(prefix.length)
 return Boolean(value.trim())&&value.length<=maxValue(item.acquaintanceField)
}
