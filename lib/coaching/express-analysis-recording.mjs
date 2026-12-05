import {analysisJournalDraft,appendAnalysisTurn,readAnalysisJournal,reviewAnalysisProtocol,validateAnalysisProtocol} from './express-analysis-voice.mjs'

// A separately scoped encrypted journal entry, not clinical evidence or course credit.
// All cumulative snapshots retain earlier actual turns; CAS + readback verifies each write.
export function createAnalysisRecorder({protocol,revision=0,timezone,localDay,save}){
 let current=validateAnalysisProtocol(protocol),persisted=revision?JSON.stringify(current):null,pending=null,running=null
 if(!Number.isSafeInteger(revision)||revision<0||typeof save!=='function')throw Error('ANALYSIS_RECORDING_INVALID')
 const state=()=>({protocol:current,revision,saved:persisted===JSON.stringify(current)})
 async function drain(){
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
 function flush(){
  if(!running)running=drain().finally(()=>{running=null})
  return running
 }
 return Object.freeze({state,
  append(turn){current=appendAnalysisTurn(current,turn);return state()},
  review(answers,confirmed){current=reviewAnalysisProtocol(current,answers,confirmed);return state()},
  flush})
}
export async function findAnalysisDraft({fetcher,accountId,personaId,locale,signal}){
 if(typeof fetcher!=='function'||!accountId)throw Error('ANALYSIS_RECORDING_INVALID')
 let before=null
 const cursors=new Set()
 for(let page=0;page<20;page++){
  const result=await fetcher('daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),undefined,'GET',{accountId,signal})
  if(!Array.isArray(result?.entries))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  for(const entry of result.entries){
   const value=readAnalysisJournal(entry,{personaId,locale})
   if(value?.protocol.status==='draft')return value
  }
  if(result.nextCursor===null)return null
  if(typeof result.nextCursor!=='string'||cursors.has(result.nextCursor))throw Error('ANALYSIS_RESUME_UNAVAILABLE')
  cursors.add(result.nextCursor);before=result.nextCursor
 }
 throw Error('ANALYSIS_RESUME_UNAVAILABLE')
}
