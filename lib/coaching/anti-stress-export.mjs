import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {validateAntiStressRun,antiStressRunBinding,antiStressBoundProtocol,antiStressMeditationArtifact,antiStressObservationRevision} from './anti-stress-runs.mjs'
import {antiStressReviewStamp} from './anti-stress-private-memory.mjs'

// Call inside the authenticated owner transaction while holding the shared
// course-owner lock. Disabled runtime flags must never hide stored user data.
export async function readAntiStressExportRows(db,actor,open){
 if(!actor?.id||typeof db?.query!=='function')throw Error('ANTI_STRESS_EXPORT_INVALID')
 const schema=(await db.query("select to_regclass('app_private.anti_stress_runs') as runs,to_regclass('app_private.anti_stress_sessions') as sessions")).rows[0]
 if(!schema)throw Error('ANTI_STRESS_EXPORT_INVALID')
 if(!schema.runs&&!schema.sessions)return []
 if(!schema.runs||!schema.sessions)throw Error('ANTI_STRESS_EXPORT_INVALID')
 const runs=(await db.query('select id,revision,payload_ciphertext from app_private.anti_stress_runs where account_id=$1 order by id',[actor.id])).rows
 const sessions=(await db.query('select course_run_id,session_number,protocol_id,review_revision,ledger_ciphertext,log_ciphertext,last_reviewed_at_ms,meditation_revision,meditation_ciphertext from app_private.anti_stress_sessions where account_id=$1 order by course_run_id,session_number',[actor.id])).rows
 return projectAntiStressExport(actor,runs,sessions,open)
}

// This projection handles only already account-filtered encrypted rows. The
// supplied opener must authenticate account, record and field as encryption AAD.
// A missing or inconsistent record fails the entire export rather than hiding it.
export function projectAntiStressExport(actor,runRows,sessionRows,open){
 if(!actor?.id||!Array.isArray(runRows)||!Array.isArray(sessionRows)||typeof open!=='function')throw Error('ANTI_STRESS_EXPORT_INVALID')
 const fail=()=>{throw Error('ANTI_STRESS_EXPORT_INVALID')}
 const seen=new Set(),consumed=new Set(),byRun=new Map()
 for(const row of sessionRows){
  if(!row?.course_run_id)fail()
  const group=byRun.get(row.course_run_id)||[]
  group.push(row);byRun.set(row.course_run_id,group)
 }
 const runs=runRows.map(row=>{
  if(!row?.id||seen.has(row.id))fail()
  seen.add(row.id)
  const run=validateAntiStressRun(open(actor,row.id,'anti_stress.run',row.payload_ciphertext))
  if(run.id!==row.id||run.clock.revision!==Number(row.revision))fail()
  const rows=byRun.get(run.id)||[]
  if(rows.length!==3)fail()
  const sessions=ANTI_STRESS_SESSION_IDS.map((sessionId,index)=>{
   const matches=rows.filter(s=>Number(s.session_number)===index+1)
   if(matches.length!==1)fail()
   const row=matches[0],protocolId=run.protocolIds[index]
   if(row.protocol_id!==protocolId||consumed.has(row))fail()
   consumed.add(row)
   const binding=antiStressRunBinding(run,sessionId,protocolId)
   const revision=Number(row.review_revision),meditationRevision=Number(row.meditation_revision)
   if(!Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(meditationRevision)||meditationRevision<0||
      Boolean(revision)!==Boolean(row.ledger_ciphertext)||Boolean(revision)!==Boolean(row.log_ciphertext)||
      Boolean(meditationRevision)!==Boolean(row.meditation_ciphertext)||index!==0&&meditationRevision!==0)fail()
   let ledger=null,log=null,meditation=null
   if(revision){
    ledger=open(actor,protocolId,'anti_stress.ledger',row.ledger_ciphertext)
    log=open(actor,protocolId,'anti_stress.log',row.log_ciphertext)
    if(ledger?.revision!==revision||log?.revision!==revision||!Array.isArray(log.turns)||!Array.isArray(log.reviews)||
       log.revision!==antiStressObservationRevision(log.turns,log.reviews)||JSON.stringify(log.rows)!==JSON.stringify(ledger.rows)||
       JSON.stringify(log.pendingFieldIds??[])!==JSON.stringify(ledger.pendingFieldIds??[])||
       JSON.stringify(log.finalization??null)!==JSON.stringify(ledger.finalization??null))fail()
    if(antiStressReviewStamp(log.rows)!==(row.last_reviewed_at_ms==null?null:Number(row.last_reviewed_at_ms)))fail()
    for(const value of [ledger,log])if(value.courseRunId!==run.id||value.protocolId!==protocolId||value.sessionId!==sessionId||value.scenarioVersion!==binding.scenarioVersion)fail()
    antiStressBoundProtocol(run,sessionId,protocolId,ledger)
   }
   if(!revision&&row.last_reviewed_at_ms!=null)fail()
   if(meditationRevision){
    if(!ledger)fail()
    meditation=open(actor,protocolId,'anti_stress.meditation',row.meditation_ciphertext)
    if(meditation?.revision!==meditationRevision)fail()
    antiStressMeditationArtifact(run,protocolId,ledger,meditation,{type:'view'},meditation.language)
   }
   return {sessionId,protocolId,ledger,log,meditation}
  })
  return {run,sessions}
 })
 if(consumed.size!==sessionRows.length)fail()
 return runs
}
