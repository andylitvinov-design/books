// Explicit self-reported practice only. Existing account-scoped Daybook journal owns storage.
import {coursePracticum,COURSE_PRACTICUM_VERSION} from '../coaching/course-practicums.mjs'
export const COURSE_PRACTICUM_TAG='hh-course-practicum-v1'
export const MAX_PRACTICUM_ATTEMPTS=12
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const terminal=s=>s==='finished'||s==='stopped'
const keys=(obj,allowed)=>Boolean(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===allowed.length&&allowed.every(k=>Object.hasOwn(obj,k)))
export function newCoursePracticum(programId,sessionId){
 if(!coursePracticum(programId,sessionId))return null
 return {version:COURSE_PRACTICUM_VERSION,programId,sessionId,attempts:[]}
}
export function validCoursePracticum(record,programId,sessionId){
 const p=coursePracticum(programId,sessionId)
 if(!p||!keys(record,['version','programId','sessionId','attempts'])||record.version!==p.version||record.programId!==programId||record.sessionId!==sessionId||
 !Array.isArray(record.attempts)||record.attempts.length>MAX_PRACTICUM_ATTEMPTS)return false
 return record.attempts.every((a,i)=>keys(a,['status','answers'])&&['active','paused','stopped','finished'].includes(a.status)&&Array.isArray(a.answers)&&
  a.answers.length<=p.steps.length&&a.answers.every(v=>v==='done'||v==='skipped')&&
  (a.status==='finished'?a.answers.length===p.steps.length:a.answers.length<p.steps.length)&&
  (i===record.attempts.length-1||terminal(a.status)))
}
export function advanceCoursePracticum(record,action){
 if(!validCoursePracticum(record,record?.programId,record?.sessionId))return null
 const attempts=record.attempts.map(a=>({...a,answers:[...a.answers]})),last=attempts.at(-1)
 if(action==='start'&&(!last||terminal(last.status))&&attempts.length<MAX_PRACTICUM_ATTEMPTS)attempts.push({status:'active',answers:[]})
 else if(action==='resume'&&last?.status==='paused')last.status='active'
 else if(action==='pause'&&last?.status==='active')last.status='paused'
 else if(action==='stop'&&['active','paused'].includes(last?.status))last.status='stopped'
 else if(['done','skip'].includes(action)&&last?.status==='active'){
  last.answers.push(action==='done'?'done':'skipped')
  if(last.answers.length===coursePracticum(record.programId,record.sessionId).steps.length)last.status='finished'
 }else return null
 return {...record,attempts}
}
export async function coursePracticumId(owner,programId,sessionId,digest=input=>globalThis.crypto.subtle.digest('SHA-256',input)){
 if(!uuid.test(owner)||!coursePracticum(programId,sessionId))throw Error('PRACTICUM_SCOPE')
 const b=new Uint8Array(await digest(new TextEncoder().encode(JSON.stringify([COURSE_PRACTICUM_VERSION,owner,programId,sessionId])))).slice(0,16)
 if(b.length!==16)throw Error('PRACTICUM_DIGEST')
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)
}
const tags=(programId,sessionId)=>[COURSE_PRACTICUM_TAG,programId,sessionId]
export function coursePracticumDraft({id,revision,record,locale,timezone,localDay}){
 if(!uuid.test(id)||!Number.isSafeInteger(revision)||revision<0||!['en','ru','es'].includes(locale)||
 !validCoursePracticum(record,record?.programId,record?.sessionId)||!record.attempts.length)throw Error('PRACTICUM_DRAFT')
 return {id,revision,text:JSON.stringify(record),tags:tags(record.programId,record.sessionId),kind:'note',locale,timezone,localDay,goalId:null}
}
export function readCoursePracticum(entry,id,programId,sessionId){
 if(!uuid.test(id)||entry?.id!==id||entry.kind!=='note'||entry.goalId!==null||!Number.isSafeInteger(entry.revision)||entry.revision<1||
 !['en','ru','es'].includes(entry.locale)||JSON.stringify(entry.tags)!==JSON.stringify(tags(programId,sessionId)))return null
 try{const value=JSON.parse(entry.text);return validCoursePracticum(value,programId,sessionId)&&value.attempts.length?value:null}catch{return null}
}
