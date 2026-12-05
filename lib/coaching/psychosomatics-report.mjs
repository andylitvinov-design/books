// Draft internal snapshot contract. Only an authenticated server may construct it.
// No DB, API, PDF, enrollment or causal interpretation is implemented here.
import {psychosomaticsDraftTemplates} from './psychosomatics-draft-templates.mjs'
import {PSYCHOSOMATICS_SESSIONS} from './psychosomatics-product.mjs'
const str=v=>typeof v==='string'&&v.trim().length>0
const score=v=>Number.isInteger(v)&&v>=0&&v<=10
const keys=['accountId','courseRunId','sessionId','protocolId','coachId','scenarioVersion','templateVersion']
const same=(a,b)=>keys.every(k=>a?.[k]===b[k]&&str(b[k]))
const valid=(f,v)=>f.kind==='rating'?score(v):f.kind==='consent'?['accepted','declined'].includes(v):f.kind==='choice'?f.choices.includes(v):f.kind==='review'?v==='accepted':str(v)&&v.length<=2000
export function projectPsychosomaticsReport({accountId,run,sessions,locale='en'}={}){
 if(!str(accountId)||run?.accountId!==accountId||run.programId!=='psychosomatics'||!str(run.id)||!Array.isArray(run.days)||run.days.length!==7||!Array.isArray(sessions))return null
 const lang=['en','ru','es'].includes(locale)?locale:'en',ts=psychosomaticsDraftTemplates()
 if(!run.days.every((d,i)=>d?.sessionId===ts[i].sessionId&&d.coachId===ts[i].coachId&&d.scenarioVersion===ts[i].schemaVersion&&d.templateVersion===ts[i].templateVersion&&str(d.protocolId))||new Set(run.days.map(d=>d.protocolId)).size!==7)return null
 const sections=run.days.map((d,i)=>{
  const t=ts[i],stress={before:null,after:null,change:null,scale:[0,10],selfReported:true}
  const base={sessionId:t.sessionId,coachId:t.coachId,title:t.title[lang],protocolId:d.protocolId,status:'not_finalized',observations:[],stress,practiceStatus:null}
  const records=sessions.filter(s=>s?.binding?.sessionId===d.sessionId)
  if(records.length!==1||d.status!=='time_limit')return base
  const data=records[0],expected={accountId,courseRunId:run.id,sessionId:d.sessionId,protocolId:d.protocolId,coachId:d.coachId,scenarioVersion:d.scenarioVersion,templateVersion:d.templateVersion}
  const rev=data.reviewRevision
  if(!same(data.binding,expected)||!Number.isSafeInteger(rev)||rev<1||d.reviewRevision!==rev||data.finalization?.revision!==rev||!same(data.finalization,expected)||!Array.isArray(data.rows))return base
  const fields=new Map(t.fields.map(f=>[f.id,f]))
  function raw(id){
   const rs=data.rows.filter(r=>r?.fieldId===id),f=fields.get(id)
   if(rs.length!==1||!f)return null
   const r=rs[0]
   return same(r,expected)&&r.reviewRevision===rev&&r.reviewed===true&&r.status==='confirmed'&&str(r.evidenceId)&&valid(f,r.value)?r:null
  }
  const accepted=id=>raw(id)?.value==='accepted'
  if(!accepted('session_consent')||!accepted('summary_review'))return base
  const get=id=>{const f=fields.get(id),r=raw(id);return r&&(!f.requiresConsent||accepted(f.requiresConsent))?r:null}
  const target=get('target_label'),b=get('stress_before'),a=get('stress_after')
  const bound=r=>r&&target&&str(data.binding.targetId)&&target.targetId===data.binding.targetId&&r.targetId===data.binding.targetId&&r.measurementId==='current_discomfort'
  const before=bound(b)?b.value:null,after=bound(a)?a.value:null
  const s=get('practice_status')?.value??null
  const practiceStatus=['attempted','adapted','stopped'].includes(s)&&!accepted('practice_consent')?null:s
  const paired=before!==null&&after!==null&&['attempted','adapted','stopped'].includes(practiceStatus)
  const ids=[...PSYCHOSOMATICS_SESSIONS[i].fields,'observation','home_practice']
  const observations=ids.flatMap(id=>{const r=get(id);return r?[{fieldId:id,label:fields.get(id).label[lang],value:r.value,kind:'client_report',source:{protocolId:d.protocolId,sessionId:d.sessionId,reviewRevision:rev,evidenceId:r.evidenceId}}]:[]})
  return {...base,status:'finalized',reviewRevision:rev,targetLabel:target?.value??null,observations,practiceStatus,stress:{...stress,before,after,change:paired?after-before:null},partial:observations.length<ids.length}
 })
 const finalized=sections.filter(s=>s.status==='finalized').length
 return {programId:'psychosomatics',courseRunId:run.id,locale:lang,finalized,total:7,complete:finalized===7,sections,medicalDiagnosis:false}
}
