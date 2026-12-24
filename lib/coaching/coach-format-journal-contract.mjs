// Reserved server-owned Daybook record. Browser receives only the verified projection.
export const COACH_FORMAT_JOURNAL_TAG='coach-format-protocol-v1'
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(v)
const str=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max
const count=v=>Number.isSafeInteger(v)&&v>=0
export function isCoachFormatJournalSource(row){
 if(Array.isArray(row?.tags)&&row.tags.includes(COACH_FORMAT_JOURNAL_TAG))return true
 if(typeof row?.text!=='string'||row.text.length>20000)return false
 try{return JSON.parse(row.text)?.format===COACH_FORMAT_JOURNAL_TAG}catch{return false}
}
export function coachFormatJournalText(v){
 return JSON.stringify({format:COACH_FORMAT_JOURNAL_TAG,protocolId:v.protocolId,courseRunId:v.courseRunId,programId:v.programId,sessionId:v.sessionId,variant:v.variant,templateVersion:v.templateVersion,locale:v.locale,coachId:v.coachId})
}
const viewKeys=['protocolId','courseRunId','programId','sessionId','variant','templateVersion','locale','coachId','revision','status','title','durationSeconds','stages','fields','next','courseCompletionVerified']
export function readCoachFormatJournalView(entry,view=entry?.coachFormatProtocol){
 if(!isCoachFormatJournalSource(entry)||!exact(view,viewKeys)||entry.kind!=='note'||entry.goalId!==null||entry.material!==undefined||
    !Array.isArray(entry.tags)||entry.tags.length!==1||entry.tags[0]!==COACH_FORMAT_JOURNAL_TAG||
    !['en','ru','es'].includes(view.locale)||view.locale!==entry.locale||view.protocolId!==entry.id||!count(view.revision)||view.revision+1!==entry.revision||
    !['in_progress','reviewed','declined','unresolved'].includes(view.status)||view.courseCompletionVerified!==false||
    !['protocolId','courseRunId','programId','sessionId','variant','templateVersion','coachId'].every(k=>id(view[k]))||
    !str(view.title,4096)||![1200,1800].includes(view.durationSeconds)||entry.text!==coachFormatJournalText(view)||
    !Array.isArray(view.stages)||!view.stages.length||view.stages.length>80||!Array.isArray(view.fields)||!view.fields.length||view.fields.length>64)return null
 const stages=new Set(),fields=new Set()
 for(const s of view.stages){
  if(!exact(s,['id','label','total','saved','skipped','active'])||!id(s.id)||stages.has(s.id)||!str(s.label,4096)||
     ![s.total,s.saved,s.skipped].every(count)||s.saved+s.skipped>s.total||typeof s.active!=='boolean')return null
  stages.add(s.id)
 }
 for(const f of view.fields){
  const saved=f?.status==='saved'
  if(!exact(f,['id','stageId','label','kind','status',...(saved?['value']:[])])||!id(f.id)||fields.has(f.id)||!stages.has(f.stageId)||!str(f.label,4096)||
    !['text','rating','choice','consent','review'].includes(f.kind)||!['saved','skipped','awaiting_save','needs_confirmation','awaiting_answer','pending'].includes(f.status))return null
  if(saved&&(f.kind==='rating'?(!Number.isInteger(f.value)||f.value<0||f.value>10):!str(f.value,1200)))return null
  fields.add(f.id)
 }
 for(const s of view.stages){
  const rows=view.fields.filter(f=>f.stageId===s.id)
  if(rows.length!==s.total||rows.filter(f=>f.status==='saved').length!==s.saved||rows.filter(f=>f.status==='skipped').length!==s.skipped)return null
 }
 if(view.next!==null&&(!exact(view.next,['fieldId','stageId','question','phase'])||!fields.has(view.next.fieldId)||!stages.has(view.next.stageId)||
   view.fields.find(f=>f.id===view.next.fieldId)?.stageId!==view.next.stageId||!str(view.next.question,4096)||
   !['issue','awaiting_delivery','awaiting_answer','awaiting_echo','awaiting_confirmation','awaiting_save','clarify'].includes(view.next.phase)))return null
 if(view.stages.some(s=>s.active!==(s.id===view.next?.stageId)))return null
 return structuredClone(view)
}
