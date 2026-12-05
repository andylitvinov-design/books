// Server-only projections of verified nonpersonal Clarity voice practice.
// Use existing Clarity session IDs and provider-accounting ledger. No private
// course protocol, client transcript or fabricated Daybook result is created.
import {createHash} from 'node:crypto'
import {CLARITY_COURSE_IDS,CLARITY_COURSE_SECONDS} from './clarity-course.mjs'
export const CLARITY_NATIVE_SEGMENT_SECONDS=600
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const invalid=()=>{throw Error('CLARITY_NATIVE_PROGRESS_UNAVAILABLE')}
export function clarityNativeProtocolIds(accountId){
 if(typeof accountId!=='string'||!uuid.test(accountId))invalid()
 return CLARITY_COURSE_IDS.map(id=>{
  const bytes=createHash('sha256').update(['hh-clarity-native-nonpersonal-v1',accountId.toLowerCase(),id].join('|')).digest().subarray(0,16)
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128
  const hex=bytes.toString('hex')
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-')
 })
}
export function clarityNativeProgress(protocolIds,rows){
 if(!Array.isArray(protocolIds)||protocolIds.length!==CLARITY_COURSE_IDS.length||new Set(protocolIds).size!==protocolIds.length||
    protocolIds.some(id=>typeof id!=='string'||!uuid.test(id))||!Array.isArray(rows))invalid()
 const observed=new Map()
 for(const row of rows){
  if(!row||!protocolIds.includes(row.protocol_id)||observed.has(row.protocol_id)||!Number.isInteger(row.seconds)||row.seconds<0||row.seconds>CLARITY_COURSE_SECONDS)invalid()
  observed.set(row.protocol_id,row.seconds)
 }
 let next=null
 const sessions=CLARITY_COURSE_IDS.map((id,i)=>{
  const elapsedSeconds=observed.get(protocolIds[i])??0
  const remainingSeconds=CLARITY_COURSE_SECONDS-elapsedSeconds
  if(next!==null&&elapsedSeconds!==0)invalid()
  if(next===null&&remainingSeconds>0)next=id
  return {id,elapsedSeconds,remainingSeconds}
 })
 return {sessions,activeSessionId:next,complete:next===null}
}
export function clarityNativeReservationSeconds(progress,courseSessionId,maxSeconds){
 if(!Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>CLARITY_NATIVE_SEGMENT_SECONDS||
    progress?.activeSessionId!==courseSessionId)invalid()
 const session=progress.sessions.find(s=>s.id===courseSessionId)
 if(!session||!Number.isInteger(session.remainingSeconds)||session.remainingSeconds<1||session.remainingSeconds>CLARITY_COURSE_SECONDS)invalid()
 return Math.min(maxSeconds,session.remainingSeconds)
}
