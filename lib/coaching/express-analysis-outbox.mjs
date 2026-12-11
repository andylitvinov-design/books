// Explicitly consented private intake only. Reuse encrypted IDB primitives with
// a separate database namespace, exact owner/coach/locale scope and journal CAS.
// No raw audio, provider credential, plaintext localStorage or new backend.
import {browserNativeJournalOutbox} from './native-journal-outbox.mjs'
import {ANALYSIS_COACHES,ANALYSIS_SCHEMA,readAnalysisJournal} from './express-analysis-voice.mjs'
import {journalWrite} from '../app/daybook-journal-contract.mjs'
import {createJournalSaver} from '../app/daybook-journal-save.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu
const fail=code=>Object.assign(Error(code),{code})
const scopeFor=(accountId,personaId,locale)=>{
 if(typeof accountId!=='string'||!accountId||accountId.length>160||!ANALYSIS_COACHES.includes(personaId)||!['ru','en','es'].includes(locale))throw fail('ANALYSIS_OUTBOX_SCOPE')
 return JSON.stringify([ANALYSIS_SCHEMA,accountId,personaId,locale])
}
const keyFor=(scope,draft)=>JSON.stringify([scope,draft.id,draft.revision])
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
function verify(draft,personaId,locale){
 if(!draft||!uuid.test(draft.id)||!Number.isSafeInteger(draft.revision)||draft.revision<0||draft.material!==undefined||
   !readAnalysisJournal({...draft,revision:draft.revision+1},{personaId,locale,id:draft.id}))throw fail('ANALYSIS_OUTBOX_DRAFT_INVALID')
 journalWrite({...draft,operationId:draft.id})
 return draft
}
function validOperation(scope,op){
 return Boolean(op?.draft&&uuid.test(op.operationId)&&op.recordKey===keyFor(scope,op.draft))
}
const browserOutbox=()=>browserNativeJournalOutbox({purpose:'express-analysis-consented'})
async function replay({fetcher,accountId,personaId,locale,scope,outbox,op,recovering=false}){
 if(!validOperation(scope,op))throw fail('ANALYSIS_OUTBOX_OPERATION_INVALID')
 verify(op.draft,personaId,locale)
 const saver=createJournalSaver(fetcher,accountId,()=>op.operationId)
 try{
  const row=await saver.save(op.draft)
  if(!readAnalysisJournal(row,{personaId,locale,id:op.draft.id})||row.revision!==op.draft.revision+1||row.text!==op.draft.text)throw fail('ANALYSIS_OUTBOX_READBACK')
  await outbox.remove(scope,op)
  return row
 }catch(error){
  // Only the server's verified receipt can establish an already-applied older write.
  if(recovering&&error?.code==='JOURNAL_REVISION_ADVANCED'){await outbox.remove(scope,op);return null}
  throw error
 }
}
export function createAnalysisJournalSaver(fetcher,accountId,personaId,locale,{outbox=browserOutbox()}={}){
 const scope=scopeFor(accountId,personaId,locale)
 const stage=async draft=>{
  verify(draft,personaId,locale)
  const op=await outbox.stage(scope,draft)
  if(!validOperation(scope,op)||!same(op.draft,draft))throw fail('ANALYSIS_OUTBOX_CONFLICT')
  return op
 }
 return {stage,async save(draft,operation){
  verify(draft,personaId,locale)
  const op=operation??await stage(draft)
  if(!same(op?.draft,draft))throw fail('ANALYSIS_OUTBOX_CONFLICT')
  return replay({fetcher,accountId,personaId,locale,scope,outbox,op})
 }}
}
export async function recoverAnalysisJournalOutbox({fetcher,accountId,personaId,locale,signal,outbox=browserOutbox()}){
 const scope=scopeFor(accountId,personaId,locale),ops=await outbox.list(scope)
 if(!Array.isArray(ops)||ops.length>64)throw fail('ANALYSIS_OUTBOX_INVALID')
 const keys=new Set()
 for(const op of ops){
  if(!validOperation(scope,op)||keys.has(op.recordKey))throw fail('ANALYSIS_OUTBOX_CONFLICT')
  verify(op.draft,personaId,locale);keys.add(op.recordKey)
 }
 for(const op of [...ops].sort((a,b)=>a.draft.id.localeCompare(b.draft.id)||a.draft.revision-b.draft.revision)){
  if(signal?.aborted)throw fail('ANALYSIS_OUTBOX_CANCELLED')
  await replay({fetcher,accountId,personaId,locale,scope,outbox,op,recovering:true})
 }
 if(signal?.aborted)throw fail('ANALYSIS_OUTBOX_CANCELLED')
 return ops.length
}
