import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
// Explicit first-party review of any stored attempt, including older attempts.
// Exact stored editions only; this path cannot start voice or grant completion.
import {normalizeNativeDraft,renderNativeDraft,nativeDraftExtends} from './native-draft-contract.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeAttunedRelaxReviewSpec,nativeReviewCapture} from './native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from './native-attuned-clarity.mjs'
import {nativeRecoverySpec,readNativeCheckpoint,nativeCheckpointClosed,nativeClosedDraftReview,nativeReviewedPresentation} from './native-rehearsal-reviewed-save.mjs'
import {readNativeDraftRequest,readNativeDraftHistory,recheckNativeDraftHistory,nativeDraftPresentation} from './native-draft-journal.mjs'
import {expressRelaxLegacyCursor} from './express-relax-resume.mjs'
import {nativeCleanTranscript,nativeSavedRecap} from './native-session-intelligence.mjs'

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const invalid=()=>{throw Error('NATIVE_DRAFT_REVIEW_UNVERIFIED')}
function sourceMeta(entry){
 if(!entry||!uuid.test(entry.id)||!Number.isSafeInteger(entry.revision)||entry.revision<1||entry.kind!=='note'||entry.goalId!==null||entry.material!==undefined)invalid()
 const meta=normalizeNativeDraft(entry.nativeDraft,{locale:entry.locale,kind:entry.kind,goalId:entry.goalId})
 if(entry.text!==renderNativeDraft(meta)||JSON.stringify(entry.tags)!==JSON.stringify(['native-draft-v1',meta.sessionId]))invalid()
 return meta
}
export function nativeDraftReviewSpec(source,canonical){
 const meta=sourceMeta(source),mini=meta.program==='anti-stress'&&meta.courseSessionId==='anti_stress_mini'
 let candidates=[]
 try{
  if(mini){
   const base={personaId:meta.coachId,relaxPreferences:true}
   candidates=meta.releaseId===null?[true,false].flatMap(compactExpress=>{try{return [nativeRehearsalProtocolSpec(meta.program,meta.courseSessionId,meta.locale,{...base,compactExpress})]}catch{return []}}):
    isAttunedRelaxRatingRelease(meta.releaseId)?[nativeAttunedRelaxReviewSpec(meta.coachId,meta.locale,meta.releaseId)]:
    [nativeRuntimeScenarioSpec(meta.program,meta.courseSessionId,meta.locale,{...base,compactExpress:true,scenarioReleaseId:meta.releaseId})]
  }else{
   candidates=[nativeRehearsalProtocolSpec(meta.program,meta.courseSessionId,meta.locale,{personaId:meta.coachId,
    dialogueEdition:meta.releaseId===NATIVE_ATTUNED_CLARITY_EDITION?meta.releaseId:null})]
  }
 }catch{invalid()}
 const matches=candidates.filter(spec=>spec.version===meta.version&&(spec.releaseId??null)===meta.releaseId&&spec.program===meta.program&&spec.courseSessionId===meta.courseSessionId&&spec.locale===meta.locale)
 if(matches.length!==1||canonical?.id!==meta.sessionId)invalid()
 const spec=nativeRecoverySpec({kind:'resume',entry:canonical},matches[0])
 if(!readNativeCheckpoint(canonical,spec))invalid()
 return spec
}

export async function readNativeDraftReview({accountId,sourceId,fetcher,signal,timeoutMs=15000,wait}){
 if(typeof accountId!=='string'||!accountId||!uuid.test(sourceId)||typeof fetcher!=='function')invalid()
 const current=()=>{if(signal?.aborted)throw Error('NATIVE_DRAFT_REVIEW_CANCELLED')}
 const read=async id=>{current();const result=await readNativeDraftRequest(fetcher,'daybook-journal?id='+encodeURIComponent(id),{accountId,signal,timeoutMs,wait});current();if(result?.entry?.id!==id)invalid();return result.entry}
 const source=await read(sourceId),meta=sourceMeta(source),initial=await read(meta.sessionId)
 let spec=nativeDraftReviewSpec(source,initial)
 const history=await readNativeDraftHistory({fetcher,accountId,sessionId:meta.sessionId,spec,signal,timeoutMs,wait});current()
 const storedSource=history.find(entry=>entry.id===source.id)
 if(!storedSource||storedSource.revision<source.revision||!nativeDraftExtends(meta,storedSource.nativeDraft))invalid()
 // Re-read the canonical revision after the paginated raw history. Explicit
 // approval still uses the existing CAS/readback writer against this revision.
 const entry=await read(meta.sessionId);spec=nativeDraftReviewSpec(storedSource,entry)
 const checkpoint=readNativeCheckpoint(entry,spec),closed=nativeCheckpointClosed(entry,spec)
 const recovery=closed?{kind:'closed',reviewOnly:true,entry,cursor:checkpoint.cursor??expressRelaxLegacyCursor(spec,checkpoint.rows),elapsed:checkpoint.elapsed,remaining:0}:null
 const review=closed?nativeClosedDraftReview(recovery,spec,history):null
 const recheck=review?.recheck??recheckNativeDraftHistory(entry.id,spec,history)
 const base=nativeReviewCapture(entry.id,spec).snapshot()
 const snapshot=closed?review?.snapshot??nativeDraftPresentation({...base,rows:checkpoint.rows},{attempts:recheck.attempts}):nativeReviewedPresentation(nativeDraftPresentation(base,recheck),checkpoint.rows)
 return {source:storedSource,entry,spec,history,recheck,review,closed,snapshot,savedRows:checkpoint.rows.map(row=>({...row})),
  cleanTranscript:nativeCleanTranscript(history,recheck.attempts||[]),savedRecap:nativeSavedRecap(checkpoint.rows,recheck.attempts||[])}
}
