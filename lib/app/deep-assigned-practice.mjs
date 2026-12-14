// Exact reviewed Deep session -> optional private independent practice.
// Uses the same bounded practice transitions as Express, without borrowing
// its course identity, voice credit, or recommendation source.
import {deepPassportSession,DEEP_ANTI_STRESS_SESSION_IDS} from '../coaching/deep-anti-stress-product.mjs'
import {newExpressPractice,expressPracticeTransition,validExpressPractice} from './intelligent-daybook-express.mjs'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const revision=v=>Number.isSafeInteger(v)&&v>=1
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=2000
const rating=v=>v===null||Number.isInteger(v)&&v>=0&&v<=10
const feedbacks=[null,'useful','neutral','uncomfortable']
const scopeKeys=['version','courseId','runId','sessionId','sourceId','sourceRevision','coachId','variant','focus','minutes','sessionNumber']
function validScope(s){
 return s&&Object.keys(s).length===scopeKeys.length&&s.version===1&&s.courseId==='deep-anti-stress'&&uuid(s.runId)&&uuid(s.sourceId)&&revision(s.sourceRevision)&&s.coachId===null&&s.variant===0&&s.focus===0&&s.minutes===3&&Number.isInteger(s.sessionNumber)&&DEEP_ANTI_STRESS_SESSION_IDS[s.sessionNumber-1]===s.sessionId
}
const sameScope=(a,b)=>validScope(a)&&validScope(b)&&scopeKeys.every(k=>a[k]===b[k])
export function deepFollowupOffer(run,day,data){
 if(!uuid(run?.id)||!uuid(day?.protocolId)||!Array.isArray(run.days)||!Array.isArray(data?.run?.days)||!Number.isInteger(day.day)||day.day<1||day.day>3||DEEP_ANTI_STRESS_SESSION_IDS[day.day-1]!==day.sessionId)return null
 const matches=d=>d?.sessionId===day.sessionId&&d.protocolId===day.protocolId&&d.day===day.day&&d.status==='time_limit'
 if(!matches(run.days[day.day-1])||!matches(data.run.days[day.day-1])||data.binding?.number!==day.day)return null
 const r=deepPassportSession(run,day,data)
 if(!r||r.practiceConsent!=='accepted'||!['attempted','adapted'].includes(r.practiceStatus))return null
 const {before,after}=r.stress
 if(!rating(before)||!rating(after)||(before!==null&&after!==null&&after>before))return null
 // No recommendation from an uncomfortable or unconfirmed grounding result.
 if(day.day===1&&!['comfortable','neutral'].includes(r.resources?.response))return null
 // For other sessions the paired recorded result is required; no inference
 // of safety or benefit from an absent rating or private free-text note.
 if(day.day!==1&&(before===null||after===null))return null
 const reminder=[r.carryover,day.day===2?r.calmPlan?.steps:null,day.day===3?r.resourcePlan?.dailyCue:null].find(text)
 if(!reminder)return null
 const scope={version:1,courseId:'deep-anti-stress',runId:run.id,sessionId:day.sessionId,sourceId:day.protocolId,sourceRevision:data.reviewRevision,coachId:null,variant:0,focus:0,minutes:3,sessionNumber:day.day}
 return validScope(scope)?{scope,reminder}:null
}
export async function deepFollowupId(owner,scope,digest=input=>globalThis.crypto.subtle.digest('SHA-256',input)){
 if(!uuid(owner)||!validScope(scope))throw Error('DEEP_PRACTICE_SCOPE')
 const b=new Uint8Array(await digest(new TextEncoder().encode(JSON.stringify(['hh-deep-practice-v1',owner,scope.runId,scope.sourceId,scope.sourceRevision])))).slice(0,16)
 if(b.length!==16)throw Error('DEEP_PRACTICE_DIGEST')
 b[6]=(b[6]&15)|128;b[8]=(b[8]&63)|128
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)
}
const adverse=run=>run.status==='stopped'||run.feedback==='uncomfortable'||(run.before!==null&&run.after!==null&&run.after>run.before)
export function newDeepFollowup(scope){if(!validScope(scope))throw Error('DEEP_PRACTICE_SCOPE');return {...newExpressPractice(scope),safetyHold:false}}
export function validDeepFollowup(record,scope){
 return Boolean(sameScope(record?.offer,scope)&&typeof record.safetyHold==='boolean'&&validExpressPractice(record,scope)&&(!record.runs.some(adverse)||record.safetyHold))
}
export function deepFollowupTransition(record,action,context){
 if(!validDeepFollowup(record,record?.offer)||!action)return null
 const last=record.runs.at(-1)
 if(action.type==='start'&&(record.safetyHold||action.ready!==true))return null
 if(action.type==='correct-feedback'){
  if(!last||!['completed','stopped'].includes(last.status)||!rating(action.after)||!feedbacks.includes(action.feedback)||typeof action.comment!=='string'||action.comment.length>800)return null
  const corrected={...last,after:action.after,feedback:action.feedback,comment:action.comment}
  return {...record,runs:[...record.runs.slice(0,-1),corrected],safetyHold:record.safetyHold||adverse(corrected)}
 }
 const next=expressPracticeTransition(record,action,context)
 if(!next)return null
 const candidate={...next,safetyHold:record.safetyHold||next.runs.some(adverse)}
 return validDeepFollowup(candidate,record.offer)?candidate:null
}
const tags=s=>['hh-deep-practice-v1','deep-anti-stress-practice',s.sessionId,'cr:'+s.runId,'src-'+s.sourceId]
export function deepFollowupDraft({id,revision:rev,record,locale,timezone,localDay}){
 if(!uuid(id)||!Number.isSafeInteger(rev)||rev<0||!validDeepFollowup(record,record?.offer)||!['en','ru','es'].includes(locale))throw Error('DEEP_PRACTICE_DRAFT')
 return {id,revision:rev,kind:'note',locale,timezone,localDay,goalId:null,tags:tags(record.offer),text:JSON.stringify(record)}
}
export function readDeepFollowup(entry,id,scope){
 if(!validScope(scope)||entry?.id!==id||entry.kind!=='note'||entry.goalId!==null||!revision(entry.revision)||!Array.isArray(entry.tags)||JSON.stringify([...entry.tags].sort())!==JSON.stringify(tags(scope).sort()))return null
 try{const value=JSON.parse(entry.text);return validDeepFollowup(value,scope)?value:null}catch{return null}
}
