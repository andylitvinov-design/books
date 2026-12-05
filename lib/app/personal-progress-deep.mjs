// Opt-in private adapter. No journal copy, no new authority, no raw dialogue.
import {ANTI_STRESS_COURSE} from '../coaching/anti-stress-course.mjs'
import {deepPassportSession,DEEP_ANTI_STRESS_SESSION_IDS} from '../coaching/deep-anti-stress-product.mjs'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
export const validDeepRun=r=>r?.programId===ANTI_STRESS_COURSE.id&&r.programType==='therapy'&&uuid(r.id)&&Number.isSafeInteger(r.totalElapsedMs)&&r.totalElapsedMs>=0&&r.totalElapsedMs<=2700000&&Array.isArray(r.days)&&r.days.length===3&&r.days.every((d,i)=>d.sessionId===DEEP_ANTI_STRESS_SESSION_IDS[i]&&uuid(d.protocolId)&&Number.isSafeInteger(d.elapsedMs)&&d.elapsedMs>=0&&d.elapsedMs<=900000)
const rate=v=>Number.isInteger(v)&&v>=0&&v<=10?v:null
export function deepProgressRecord(run,day,data){
 if(!validDeepRun(run)||!run.days.some(d=>d.protocolId===day?.protocolId&&d.sessionId===day?.sessionId)||!Number.isSafeInteger(data?.finalization?.atMs)||data.finalization.atMs<=0)return null
 const result=deepPassportSession(run,day,data)
 if(!result)return null
 const at=new Date(data.finalization.atMs)
 if(!Number.isFinite(at.getTime()))return null
 const before=rate(result.stress?.before),after=rate(result.stress?.after)
 return {id:day.protocolId,runId:run.id,sessionId:day.sessionId,at:at.toISOString(),before,after,delta:before!==null&&after!==null?after-before:null}
}
export async function collectDeepProgress(fetcher,accountId,locale,signal){
 const ids=new Set(),cursors=new Set(),records=[],runs=[]
 const check=()=>{if(signal?.aborted)throw Error('ABORTED')}
 let cursor=null,pages=0
 do{
  check()
  if(++pages>20)throw Error('DEEP_PROGRESS_LIMIT')
  const page=await fetcher('anti-stress/session?view=catalog'+(cursor?'&before='+encodeURIComponent(cursor):''),undefined,'GET',{accountId,signal})
  check()
  if(!Array.isArray(page?.runs)||!page.runs.every(validDeepRun)||!(page.nextCursor===null||uuid(page.nextCursor)))throw Error('DEEP_PROGRESS_CATALOG')
  for(const run of page.runs){
   if(ids.has(run.id))throw Error('DEEP_PROGRESS_DUPLICATE')
   ids.add(run.id);runs.push(run)
   if(runs.length>100)throw Error('DEEP_PROGRESS_LIMIT')
  }
  cursor=page.nextCursor
  if(cursor!==null){if(!page.runs.length||cursors.has(cursor))throw Error('DEEP_PROGRESS_CURSOR');cursors.add(cursor)}
 }while(cursor)
 const protocolIds=new Set()
 for(const run of runs)for(const day of run.days){
  if(day.status!=='time_limit')continue
  check()
  if(protocolIds.has(day.protocolId))throw Error('DEEP_PROGRESS_DUPLICATE')
  protocolIds.add(day.protocolId)
  const query=new URLSearchParams({runId:run.id,sessionId:day.sessionId,locale,view:'result'})
  const data=await fetcher('anti-stress/session?'+query,undefined,'GET',{accountId,signal})
  check()
  if(data?.binding?.courseRunId!==run.id||data.binding.protocolId!==day.protocolId||data.binding.sessionId!==day.sessionId||data.run?.id!==run.id)throw Error('DEEP_PROGRESS_BINDING')
  if(!data.finalization)continue
  const row=deepProgressRecord(run,day,data)
  if(!row)throw Error('DEEP_PROGRESS_FINALIZATION')
  records.push(row)
 }
 return records.sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))
}
