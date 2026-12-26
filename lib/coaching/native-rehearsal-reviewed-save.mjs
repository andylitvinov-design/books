import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
import {nativeAttunedRelaxScenario,attunedSnapshotCursor} from './native-relax-attuned-capture.mjs'
import {GUIDED_IMMERSION_RELEASE} from './express-relax-guided-immersion.mjs'
import {validCoachRating} from './coach-session-rating.mjs'
import {isDeepRestSpec,deepRestCloseAllowed} from './express-deep-rest.mjs'
import {createNativeEntryCheck,nativeEntryCheckLine,readNativeEntryCheck} from './native-resume-voice-choice.mjs'
import {geminiOwnerPracticeWindow} from './gemini-live-transport.mjs'
import {validNativeElapsed,nativeElapsedTag,readNativeElapsedTag} from './native-attempt-clock.mjs'
import {validTensionRating,validTensionTopic,readRelaxTensionNote} from './relax-tension-rating.mjs'
import {nativeMiniRelaxLesson,EXPRESS_RELAX_LESSONS,expressRelaxNoteClosed} from './express-relax.mjs'
import {EXPRESS_RELAX_LESSONS as expressV3Lessons} from './express-relax-v3-content.mjs'
import {currentNativeMiniProtocolFromNote,attunedExpressProtocolIdentity,nativeMiniProtocolIdentity} from './express-relax-protocol-identity.mjs'
import {readExpressRelaxCursor,expressRelaxLegacyCursor} from './express-relax-resume.mjs'
import {expressScenarioReleaseMatches,readExpressScenarioReleaseMarker} from './express-scenario-releases.mjs'
import {genericNativeResumeSpec,nativeContinuitySupported,validNativeCursor,nativeInitialCursor,nativeContinueAt,readNativeGenericTags,nativeProgressSnapshot} from './native-session-continuity.mjs'
// First-party reviewed example storage only. No raw transcript, private facts,
// provider credentials, verified personal protocol or course credit.
import {nativeReviewCapture,nativeRehearsalJournalDraft,nativeRehearsalReviewedRow,nativeRequiredProtocolFields,nativeVisibleProtocolFields,nativeRehearsalProtocolSpec} from './native-rehearsal-protocol.mjs'
import {readNativeDraftRequest,recheckNativeDraftHistory,nativeDraftPresentation,nativeDraftRecheckMatches} from './native-draft-journal.mjs'
import {selectNativeVerifiedPromotion,nativeVerifiedRawReady,nativeVerifiedEvidence} from './native-verified-promotion.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClarityNoteEdition,nativeAttunedClaritySupported} from './native-attuned-clarity.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'

// Never use a journal note as live provider evidence. Restore only the exact
// owner-reviewed canonical journal projection, with its original ID/revision/day.
const budgetFor=spec=>isAttunedRelaxRatingRelease(spec.releaseId)?nativeAttunedRelaxScenario(spec)?.timing.durationSeconds:geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId)
const guided=spec=>spec?.releaseId===GUIDED_IMMERSION_RELEASE&&spec.compactExpress===true&&spec.mode==='relax-preferences'&&['ru','en'].includes(spec.locale)
const timedDraft=(snapshot,options,elapsed,spec)=>{
 const base=nativeRehearsalJournalDraft(snapshot,options)
 const blocks=base.text.split('\n\n')
 const draft=snapshot.entryCheck?{...base,text:[blocks[0],nativeEntryCheckLine(snapshot.entryCheck,snapshot.id,snapshot.locale),...blocks.slice(1)].join('\n\n')}:base
 if(elapsed===null)return draft
 if(draft.tags.length>=12)throw Error('NATIVE_ELAPSED_TAG_LIMIT')
 return {...draft,tags:[...draft.tags,nativeElapsedTag(elapsed,budgetFor(spec))]}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function validEntryMeta(check,entry,spec,elapsed){
 if(!check)return true
 if(check.previousElapsed!==null&&!validNativeElapsed(check.previousElapsed,budgetFor(spec)))return false
 return check.action!=='continue'||(check.previousRevision<entry.revision&&validNativeCursor(spec,check.previousCursor)&&(check.previousElapsed===null||elapsed!==null&&check.previousElapsed<=elapsed))
}
function sameLesson(entry,spec){
 const tags=entry?.tags
 if(guided(spec)){
  return Boolean(entry?.kind==='note'&&Array.isArray(tags)&&tags.includes('anti_stress_mini')&&
   tags.includes(spec.protocolSessionId)&&readExpressScenarioReleaseMarker(entry)===spec.releaseId)
 }
 if(isAttunedRelaxRatingRelease(spec?.releaseId)){
  const identity=attunedExpressProtocolIdentity(spec.coachId,spec.releaseId)
  return Boolean(identity&&spec.mode==='relax-preferences'&&spec.program==='anti-stress'&&spec.courseSessionId==='anti_stress_mini'&&entry?.kind==='note'&&Array.isArray(tags)&&
   ['native-practice','relax-preferences','anti_stress_mini','express-relax','held-'+identity.lessonId].every(tag=>tags.includes(tag))&&
   tags.filter(tag=>tag.startsWith('held-express_relax_')).length===1&&!tags.includes('anti_stress_mini_caesar')&&!tags.some(tag=>tag.startsWith('express_relax_')))
 }
 if(readExpressScenarioReleaseMarker(entry)===GUIDED_IMMERSION_RELEASE)return false
 const lesson=nativeMiniRelaxLesson(spec?.coachId)
 return Boolean(lesson&&spec.mode==='relax-preferences'&&spec.program==='anti-stress'&&spec.courseSessionId==='anti_stress_mini'&&
  entry?.kind==='note'&&Array.isArray(tags)&&['native-practice','relax-preferences','anti_stress_mini',lesson.id].every(tag=>tags.includes(tag))&&
  (spec.coachId==='caesar'?!tags.includes('express-relax'):tags.includes('express-relax')&&!tags.includes('anti_stress_mini_caesar'))&&
  !EXPRESS_RELAX_LESSONS.some(other=>other.id!==lesson.id&&tags.includes(other.id)))
}
export function readExpressRelaxCheckpoint(entry,spec){
 if(!sameLesson(entry,spec)||entry.locale!==spec.locale||!uuid.test(entry.id)||!Number.isSafeInteger(entry.revision)||entry.revision<1||
  entry.goalId!==null||entry.material!==undefined||typeof entry.text!=='string'||typeof entry.timezone!=='string'||typeof entry.localDay!=='string')return null
 const held=isAttunedRelaxRatingRelease(spec.releaseId)
 if(held?readExpressScenarioReleaseMarker(entry)!==spec.releaseId||spec.compactExpress!==true:!expressScenarioReleaseMatches(entry,spec))return null
 const storedReleaseId=readExpressScenarioReleaseMarker(entry)
 const identity=held&&!guided(spec)?attunedExpressProtocolIdentity(spec.coachId,spec.releaseId):currentNativeMiniProtocolFromNote(entry),current=spec.compactExpress===true
 if(current&&(identity?.version!==spec.version||identity?.lessonId!==spec.protocolSessionId||identity?.courseId!==spec.protocolCourseId))return null
 if(!current&&identity)return null
 let cursor,elapsed,entryMeta
 try{cursor=readExpressRelaxCursor(entry.tags);elapsed=readNativeElapsedTag(entry.tags,budgetFor(spec));entryMeta=readNativeEntryCheck(entry.text,entry.id,entry.locale)}catch{return null}
 if(!validEntryMeta(entryMeta.check,entry,spec,elapsed))return null
 if(current&&cursor!==null&&cursor!=='complete'&&!(held&&cursor==='start_permission')&&!(guided(spec)&&cursor==='practice_feedback')&&!spec.fields.some(field=>field.id===cursor))return null
 const rows=[],seen=new Set()
 for(const line of entryMeta.text.split('\n\n')){
  const matches=spec.fields.filter(field=>line.startsWith(field.label+': '))
  if(!matches.length)continue
  if(matches.length!==1)return null
  const field=matches[0],value=line.slice(field.label.length+2),skipped=value===(spec.locale==='ru'?'Пропущено':'Skipped')
  const row=nativeRehearsalReviewedRow(spec,{fieldId:field.id,label:field.label,status:skipped?'skipped':'candidate',value:skipped?'':value},{allowHistorical:true})
  if(!row||seen.has(field.id))return null
  rows.push(row);seen.add(field.id)
 }
 const scores=readRelaxTensionNote(entry),ratingTags=entry.tags.filter(tag=>tag.startsWith('coach-rating-'))
 if((entry.tags.includes('relax-tension-v1')&&!scores)||scores&&!validTensionTopic(scores.topic)||ratingTags.length>1)return null
 const coachRating=ratingTags.length===1?Number(ratingTags[0].slice('coach-rating-'.length)):null
 if(ratingTags.length&&!validCoachRating(coachRating))return null
 const tension={before:scores?.before??null,after:scores?.after??null},tensionTopic=scores?.topic??null
 try{
  const snapshot={id:entry.id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,coachId:spec.coachId,rows,
   ...(storedReleaseId?{releaseId:storedReleaseId}:{}),...(cursor!==null?{resumeCursor:cursor}:{}),...(scores?{tension,tensionTopic}:{}),...(coachRating!==null?{coachRating}:{}),...(entryMeta.check?{entryCheck:entryMeta.check}:{})}
  const canonical=timedDraft(snapshot,{timezone:entry.timezone,localDay:entry.localDay},elapsed,spec)
  const current=nativeMiniRelaxLesson(spec.coachId),previous=expressV3Lessons.find(lesson=>lesson.coachId===spec.coachId)
  const header=current?current.title[spec.locale]+' · '+spec.coachId:null,previousHeader=previous?.title[spec.locale]+' · '+spec.coachId
  const canonicalBody=readNativeEntryCheck(canonical.text,entry.id,entry.locale).text
  const compatible=header!==null&&spec.compactExpress!==true&&previous?.methodId===current.methodId&&canonicalBody.startsWith(header+'\n\n')&&entryMeta.text===previousHeader+canonicalBody.slice(header.length)
  const harryPreviousHeader=spec.coachId==='harry'?({ru:'Искусство беззаботности',en:'The Art of Carefreeness'}[spec.locale])+' · harry':null
  const harryCompatible=header!==null&&!held&&harryPreviousHeader&&canonicalBody.startsWith(header+'\n\n')&&entryMeta.text===harryPreviousHeader+canonicalBody.slice(header.length)
  if((canonical.text!==entry.text&&!compatible&&!harryCompatible)||JSON.stringify([...canonical.tags].sort())!==JSON.stringify([...entry.tags].sort()))return null
 }catch{return null}
 return {id:entry.id,revision:entry.revision,rows,tension,tensionTopic,coachRating,cursor,elapsed,timezone:entry.timezone,localDay:entry.localDay,...(entryMeta.check?{entryCheck:entryMeta.check}:{})}
}

// Exact owner/coach/course/template scope. Legacy unscoped notes cannot be
// safely assigned to a coach; keep them as history rather than rewriting them.
function sameGenericLesson(entry,spec){
 return genericNativeResumeSpec(spec)&&entry?.kind==='note'&&Array.isArray(entry.tags)&&entry.tags.includes('native-practice')&&entry.tags.includes('fictional')&&entry.tags.includes(spec.courseSessionId)&&readNativeGenericTags(entry.tags)?.coachId===spec.resumeCoachId
}
// Express Coaching shares the owner's attempt across personas. The stored
// author remains immutable; the selected performing coach is separate.
export const nativeSharedClarityRecovery=spec=>genericNativeResumeSpec(spec)&&spec.program==='clarity'&&['clarity_day_1','clarity_day_2','clarity_day_3'].includes(spec.courseSessionId)
const sharedEditionSupports=(spec,coachId)=>PUBLIC_COACH_PERSONA_IDS.includes(coachId)&&(spec.releaseId!==NATIVE_ATTUNED_CLARITY_EDITION||nativeAttunedClaritySupported(spec.program,spec.courseSessionId,coachId,spec.locale,spec.releaseId))
export function nativeSharedRecoverySpecs(spec){
 return nativeSharedClarityRecovery(spec)?PUBLIC_COACH_PERSONA_IDS.filter(id=>sharedEditionSupports(spec,id)).map(resumeCoachId=>({...spec,resumeCoachId})):[spec]
}
export function nativeRecoverySpec(recovery,spec){
 if(!nativeSharedClarityRecovery(spec)||!['resume','closed'].includes(recovery?.kind))return spec
 const stored=readNativeGenericTags(recovery.entry?.tags)
 if(!stored||recovery.originalCoachId!==undefined&&recovery.originalCoachId!==stored.coachId||!sharedEditionSupports(spec,stored.coachId)||!sharedEditionSupports(spec,spec.activeCoachId??spec.resumeCoachId))throw Error('NATIVE_ENTRY_CHECK_UNVERIFIED')
 return {...spec,resumeCoachId:stored.coachId,activeCoachId:spec.activeCoachId??spec.resumeCoachId}
}
function sameRecoveryLesson(entry,spec){
 if(!nativeSharedClarityRecovery(spec))return sameGenericLesson(entry,spec)
 return entry?.kind==='note'&&Array.isArray(entry.tags)&&['native-practice','fictional',spec.courseSessionId].every(tag=>entry.tags.includes(tag))&&
  entry.tags.some(tag=>typeof tag==='string'&&(tag.startsWith('native-coach-')||tag.startsWith('native-cursor-')))
}
export function readNativeGenericCheckpoint(entry,spec){
 if(!sameGenericLesson(entry,spec)||entry.locale!==spec.locale||!uuid.test(entry.id)||!Number.isSafeInteger(entry.revision)||entry.revision<1||entry.goalId!==null||entry.material!==undefined||typeof entry.text!=='string'||typeof entry.timezone!=='string'||typeof entry.localDay!=='string')return null
 const {cursor}=readNativeGenericTags(entry.tags)
 if(!validNativeCursor(spec,cursor))return null
 let elapsed,entryMeta
 try{elapsed=readNativeElapsedTag(entry.tags,budgetFor(spec));entryMeta=readNativeEntryCheck(entry.text,entry.id,entry.locale)}catch{return null}
 if(!validEntryMeta(entryMeta.check,entry,spec,elapsed))return null
 const rows=[],seen=new Set()
 for(const line of entryMeta.text.split('\n\n')){
  const matched=spec.fields.filter(field=>line.startsWith(field.label+' ['+field.id+']: '))
  if(!matched.length)continue
  if(matched.length!==1)return null
  const field=matched[0],value=line.slice((field.label+' ['+field.id+']: ').length),skipped=value===(spec.locale==='ru'?'Пропущено':'Skipped')
  const row=nativeRehearsalReviewedRow(spec,{fieldId:field.id,label:field.label,status:skipped?'skipped':'candidate',value:skipped?'':value})
  if(!row||seen.has(field.id))return null
  rows.push(row);seen.add(field.id)
 }
 try{
  const snapshot={id:entry.id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,resumeCoachId:spec.resumeCoachId,resumeCursor:cursor,rows,...(spec.releaseId?{releaseId:spec.releaseId}:{}),...(entryMeta.check?{entryCheck:entryMeta.check}:{})}
  const canonical=timedDraft(snapshot,{timezone:entry.timezone,localDay:entry.localDay},elapsed,spec)
  if(canonical.text!==entry.text||JSON.stringify([...canonical.tags].sort())!==JSON.stringify([...entry.tags].sort()))return null
 }catch{return null}
 return {id:entry.id,revision:entry.revision,rows,cursor,elapsed,timezone:entry.timezone,localDay:entry.localDay,tension:{before:null,after:null},tensionTopic:null,coachRating:null,...(entryMeta.check?{entryCheck:entryMeta.check}:{})}
}
export function nativeCheckpointClosed(entry,spec){
 if(spec.mode==='relax-preferences'){
  if(spec.compactExpress!==true)return expressRelaxNoteClosed(entry)
  const checkpoint=readExpressRelaxCheckpoint(entry,spec)
  if(checkpoint?.cursor!=='complete')return false
  if(isDeepRestSpec(spec)&&!deepRestCloseAllowed(spec,checkpoint,checkpoint.cursor))return false
  const rows=new Map(checkpoint.rows.map(row=>[row.fieldId,row]))
  if(guided(spec)){
   // Explicit opt-outs count only for optional answers. A skipped method,
   // consent, focus or farewell never proves that a practice was completed.
   // After an authenticated return directly into feedback there is no
   // live focus for another rating. Leave the unavailable score absent.
   const feedbackOnly=checkpoint.entryCheck?.action==='continue'&&checkpoint.entryCheck.previousCursor==='practice_feedback'
   return spec.fields.every(field=>rows.has(field.id)||feedbackOnly&&field.id==='post_rating'&&checkpoint.tension.after===null)&&
    ['method_resonance','practice_permission','practice_focus','finish'].every(id=>rows.get(id)?.status==='candidate')&&
    ['baseline_tension','post_rating'].every((id,i)=>
     (rows.get(id)?.status==='candidate')===validTensionRating(checkpoint.tension[i?'after':'before']))
  }
  const declined=id=>{const row=rows.get(id),field=spec.fields.find(field=>field.id===id);return Boolean(row&&field&&(row.status==='skipped'||row.value!==field.options[0].value))}
  // Refusals and an explicitly skipped anchor end this attempt. A cursor
  // alone cannot certify that the earlier answer fields reached storage.
  return declined('start_permission')||declined('practice_permission')||rows.get('neutral_anchor')?.status==='skipped'||nativeRequiredProtocolFields(spec).every(field=>rows.has(field.id))
 }
 const checkpoint=readNativeGenericCheckpoint(entry,spec)
 if(checkpoint?.cursor!=='complete')return false
 // Reaching the last question does not prove that its answers reached storage,
 // for any coach or program. Explicitly reviewed skips still count as covered.
 const saved=new Set(checkpoint.rows.map(row=>row.fieldId))
 return nativeRequiredProtocolFields(spec).every(field=>saved.has(field.id))
}
export const readNativeCheckpoint=(entry,spec)=>spec.mode==='relax-preferences'?readExpressRelaxCheckpoint(entry,spec):readNativeGenericCheckpoint(entry,spec)

function checkpointResumeCursor(spec,checkpoint,cursor){
 if(guided(spec))return cursor
 if(genericNativeResumeSpec(spec)&&!nativeSharedClarityRecovery(spec)&&cursor!=='intro'){
  const saved=new Set(checkpoint.rows.map(row=>row.fieldId))
  const missing=spec.fields.findIndex(field=>!saved.has(field.id))
  return missing<0?cursor:'f'+missing
 }
 if(spec.mode!=='relax-preferences'||spec.compactExpress!==true)return cursor
 const fields=nativeRequiredProtocolFields(spec),saved=new Set(checkpoint.rows.map(row=>row.fieldId))
 const missing=fields.find(field=>field.id!=='start_permission'&&!saved.has(field.id))
 if(!missing)return cursor
 // Fresh readiness is always asked by the existing resume gate. Its next
 // question must be a real required field from this exact executable edition.
 return missing.id
}
// Phase 0 keeps the exact stored cursor for CAS. The only new material
// available to capture is the list of unanswered, nonprivate closing steps.
// No prior consent, earlier focus, transcript, or numeric score is replayed.
function guidedResumePlan(checkpoint){
 const saved=new Set(checkpoint.rows.map(row=>row.fieldId))
 const questions=['change_observation','final_state','feedback']
 const closing=checkpoint.cursor==='practice_feedback'||checkpoint.cursor==='complete'||
  checkpoint.tension.after!==null||saved.has('post_rating')||saved.has('finish')||questions.some(id=>saved.has(id))
 if(!closing)return []
 const pending=questions.filter(id=>!saved.has(id))
 // A new connection has no verified measurement target. Never compare
 // a new rating against a potentially different pre-interruption focus.
 if(checkpoint.tension.after===null&&!saved.has('post_rating')&&!questions.some(id=>saved.has(id))&&!saved.has('finish'))pending.unshift('return')
 return [...pending,'finish']
}
export function nativeAttunedResume(recovery,spec){
 const checkpoint=guided(spec)&&recovery?.kind==='resume'&&readNativeCheckpoint(recovery.entry,spec)
 if(!checkpoint||!checkpoint.entryCheck||!['start_permission','practice_feedback','complete'].includes(checkpoint.cursor)||
    checkpoint.cursor!==recovery.cursor||checkpoint.elapsed===null||checkpoint.elapsed!==recovery.elapsed||
    recovery.scenarioReleaseId!==spec.releaseId||recovery.releaseId!==undefined&&recovery.releaseId!==spec.releaseId||
    recovery.remaining!==budgetFor(spec)-checkpoint.elapsed||recovery.remaining<=0||
    nativeCheckpointClosed(recovery.entry,spec))throw Error('NATIVE_ENTRY_CHECK_UNVERIFIED')
 return Object.freeze({sessionId:checkpoint.id,coachId:spec.coachId,locale:spec.locale,releaseId:spec.releaseId,
  revision:checkpoint.revision,cursor:checkpoint.cursor,closing:Object.freeze(guidedResumePlan(checkpoint))})
}
// Keep the persisted checkpoint/revision for CAS and Phase 0 provenance. This
// separate navigation target repairs unsaved earlier gaps without replaying
// old answers or granting readiness, practice consent or extra time.
export function nativeRecoveryCursor(recovery,spec){
 if(recovery?.kind!=='resume')return null
 const checkpoint=readNativeCheckpoint(recovery.entry,spec)
 if(!checkpoint||checkpoint.id!==recovery.entry.id||checkpoint.revision!==recovery.entry.revision||checkpoint.elapsed!==recovery.elapsed)throw Error('NATIVE_ENTRY_CHECK_UNVERIFIED')
 const cursor=checkpoint.cursor??(spec.mode==='relax-preferences'?expressRelaxLegacyCursor(spec,checkpoint.rows):null)
 if(cursor!==recovery.cursor)throw Error('NATIVE_ENTRY_CHECK_UNVERIFIED')
 return checkpointResumeCursor(spec,checkpoint,cursor)
}

// One owner, one admission or decision, two independent validators. Both
// readers scan the same newest-first journal pages through the same note.
// Consume each successful page once, never cache a write, error or later
// verification. No snapshot belongs on a run, token or recovery object.
export function createNativeEntryRead(fetcher,accountId,signal){
 const pages=new Map()
 let cachedChunks=0,reusable=true
 function check(path,body,method,scope){
  if(!accountId||scope?.accountId!==accountId||method!=='GET'||body!==undefined||
   !/^daybook-journal[?]limit=50(?:&before=[a-f0-9-]{36})?$/iu.test(path))throw Error('RELAX_RESUME_SCOPE')
  if(signal?.aborted||scope.signal?.aborted)throw Error('RELAX_RESUME_CANCELLED')
 }
 return {
  async checkpoint(path,body,method,scope){
   check(path,body,method,scope)
   const page=await fetcher(path,body,method,scope)
   check(path,body,method,scope)
   // History needs the original raw chunks, canonical stop markers and cursor
   // IDs only. Never retain the body of an unrelated diary note. If the cache
   // exceeds one full transcript or 128 pages, reread the entire history
   // independently rather than mixing cached and fresh pages.
   if(reusable&&Array.isArray(page?.entries)&&page.entries.length<=50){
    const entries=page.entries.map(entry=>{
     if(entry?.tags?.includes('native-draft-v1')){cachedChunks++;return entry}
     return {id:entry?.id,tags:entry?.tags?.includes('native-practice')?['native-practice']:[]}
    })
    if(cachedChunks>64||pages.size>=128){pages.clear();reusable=false}
    else pages.set(path,{entries,nextCursor:page.nextCursor})
   }
   return page
  },
  history(path,body,method,scope){
   check(path,body,method,scope)
   if(!pages.has(path))return fetcher(path,body,method,scope)
   const page=pages.get(path)
   pages.delete(path)
   return page
  }
 }
}

// Existing journal API is verified-owner scoped and returns newest-created first.
// Never select an older draft after a newer completed attempt; never silently
// start a duplicate if the read is incomplete or the owner changes.
// A coach can have the guided release without an older compact Express
// protocol. The generic Mini template is not a same-coach historical edition.
export function nativeLegacyExpressRecoverySpec(preferredSpec){
 if(preferredSpec?.compactExpress!==true||preferredSpec.protocolCourseId!=='express-relax')return null
 const identity=nativeMiniProtocolIdentity(preferredSpec.coachId)
 if(!identity)return null
 const candidate=nativeRehearsalProtocolSpec(preferredSpec.program,preferredSpec.courseSessionId,preferredSpec.locale,
  {relaxPreferences:true,personaId:preferredSpec.coachId,compactExpress:true})
 return candidate.compactExpress===true&&candidate.coachId===preferredSpec.coachId&&
  candidate.protocolCourseId===identity.courseId&&candidate.protocolSessionId===identity.lessonId&&
  candidate.version===identity.version&&candidate.releaseId===undefined?candidate:null
}

export async function findNativeSessionCheckpoint({accountId,spec,previousSpec=null,olderSpecs=[],fetcher,signal,includeClosed=false,timeoutMs,wait}){
 if(!accountId||!nativeContinuitySupported(spec)||typeof fetcher!=='function')throw Error('RELAX_RESUME_SCOPE')
 if(!Array.isArray(olderSpecs)||olderSpecs.length>4||olderSpecs.length&&spec.mode!=='relax-preferences')throw Error('RELAX_RESUME_SCOPE')
 const priorSpecs=[...(previousSpec?[previousSpec]:[]),...olderSpecs]
 // Legacy Mini and the guided course have different protocol versions.
 // Allow exactly the original unmarked identity for the same coach; never
 // retag it or lend its 180-second budget to the new session.
 const originalMini=p=>guided(spec)&&p.releaseId===undefined&&p.protocolCourseId==='anti-stress-mini'&&
  p.compactExpress===true&&p.version===nativeMiniProtocolIdentity(spec.coachId)?.version&&p.protocolSessionId===nativeMiniProtocolIdentity(spec.coachId)?.lessonId
 if(new Set(priorSpecs.map(p=>p?.releaseId)).size!==priorSpecs.length||priorSpecs.some(p=>!p||((spec.mode!=='relax-preferences'&&spec.releaseId!==NATIVE_ATTUNED_CLARITY_EDITION)||p.program!==spec.program||p.courseSessionId!==spec.courseSessionId||p.locale!==spec.locale||p.resumeCoachId!==spec.resumeCoachId||p.coachId!==spec.coachId||p.version!==spec.version&&!originalMini(p)||p.releaseId===spec.releaseId)))throw Error('RELAX_RESUME_SCOPE')
 let before=null
 const cursors=new Set()
 for(;;){
  if(signal?.aborted)throw Error('RELAX_RESUME_CANCELLED')
  const result=await readNativeDraftRequest(fetcher,'daybook-journal?limit=50'+(before?'&before='+encodeURIComponent(before):''),{accountId,signal,timeoutMs,wait})
  if(signal?.aborted)throw Error('RELAX_RESUME_CANCELLED')
  if(!Array.isArray(result?.entries)||result.entries.length>50||result.entries.some(row=>!row||!uuid.test(row.id))||!(result.nextCursor===null||typeof result.nextCursor==='string'))throw Error('RELAX_RESUME_READ')
  if(result.nextCursor!==null&&(!uuid.test(result.nextCursor)||result.entries.at(-1)?.id!==result.nextCursor||cursors.has(result.nextCursor)))throw Error('RELAX_RESUME_CURSOR')
  const entry=result.entries.find(row=>spec.mode==='relax-preferences'?sameLesson(row,spec)||
   guided(spec)&&priorSpecs.some(p=>!isAttunedRelaxRatingRelease(p.releaseId)&&sameLesson(row,p)):sameRecoveryLesson(row,spec))
  if(entry){
   let selected=spec.mode==='relax-preferences'?(priorSpecs.find(p=>p.releaseId===readExpressScenarioReleaseMarker(entry))??spec):(previousSpec&&nativeAttunedClarityNoteEdition(entry.tags)===null?previousSpec:spec)
   // An unsupported stored or selected coach is history, not a license to
   // reconstruct another persona's pinned edition. Never retag its note.
   if(nativeSharedClarityRecovery(selected)){
    const stored=readNativeGenericTags(entry.tags)
    if(stored&&(!sharedEditionSupports(selected,stored.coachId)||!sharedEditionSupports(selected,selected.activeCoachId??selected.resumeCoachId)))return {kind:'history'}
   }
   selected=nativeRecoverySpec({kind:'resume',entry},selected)
   if(selected.mode==='relax-preferences'&&entry.locale===selected.locale){
    const marker=readExpressScenarioReleaseMarker(entry)
    if(guided(selected)&&marker===undefined&&entry.tags.includes(selected.protocolSessionId)&&priorSpecs.some(p=>!isAttunedRelaxRatingRelease(p.releaseId))){
     selected=nativeRehearsalProtocolSpec(selected.program,selected.courseSessionId,selected.locale,{relaxPreferences:true,personaId:selected.coachId,compactExpress:true})
    }
    if(!guided(selected)&&selected.compactExpress&&selected.releaseId&&marker===undefined){
     // A pre-pin checkpoint is compatible history, not proof of an exact
     // authored release. Preserve its unmarked save scope on continuation.
     if(isDeepRestSpec(selected))selected=nativeRehearsalProtocolSpec(selected.program,selected.courseSessionId,selected.locale,{relaxPreferences:true,personaId:selected.coachId,compactExpress:true})
     else{selected={...selected};delete selected.releaseId}
    }
    if(guided(selected)?marker!==selected.releaseId:!expressScenarioReleaseMatches(entry,selected))return {kind:'version-unavailable'}
   }
   const completed=nativeCheckpointClosed(entry,selected)
   if(completed&&!includeClosed)return {kind:'new'}
   const checkpoint=readNativeCheckpoint(entry,selected)
   // Edited/historical or other-language entries are retained, not rewritten.
   if(!checkpoint){
    const identity=currentNativeMiniProtocolFromNote(entry)
    const sameEdition=selected.mode==='relax-preferences'?(selected.compactExpress?identity?.version===selected.version&&identity?.lessonId===selected.protocolSessionId:!identity):typeof entry.text==='string'&&entry.text.split('\n\n').includes(selected.courseSessionId+' · '+selected.version+(selected.releaseId?' · '+selected.releaseId:''))
    if(entry.locale===selected.locale&&(sameEdition||guided(selected)))throw Error('NATIVE_ENTRY_CHECK_UNVERIFIED')
    return {kind:'history'}
   }
   if(guided(selected)&&(!checkpoint.entryCheck||checkpoint.elapsed===null||!checkpoint.cursor))return {kind:'history'}
   const cursor=checkpoint.cursor??expressRelaxLegacyCursor(selected,checkpoint.rows)
   const coachHistory=nativeSharedClarityRecovery(selected)?{originalCoachId:selected.resumeCoachId,previousCoachId:checkpoint.entryCheck?.coachId??selected.resumeCoachId}:{}
   const edition={...(priorSpecs.length?{releaseId:selected.releaseId}:{}),...(selected.mode==='relax-preferences'&&selected.releaseId?{scenarioReleaseId:selected.releaseId}:{})}
   // Closed attempts may still have later raw corrections. Expose their exact
   // private identity for review without granting a continuation or more time.
   if(completed)return {kind:'closed',reviewOnly:true,entry,cursor,elapsed:checkpoint.elapsed,remaining:0,...coachHistory,...edition}
   const progress=nativeSharedClarityRecovery(selected)?nativeProgressSnapshot(selected,checkpoint.rows,cursor):null
   const continueAt=guided(selected)?guidedResumePlan(checkpoint)[0]??'current_state':progress&&cursor!=='intro'?(progress.pendingFieldId===null?'none':'f'+selected.fields.findIndex(field=>field.id===progress.pendingFieldId)):nativeContinueAt(selected,checkpointResumeCursor(selected,checkpoint,cursor))
   return {kind:'resume',entry,cursor,continueAt,elapsed:checkpoint.elapsed,remaining:checkpoint.elapsed===null?null:budgetFor(selected)-checkpoint.elapsed,...coachHistory,...edition}
  }
  if(result.nextCursor===null)return {kind:'new'}
  before=result.nextCursor;cursors.add(before)
 }
}

// Pure, private recheck of a closed attempt. A journal timestamp may advance
// after a technical cursor/time save, so it is never proof that a different
// raw answer was reviewed. Differences remain suggestions; no history enters
// voice and no reviewed value is changed before explicit confirmation.
export function nativeClosedDraftReview(recovery,spec,history){
 if(recovery?.kind!=='closed'||recovery.reviewOnly!==true||recovery.remaining!==0)throw Error('NATIVE_CLOSED_REVIEW_INVALID')
 spec=nativeRecoverySpec(recovery,spec)
 const checkpoint=readNativeCheckpoint(recovery.entry,spec)
 const cursor=checkpoint?.cursor??(checkpoint&&spec.mode==='relax-preferences'?expressRelaxLegacyCursor(spec,checkpoint.rows):null)
 if(!checkpoint||checkpoint.id!==recovery.entry.id||checkpoint.revision!==recovery.entry.revision||cursor!==recovery.cursor||checkpoint.elapsed!==recovery.elapsed||!nativeCheckpointClosed(recovery.entry,spec))throw Error('NATIVE_CLOSED_REVIEW_INVALID')
 const recheck=recheckNativeDraftHistory(checkpoint.id,spec,history)
 const clientEvents=history.flatMap(entry=>entry.nativeDraft.events).filter(event=>typeof event.client==='string').sort((a,b)=>a.sequence-b.sequence)
 const latestClient=clientEvents.at(-1)
 if(!latestClient)return null
 const saved=new Map(checkpoint.rows.map(row=>[row.fieldId,row]))
 const evidence=recheck.fieldEvidence??{}
 const changedRows=recheck.rows.filter(row=>!sameProtocolAnswer(saved.get(row.fieldId),row))
 const lastMapped=Math.max(0,...Object.values(evidence).map(item=>Number.isSafeInteger(item?.sequence)?item.sequence:0))
 const savedValues=new Set(checkpoint.rows.filter(row=>row.status==='candidate').map(row=>row.value))
 const unresolvedRaw=clientEvents.some(event=>event.sequence>lastMapped&&event.client.trim()&&!savedValues.has(event.client.trim()))
 if(!changedRows.length&&!unresolvedRaw)return null
 // Preserve the existing changed/saved row selection. Original attempts are
 // display-only evidence, including words with no verified field binding.
 const snapshot=nativeDraftPresentation(nativeReviewedPresentation({...nativeReviewCapture(checkpoint.id,spec).snapshot(),rows:changedRows},checkpoint.rows),{attempts:recheck.attempts})
 const ordered=[...history].sort((a,b)=>a.nativeDraft.chunkIndex-b.nativeDraft.chunkIndex)
 const key=JSON.stringify([checkpoint.id,checkpoint.revision,ordered.map(entry=>[entry.id,entry.revision])])
 return {kind:'review',reviewOnly:true,key,entry:recovery.entry,spec,snapshot,changedRows,recheck,unresolvedRaw,
  rawEntryIds:ordered.map(entry=>entry.id),remaining:0}
}


// Both previews are for the owner's History tab only. Keep the closed path
// separate so a finished protocol can never authorize a resume event.
export function nativeClosedProtocolPreview(recovery,spec){
 if(recovery?.kind!=='closed'||recovery.reviewOnly!==true||recovery.remaining!==0)return null
 return checkpointPreview(recovery,spec)
}
export function nativeRecoveryProtocolPreview(recovery,spec){
 return recovery?.kind==='resume'?checkpointPreview(recovery,spec):null
}
function checkpointPreview(recovery,spec){
 if(!spec||!nativeContinuitySupported(spec))return null
 spec=nativeRecoverySpec(recovery,spec)
 const checkpoint=readNativeCheckpoint(recovery.entry,spec)
 if(!checkpoint||checkpoint.id!==recovery.entry.id||checkpoint.revision!==recovery.entry.revision)return null
 const cursor=checkpoint.cursor??(spec.mode==='relax-preferences'?expressRelaxLegacyCursor(spec,checkpoint.rows):null)
 if(cursor!==recovery.cursor||checkpoint.elapsed!==recovery.elapsed)return null
 if(recovery.kind==='closed'&&!nativeCheckpointClosed(recovery.entry,spec))return null
 return {id:checkpoint.id,revision:checkpoint.revision,rows:checkpoint.rows,fields:nativeVisibleProtocolFields(spec,checkpoint.rows).map(({id,label})=>({id,label})),elapsed:checkpoint.elapsed}
}

export const findExpressRelaxCheckpoint=findNativeSessionCheckpoint

// First-party display only. Do not use this projection as provider input.
// A new capture never replaces the cumulative reviewed journal with an empty list.
export function nativeReviewedPresentation(snapshot,saved=[]){
 if(!saved.length)return snapshot
 const rows=new Map(saved.map(row=>[row.fieldId,row]))
 for(const row of snapshot.rows)rows.set(row.fieldId,row)
 return {...snapshot,rows:[...rows.values()]}
}


// A caption/candidate is not reviewed or saved merely because the dialogue advanced.
// These counts are first-party UI state only: no private or unreviewed text is written.
const sameProtocolAnswer=(a,b)=>a?.fieldId===b?.fieldId&&a?.status===b?.status&&a?.value===b?.value
export function nativeProtocolReviewState(snapshot,status,excluded=status?.excluded??[]){
 if(status?.deleted===true)return {sessionId:snapshot?.id??null,pending:0,unresolved:0,unsaved:0,writePending:false}
 const rows=Array.isArray(snapshot?.rows)?snapshot.rows:[]
 const reviewed=Array.isArray(status?.reviewed)?status.reviewed:[]
 const saved=Array.isArray(status?.saved)?status.saved:[]
 const invalidated=new Set((snapshot?.invalidatedFieldIds||[]).filter(fieldId=>typeof fieldId==='string'))
 const same=(a,b)=>a?.fieldId===b?.fieldId&&a?.status===b?.status&&a?.value===b?.value&&a?.label===b?.label
 // Unresolved words stay in the draft. Only a displayed candidate can be
 // confirmed or skipped; a missing answer must never trap exit/navigation.
 const pending=rows.filter(row=>!invalidated.has(row.fieldId)&&!excluded.some(x=>sameProtocolAnswer(x,row))&&!reviewed.some(value=>same(row,value))).length
 const unsaved=reviewed.filter(row=>!saved.some(value=>same(row,value))).length
 return {sessionId:snapshot?.id??null,pending,unresolved:invalidated.size,unsaved,writePending:status?.state==='saving'||status?.state==='error'||status?.pendingOperations>0}
}
// A separate, explicit, per-attempt UI opt-in can authorize automatic storage
// of canonical neutral Mini choices only. This does not authorize raw captions,
// other protocols, a previous attempt, an inferred answer or practice consent.
// The existing controller remains the scope, validation and durable-write gate.
export function nativeAutoSaveNeutralProtocol(spec,snapshot,controller,enabled){
 if(enabled!==true||spec?.mode!=='relax-preferences'||spec.compactExpress!==true||!spec.coachId||!controller||!Array.isArray(snapshot?.rows))return false
 const {reviewed,excluded=[],deleted=false,reviewOnly=false}=controller.status()
 if(deleted||reviewOnly)return false
 const selection=snapshot.rows.filter(row=>!excluded.some(old=>sameProtocolAnswer(old,row))&&!reviewed.some(old=>sameProtocolAnswer(old,row)))
 if(!selection.length)return true
 if(selection.some(row=>!nativeRehearsalReviewedRow(spec,row)))return false
 return controller.approveMany(snapshot,selection.map(({fieldId,status,value})=>({fieldId,status,value})))
}

// The legacy opt-in helper remains for earlier callers; this live path
// uses durable raw evidence and never automatically approves permission.
export function nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,enabled,raw,applied){
 if(enabled!==true||!controller)return true
 if(!nativeVerifiedRawReady(controller.status(),raw))return true
 if(!controller.matchesScope?.(spec)||!controller.reconcileVerified?.(snapshot,raw))return false
 // Compatibility cache only. Authority stays inside the original controller;
 // an old or forged external map can never overwrite a manual decision.
 if(applied instanceof Map){
  applied.clear()
  for(const item of controller.status().automatic)if(!item.revoked)applied.set(item.row.fieldId,item)
 }
 return true
}

export function nativeProtocolNavigationBlock(snapshot,accountId,review,{requireSaved=false}={}){
 if(!snapshot?.id||!Array.isArray(snapshot.rows))return null
 const invalidated=new Set(snapshot.invalidatedFieldIds||[])
 const hasRows=snapshot.rows.some(row=>!invalidated.has(row.fieldId))
 const scoped=review?.sessionId===snapshot.id&&review?.accountId===accountId
 if(hasRows&&(!scoped||review.pending>0))return 'review'
 if(requireSaved&&scoped&&(review.unsaved>0||review.writePending))return 'save'
 return null
}

const nativeSaveRetryDelays=[1000,3000,10000]
function retryableNativeSave(error){
 if(['ACCOUNT_CHANGED','UNAUTHORIZED','FORBIDDEN','CONSENT_REQUIRED','NATIVE_OUTBOX_CANCELLED','JOURNAL_ENTRY_DELETED'].includes(error?.code))return false
 const status=error?.status
 if(status>=400&&status<500&&![408,425,429].includes(status))return false
 return [408,425,429].includes(status)||status>=500&&status<600||
  ['NATIVE_JOURNAL_TIMEOUT','NATIVE_OUTBOX_STORAGE','NETWORK_ERROR','SERVICE_UNAVAILABLE'].includes(error?.code)||
  ['TypeError','AbortError','NetworkError'].includes(error?.name)
}

export function createNativeReviewedAutosave({sessionId,accountId,spec,save,stage,timezone,localDay,restored=null,reviewOnly=false,schedule=setTimeout,cancel=clearTimeout}){
 if(!sessionId||!accountId||!spec?.fields?.length||typeof save!=='function')throw Error('NATIVE_REVIEW_SAVE_INVALID')
 let revision=0,desired=new Map(),saved=new Map(),excluded=[],pending=null,inFlight=null,state='idle',closed=false,deleted=false,deletedStaging=null
 let tension={before:null,after:null},savedTension={before:null,after:null},tensionTopic=null,savedTopic=null,coachRating=null,savedCoachRating=null,cursor=genericNativeResumeSpec(spec)?nativeInitialCursor(spec):null,savedCursor=cursor
 let elapsed=null,savedElapsed=null,entryCheck=null,savedEntryCheck=null,currentBaseline=false
 const automatic=new Map(),manualFields=new Set()
 let automaticGeneration=0,automaticRawEventCount=0
 const durable=typeof stage==='function',queued=[],MAX_QUEUED=64
 let retryTimer=null,retryAttempt=0,rateLimited=false,saveAbort=null
 if(reviewOnly===true&&(!restored||!nativeCheckpointClosed(restored,spec)))throw Error('NATIVE_REVIEW_RESTORE_INVALID')
 if(restored){
  const checkpoint=readNativeCheckpoint(restored,spec)
  if(!checkpoint||checkpoint.id!==sessionId||reviewOnly!==true&&nativeCheckpointClosed(restored,spec))throw Error('NATIVE_REVIEW_RESTORE_INVALID')
  revision=checkpoint.revision;timezone=checkpoint.timezone;localDay=checkpoint.localDay
  desired=new Map(checkpoint.rows.map(row=>[row.fieldId,row]));saved=new Map(desired)
  for(const row of checkpoint.rows)manualFields.add(row.fieldId)
  tension={...checkpoint.tension};savedTension={...tension};tensionTopic=checkpoint.tensionTopic;savedTopic=tensionTopic
  coachRating=checkpoint.coachRating;savedCoachRating=coachRating;cursor=checkpoint.cursor;savedCursor=cursor;elapsed=checkpoint.elapsed;savedElapsed=elapsed;entryCheck=checkpoint.entryCheck??null;savedEntryCheck=entryCheck;state='saved'
 }
 const listeners=new Set()
 const same=(a,b)=>a.size===b.size&&[...a].every(([key,value])=>b.get(key)?.value===value.value&&b.get(key)?.status===value.status)
 const unchanged=()=>same(desired,saved)&&tension.before===savedTension.before&&tension.after===savedTension.after&&tensionTopic===savedTopic&&coachRating===savedCoachRating&&cursor===savedCursor&&elapsed===savedElapsed&&entryCheck===savedEntryCheck
 const status=()=>({state,revision,closed,deleted,reviewOnly:reviewOnly===true,reviewed:[...desired.values()],saved:[...saved.values()],excluded:excluded.map(row=>({...row})),
  automatic:[...automatic.values()].map(item=>({...item,row:{...item.row}})),manualFields:[...manualFields],automaticRawEventCount,
  tension:{...tension},savedTension:{...savedTension},tensionTopic,savedTopic,coachRating,savedCoachRating,cursor,savedCursor,elapsed,savedElapsed,entryCheck,savedEntryCheck,pendingOperations:queued.length,locallyStaged:queued.filter(item=>item.operation).length})
 const publish=()=>{for(const listener of listeners)listener(status())}
 const clearRetry=()=>{if(retryTimer!==null){cancel(retryTimer);retryTimer=null}rateLimited=false}
 function retryLater(error){
  if(closed||deleted||retryTimer!==null||!retryableNativeSave(error))return
  // Daybook writes share a 60-second account/method allowance. Short network
  // retries can all expire inside that window and strand an acknowledged raw
  // answer before the reviewed copy is saved. Keep the immutable queue staged
  // while waiting; new answers/cursor updates must not cancel this cooldown.
  rateLimited=error?.status===429
  const automatic=retryAttempt<nativeSaveRetryDelays.length
  if(!automatic&&!rateLimited)return
  const delay=rateLimited?60000:nativeSaveRetryDelays[retryAttempt]
  if(automatic)retryAttempt++
  // After the bounded retry budget, release only the cooldown. A later
  // explicit flush may retry; this timer cannot create an endless request loop.
  retryTimer=schedule(()=>{
   retryTimer=null;rateLimited=false
   if(closed||deleted)return
   if(automatic)void flush()
   // New progress may have set "saving" while HTTP was deferred. Report
   // outstanding work so a manual retry or an online event can resume it.
   else if(queued.length||pending||!unchanged()){state='error';publish()}
  },delay)
  retryTimer?.unref?.()
 }
 async function persist(item){
  const abort=new AbortController();saveAbort=abort
  try{return await save(item.draft,item.operation,{signal:abort.signal})}
  finally{if(saveAbort===abort)saveAbort=null}
 }
 const valid=snapshot=>snapshot?.id===sessionId&&snapshot.program===spec.program&&snapshot.courseSessionId===spec.courseSessionId&&snapshot.locale===spec.locale&&snapshot.version===spec.version&&snapshot.mode===spec.mode&&snapshot.releaseId===spec.releaseId&&snapshot.coachId===spec.coachId&&snapshot.resumeCoachId===spec.resumeCoachId&&(!spec.compactExpress||(snapshot.protocolCourseId===undefined||snapshot.protocolCourseId===spec.protocolCourseId)&&(snapshot.protocolSessionId===undefined||snapshot.protocolSessionId===spec.protocolSessionId))
 // One explicit first-party review action can approve several displayed rows.
 // Validate the entire selection before mutating the cumulative journal.
 function approveMany(snapshot,selection){
  if(closed||deleted||!valid(snapshot)||!Array.isArray(snapshot.rows)||!Array.isArray(selection)||!selection.length||selection.length>spec.fields.length)return false
  const approved=new Map()
  for(const item of selection){
   if(!item||approved.has(item.fieldId)||!['candidate','skipped'].includes(item.status))return false
   const matches=snapshot.rows.filter(x=>x.fieldId===item.fieldId)
   if(matches.length!==1||matches[0].value!==item.value||matches[0].status!==item.status)return false
   const verified=nativeRehearsalReviewedRow(spec,matches[0])
   if(!verified)return false
   approved.set(item.fieldId,verified)
  }
  const nextDesired=new Map(desired)
  for(const [fieldId,row] of approved)nextDesired.set(fieldId,row)
  if(reviewOnly){
   // Correcting a saved refusal must never silently turn a terminated attempt
   // into fresh practice permission. Keep its closure unless another reviewed
   // closure condition still holds; the raw correction remains available.
   const draft=makePending(revision,nextDesired).draft
   if(!nativeCheckpointClosed({...draft,revision:revision+1},spec))return false
  }
  // A deliberate review of a new skipped baseline supersedes an old
  // number, even when the second measurement was skipped as well.
  if(!reviewOnly&&guided(spec)&&entryCheck?.action==='continue'&&entryCheck.previousCursor==='start_permission'&&
   !currentBaseline&&approved.get('baseline_tension')?.status==='skipped'&&tension.before!==null){
   tension={...tension,before:null}
   if(tension.after===null)tensionTopic=null
  }
  desired=nextDesired
  for(const fieldId of approved.keys()){manualFields.add(fieldId);automatic.delete(fieldId)}
  // A later deliberate confirmation can override an earlier exclusion.
  excluded=excluded.filter(row=>![...approved.values()].some(value=>sameProtocolAnswer(row,value)))
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 function approve(snapshot,fieldId,value,status){
  return approveMany(snapshot,[{fieldId,value,status}])
 }
 // Reconcile one fresh acknowledged raw snapshot atomically. Revocation is
 // limited to this controller's exact automatic value and never fabricates
 // an explicit user exclusion. The ordinary durable CAS queue writes changes.
 function reconcileVerified(snapshot,raw){
  if(closed||deleted||reviewOnly||!valid(snapshot)||!Array.isArray(snapshot.rows))return false
  const current=status()
  if(!nativeVerifiedRawReady(current,raw))return true
  if(!nativeDraftRecheckMatches(raw.recheck.scope,sessionId,spec))return false
  if(new Set(raw.recheck.rows.map(row=>row?.fieldId)).size!==raw.recheck.rows.length)return false
  const selection=selectNativeVerifiedPromotion(spec,snapshot,current,raw,nativeRehearsalReviewedRow)
  const nextDesired=new Map(desired),nextAutomatic=new Map(automatic)
  const exact=(a,b)=>Boolean(a&&b&&sameProtocolAnswer(a,b)&&a.label===b.label)
  let generation=automaticGeneration
  for(const [fieldId,owned] of automatic){
   if(owned.revoked||manualFields.has(fieldId)||!exact(desired.get(fieldId),owned.row))continue
   const row=raw.recheck.rows.find(item=>item.fieldId===fieldId)
   const sequence=row?nativeVerifiedEvidence(spec,row,raw,nativeRehearsalReviewedRow):null
   if(!exact(row,owned.row)||sequence===null||sequence<owned.sequence){
    nextDesired.delete(fieldId)
    // Retain the prior source boundary so a disputed correction cannot be
    // accepted as a brand-new field by the following acknowledgement.
    nextAutomatic.set(fieldId,{...owned,revoked:true,generation:++generation})
   }else if(sequence>owned.sequence)nextAutomatic.set(fieldId,{...owned,sequence,generation:++generation})
  }
  for(const item of selection){
   const row=nativeRehearsalReviewedRow(spec,item.row)
   nextDesired.set(row.fieldId,row)
   nextAutomatic.set(row.fieldId,{row:{...row},sequence:item.sequence,generation:++generation,revoked:false})
  }
  desired=nextDesired;automatic.clear()
  for(const [fieldId,item] of nextAutomatic)automatic.set(fieldId,item)
  automaticGeneration=generation;automaticRawEventCount=raw.eventCount
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 // An explicit UI rejection belongs to this account/attempt, not a panel mount.
 // Keep it outside the journal: rejecting an unreviewed candidate is not a
 // new answer or permission to erase a previously saved value.
 function exclude(snapshot,fieldId,value,status){
  if(closed||deleted||!valid(snapshot)||!Array.isArray(snapshot.rows))return false
  const matches=snapshot.rows.filter(row=>row.fieldId===fieldId)
  if(matches.length!==1||matches[0].value!==value||matches[0].status!==status||!nativeRehearsalReviewedRow(spec,matches[0])||sameProtocolAnswer(desired.get(fieldId),matches[0]))return false
  const row={fieldId,value,status}
  if(!excluded.some(old=>sameProtocolAnswer(old,row)))excluded.push(row)
  manualFields.add(fieldId);automatic.delete(fieldId)
  publish();return true
 }
 // Explicit first-party UI action only; ratings are never sent to Gemini Free.
 function setTension(snapshot,when,value,topic=null){
  if(closed||deleted||reviewOnly||!spec.coachId||spec.mode!=='relax-preferences'||!valid(snapshot)||!['before','after'].includes(when)||!validTensionRating(value))return false
  if(!validTensionTopic(topic)||tensionTopic!==null&&topic!==tensionTopic||when==='before'&&tension.after!==null)return false
  if((tension.before!==null||tension.after!==null)&&tensionTopic===null&&topic!==null)return false
  // The prior note is preserved on Continue. Only an explicit replacement
  // may write a new measurement. A newly skipped baseline must never be
  // paired with the old visit's score when the person enters an after value.
  if(guided(spec)&&entryCheck?.action==='continue'&&when==='after'&&tension.before!==null){
   const baseline=snapshot.rows?.find(row=>row.fieldId==='baseline_tension')
   if(baseline?.status==='skipped')tension={...tension,before:null}
   else if(!currentBaseline)return false
  }
  if(when==='before')currentBaseline=true
  tensionTopic=topic
  tension={...tension,[when]:value}
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 // Commit Phase 0 with the initial or verified restored cursor, before scenario audio.
 function setEntryCheck(snapshot,{action,source,checkpoint=null}){
  if(closed||deleted||reviewOnly||!valid(snapshot)||!nativeContinuitySupported(spec))return false
  const currentCursor=cursor??(spec.mode==='relax-preferences'?expressRelaxLegacyCursor(spec,[...desired.values()]):null)
  if(action==='continue'&&(checkpoint?.entry?.id!==sessionId||checkpoint.entry.revision!==revision||checkpoint.cursor!==currentCursor||checkpoint.elapsed!==elapsed))return false
  if(action==='continue'&&guided(spec)){
   try{nativeAttunedResume(checkpoint,spec)}catch{return false}
  }
  if(action!=='continue'&&(revision!==0||entryCheck!==null))return false
  let value
  try{value=createNativeEntryCheck({sessionId,action,source,checkpoint,previous:action==='continue'?entryCheck:null,...(nativeSharedClarityRecovery(spec)?{coachId:spec.activeCoachId??spec.resumeCoachId}:{})})}catch{return false}
  const next=action==='continue'?checkpoint.cursor:nativeInitialCursor(spec)
  if(!validNativeCursor(spec,next)||checkpoint?.elapsed!==undefined&&checkpoint.elapsed!==null&&!validNativeElapsed(checkpoint.elapsed,budgetFor(spec)))return false
  currentBaseline=false
  entryCheck=value;cursor=next;elapsed=action==='continue'?checkpoint.elapsed:0;state='saving'
  publish();void flush();return true
 }
 // Persist a technical checkpoint after a recognized real dialogue turn.
 // No raw speech, candidate answers, personal rating or inferred consent is added.
 function setCursor(snapshot,next,used){
  if(closed||deleted||reviewOnly||!valid(snapshot)||!validNativeCursor(spec,next))return false
  if(guided(spec)){
   const visit=entryCheck?.action==='continue'?entryCheck.previousRevision+1:1
   if(!entryCheck||snapshot.incompletePractice||attunedSnapshotCursor(snapshot,visit,entryCheck.previousCursor)!==next)return false
  }else if(spec.compactExpress===true&&next!=='complete'&&!spec.fields.some(field=>field.id===next))return false
  if(used!==undefined&&(!validNativeElapsed(used,budgetFor(spec))||elapsed!==null&&used<elapsed))return false
  const changedTime=used!==undefined&&used!==elapsed
  if(changedTime)elapsed=used
  if(!changedTime&&cursor===next&&(revision>0||pending||inFlight))return true
  if(revision===0&&cursor===next&&savedCursor===next)savedCursor=null
  cursor=next
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 function setElapsed(snapshot,used){
  if(closed||deleted||reviewOnly||!valid(snapshot)||!validNativeCursor(spec,cursor)||!validNativeElapsed(used,budgetFor(spec))||elapsed!==null&&used<elapsed)return false
  if(used===elapsed)return true
  elapsed=used
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 function setCoachRating(snapshot,value){
  if(closed||deleted||reviewOnly||!spec.coachId||spec.mode!=='relax-preferences'||!valid(snapshot)||!validCoachRating(value))return false
  coachRating=value
  if(!unchanged())state='saving'
  publish();void flush();return true
 }
 function makePending(baseRevision,selected=desired){
  const rows=new Map(selected),ratings={...tension},ratingTopic=tensionTopic,stars=coachRating,checkpoint=cursor,used=elapsed,entry=entryCheck
  const snapshot={id:sessionId,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,...(spec.mode?{mode:spec.mode}:{}),...(spec.coachId?{coachId:spec.coachId}:{}),...(spec.resumeCoachId?{resumeCoachId:spec.resumeCoachId}:{}),...(spec.releaseId?{releaseId:spec.releaseId}:{}),rows:[...rows.values()],...(entry?{entryCheck:entry}:{}),...(checkpoint!==null?{resumeCursor:checkpoint}:{}),...(validCoachRating(stars)?{coachRating:stars}:{}),...(spec.coachId&&(ratings.before!==null||ratings.after!==null)?{tension:ratings,...(ratingTopic!==null?{tensionTopic:ratingTopic}:{})}:{})}
  return {rows,ratings,ratingTopic,stars,checkpoint,used,entry,draft:{...timedDraft(snapshot,{timezone,localDay},used,spec),revision:baseRevision}}
 }
 function acceptAck(item,ack){
  if(ack?.id!==sessionId||ack.revision!==revision+1||item.draft.revision!==revision)throw Error('NATIVE_REVIEW_SAVE_UNCONFIRMED')
  clearRetry();retryAttempt=0
  revision=ack.revision;saved=item.rows;savedTension=item.ratings;savedTopic=item.ratingTopic;savedCoachRating=item.stars;savedCursor=item.checkpoint;savedElapsed=item.used;savedEntryCheck=item.entry
 }
 function matchesDesired(item){
  return same(desired,item.rows)&&tension.before===item.ratings.before&&tension.after===item.ratings.after&&tensionTopic===item.ratingTopic&&coachRating===item.stars&&cursor===item.checkpoint&&elapsed===item.used&&entryCheck===item.entry
 }
 // Local staging runs independently of network ACKs; every queued cumulative
 // draft is immutable, revision-ordered and encrypted before transmission.
 function stageOne(item){
  if(item.operation)return Promise.resolve(true)
  if(item.localPromise)return item.localPromise
  const index=queued.indexOf(item),prior=index>0?queued[index-1]:null
  item.localPromise=(prior?stageOne(prior):Promise.resolve(true)).then(async ok=>{
   if(!ok||closed||deleted)return false
   const operation=await stage(item.draft)
   if(!operation)throw Error('NATIVE_REVIEW_STAGE_UNCONFIRMED')
   item.operation=operation;item.stageError=null;publish();return true
  }).catch(error=>{item.stageError=error;return false}).finally(()=>{item.localPromise=null})
  return item.localPromise
 }
 function enqueue(){
  const last=queued.at(-1)
  if(last?matchesDesired(last):unchanged())return true
  if(queued.length>=MAX_QUEUED)return false
  const item=makePending(revision+queued.length)
  queued.push(item);void stageOne(item);return true
 }
 // A verified server tombstone ends this writer. Keep flush() false so a
 // cancelled operation is never reported as a saved answer; scope recovery may
 // proceed only after already-started local staging has settled.
 function markDeleted(error){
  if(error?.code!=='JOURNAL_ENTRY_DELETED'||error?.status!==410)return false
  clearRetry()
  deleted=true;state='deleted'
  deletedStaging=Promise.allSettled(queued.map(item=>item.localPromise).filter(Boolean))
  saved.clear();savedTension={before:null,after:null};savedTopic=null;savedCoachRating=null;savedCursor=null;savedElapsed=null;savedEntryCheck=null
  publish();return true
 }
 async function drainDurable(){
  while(!closed){
   try{
    const admitted=enqueue()
    if(!queued.length){state=admitted?(revision?'saved':'idle'):'error';publish();return admitted}
    const item=queued[0]
    state='saving';publish()
    if(!await stageOne(item))throw item.stageError??Error('NATIVE_REVIEW_STAGE_UNCONFIRMED')
    if(closed)return false
    const ack=await persist(item)
    if(closed)return false
    acceptAck(item,ack);queued.shift()
   }catch(error){if(!closed&&!markDeleted(error)){state='error';publish();retryLater(error)}return false}
  }
  return false
 }
 async function drainLegacy(){
  while(!closed){
   if(!pending){
    if(unchanged()){state=revision?'saved':'idle';publish();return true}
    pending=makePending(revision)
   }
   state='saving';publish()
   try{
    const ack=await persist(pending)
    if(closed)return false
    acceptAck(pending,ack);pending=null
   }catch(error){if(!closed&&!markDeleted(error)){state='error';publish();retryLater(error)}return false}
  }
  return false
 }
 function flush(){
  if(closed||deleted)return Promise.resolve(false)
  if(durable){try{if(!enqueue()){state='error';publish()}}catch{state='error';publish();return Promise.resolve(false)}}
  // The first failed HTTP request can finish before the last revision
  // reaches IndexedDB. A caller awaiting flush before leaving must also
  // wait for local staging of the revision it offered, even on failure.
  const local=queued.at(-1)?.localPromise
  const settled=result=>local?result.then(async ack=>{
   // Deletion has its own staging barrier in settleDeleted().
   if(!ack&&!closed&&!deleted)await local
   return ack
  }):result
  if(rateLimited&&retryTimer!==null)return settled(inFlight??Promise.resolve(false))
  clearRetry()
  if(!inFlight)inFlight=Promise.resolve().then(durable?drainDurable:drainLegacy).finally(()=>{inFlight=null;if(!closed&&(state==='saved'||state==='saving')&&(!unchanged()||queued.length))void flush()})
  return settled(inFlight)
 }
 return {approve,approveMany,reconcileVerified,exclude,setTension,setCoachRating,setEntryCheck,setCursor,setElapsed,flush,status,async settleDeleted(){if(!deleted)return false;await deletedStaging;return true},matchesScope:(other,{ignorePerformer=false}={})=>other?.program===spec.program&&other?.courseSessionId===spec.courseSessionId&&other?.coachId===spec.coachId&&other?.resumeCoachId===spec.resumeCoachId&&other?.locale===spec.locale&&other?.version===spec.version&&other?.releaseId===spec.releaseId&&(ignorePerformer||(other?.activeCoachId??other?.resumeCoachId)===(spec.activeCoachId??spec.resumeCoachId)),subscribe(listener){listeners.add(listener);listener(status());return ()=>listeners.delete(listener)},close(){closed=true;clearRetry();saveAbort?.abort();desired.clear();saved.clear();excluded=[];automatic.clear();manualFields.clear();automaticRawEventCount=0;tension={before:null,after:null};savedTension={before:null,after:null};tensionTopic=null;savedTopic=null;coachRating=null;savedCoachRating=null;cursor=null;savedCursor=null;elapsed=null;savedElapsed=null;entryCheck=null;savedEntryCheck=null;pending=null;queued.length=0;listeners.clear()}}
}

// Session-local cache survives an in-document call view remount. No storage of
// raw voice or unreviewed captions. Account switch discards the previous scope.
let scopeAccount=null
const sessions=new Map()
export function nativeReviewedSaveSession({accountId,sessionId,create,minimumRevision,spec,reviewOnly,now=Date.now()}){
 if(!accountId||!sessionId||typeof create!=='function')return null
 if(scopeAccount!==accountId){for(const item of sessions.values())item.controller.close();sessions.clear();scopeAccount=accountId}
 for(const [id,item] of sessions)if(item.expires<=now){item.controller.close();sessions.delete(id)}
 let item=sessions.get(sessionId)
 if(item&&(spec&&!item.controller.matchesScope?.(spec)||typeof reviewOnly==='boolean'&&item.controller.status().reviewOnly!==reviewOnly)){
  const state=item.controller.status()
  if(state.pendingOperations>0||state.state==='saving'||state.state==='error')throw Error('NATIVE_REVIEWED_SCOPE_PENDING')
  item.controller.close();sessions.delete(sessionId);item=null
 }
 if(item&&minimumRevision!==undefined&&item.controller.status().revision!==minimumRevision){
  item.controller.close();sessions.delete(sessionId);item=null
 }
 if(!item){
  // Keep the most recent bounded set of reviewed example sessions.
  if(sessions.size>=8){const [id,old]=sessions.entries().next().value;old.controller.close();sessions.delete(id)}
  item={controller:create(),expires:now+3600000};sessions.set(sessionId,item)
 }
 item.expires=now+3600000
 return item.controller
}
// Wait for a preceding same-lesson in-document write before querying the
// durable latest attempt. No extra writes when the queue is already saved.
export async function flushNativeReviewedScope(accountId,spec){
 if(scopeAccount!==accountId)return true
 const matching=[...sessions.values()].filter(item=>item.controller.matchesScope?.(spec,{ignorePerformer:true}))
 const results=await Promise.all(matching.map(async item=>await item.controller.flush()||await item.controller.settleDeleted?.()===true))
 return scopeAccount===accountId&&results.every(Boolean)
}
export function clearNativeReviewedSaveSessions(accountId){
 if(accountId!==scopeAccount)return
 for(const item of sessions.values())item.controller.close()
 sessions.clear();scopeAccount=null
}
