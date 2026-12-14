// Private, read-only pre-session review. The projection is for first-party UI,
// never provider prompt/evidence, a clinical inference, or course credit.
import {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress,expressRelaxNoteClosed} from '../coaching/express-relax.mjs'
import {relaxChatPreferenceSpec} from '../coaching/relax-chat-preferences.mjs'
import {readExpressRelaxCheckpoint} from '../coaching/native-rehearsal-reviewed-save.mjs'
import {clarityResumeRunId,validClarityRunSummary} from '../coaching/clarity-resume-scope.mjs'
import {clarityRunNotes} from '../coaching/clarity-course-runs.mjs'
import {clarityResultProjection} from '../coaching/clarity-course-results.mjs'
import {gameNotes,decodeSavedGame} from './daybook-games.mjs'
import {collectJournalExport} from './daybook-journal-export.mjs'
import {currentExpressProtocolFromNote} from '../coaching/express-relax-protocol-identity.mjs'
import {EXPRESS_INDEPENDENT_EDITION} from '../coaching/express-relax-independent-practices.mjs'
import {readProgressEvent} from './personal-progress-events.mjs'
import {readProtocolCorrectionForReview} from './protocol-correction-link.mjs'

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const rating=v=>v===null||Number.isInteger(v)&&v>=0&&v<=10
const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))
const validId=v=>typeof v==='string'&&UUID.test(v)
const validRevision=v=>Number.isSafeInteger(v)&&v>0
const exactTags=(value,expected)=>Array.isArray(value)&&value.length===expected.length&&new Set(value).size===value.length&&expected.every(tag=>value.includes(tag))

export function coachPracticeReviewScope({expressCoachId,courseRunId,clarityDay}={}){
 // Never guess a run, mix the Express course with a bound private program,
 // or treat the catalog/selected coach alone as proof of enrollment.
 if(expressCoachId&&courseRunId)return null
 if(expressCoachId){
  const index=EXPRESS_RELAX_LESSONS.findIndex(x=>x.coachId===expressCoachId)
  if(index<1)return null
  return {kind:'express-relax',previous:EXPRESS_RELAX_LESSONS[index-1].coachId,session:index+1}
 }
 if(clarityResumeRunId(courseRunId)&&[2,3].includes(clarityDay))return {kind:'clarity',runId:courseRunId,day:clarityDay}
 return null
}

export function practiceReviewDirection({status,before=null,after=null,feedback=null}={}){
 // A discomfort report always wins, including on a stopped practice.
 if(feedback==='uncomfortable'||rating(before)&&rating(after)&&before!==null&&after!==null&&after>before)return 'avoid'
 if(status==='completed'&&feedback==='useful')return 'keep'
 if(status==='completed')return 'reflect'
 if(['stopped','declined'].includes(status))return 'no-pressure'
 if(['pending','in_progress'].includes(status))return 'optional'
 return 'unknown'
}

// The independently developed Daybook writer uses the versioned v1 journal
// envelope and this owner+source identity. Read the envelope only; no duplicate
// assignment creation, state transitions, private-text extraction or writes.
export async function practiceReviewRecordId(accountId,sourceId,digest=input=>globalThis.crypto.subtle.digest('SHA-256',input)){
 if(!validId(accountId)||!validId(sourceId))throw Error('PRACTICE_REVIEW_SCOPE')
 const raw=new Uint8Array(await digest(new TextEncoder().encode(JSON.stringify(['hh-express-practice-v1',accountId,sourceId]))))
 if(raw.length!==32)throw Error('PRACTICE_REVIEW_DIGEST')
 const bytes=raw.slice(0,16);bytes[6]=(bytes[6]&15)|128;bytes[8]=(bytes[8]&63)|128
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}
const validRun=r=>r&&validId(r.id)&&['in_progress','completed','stopped'].includes(r.status)&&Number.isInteger(r.step)&&r.step>=0&&r.step<=4&&rating(r.before)&&rating(r.after)&&[null,'useful','neutral','uncomfortable'].includes(r.feedback)&&typeof r.comment==='string'&&r.comment.length<=800&&date(r.startedAt)&&
 (r.status==='in_progress'?r.finishedAt===null:r.status==='completed'?r.step===4&&date(r.finishedAt):date(r.finishedAt))&&
 (r.finishedAt===null||Date.parse(r.finishedAt)>=Date.parse(r.startedAt))
export function readAssignedPracticeReview(entry,{id,sourceId,sourceRevision,coachId,variant,focus}){
 const lesson=EXPRESS_RELAX_LESSONS.find(x=>x.coachId===coachId)
 if(!lesson||!validId(id)||!validId(sourceId)||!validRevision(sourceRevision)||entry?.id!==id||entry.kind!=='note'||entry.goalId!==null||!validRevision(entry.revision)||
 !exactTags(entry.tags,['hh-assigned-practice-v1','express-relax-practice',lesson.id,'src-'+sourceId])||typeof entry.text!=='string'||entry.text.length>20000)return null
 let record
 try{record=JSON.parse(entry.text)}catch{return null}
 const offer=record?.offer,runs=record?.runs
 if(!offer||offer.version!==1||offer.courseId!=='express-relax'||offer.sessionId!==lesson.id||offer.coachId!==coachId||offer.sourceId!==sourceId||offer.sourceRevision!==sourceRevision||offer.variant!==variant||offer.focus!==focus||![0,1,2].includes(variant)||![0,1,2].includes(focus)||offer.minutes!==3||offer.sessionNumber!==EXPRESS_RELAX_LESSONS.indexOf(lesson)+1||
 !['pending','accepted','declined'].includes(record.decision)||!Array.isArray(runs)||runs.length>12||!runs.every(validRun)||new Set(runs.map(r=>r.id)).size!==runs.length||
 (record.decision==='accepted'?runs.length===0:runs.length!==0)||runs.slice(0,-1).some(r=>r.status==='in_progress'))return null
 const last=runs.at(-1)
 // Return only the minimal self-reported UI projection. In particular no note,
 // free-text reflection, source ID, owner ID, raw response or full record.
 const result={status:last?.status||record.decision,before:last?.before??null,after:last?.after??null,feedback:last?.feedback??null,attempts:runs.length}
 return {...result,direction:practiceReviewDirection(result)}
}

// Independent practice is an owner self-report, not an assigned exercise or a
// verified voice outcome. Only this coach's current edition since this saved
// attempt is included; an old method must not become evidence for a new one.
export function currentExpressIndependentReview(entries,coachId,source){
 const since=Date.parse(source?.createdAt||source?.updatedAt)
 if(!Array.isArray(entries)||!Number.isFinite(since))return null
 const events=entries.map(readProgressEvent).filter(e=>e?.type==='practice'&&e.coachId===coachId&&e.practiceEdition===EXPRESS_INDEPENDENT_EDITION&&validId(e.id)&&date(e.at)&&Date.parse(e.at)>=since)
 if(new Set(events.map(e=>e.id)).size!==events.length)return null
 events.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||b.id.localeCompare(a.id))
 return {count:events.length,usefulness:events[0]?.usefulness??null}
}
export async function attachPracticeReviewCorrection(value,entries,sourceId,digest){
 if(!value)return null
 const correction=await readProtocolCorrectionForReview(entries,sourceId,digest)
 if(correction.status==='none')return value
 // A free-text correction may contradict any original field. Do not parse it
 // into a replacement rating, consent, or recommendation. Show it to its
 // owner, and withhold positive reuse until the owner confirms current needs.
 return {...value,correction,direction:value.direction==='avoid'?'avoid':'unknown'}
}

export async function expressPreviousPracticeReview(entries,scope,accountId,digest){
 if(scope?.kind!=='express-relax'||!validId(accountId)||!Array.isArray(entries))return null
 const lesson=EXPRESS_RELAX_LESSONS[scope.session-2]
 if(!lesson||lesson.coachId!==scope.previous)return null
 const progress=expressRelaxJournalProgress(entries,{complete:true})
 const notes=progress.lessons.find(row=>row.lesson.coachId===lesson.coachId)?.notes||[]
 // A later unfinished or declined attempt must not resurrect old practice advice.
 const source=notes.slice().sort((a,b)=>String(b.createdAt||b.updatedAt).localeCompare(String(a.createdAt||a.updatedAt))||String(b.id).localeCompare(String(a.id)))[0]
 if(!source||!['en','ru'].includes(source.locale)||!expressRelaxNoteClosed(source))return null
 const compactExpress=Boolean(currentExpressProtocolFromNote(source))
 const spec=relaxChatPreferenceSpec({locale:source.locale,program:'anti-stress',courseSessionId:'anti_stress_mini'},lesson.coachId,{compactExpress})
 const checkpoint=readExpressRelaxCheckpoint(source,spec)
 if(!checkpoint||checkpoint.cursor!=='complete')return null
 const index=id=>{const row=checkpoint.rows.find(r=>r.fieldId===id&&r.status==='candidate');return spec.fields.find(f=>f.id===id)?.options.findIndex(o=>o.value===row?.value)??-1}
 if(index('start_permission')!==0||index('practice_permission')!==0)return null
 const variant=index('neutral_anchor'),focus=index('support_focus'),reaction=index('practice_feedback')
 const previous=EXPRESS_RELAX_LESSONS.indexOf(lesson)+1
 const fromVoice=checkpoint.tension||{}
 const attach=value=>attachPracticeReviewCorrection(value,entries,source.id,digest)
 if(compactExpress){
  if(variant<0||variant>2)return null
  const independent=currentExpressIndependentReview(entries,lesson.coachId,source)
  if(!independent)return null
  const before=fromVoice.before??null,after=fromVoice.after??null
  const avoid=reaction===2||Boolean(checkpoint.tensionTopic)&&before!==null&&after!==null&&rating(before)&&rating(after)&&after>before
  // The new six-field dialogue has no homework invitation or support_focus.
  // Do not fabricate the removed fields or a legacy assignment record.
  const status=avoid?'avoid':independent.count?'completed':'pending'
  return attach({kind:'express-relax',previous,coachId:lesson.coachId,status,
   direction:avoid?'avoid':independent.count?'reflect':'optional',before,after,
   feedback:['comfortable','neutral','uncomfortable'][reaction]??null,attempts:0,
   independent,currentEdition:true})
 }
 // Explicit discomfort/worsening in the reviewed source is sufficient to advise
 // against repeating it, even if no independent assignment was ever created.
 if(reaction===2||fromVoice.before!==null&&fromVoice.after!==null&&rating(fromVoice.before)&&rating(fromVoice.after)&&fromVoice.after>fromVoice.before)
  return attach({kind:'express-relax',previous,coachId:lesson.coachId,status:'avoid',direction:'avoid',before:null,after:null,feedback:null,attempts:0})
 if(![0,1].includes(reaction)||index('practice_followup')!==1||variant<0||focus<0)return null
 const id=await practiceReviewRecordId(accountId,source.id,digest)
 const matching=entries.filter(e=>e?.id===id||Array.isArray(e?.tags)&&e.tags.includes('hh-assigned-practice-v1')&&e.tags.includes('src-'+source.id))
 if(matching.length===0)return attach({kind:'express-relax',previous,coachId:lesson.coachId,status:'pending',direction:'optional',before:null,after:null,feedback:null,attempts:0})
 if(matching.length!==1)return null
 const projection=readAssignedPracticeReview(matching[0],{id,sourceId:source.id,sourceRevision:source.revision,coachId:lesson.coachId,variant,focus})
 return projection?attach({kind:'express-relax',previous,coachId:lesson.coachId,...projection}):null
}

export function clarityPreviousPracticeReview(entries,scope,run,data){
 if(scope?.kind!=='clarity'||![2,3].includes(scope.day)||!Array.isArray(entries)||!validClarityRunSummary(run,scope.runId))return null
 const day=run.days[scope.day-2]
 if(day.status!=='time_limit'||day.elapsedMs!==1200000||day.remainingMs!==0)return null
 // Reuse the authenticated exact-run/day protocol and reviewed report projection.
 if(data?.courseRunId!==run.id||data.day!==day.day||data.protocolId!==day.protocolId||
 data.transcript?.id!==day.protocolId||data.transcript.courseRunId!==run.id||data.transcript.reviewed!==true||!Array.isArray(data.transcript.turns)||
 data.sessionProtocol?.id!==day.protocolId||data.sessionProtocol.day!==day.day||data.sessionProtocol.reviewed!==true||!Array.isArray(data.sessionProtocol.rows)||
 data.result?.id!==day.protocolId||data.result.day!==day.day||!Array.isArray(data.result.rows)||!Array.isArray(data.result.homework))return null
 const scoped=clarityRunNotes(entries,run.id)
 const p=clarityResultProjection(data.result,scoped,{journalComplete:true})
 let exercises=0,unverified=0
 for(const game of [1,2,3]){
  const notes=gameNotes(scoped,day.day,game,run.id)
  if(notes.length===1&&decodeSavedGame(notes[0],day.day,game))exercises++
  else if(notes.length)unverified++
 }
 unverified+=p.assigned.filter(row=>['conflict','invalid','unchecked'].includes(row.homeworkState)).length
 return {kind:'clarity',previous:day.day,exercises,exerciseTotal:3,homeworkDone:p.homeworkDone,homeworkTotal:p.homeworkTotal,unverified,direction:unverified?'unknown':exercises||p.homeworkDone?'reflect':'optional'}
}

export async function loadCoachPracticeReview(fetcher,accountId,scope,locale,signal){
 if(!validId(accountId)||!scope||!['en','ru','es'].includes(locale)||typeof fetcher!=='function')throw Error('PRACTICE_REVIEW_SCOPE')
 const current=()=>!signal?.aborted
 const read=(path,body,method,opts)=>fetcher(path,body,method,{...opts,accountId,signal})
 const {entries}=await collectJournalExport(read,accountId,current)
 if(!current())throw Error('PRACTICE_REVIEW_CANCELLED')
 if(scope.kind==='express-relax'){
  const value=await expressPreviousPracticeReview(entries,scope,accountId)
  if(!current())throw Error('PRACTICE_REVIEW_CANCELLED')
  return value
 }
 if(scope.kind==='clarity'&&clarityResumeRunId(scope.runId)&&[2,3].includes(scope.day)){
  const q=new URLSearchParams({id:scope.runId})
  const summary=await read('clarity-course/runs?'+q,undefined,'GET')
  if(!current())throw Error('PRACTICE_REVIEW_CANCELLED')
  if(!validClarityRunSummary(summary?.run,scope.runId))throw Error('PRACTICE_REVIEW_BINDING')
  const detail=new URLSearchParams({id:scope.runId,day:String(scope.day-1),locale})
  const data=await read('clarity-course/runs?'+detail,undefined,'GET')
  if(!current())throw Error('PRACTICE_REVIEW_CANCELLED')
  const value=clarityPreviousPracticeReview(entries,scope,summary.run,data)
  const corrected=value?await attachPracticeReviewCorrection(value,entries,data.protocolId):null
  if(!current())throw Error('PRACTICE_REVIEW_CANCELLED')
  return corrected
 }
 throw Error('PRACTICE_REVIEW_SCOPE')
}
