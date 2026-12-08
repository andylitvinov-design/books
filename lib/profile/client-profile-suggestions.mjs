// Read-only suggestions from owner-reviewed records. Never overwrite a saved answer.
const mappings=Object.freeze({
 situation:'lifeNow',life_context:'lifeNow',lifeNow:'lifeNow',current_situation:'lifeNow',
 values:'values',wishes:'wishes',wish:'wishes',future:'oneYearVision',dream:'oneYearVision',
 resources:'support',strengths:'strengths',obstacles:'obstacles',obstacle:'obstacles',
 goal:'coachingFocus',priorities:'coachingFocus',outcome:'desiredOutcome',
 support_preferences:'conversationStyle',boundaries:'boundaries',recovery:'recovery'
})
const clean=x=>typeof x==='string'&&x.trim().length<=500&&!/[\u0000-\u0008\u000b-\u001f\u007f]/.test(x)?x.trim():''
export function clientProfileSuggestions(protocols){
 const found={}
 const sorted=(Array.isArray(protocols)?protocols:[]).filter(p=>p?.provenance==='client_reviewed_dialogue'&&Number.isFinite(Date.parse(p.completedAt))).sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt))
 for(const p of sorted){
  const put=(field,value)=>{
   const text=clean(value)
   if(field&&text&&!Object.hasOwn(found,field))found[field]={value:text,protocolId:p.id,date:p.completedAt}
  }
  const latest=new Map((Array.isArray(p.courseFieldReview?.events)?p.courseFieldReview.events:[]).map(e=>[e.fieldId,e]))
  for(const e of latest.values()){
   const turn=p.turns?.[e.turnIndex]
   if(e.status==='confirmed'&&turn?.role==='user'&&turn.unanswered!==true&&turn.content.trim()===e.quote&&Object.hasOwn(mappings,e.fieldId))put(mappings[e.fieldId],e.quote)
  }
  put('coachingFocus',p.goal)
 }
 return found
}
