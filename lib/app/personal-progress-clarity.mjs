// Exact owner-authorized Express Coaching (Clarity) run projection.
// Use only the reviewed per-day endpoint and explicitly consented numeric fields.
import {validClarityRunSummary} from '../coaching/clarity-resume-scope.mjs'
import {clarityMetricScore} from '../coaching/clarity-course-scenarios.mjs'
const verified=row=>row?.status==='confirmed'&&!row.archived&&!row.requiresSeparateReview&&['client_reviewed_quote','server_verified'].includes(row.source)
export function clarityProgressRecord(run,day,data){
 if(!validClarityRunSummary(run,run?.id)||!run.days.some(d=>d.day===day?.day&&d.protocolId===day?.protocolId))throw Error('CLARITY_PROGRESS_SCOPE')
 if(data?.courseRunId!==run.id||data.day!==day.day||data.protocolId!==day.protocolId)throw Error('CLARITY_PROGRESS_SCOPE')
 const {transcript,sessionProtocol,result}=data
 if(transcript&&(transcript.id!==day.protocolId||transcript.courseRunId!==run.id||!Array.isArray(transcript.turns))||sessionProtocol&&(sessionProtocol.id!==day.protocolId||sessionProtocol.day!==day.day||!Array.isArray(sessionProtocol.rows))||Boolean(transcript)!==Boolean(sessionProtocol))throw Error('CLARITY_PROGRESS_SCOPE')
 if(!result)return null
 if(!transcript?.reviewed||sessionProtocol?.reviewed!==true||result.id!==day.protocolId||result.day!==day.day||result.courseSessionId!=='clarity_day_'+day.day||!Array.isArray(result.rows)||typeof result.savedAt!=='string'||!Number.isFinite(Date.parse(result.savedAt)))throw Error('CLARITY_PROGRESS_REVIEW')
 const unique=id=>{
  const rows=result.rows.filter(r=>r?.id===id&&!r.archived)
  return rows.length===1&&verified(rows[0])?rows[0]:null
 }
 const gate=unique('support_scale_consent')
 const score=id=>{
  const row=unique(id)
  if(!row)return null
  if(id.startsWith('optional_scale_')&&(gate?.methodDecision!=='accepted'||row.requiresConsent!=='support_scale_consent'||row.scenarioVersion!==gate.scenarioVersion))return null
  if(row.requiresConsent&&id==='confidence'){
   const consent=unique(row.requiresConsent)
   if(consent?.methodDecision!=='accepted'||consent.scenarioVersion!==row.scenarioVersion)return null
  }
  return clarityMetricScore(id,row.quote)
 }
 const before=day.day===2?score('optional_scale_before'):null,after=day.day===2?score('optional_scale_after'):null,confidence=day.day===3?score('confidence'):null
 return {id:day.protocolId,runId:run.id,ordinal:run.ordinal,session:day.day,at:new Date(result.savedAt).toISOString(),before,after,delta:before!==null&&after!==null?after-before:null,confidence,coachId:typeof result.personaId==='string'?result.personaId:null}
}
export async function collectClarityProgress(fetcher,accountId,locale,signal){
 let cursor=null,pages=0
 const runs=[],seen=new Set(),records=[],protocols=new Set()
 const check=()=>{if(signal?.aborted)throw Error('ABORTED')}
 do{
  check();if(++pages>3)throw Error('CLARITY_PROGRESS_LIMIT')
  const page=await fetcher('clarity-course/runs'+(cursor!==null?'?before='+encodeURIComponent(cursor):''),undefined,'GET',{accountId,signal})
  check()
  if(!Array.isArray(page?.runs)||!page.runs.every(r=>validClarityRunSummary(r,r.id))||!(page.nextCursor===null||Number.isSafeInteger(page.nextCursor)&&page.nextCursor>0))throw Error('CLARITY_PROGRESS_CATALOG')
  for(const r of page.runs){
   if(seen.has(r.id))throw Error('CLARITY_PROGRESS_DUPLICATE')
   seen.add(r.id);runs.push(r)
  }
  if(runs.length>30)throw Error('CLARITY_PROGRESS_LIMIT')
  const next=page.nextCursor
  if(next!==null&&(!page.runs.length||next!==page.runs.at(-1).ordinal||cursor!==null&&next>=cursor))throw Error('CLARITY_PROGRESS_CURSOR')
  cursor=next
 }while(cursor!==null)
 const work=[]
 for(const run of runs)for(const day of run.days){
  if(day.status==='not_started')continue
  check()
  if(protocols.has(day.protocolId))throw Error('CLARITY_PROGRESS_DUPLICATE')
  protocols.add(day.protocolId);work.push({run,day})
 }
 // Keep catalogue pagination sequential; bound independent owner-scoped
 // detail reads to one three-session batch, without returning partial data.
 const controller=new AbortController()
 const cancel=()=>controller.abort()
 signal?.addEventListener('abort',cancel,{once:true})
 try{
  check()
  for(let offset=0;offset<work.length;offset+=3){
   check()
   const batch=await Promise.all(work.slice(offset,offset+3).map(async({run,day})=>{
    const query=new URLSearchParams({id:run.id,day:String(day.day),locale})
    const data=await fetcher('clarity-course/runs?'+query,undefined,'GET',{accountId,signal:controller.signal})
    check()
    if(controller.signal.aborted)throw Error('ABORTED')
    return clarityProgressRecord(run,day,data)
   }))
   for(const row of batch)if(row)records.push(row)
  }
 }catch(error){controller.abort();throw error}
 finally{signal?.removeEventListener('abort',cancel)}
 check()
 return records.sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))
}
