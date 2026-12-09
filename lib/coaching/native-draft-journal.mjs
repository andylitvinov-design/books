// First-party raw draft and deterministic recheck of the same native attempt.
// These records never grant practice consent, fill provider memory, or mark an
// answer correct. The existing reviewed journal remains the explicit approval.
import {createJournalSaver} from '../app/daybook-journal-save.mjs'
import {createEncryptedCoachOutbox} from '../personal-coaching/encrypted-coach-outbox.mjs'
import {createCoachDraftQueue,coachDraftOutboxIdentity} from '../personal-coaching/protocol-draft-queue.mjs'
import {normalizeNativeDraft,renderNativeDraft,nativeDraftExtends} from './native-draft-contract.mjs'
import {createNativeRehearsalCapture,nativeRehearsalReviewedRow,matchNativeRehearsalQuestion} from './native-rehearsal-protocol.mjs'
import {projectNativeDraftAttempts} from './native-draft-attempts.mjs'

const fail=code=>Object.assign(Error(code),{code})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const copy=value=>JSON.parse(JSON.stringify(value))
export const nativeDraftOutbox=()=>createEncryptedCoachOutbox({namespace:'native-voice-drafts-v1',maxBytes:140000})
const scopeFor=(sessionId,spec)=>({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:spec.program,courseSessionId:spec.courseSessionId,
 coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null})
const sameScope=(meta,sessionId,spec)=>meta?.sessionId===sessionId&&meta.program===spec.program&&meta.courseSessionId===spec.courseSessionId&&
 meta.locale===spec.locale&&meta.version===spec.version&&meta.releaseId===(spec.releaseId??null)&&
 (meta.coachId===(spec.activeCoachId??spec.coachId??spec.resumeCoachId)||spec.program==='clarity')
export const nativeDraftMatchesSelection=(meta,selection,sessionId=null)=>Boolean(meta&&(!sessionId||meta.sessionId===sessionId)&&
 (!selection||meta.program===selection.program&&meta.courseSessionId===selection.courseSessionId&&meta.locale===selection.locale&&
  (meta.program==='clarity'||meta.coachId===(selection.activeCoachId??selection.coachId??selection.resumeCoachId))))
const validEntry=entry=>{
 if(!entry||!uuid.test(entry.id)||!Number.isSafeInteger(entry.revision)||entry.revision<1||entry.kind!=='note'||entry.goalId!==null||
  !Array.isArray(entry.tags)||entry.tags.length!==2||entry.tags[0]!=='native-draft-v1'||entry.tags[1]!==entry.nativeDraft?.sessionId||entry.material!==undefined)throw fail('NATIVE_DRAFT_INVALID')
 const meta=normalizeNativeDraft(entry.nativeDraft,{locale:entry.locale,kind:entry.kind,goalId:entry.goalId})
 if(entry.text!==renderNativeDraft(meta))throw fail('NATIVE_DRAFT_INVALID')
 return meta
}
function journalFor(revision,value){
 const p=value?.protocol,meta=normalizeNativeDraft(p?.nativeDraft,{locale:p?.locale,kind:'note',goalId:null})
 if(!uuid.test(p.id)||!uuid.test(p.operationId)||p.personaId!==meta.coachId||value.courseSessionId!==meta.courseSessionId||
  !Number.isSafeInteger(revision)||revision<1)throw fail('NATIVE_DRAFT_INVALID')
 return {id:p.id,revision:revision-1,kind:'note',locale:p.locale,timezone:p.timezone,localDay:p.localDay,goalId:null,
  text:renderNativeDraft(meta),tags:['native-draft-v1',meta.sessionId],nativeDraft:meta}
}
export function nativeDraftSender(fetcher,accountId){
 return async(revision,value,{signal}={})=>{
  const draft=journalFor(revision,value),operationId=value.protocol.operationId
  const request=(path,body,method,options)=>fetcher(path,body,method,{...options,signal})
  try{
   const entry=await createJournalSaver(request,accountId,()=>operationId).save(draft)
   return {saved:true,id:entry.id,revision:entry.revision}
  }catch(error){
   if(error?.code==='JOURNAL_ENTRY_DELETED'&&error?.status===410)throw error
   // A lost response may be retried after a later acknowledged operation.
   // Retire only an exact authenticated readback containing the same prefix.
   if(['JOURNAL_REVISION_ADVANCED','JOURNAL_READBACK_CONFLICT','JOURNAL_REVISION_CONFLICT'].includes(error?.code)){
    const {entry}=await request('daybook-journal?id='+encodeURIComponent(draft.id),undefined,'GET',{accountId})
    const meta=validEntry(entry)
    if(entry.id===draft.id&&entry.revision>=revision&&entry.timezone===draft.timezone&&entry.localDay===draft.localDay&&
      nativeDraftExtends(draft.nativeDraft,meta))return {saved:true,id:draft.id,revision}
   }
   throw error
  }
 }
}

// Recover independently per chunk: an unrelated conflict cannot strand all
// later drafts, and a tombstone never resurrects a deleted transcript.
export async function recoverNativeDraftOutbox({fetcher,accountId,signal,selection=null,sessionId=null,outbox=nativeDraftOutbox()}){
 const allOperations=await outbox.list(accountId),blocked=new Set(),seen=new Set(),retired=new Set()
 if(!Array.isArray(allOperations)||allOperations.length>512)throw fail('NATIVE_DRAFT_INVALID')
 const operations=allOperations.filter(op=>nativeDraftMatchesSelection(op.value?.protocol?.nativeDraft,selection,sessionId))
 for(const op of operations){
  journalFor(op.revision,op.value)
  const key=JSON.stringify([op.identity,op.revision])
  if(op.identity!==coachDraftOutboxIdentity(op.value)||seen.has(key))throw fail('NATIVE_DRAFT_INVALID')
  seen.add(key)
 }
 const send=nativeDraftSender(fetcher,accountId);let recovered=0
 for(const op of [...operations].sort((a,b)=>a.identity.localeCompare(b.identity)||a.revision-b.revision)){
  if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
  if(blocked.has(op.identity)||retired.has(op.identity))continue
  const controller=new AbortController(),abort=()=>controller.abort()
  signal?.addEventListener('abort',abort,{once:true})
  const timer=setTimeout(abort,15000)
  try{
   const result=await Promise.race([send(op.revision,op.value,{signal:controller.signal}),new Promise((_,reject)=>{
    controller.signal.addEventListener('abort',()=>reject(fail('NATIVE_DRAFT_TIMEOUT')),{once:true})
   })])
   if(result?.saved!==true||result.id!==op.value.protocol.id||result.revision!==op.revision)throw fail('NATIVE_DRAFT_UNCONFIRMED')
   await outbox.remove(accountId,op);recovered++
  }catch(error){
   if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
   if(error?.code==='JOURNAL_ENTRY_DELETED'&&error?.status===410){
    retired.add(op.identity)
    for(const old of operations.filter(item=>item.identity===op.identity))await outbox.remove(accountId,old)
   }else blocked.add(op.identity)
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 }
 return {recovered,blocked:[...blocked]}
}

export async function readNativeDraftHistory({fetcher,accountId,sessionId,spec,signal}){
 if(!uuid.test(sessionId)||!accountId)throw fail('NATIVE_DRAFT_SCOPE')
 const entries=[],cursors=new Set();let before=null
 for(let page=0;page<20;page++){
  if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
  const result=await fetcher('daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),undefined,'GET',{accountId,signal})
  if(!Array.isArray(result?.entries)||result.entries.length>50||!(result.nextCursor===null||typeof result.nextCursor==='string'))throw fail('NATIVE_DRAFT_READ')
  for(const entry of result.entries){
   // Entry confirmation precedes voice work, so all raw chunks for this
   // attempt are newer than its original canonical Phase 0 note.
   if(entry.id===sessionId&&entry.tags?.includes('native-practice'))return orderedHistory(entries,sessionId,spec)
   if(!entry.tags?.includes('native-draft-v1')||entry.nativeDraft?.sessionId!==sessionId)continue
   const meta=validEntry(entry)
   if(!sameScope(meta,sessionId,spec))throw fail('NATIVE_DRAFT_SCOPE')
   entries.push(entry)
  }
  if(result.nextCursor===null)return orderedHistory(entries,sessionId,spec)
  if(!uuid.test(result.nextCursor)||result.entries.at(-1)?.id!==result.nextCursor||cursors.has(result.nextCursor))throw fail('NATIVE_DRAFT_READ')
  cursors.add(result.nextCursor);before=result.nextCursor
 }
 throw fail('NATIVE_DRAFT_READ_INCOMPLETE')
}
function orderedHistory(entries,sessionId,spec){
 const indexes=new Set(),ids=new Set()
 for(const entry of entries){
  const meta=validEntry(entry)
  if(!sameScope(meta,sessionId,spec)||indexes.has(meta.chunkIndex)||ids.has(entry.id))throw fail('NATIVE_DRAFT_SCOPE')
  indexes.add(meta.chunkIndex);ids.add(entry.id)
 }
 return [...entries].sort((a,b)=>a.nativeDraft.chunkIndex-b.nativeDraft.chunkIndex)
}

// Rechecking only creates candidates. No runtime cursor, approval, provider
// input or practice gate is hydrated from this unreviewed text.
export function recheckNativeDraftHistory(sessionId,spec,entries){
 let capture=createNativeRehearsalCapture(sessionId,spec),previousSequence=null,events=0,rejected=0,pendingInput=null
 const candidates=new Map(),fieldEvidence={}
 const process=event=>{
  try{
   capture.observe({...(event.client?{inputTranscription:{text:event.client,finished:true}}:{}),
    ...(event.coach?{outputTranscription:{text:event.coach}}:{}),turnComplete:true},event.atMs)
   for(const row of capture.snapshot().rows)if(nativeRehearsalReviewedRow(spec,row)){
    if(event.client&&JSON.stringify(candidates.get(row.fieldId))!==JSON.stringify(row))fieldEvidence[row.fieldId]={atMs:event.atMs,sequence:event.sequence}
    candidates.set(row.fieldId,row)
   }
  }catch{rejected++;capture=createNativeRehearsalCapture(sessionId,spec)}
 }
 const history=orderedHistory(entries,sessionId,spec)
 for(const entry of history)for(const event of entry.nativeDraft.events){
  if(previousSequence!==null&&event.sequence!==previousSequence+1){capture=createNativeRehearsalCapture(sessionId,spec);pendingInput=null}
  previousSequence=event.sequence;events++
  if(event.inputRejected===true){pendingInput=null;capture.resetBoundary();rejected++;continue}
  if(event.inputFinal===true){pendingInput=event;continue}
  const input=pendingInput&&(!event.client||event.client===pendingInput.client)?pendingInput:event
  if(event.coachInterrupted===true){if(event.client||pendingInput)process({client:event.client??pendingInput.client,atMs:input.atMs,sequence:input.sequence});pendingInput=null;capture.resetBoundary();continue}
  process({...event,...(!event.client&&pendingInput?{client:pendingInput.client}:{}),atMs:input.atMs,sequence:input.sequence});pendingInput=null
 }
 if(pendingInput)process(pendingInput)
 return {rows:[...candidates.values()],events,rejected,fieldEvidence,attempts:projectNativeDraftAttempts(history,spec,matchNativeRehearsalQuestion,fieldEvidence)}
}

export function createNativeDraftRecorder({fetcher,accountId,sessionId,spec,timezone,localDay,history=[],notify=()=>{},outbox=nativeDraftOutbox(),newId=()=>crypto.randomUUID(),queueOptions={}}){
 if(!uuid.test(sessionId)||!accountId)throw fail('NATIVE_DRAFT_SCOPE')
 const prior=orderedHistory(history,sessionId,spec),chunks=[],send=nativeDraftSender(fetcher,accountId)
 let nextIndex=(prior.at(-1)?.nativeDraft.chunkIndex??-1)+1,sequence=prior.at(-1)?.nativeDraft.events.at(-1)?.sequence??0,closed=false,failed=false,unrecorded=false,recheckQueued=false
 let candidates=recheckNativeDraftHistory(sessionId,spec,prior)
 const state=()=>({state:unrecorded||failed||chunks.some(chunk=>chunk.state==='error')?'error':chunks.some(chunk=>chunk.state!=='saved')?'pending':prior.length||chunks.length?'saved':'idle',
  eventCount:sequence,fullyRetained:!unrecorded&&!chunks.some(chunk=>chunk.pendingValue),reviewed:false,recheck:candidates,chunkIds:[...prior,...chunks].map(chunk=>chunk.id)})
 const publish=()=>{try{notify(state())}catch{/* UI rendering cannot cancel persistence */}}
 const entries=()=>[...prior,...chunks.map(chunk=>({id:chunk.id,revision:Math.max(1,chunk.queue.revision()),kind:'note',goalId:null,locale:spec.locale,
  timezone,localDay,tags:['native-draft-v1',sessionId],text:renderNativeDraft(chunk.meta),nativeDraft:chunk.meta}))]
 const recheck=()=>{
  try{candidates=recheckNativeDraftHistory(sessionId,spec,entries());publish();return candidates}catch{failed=true;publish();return null}
 }
 function recheckLater(){
  if(recheckQueued)return
  recheckQueued=true
  // Finish the current audio packet first. Rechecking prior turns must not
  // delay scheduling the coach's audible response or gate raw persistence.
  queueMicrotask(()=>{recheckQueued=false;if(!closed)recheck()})
 }
 function append(rows,{coachInterrupted=false,inputFinal=false,inputRejected=false,atMs:boundaryAtMs}={}){
  if(closed)return false
  const valid=Array.isArray(rows)?rows.filter(row=>row&&!row.rejected&&['client','coach'].includes(row.role)&&typeof row.text==='string'&&row.text.trim()):[]
  if(!valid.length&&!inputRejected)return true
  const client=valid.filter(row=>row.role==='client').map(row=>row.text).join(' '),coach=valid.filter(row=>row.role==='coach').map(row=>row.text).join(' ')
  const atMs=valid.at(-1)?.atMs??boundaryAtMs
  const event={sequence:sequence+1,atMs,...(client?{client}:{}),...(coach?{coach}:{}),...(coachInterrupted&&coach?{coachInterrupted:true}:{}),...(inputFinal&&client&&!coach?{inputFinal:true}:{}),...(inputRejected?{inputRejected:true}:{})}
  try{
   let chunk=chunks.at(-1)
   const proposed=chunk?{...chunk.meta,events:[...chunk.meta.events,event]}:null
   let fits=false
   if(proposed&&!chunk.queue.isStopped?.())try{fits=renderNativeDraft(proposed).length<=16000}catch{/* Rotate without dropping a long next answer. */}
   if(!chunk||!fits){
    if(nextIndex>63)throw fail('NATIVE_DRAFT_FULL')
    const id=newId(),meta=normalizeNativeDraft({...scopeFor(sessionId,spec),chunkIndex:nextIndex,events:[event]}, {locale:spec.locale,kind:'note',goalId:null})
    chunk={id,meta,state:'pending',queue:null,pendingValue:null};chunks.push(chunk);nextIndex++
    chunk.queue=createCoachDraftQueue(send,value=>{chunk.state=value;publish()},0,{...queueOptions,ownerId:accountId,outbox})
   }else chunk.meta=normalizeNativeDraft(proposed,{locale:spec.locale,kind:'note',goalId:null})
   const value={courseSessionId:spec.courseSessionId,protocol:{id:chunk.id,personaId:chunk.meta.coachId,locale:spec.locale,timezone,localDay,
    operationId:newId(),nativeDraft:copy(chunk.meta)}}
   sequence=event.sequence;chunk.pendingValue=value
   if(chunk.queue.offer(value)!==true)throw fail('NATIVE_DRAFT_QUEUE_FULL')
   chunk.pendingValue=null;failed=false
   // Stage first. A parser/validation failure must never suppress raw storage.
   recheckLater()
   publish();return true
  }catch{if(sequence!==event.sequence)unrecorded=true;failed=true;publish();return false}
 }
 return {append,state,matches:(selection,id=null)=>nativeDraftMatchesSelection(scopeFor(sessionId,spec),selection,id),history:()=>copy(entries()),recheck,async flush(){const results=await Promise.all(chunks.map(async chunk=>{
   let result=await chunk.queue.flush()
   if(result!==null&&chunk.pendingValue&&chunk.queue.offer(chunk.pendingValue)===true){chunk.pendingValue=null;result=await chunk.queue.flush()}
   return result
  }));if(!chunks.some(chunk=>chunk.pendingValue))failed=false;publish();return !unrecorded&&!failed&&results.every(value=>value!==null)},
 settleLocal:()=>Promise.all(chunks.map(chunk=>chunk.queue.settleLocal())).then(values=>values.flat()),
 isStopped:()=>chunks.some(chunk=>chunk.queue.isStopped?.()),
 canTransfer:()=>!unrecorded&&!chunks.some(chunk=>chunk.pendingValue),
 close(){closed=true;for(const chunk of chunks)chunk.queue.stop()}}
}

export function nativeDraftPresentation(snapshot,review){
 if(!snapshot||!Array.isArray(snapshot.rows))return snapshot
 const rows=new Map((review?.rows||[]).map(row=>[row.fieldId,row]))
 for(const row of snapshot.rows)rows.set(row.fieldId,row)
 return {...snapshot,rows:[...rows.values()]}
}
