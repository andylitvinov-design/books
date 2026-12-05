// Owner-only book projection, never a provider prompt or course credit.
// Inputs come from the existing server-owned encrypted journal + immutable pin.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))
const saved=(view,id)=>view.fields.find(f=>f.id===id&&f.status==='saved')
const text=(v,max)=>typeof v==='string'&&v.trim()?{value:Array.from(v).slice(0,max).join(''),truncated:Array.from(v).length>max}:null
const preferred=['client_focus','dream','revised_dream','goal','desired_change','meaning','chosen_direction','chosen_path','weekly_action','first_action','next_action','next_step','active_task','personal_anchor','practice_feedback']
export function coachFormatSessionMemory(view,template){
 if(!view||view.status!=='reviewed'||view.next!==null||saved(view,'client_review')?.value!=='accepted'||
  template?.programId!==view.programId||template.sessionId!==view.sessionId||template.variant!==view.variant||
  template.templateVersion!==view.templateVersion)return null
 const definitions=new Map(template.fields.map(f=>[f.id,f]))
 const permitted=view.fields.filter(f=>f.status==='saved'&&['text','choice'].includes(f.kind)&&
  definitions.get(f.id)?.kind===f.kind&&typeof f.value==='string'&&f.value.trim()&&
  !['rating_target','perspective_response','current_state'].includes(f.id))
 const rank=id=>preferred.includes(id)?preferred.indexOf(id):preferred.length
 const sorted=permitted.slice().sort((a,b)=>rank(a.id)-rank(b.id))
 const highlights=sorted.slice(0,8).map(f=>({id:f.id,label:f.label,...text(f.value,400)}))
 const measurements=[]
 for(const after of template.fields.filter(f=>f.kind==='rating'&&f.pairedWith)){
  const before=definitions.get(after.pairedWith),a=saved(view,after.id),b=saved(view,after.pairedWith)
  if(!before||before.kind!=='rating'||before.min!==after.min||before.max!==after.max||
   before.ratingTarget!==after.ratingTarget||before.dimension!==after.dimension||
   a?.kind!=='rating'||b?.kind!=='rating'||![a.value,b.value].every(v=>Number.isInteger(v)&&v>=after.min&&v<=after.max))continue
  const target=after.ratingTarget?text(saved(view,after.ratingTarget)?.value,400):null
  if(after.ratingTarget&&!target||!after.ratingTarget&&!after.dimension)continue
  measurements.push({id:after.id,label:a.label,before:b.value,after:a.value,min:after.min,max:after.max,
   ...(target?{target:target.value,targetTruncated:target.truncated}:{}),delta:a.value-b.value})
 }
 return {highlights,more:sorted.length>highlights.length,measurements}
}
// Each chapter chooses the latest *created* attempt. A missing, corrupt or
// ambiguous newer source never resurrects an older approved session.
export function projectCoachFormatCourseMemory({anchor,templates,records}){
 if(!anchor||!uuid.test(anchor.protocolId)||!uuid.test(anchor.courseRunId)||
  !Array.isArray(templates)||!templates.length||templates.length>12||!Array.isArray(records)||records.length>64)return null
 const sameScope=t=>t.programId===anchor.programId&&t.variant===anchor.variant
 if(templates.some(t=>!sameScope(t))||new Set(templates.map(t=>t.sessionId)).size!==templates.length)return null
 const index=templates.findIndex(t=>t.sessionId===anchor.sessionId&&t.templateVersion===anchor.templateVersion)
 if(index<0)return null
 const seen=new Set()
 for(const r of records){
  if(!r||!uuid.test(r.protocolId)||seen.has(r.protocolId)||!templates.some(t=>t.sessionId===r.sessionId))return null
  seen.add(r.protocolId)
  if(r.view&&(r.view.protocolId!==r.protocolId||r.view.courseRunId!==anchor.courseRunId||!sameScope(r.view)||
   r.view.sessionId!==r.sessionId||r.view.coachId!==anchor.coachId||r.view.locale!==anchor.locale))return null
 }
 if(!records.some(r=>r.protocolId===anchor.protocolId&&r.view?.revision===anchor.revision))return null
 const chapters=templates.map((template,i)=>{
  const candidates=records.filter(r=>r.sessionId===template.sessionId)
  const chapter={sessionId:template.sessionId,number:i+1,title:template.title[anchor.locale],attempts:candidates.length,courseCompletionVerified:false}
  if(!candidates.length)return {...chapter,status:'not_saved'}
  if(candidates.some(r=>!r.view||!time(r.createdAt)))return {...chapter,status:'unavailable'}
  candidates.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
  const latest=candidates[0],v=latest.view
  if(candidates[1]&&Date.parse(candidates[1].createdAt)===Date.parse(latest.createdAt))return {...chapter,status:'unavailable'}
  if(v.templateVersion!==template.templateVersion)return {...chapter,status:'unavailable'}
  const detail={...chapter,protocolId:v.protocolId,revision:v.revision,status:v.status,saved:v.fields.filter(f=>f.status==='saved').length,total:v.fields.length}
  if(latest.correction!==false)return {...detail,status:'correction_pending'}
  if(v.status!=='reviewed')return detail
  const memory=coachFormatSessionMemory(v,template)
  return memory?{...detail,...memory}:{...chapter,status:'unavailable'}
 })
 const previous=index===0?null:chapters[index-1]
 return {version:1,anchorProtocolId:anchor.protocolId,anchorRevision:anchor.revision,courseRunId:anchor.courseRunId,
  programId:anchor.programId,variant:anchor.variant,locale:anchor.locale,coachId:anchor.coachId,current:index+1,
  previous:previous?{sessionId:previous.sessionId,number:previous.number,status:previous.status,...(previous.protocolId?{protocolId:previous.protocolId}:{})}:null,
  chapters,reviewed:chapters.filter(c=>c.status==='reviewed').length,courseCompletionVerified:false,providerShareable:false}
}
