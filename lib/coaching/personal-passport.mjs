// Read-only projections. No AI inference, persistence, completion credit or entitlement.
// Sources must come from the existing authenticated exact-run/owner journal readers.
import {validClarityRunSummary} from './clarity-resume-scope.mjs'
import {clarityResultProjection} from './clarity-course-results.mjs'

export const PERSONAL_PASSPORT_VERSION='hh-personal-passport-v1'
const fieldsByDay=[
 ['request','situation','feelings','impact','priority','needs','why','resources','next','learning'],
 ['changes','episode','needs','strengths','resources','development_focus','selected_support','practices','transfer_action','timing_or_condition','helpfulness_indicator','obstacle'],
 ['priority','dream_image','goal','why','baseline','success','next','timing','horizon','confidence']
]
export function confirmedPassportFields(rows, ids, protocolId, savedAt){
 const list=Array.isArray(rows)?rows:[];
 return ids.flatMap(id=>{
  const matches=list.filter(r=>r?.id===id);
  if(matches.length!==1)return [];
  const r=matches[0];
  if(r.archived||r.requiresSeparateReview||r.status!=='confirmed'||r.source!=='client_reviewed_quote'||typeof r.quote!=='string'||!r.quote.trim()||typeof r.label!=='string'||!r.label.trim())return [];
  return [{id,label:r.label,value:r.quote,source:{protocolId,fieldId:id,savedAt}}];
 });
}
export function relaxPassportPreferences(progress,comparison){
 if(progress?.complete!==true||comparison?.complete!==true||!Array.isArray(progress.lessons)||!Array.isArray(comparison.rows))return [];
 return progress.lessons.flatMap(({lesson,reviewed,feedback})=>{
  const matches=comparison.rows.filter(r=>r?.lesson?.id===lesson?.id);
  if(matches.length!==1||feedback!=='comfortable'||typeof reviewed?.id!=='string'||matches[0].attemptId!==reviewed.id)return [];
  return [{lesson,attemptId:reviewed.id,localDay:matches[0].localDay??null,reason:'comfortable_self_report'}];
 });
}

export function projectClarityActionPlan(run,snapshots){
 if(!validClarityRunSummary(run,run?.id)||!Array.isArray(snapshots))return null
 const sections=run.days.map(day=>{
  const empty={day:day.day,protocolId:day.protocolId,status:'missing',fields:[],complete:false}
  const candidates=snapshots.filter(x=>x?.day===day.day)
  if(!candidates.length)return empty
  if(candidates.length!==1)return {...empty,status:'unavailable'}
  const data=candidates[0]
  if(data.error)return {...empty,status:'unavailable'}
  if(data.courseRunId!==run.id||data.protocolId!==day.protocolId)return {...empty,status:'unavailable'}
  if(!data.result)return {...empty,status:data.transcript?'needs_review':'missing'}
  const r=data.result
  if(r.id!==day.protocolId||r.day!==day.day||r.courseSessionId!=='clarity_day_'+day.day||
    data.transcript?.id!==day.protocolId||data.transcript.courseRunId!==run.id||data.transcript.reviewed!==true||
    data.sessionProtocol?.id!==day.protocolId||data.sessionProtocol.day!==day.day||data.sessionProtocol.reviewed!==true||
    typeof r.savedAt!=='string'||!Number.isFinite(Date.parse(r.savedAt))||!Array.isArray(r.rows)||!Array.isArray(r.homework))
   return {...empty,status:'unavailable'}
  const projection=clarityResultProjection(r,[],{journalComplete:false})
  const fields=confirmedPassportFields(projection.active,fieldsByDay[day.day-1],day.protocolId,r.savedAt)
  // Review and elapsed clock are distinct. Never count a draft or incomplete projection as complete.
  return {...empty,status:fields.length?'reviewed':'needs_review',fields,savedAt:r.savedAt,
   complete:fields.length>0&&day.status==='time_limit'&&projection.complete===true}
 })
 return {version:PERSONAL_PASSPORT_VERSION,programId:'clarity',courseRunId:run.id,total:3,
   reviewed:sections.filter(s=>s.status==='reviewed').length,complete:sections.every(s=>s.complete),sections}
}
