import {analysisJournalDraft,appendAnalysisTurn,readAnalysisJournal,reviewAnalysisProtocol,validateAnalysisProtocol,analysisReviewProblems} from './express-analysis-voice.mjs'
import {validAnalysisAttemptId,isAnalysisJournalSource} from './express-analysis-journal-identity.mjs'

// A separately scoped encrypted journal entry, not clinical evidence or course credit.
// All cumulative snapshots retain earlier actual turns; CAS + readback verifies each write.
export function createAnalysisRecorder({protocol,revision=0,timezone,localDay,save,stage}){
 let current=validateAnalysisProtocol(protocol),persisted=revision?JSON.stringify(current):null,pending=null,running=null
 if(!Number.isSafeInteger(revision)||revision<0||typeof save!=='function')throw Error('ANALYSIS_RECORDING_INVALID')
 const durable=typeof stage==='function',queued=[],MAX=64
 const state=()=>({protocol:current,revision,saved:persisted===JSON.stringify(current),pendingOperations:queued.length,locallyStaged:queued.filter(item=>item.operation).length})
 async function drainLegacy(){
  while(persisted!==JSON.stringify(current)){
   if(!pending)pending=analysisJournalDraft(current,{revision,timezone,localDay})
   const row=await save(pending)
   const ack=readAnalysisJournal(row,{id:current.id,personaId:current.personaId,locale:current.locale})
   if(!ack||ack.revision!==pending.revision+1||row.text!==pending.text||row.localDay!==localDay||row.timezone!==timezone)
    throw Error('ANALYSIS_SAVE_UNCONFIRMED')
   revision=ack.revision;persisted=pending.text;pending=null
  }
  return state()
 }
 // Stage each immutable cumulative snapshot independently of network ACKs.
 function stageOne(item){
  if(item.operation)return Promise.resolve(item.operation)
  if(item.localPromise)return item.localPromise
  const index=queued.indexOf(item),prior=index>0?queued[index-1]:null
  item.localPromise=(prior?stageOne(prior):Promise.resolve(null)).then(async()=>{
   const op=await stage(item.draft)
   if(!op)throw Error('ANALYSIS_STAGE_UNCONFIRMED')
   item.operation=op;return op
  }).finally(()=>{item.localPromise=null})
  return item.localPromise
 }
 function enqueue(){
  const text=JSON.stringify(current)
  if((queued.at(-1)?.draft.text??persisted)===text)return
  if(queued.length>=MAX)throw Error('ANALYSIS_OUTBOX_FULL')
  const item={draft:analysisJournalDraft(current,{revision:revision+queued.length,timezone,localDay}),operation:null,localPromise:null}
  queued.push(item);void stageOne(item).catch(()=>{})
 }
 async function drainDurable(){
  while(true){
   enqueue()
   if(!queued.length)return state()
   const item=queued[0],op=await stageOne(item)
   const row=await save(item.draft,op)
   const ack=readAnalysisJournal(row,{id:current.id,personaId:current.personaId,locale:current.locale})
   if(!ack||item.draft.revision!==revision||ack.revision!==revision+1||row.text!==item.draft.text||row.localDay!==localDay||row.timezone!==timezone)
    throw Error('ANALYSIS_SAVE_UNCONFIRMED')
   revision=ack.revision;persisted=item.draft.text;queued.shift()
  }
 }
 function flush(){
  if(durable){try{enqueue()}catch(error){return Promise.reject(error)}}
  if(!running)running=Promise.resolve().then(durable?drainDurable:drainLegacy).finally(()=>{running=null})
  return running
 }
 return Object.freeze({state,
  append(turn){current=appendAnalysisTurn(current,turn);return state()},
  review(answers,confirmed){current=reviewAnalysisProtocol(current,answers,confirmed);return state()},
  flush})
}
async function findAnalysisRecord({fetcher,accountId,personaId,locale,signal,attemptId=null},allowReviewed){
 if(typeof fetcher!=='function'||!accountId)throw Error('ANALYSIS_RECORDING_INVALID')
 if(attemptId!==null){
  if(!validAnalysisAttemptId(attemptId))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  const result=await fetcher('daybook-journal?id='+encodeURIComponent(attemptId),undefined,'GET',{accountId,signal})
  const value=readAnalysisJournal(result?.entry,{personaId,locale,id:attemptId})
  if(!value||(!allowReviewed&&value.protocol.status!=='draft')||signal?.aborted)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  return value
 }
 let before=null
 const cursors=new Set()
 for(let page=0;page<20;page++){
  const result=await fetcher('daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),undefined,'GET',{accountId,signal})
  if(!Array.isArray(result?.entries)||result.entries.length>50||signal?.aborted)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  for(const entry of result.entries){
   const value=readAnalysisJournal(entry,{personaId,locale})
   if(value&&(allowReviewed||value.protocol.status==='draft'))return value
   if(!value&&isAnalysisJournalSource(entry)&&entry.locale===locale&&entry.tags?.includes('native-coach-'+personaId))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  }
  if(result.nextCursor===null)return null
  if(typeof result.nextCursor!=='string'||cursors.has(result.nextCursor))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  cursors.add(result.nextCursor);before=result.nextCursor
 }
 throw Error('ANALYSIS_RESUME_UNAVAILABLE')
}

export const findAnalysisDraft=options=>findAnalysisRecord(options,false)
// Reviewed records can be opened for enquiry preparation, never for new voice
// capture. Exact attempt identity and authenticated ownership remain mandatory.
export const findLatestAnalysisProtocol=options=>findAnalysisRecord(options,true)
export async function readReviewedAnalysisForHandoff({fetcher,accountId,protocol,revision,signal}){
 const expected=validateAnalysisProtocol(protocol)
 if(typeof fetcher!=='function'||!accountId||expected.status!=='reviewed'||!Number.isSafeInteger(revision)||revision<1||signal?.aborted)throw Error('ANALYSIS_HANDOFF_UNAVAILABLE')
 const result=await fetcher('daybook-journal?id='+encodeURIComponent(expected.id),undefined,'GET',{accountId,signal})
 const actual=readAnalysisJournal(result?.entry,{id:expected.id,personaId:expected.personaId,locale:expected.locale})
 if(signal?.aborted||!actual||actual.revision!==revision||actual.protocol.status!=='reviewed'||JSON.stringify(actual.protocol)!==JSON.stringify(expected)||analysisReviewProblems(actual.protocol.answers,actual.protocol.locale).length)throw Error('ANALYSIS_HANDOFF_CHANGED')
 return actual.protocol.answers
}

export async function findAnalysisIntake({fetcher,accountId,personaId,locale,signal,attemptId=null}){
 if(typeof fetcher!=='function'||!accountId)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
 const opts={accountId,signal}
 if(attemptId!==null){
  if(!validAnalysisAttemptId(attemptId))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  const data=await fetcher('daybook-journal?id='+encodeURIComponent(attemptId),undefined,'GET',opts)
  const value=readAnalysisJournal(data?.entry,{personaId,locale,id:attemptId})
  if(!value||signal?.aborted)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  return value
 }
 let before=null,checked=0
 const cursors=new Set()
 for(let page=0;page<20;page++){
  const data=await fetcher('daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),undefined,'GET',opts)
  if(!Array.isArray(data?.entries)||data.entries.length>50||signal?.aborted)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  for(const entry of data.entries){
   const value=readAnalysisJournal(entry,{personaId,locale})
   if(!value){
    if(isAnalysisJournalSource(entry)&&entry.locale===locale&&entry.tags?.includes('native-coach-'+personaId))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
    continue
   }
   if(value.protocol.status==='draft')return value
   if(++checked>20)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
   const status=await fetcher('my-coach/express-analysis-submission?attempt='+encodeURIComponent(value.protocol.id),undefined,'GET',opts)
   if(status?.schema!=='HH_ANALYSIS_SUBMISSION_V1'||signal?.aborted)throw Error('ANALYSIS_RESUME_UNAVAILABLE')
   if(status.receipt===null)return value
   if(status.receipt?.saved!==true||!/^HH-[A-F0-9]{12}$/.test(status.receipt.referenceCode))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  }
  if(data.nextCursor===null)return null
  if(typeof data.nextCursor!=='string'||cursors.has(data.nextCursor))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  cursors.add(data.nextCursor);before=data.nextCursor
 }
 throw Error('ANALYSIS_RESUME_UNAVAILABLE')
}
