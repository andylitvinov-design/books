// First-party raw draft and deterministic recheck of the same native attempt.
// These records never grant practice consent, fill provider memory, or mark an
// answer correct. The existing reviewed journal remains the explicit approval.
import {createJournalSaver} from '../app/daybook-journal-save.mjs'
import {createEncryptedCoachOutbox} from '../personal-coaching/encrypted-coach-outbox.mjs'
import {createCoachDraftQueue,coachDraftOutboxIdentity} from '../personal-coaching/protocol-draft-queue.mjs'
import {normalizeNativeDraft,renderNativeDraft,nativeDraftExtends} from './native-draft-contract.mjs'
import {nativeReviewCapture,nativeRehearsalReviewedRow,nativeDraftReviewQuestionBinding,
 nativeDraftInformationalField,nativeDraftReviewCandidate,nativeProtocolReviewRequest,nativeProtocolReviewCancelled} from './native-rehearsal-protocol.mjs'
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs'
import {attunedLiveDisplayRow} from './native-relax-attuned-capture.mjs'
import {projectNativeDraftAttempts} from './native-draft-attempts.mjs'

const fail=code=>Object.assign(Error(code),{code})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const copy=value=>JSON.parse(JSON.stringify(value))
export const nativeDraftOutbox=()=>createEncryptedCoachOutbox({namespace:'native-voice-drafts-v1',maxBytes:140000})
const stopBeforeChunk=62
// Only call with verified history; two of the 64 chunks remain for stop drains.
export const nativeDraftCaptureLimitReached=history=>history.some(entry=>entry.nativeDraft?.chunkIndex>=stopBeforeChunk-1)
const scopeFor=(sessionId,spec)=>({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:spec.program,courseSessionId:spec.courseSessionId,
 coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null})
// Historical chunks can have other authors. The completed recheck itself
// always belongs to the exact current attempt and performing coach.
export function nativeDraftRecheckMatches(scope,sessionId,spec){
 return Boolean(scope&&sessionId&&spec&&Object.entries(scopeFor(sessionId,spec)).every(([key,value])=>scope[key]===value))
}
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
   // An account-level refusal stops every chunk; a record conflict does not.
   if([401,403].includes(error?.status)||error?.message==='ACCOUNT_CHANGED'||['ACCOUNT_CHANGED','ACCOUNT_REVOKED','ACCESS_DENIED'].includes(error?.code))throw error
   if(error?.code==='JOURNAL_ENTRY_DELETED'&&error?.status===410){
    retired.add(op.identity)
    for(const old of operations.filter(item=>item.identity===op.identity))await outbox.remove(accountId,old)
   }else blocked.add(op.identity)
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 }
 return {recovered,blocked:[...blocked]}
}

function waitForNativeDraftPage(ms,signal){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(fail('NATIVE_DRAFT_CANCELLED'));return}
  const finish=error=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve()}
  const abort=()=>finish(fail('NATIVE_DRAFT_CANCELLED'))
  const timer=setTimeout(()=>finish(),ms)
  signal?.addEventListener('abort',abort,{once:true})
 })
}
export async function readNativeDraftRequest(fetcher,path,{accountId,signal,timeoutMs=15000,wait=waitForNativeDraftPage}={}){
 const rateBackoff=[15000,30000,30000]
 if(!Number.isFinite(timeoutMs)||timeoutMs<=0)throw fail('NATIVE_DRAFT_READ')
 for(let retry=0;;retry++){
  if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
  const controller=new AbortController();let rejectBoundary
  const boundary=new Promise((_,reject)=>{rejectBoundary=reject})
  const stop=code=>{rejectBoundary(fail(code));controller.abort()}
  const abort=()=>stop('NATIVE_DRAFT_CANCELLED'),timer=setTimeout(()=>stop('NATIVE_DRAFT_TIMEOUT'),timeoutMs)
  signal?.addEventListener('abort',abort,{once:true})
  let limited=false
  try{
   const result=await Promise.race([Promise.resolve().then(()=>{
    if(controller.signal.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
    return fetcher(path,undefined,'GET',{accountId,signal:controller.signal})
   }),boundary])
   if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
   return result
  }catch(error){
   if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
   if(error?.status!==429||retry>=rateBackoff.length)throw error
   limited=true
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
  if(limited)await wait(rateBackoff[retry],signal)
 }
}
export async function readNativeDraftHistory({fetcher,accountId,sessionId,spec,signal,timeoutMs=15000,wait=waitForNativeDraftPage}){
 if(!uuid.test(sessionId)||!accountId)throw fail('NATIVE_DRAFT_SCOPE')
 const entries=[],cursors=new Set(),chunkIds=new Set(),chunkIndexes=new Set();let before=null
 // A large private diary can exceed the endpoint's per-minute allowance.
 // Resume the same page after that window, never discard earlier progress.
 for(;;){
  if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
  const result=await readNativeDraftRequest(fetcher,'daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),{accountId,signal,timeoutMs,wait})
  if(signal?.aborted)throw fail('NATIVE_DRAFT_CANCELLED')
  if(!Array.isArray(result?.entries)||result.entries.length>50||result.entries.some(entry=>!entry||!uuid.test(entry.id))||
   !(result.nextCursor===null||typeof result.nextCursor==='string'))throw fail('NATIVE_DRAFT_READ')
  if(result.nextCursor!==null&&(!uuid.test(result.nextCursor)||result.entries.at(-1)?.id!==result.nextCursor||cursors.has(result.nextCursor)))throw fail('NATIVE_DRAFT_READ')
  for(const entry of result.entries){
   // Entry confirmation precedes voice work, so all raw chunks for this
   // attempt are newer than its original canonical Phase 0 note.
   if(entry.id===sessionId&&entry.tags?.includes('native-practice'))return orderedHistory(entries,sessionId,spec)
   if(!entry.tags?.includes('native-draft-v1')||entry.nativeDraft?.sessionId!==sessionId)continue
   const meta=validEntry(entry)
   if(!sameScope(meta,sessionId,spec))throw fail('NATIVE_DRAFT_SCOPE')
   if(entries.length>=64||chunkIds.has(entry.id)||chunkIndexes.has(meta.chunkIndex))throw fail('NATIVE_DRAFT_SCOPE')
   chunkIds.add(entry.id);chunkIndexes.add(meta.chunkIndex)
   entries.push(entry)
  }
  if(result.nextCursor===null)return orderedHistory(entries,sessionId,spec)
  cursors.add(result.nextCursor);before=result.nextCursor
 }
}
function orderedHistory(entries,sessionId,spec){
 const indexes=new Set(),ids=new Set()
 for(const entry of entries){
  const meta=validEntry(entry)
  if(!sameScope(meta,sessionId,spec)||indexes.has(meta.chunkIndex)||ids.has(entry.id))throw fail('NATIVE_DRAFT_SCOPE')
  indexes.add(meta.chunkIndex);ids.add(entry.id)
 }
 const ordered=[...entries].sort((a,b)=>a.nativeDraft.chunkIndex-b.nativeDraft.chunkIndex)
 for(let i=1;i<ordered.length;i++){
  if(ordered[i].nativeDraft.events[0].sequence<=ordered[i-1].nativeDraft.events.at(-1).sequence)throw fail('NATIVE_DRAFT_SCOPE')
 }
 return ordered
}
export {orderedHistory as validatedNativeDraftHistory}

// Rechecking only creates candidates. No runtime cursor, approval, provider
// input or practice gate is hydrated from this unreviewed text.
export function recheckNativeDraftHistory(sessionId,spec,entries){
 let capture=nativeReviewCapture(sessionId,spec),previousSequence=null,previousCoachId=null,events=0,rejected=0,pendingInput=null,pendingQuestion=null,lastInput=null,previousIndex=null,reviewBackup=null
 const candidates=new Map(),fieldEvidence={},invalidatedFields=new Set()
 const forget=fieldId=>{if(fieldId){candidates.delete(fieldId);delete fieldEvidence[fieldId];invalidatedFields.add(fieldId)}}
 const forgetBound=bound=>{
  const fieldId=bound?.field?.id??bound?.fieldId
  if(bound?.binding==='review_suggestion'){
   if(fieldEvidence[fieldId]?.binding==='review_suggestion'){candidates.delete(fieldId);delete fieldEvidence[fieldId]}
   return
  }
  forget(fieldId)
 }
 const cancelReview=()=>{
  if(!reviewBackup)return
  const {fieldId,row,evidence,invalidated}=reviewBackup
  if(row)candidates.set(fieldId,row)
  if(evidence)fieldEvidence[fieldId]=evidence
  if(invalidated)invalidatedFields.add(fieldId)
  else invalidatedFields.delete(fieldId)
  reviewBackup=null
 }
 const reset=()=>{pendingInput=null;pendingQuestion=null;previousIndex=null;capture.resetBoundary()}
 const process=event=>{
  const bound=event.client?pendingQuestion:null
  if(event.client)pendingQuestion=null
  try{
   const changed=capture.observe({...(event.client?{inputTranscription:{text:event.client,finished:true}}:{}),
    ...(event.coach?{outputTranscription:{text:event.coach}}:{}),turnComplete:true},event.atMs)
   if(event.client){
    const currentIndex=bound?spec.fields.findIndex(field=>field.id===bound.field.id):previousIndex
    const review=nativeProtocolReviewRequest(event.client,spec,{currentIndex,previousIndex})
    if(review){
     // Reopening is navigation, not a replacement answer. A cancellation
     // can restore its prior draft display without fabricating new evidence
     // or bypassing the separate automatic clean provenance guard.
     cancelReview()
     const fieldId=spec.fields[review.index]?.id
     if(fieldId)reviewBackup={fieldId,row:candidates.get(fieldId),evidence:fieldEvidence[fieldId],invalidated:invalidatedFields.has(fieldId)}
     forget(fieldId);lastInput=null
    }
    else if(reviewBackup&&nativeProtocolReviewCancelled(event.client,spec)){cancelReview();lastInput=null}
    else{
     const row=bound&&(nativeDraftInformationalField(spec,bound.field)
      ?nativeDraftReviewCandidate(spec,bound.text,event.client,{reviewSuggestion:bound.binding==='review_suggestion'})
      :changed?.rows?.find(row=>row.fieldId===bound.field.id))
     const candidate=row&&nativeRehearsalReviewedRow(spec,row)
     if(bound){
      // Every known wording uses the same question/answer boundary. A newer
      // answer or failed clarification must not leave an older value looking
      // current merely because its question used the original wording.
      const suggested=bound.binding==='review_suggestion'
      const stronger=suggested&&(invalidatedFields.has(bound.field.id)||
       candidates.has(bound.field.id)&&fieldEvidence[bound.field.id]?.binding!=='review_suggestion')
      if(!stronger){
       forgetBound(bound)
       if(candidate){
        candidates.set(candidate.fieldId,candidate)
        fieldEvidence[candidate.fieldId]={atMs:event.atMs,sequence:event.sequence,...(bound.binding!=='exact'?{binding:bound.binding}:{})}
        if(!suggested){invalidatedFields.delete(candidate.fieldId);if(reviewBackup?.fieldId===candidate.fieldId)reviewBackup=null}
       }
      }
      previousIndex=currentIndex
     }else if(dialogueRepairReason({text:event.client})==='correction')forgetBound(lastInput)
     lastInput={sequence:event.sequence,fieldId:bound?.field.id??null,binding:bound?.binding??null}
    }
   }
   if(event.coach){
    if(!event.client)lastInput=null
    const binding=nativeDraftReviewQuestionBinding(spec,event.coach)
    pendingQuestion=binding?{...binding,text:event.coach}:null
   }
  }catch{if(bound)forgetBound(bound);rejected++;capture=nativeReviewCapture(sessionId,spec);pendingQuestion=null;lastInput=null;previousIndex=null;reviewBackup=null}
 }
 const history=orderedHistory(entries,sessionId,spec)
 for(const entry of history)for(const event of entry.nativeDraft.events){
  const gap=previousSequence!==null&&event.sequence!==previousSequence+1
  const changedCoach=previousCoachId!==null&&entry.nativeDraft.coachId!==previousCoachId
  if(gap||changedCoach){
   // A final caption already belongs to the previous coach's observed
   // question. Review it there before ending that context; never carry the
   // question, partial input or rejection target into the next coach's turn.
   if(changedCoach&&!gap&&pendingInput)process(pendingInput)
   capture=nativeReviewCapture(sessionId,spec);pendingInput=null;pendingQuestion=null;lastInput=null;previousIndex=null;reviewBackup=null
  }
  previousCoachId=entry.nativeDraft.coachId
  previousSequence=event.sequence;events++
  if(event.inputRejected===true||event.inputIncomplete===true){
   forgetBound(pendingQuestion??(pendingInput||event.inputIncomplete?null:lastInput))
   reset();lastInput=null;rejected++;continue
  }
  if(event.inputFinal===true){pendingInput=event;continue}
  const input=pendingInput&&(!event.client||event.client===pendingInput.client)?pendingInput:event
  if(event.coachInterrupted===true){if(event.client||pendingInput)process({client:event.client??pendingInput.client,atMs:input.atMs,sequence:input.sequence});reset();continue}
  process({...event,...(!event.client&&pendingInput?{client:pendingInput.client}:{}),atMs:input.atMs,sequence:input.sequence});pendingInput=null
 }
 if(pendingInput)process(pendingInput)
 return {scope:scopeFor(sessionId,spec),rows:[...candidates.values()],events,lastSequence:previousSequence??0,rejected,fieldEvidence,invalidatedFieldIds:[...invalidatedFields],
  attempts:projectNativeDraftAttempts(history,spec,(scope,question)=>nativeDraftReviewQuestionBinding(scope,question)?.field??null,fieldEvidence)}
}

export function createNativeDraftRecorder({fetcher,accountId,sessionId,spec,timezone,localDay,history=[],notify=()=>{},outbox=nativeDraftOutbox(),newId=()=>crypto.randomUUID(),queueOptions={}}){
 if(!uuid.test(sessionId)||!accountId)throw fail('NATIVE_DRAFT_SCOPE')
 const prior=orderedHistory(history,sessionId,spec),chunks=[],pendingCaptures=[],send=nativeDraftSender(fetcher,accountId)
 let nextIndex=(prior.at(-1)?.nativeDraft.chunkIndex??-1)+1,sequence=prior.at(-1)?.nativeDraft.events.at(-1)?.sequence??0,closed=false,failed=false,recheckQueued=false
 const historicalEventCount=sequence
 let candidates=recheckNativeDraftHistory(sessionId,spec,prior)
 const state=()=>({state:pendingCaptures.length||failed||chunks.some(chunk=>chunk.state==='error')?'error':chunks.some(chunk=>chunk.state!=='saved')?'pending':prior.length||chunks.length?'saved':'idle',
  eventCount:sequence,historicalEventCount,fullyRetained:!pendingCaptures.length&&!chunks.some(chunk=>chunk.pendingValue),captureLimitReached:nextIndex>=stopBeforeChunk,unrecordedCount:pendingCaptures.length,
  reviewed:false,recheck:candidates,chunkIds:[...prior,...chunks].map(chunk=>chunk.id)})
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
 function append(rows,{coachInterrupted=false,inputFinal=false,inputRejected=false,inputIncomplete=false,atMs:boundaryAtMs}={}){
  if(closed)return false
  const valid=Array.isArray(rows)?rows.filter(row=>row&&!row.rejected&&['client','coach'].includes(row.role)&&typeof row.text==='string'&&row.text.trim()):[]
  if(!valid.length&&!inputRejected)return true
  const client=valid.filter(row=>row.role==='client').map(row=>row.text).join(' '),coach=valid.filter(row=>row.role==='coach').map(row=>row.text).join(' ')
  const atMs=valid.at(-1)?.atMs??boundaryAtMs
  const literal={atMs,...(client?{client}:{}),...(coach?{coach}:{}),...(coachInterrupted&&coach?{coachInterrupted:true}:{}),...(inputFinal&&client&&!coach?{inputFinal:true}:{}),...(inputRejected?{inputRejected:true}:{}),...(inputIncomplete?{inputIncomplete:true}:{})}
  // Never overtake a literal event that could not yet enter a valid chunk.
  if(pendingCaptures.length){pendingCaptures.push(copy(literal));failed=true;publish();return false}
  return appendLiteral(literal)
 }
 function appendLiteral(literal,{retainFailure=true}={}){
  const event={sequence:sequence+1,...literal}
  try{
   const operationId=newId()
   let chunk=chunks.at(-1)
   const proposed=chunk?{...chunk.meta,events:[...chunk.meta.events,event]}:null
   let fits=false
   if(proposed&&!chunk.queue.isStopped?.())try{fits=renderNativeDraft(proposed).length<=16000}catch{/* Rotate without dropping a long next answer. */}
   if(!chunk||!fits){
    if(nextIndex>63)throw fail('NATIVE_DRAFT_FULL')
    const id=newId(),meta=normalizeNativeDraft({...scopeFor(sessionId,spec),chunkIndex:nextIndex,events:[event]}, {locale:spec.locale,kind:'note',goalId:null})
    chunk={id,meta,state:'pending',queue:null,pendingValue:null}
    chunk.queue=createCoachDraftQueue(send,value=>{chunk.state=value;publish()},0,{...queueOptions,ownerId:accountId,outbox})
    chunks.push(chunk);nextIndex++
   }else chunk.meta=normalizeNativeDraft(proposed,{locale:spec.locale,kind:'note',goalId:null})
   const value={courseSessionId:spec.courseSessionId,protocol:{id:chunk.id,personaId:chunk.meta.coachId,locale:spec.locale,timezone,localDay,
    operationId,nativeDraft:copy(chunk.meta)}}
   sequence=event.sequence;chunk.pendingValue=value
   if(chunk.queue.offer(value)!==true)throw fail('NATIVE_DRAFT_QUEUE_FULL')
   chunk.pendingValue=null;failed=false
   // Stage first. A parser/validation failure must never suppress raw storage.
   recheckLater()
   publish();return true
  }catch{
   if(sequence!==event.sequence&&retainFailure)pendingCaptures.push(copy(literal))
   failed=true;publish();return false
  }
 }
 return {append,state,matches:(selection,id=null)=>nativeDraftMatchesSelection(scopeFor(sessionId,spec),selection,id),history:()=>copy(entries()),pendingCapture:()=>copy(pendingCaptures),recheck,async flush(){
  // A transient prevalidation failure keeps the exact words and original
  // times here. Retrying uses this writer's original owner/attempt only.
  while(!closed&&pendingCaptures.length){
   const previous=sequence,accepted=appendLiteral(pendingCaptures[0],{retainFailure:false})
   if(sequence!==previous)pendingCaptures.shift()
   if(!accepted)break
  }
  const results=await Promise.all(chunks.map(async chunk=>{
   let result=await chunk.queue.flush()
   if(result!==null&&chunk.pendingValue&&chunk.queue.offer(chunk.pendingValue)===true){chunk.pendingValue=null;result=await chunk.queue.flush()}
   return result
  }));if(!pendingCaptures.length&&!chunks.some(chunk=>chunk.pendingValue))failed=false;publish();return !pendingCaptures.length&&!failed&&results.every(value=>value!==null)},
 settleLocal:()=>Promise.all(chunks.map(chunk=>chunk.queue.settleLocal())).then(values=>values.flat()),
 isStopped:()=>chunks.some(chunk=>chunk.queue.isStopped?.()),
 canTransfer:()=>!pendingCaptures.length&&!chunks.some(chunk=>chunk.pendingValue),
 close(){closed=true;for(const chunk of chunks)chunk.queue.stop()}}
}

const sameReviewedValue=(a,b)=>!!a&&!!b&&a.status===b.status&&a.value===b.value;
export function nativeDraftPresentation(snapshot,review,{eventCount=review?.lastSequence??review?.events}={}){
 if(!snapshot||!Array.isArray(snapshot.rows)||review?.scope&&!sameScope(review.scope,snapshot.id,snapshot))return snapshot
 // Recheck runs after audio scheduling. A stale full replay must not replace
 // the live answer or its history. Closed review can attach attempts alone,
 // preserving its independently selected saved and changed rows.
 const hasRows=Array.isArray(review?.rows)
 // The recorder cursor is a sequence, not a count of surviving events.
 // Gaps still disqualify automatic approval in nativeVerifiedRawReady.
 const fresh=hasRows&&Number.isSafeInteger(review.events)&&Number.isSafeInteger(eventCount)&&
  review.events<=eventCount&&(review.lastSequence??review.events)===eventCount
 const attachAttempts=Array.isArray(review?.attempts)&&(!hasRows||fresh)
 const presentation=attachAttempts?{...snapshot,draftAttempts:review.attempts.map(attempt=>({...attempt}))}:snapshot
 if(!fresh)return presentation
 const rows=new Map(snapshot.rows.map(row=>[row.fieldId,row]))
 const invalidatedFieldIds=Array.isArray(review.invalidatedFieldIds)
  ?review.invalidatedFieldIds.filter(fieldId=>!attunedLiveDisplayRow(snapshot,rows.get(fieldId))):[]
 for(const fieldId of invalidatedFieldIds)rows.delete(fieldId)
 for(const row of review.rows){
  const live=rows.get(row.fieldId)
  if(attunedLiveDisplayRow(snapshot,live)&&(!sameReviewedValue(live,row)||review.fieldEvidence?.[row.fieldId]?.binding==='review_suggestion'))continue
  if(review.fieldEvidence?.[row.fieldId]?.binding==='review_suggestion'&&live)continue
  rows.set(row.fieldId,row)
 }
 // Read-only link between the literal attempt and its exact validated row.
 // This is presentation metadata, never approval, provider context or storage.
 const draftRowEvidence=review.rows.flatMap(row=>{
  if(!sameReviewedValue(rows.get(row.fieldId),row)||review.fieldEvidence?.[row.fieldId]?.binding==='review_suggestion')return []
  const sequence=review.fieldEvidence?.[row.fieldId]?.sequence
  return Number.isSafeInteger(sequence)?[{fieldId:row.fieldId,sequence,status:row.status,value:row.value}]:[]
 })
 return {...presentation,rows:[...rows.values()],invalidatedFieldIds,draftRowEvidence}
}
