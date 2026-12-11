// Only exact, server-verified encrypted course checkpoints are projected.
const timestamp=v=>{const n=Date.parse(v instanceof Date?v.toISOString():v);return Number.isFinite(n)?n:null}
const id=v=>typeof v==='string'&&v.length>0
export const unavailablePaidCourseHistory=()=>({status:'unavailable',runId:null,checkpointId:null,revision:null})
export function projectPaidCourseEntryHistory({scope,templates,records,complete}){
 const unavailable=unavailablePaidCourseHistory
 if(complete!==true||!Array.isArray(templates)||!templates.length||!Array.isArray(records)||records.length>64)return unavailable()
 const bySession=new Map(templates.map(t=>[t.sessionId,t]))
 if(bySession.size!==templates.length||templates.some(t=>t.programId!==scope.programId||t.variant!==scope.variant||t.sourceScenarioVersion!==scope.releaseId))return unavailable()
 if(!records.length)return {status:'new',runId:null,checkpointId:null,revision:null}
 const seen=new Set(),runs=new Map()
 for(const r of records){
  const v=r?.view,t=bySession.get(v?.sessionId),created=timestamp(r?.createdAt)
  if(!v||!t||!id(v.protocolId)||!id(v.courseRunId)||seen.has(v.protocolId)||created===null||
   v.programId!==scope.programId||v.variant!==scope.variant||v.templateVersion!==t.templateVersion||
   !['in_progress','reviewed','declined','unresolved'].includes(v.status)||!Number.isSafeInteger(v.revision)||v.revision<0||r.correction!==false)return unavailable()
  seen.add(v.protocolId)
  const list=runs.get(v.courseRunId)||[]
  list.push({v,created});runs.set(v.courseRunId,list)
 }
 const ordered=[...runs].map(([runId,items])=>({runId,items:items.sort((a,b)=>b.created-a.created),created:Math.max(...items.map(x=>x.created))})).sort((a,b)=>b.created-a.created)
 const latest=ordered[0],v=latest.items[0].v
 if(ordered[1]?.created===latest.created||latest.items[1]?.created===latest.items[0].created||latest.items.some(x=>x.v.coachId!==v.coachId||x.v.locale!==v.locale))return unavailable()
 const base={runId:latest.runId,checkpointId:null,revision:v.revision}
 if(v.status==='in_progress'&&v.next&&id(v.next.fieldId)&&v.coachId===scope.coachId&&v.locale===scope.locale)return {status:'active',...base,checkpointId:v.protocolId}
 // A saved reviewed lesson is not a verified course completion.
 return {status:'previous',...base}
}
