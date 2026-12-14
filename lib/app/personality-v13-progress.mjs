// Canonical measurement receipts, not a parallel questionnaire or a client-authored score.
import {V14_COURSE_SLOTS as slots} from './personality-v14-course.mjs'
import {V14_REUSED_RU_IDS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {v13LibraryHref,v13SourceQuery} from './personality-v13-journey.mjs'
import {createJournalSaver} from './daybook-journal-save.mjs'
import {localJournalDay} from './daybook-journal-contract.mjs'
import {v13LessonForSlot} from './personality-v13-lesson-flow.mjs'
import {v13CanLaunchPin} from './personality-v13-language.mjs'
export const V13_RECEIPT_TAG='sd-v13-run-link-v1'
export const V13_RECEIPT_MARKER='HH_PERSONALITY_V13_1_RUN'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const active=new Set(['draft','in_progress'])
export const v13ReceiptSlot=id=>slots.find(s=>s.slotId===id&&s.registryStatus==='registered-reference')
const pinFor=(slot,id)=>slot?.pins.find(p=>p.id===id)
const isRecord=v=>v&&typeof v==='object'&&!Array.isArray(v)
const exact=(r,s,p)=>Boolean(r&&s&&p&&r.definitionId===p.id&&r.definitionKey===s.definitionKey&&r.definitionVersion===p.version&&r.instrumentLocale===p.locale&&r.translationVersion===p.translationVersion&&r.scoringVersion===p.scoringVersion&&r.contentHash===p.contentHash)
const payload=(slotId,definitionId,runId)=>({release:'personality-assessment-v13.1',slotId,definitionId,runId})
const receiptText=data=>V13_RECEIPT_MARKER+'\n'+JSON.stringify(data)
const tagFor=slot=>slot.slotId.split(':')[0].replace('v13.1','sd-v13')
export const isV13Receipt=entry=>Boolean(entry?.tags?.includes(V13_RECEIPT_TAG)||typeof entry?.text==='string'&&entry.text.startsWith(V13_RECEIPT_MARKER+'\n'))
export function readV13Receipt(entry,{draft=false}={}){
 if(!isV13Receipt(entry)||entry.kind!=='note'||!uuid.test(entry.id||'')||entry.goalId!==null||entry.material!==undefined||entry.revision!==(draft?0:1)||typeof entry.text!=='string'||!entry.text.startsWith(V13_RECEIPT_MARKER+'\n'))return null
 try{
  const data=JSON.parse(entry.text.slice(V13_RECEIPT_MARKER.length+1))
  if(!isRecord(data)||Object.keys(data).sort().join(',')!=='definitionId,release,runId,slotId'||data.release!=='personality-assessment-v13.1'||data.runId!==entry.id)return null
  const slot=v13ReceiptSlot(data.slotId),pin=pinFor(slot,data.definitionId)
  if(!pin||entry.locale!==pin.locale||!Array.isArray(entry.tags)||entry.tags.length!==2||!entry.tags.includes(V13_RECEIPT_TAG)||!entry.tags.includes(tagFor(slot))||entry.text!==receiptText(payload(data.slotId,data.definitionId,data.runId)))return null
  return data
 }catch{return null}
}
export function v13ReceiptDraft(slot,pin,run,owner){
 if(!owner||run?.accountId!==owner||!uuid.test(run.id||'')||!exact(run,slot,pin)||!active.has(run.status)&&run.status!=='completed')throw Error('V13_RUN_UNVERIFIED')
 const data=payload(slot.slotId,pin.id,run.id)
 return {id:run.id,revision:0,text:receiptText(data),tags:[V13_RECEIPT_TAG,tagFor(slot)],kind:'note',locale:pin.locale,timezone:run.timezone,localDay:localJournalDay(run.startedAt,run.timezone),goalId:null}
}
// The owner-scoped repository supplies the real saved run row under its existing RLS transaction.
export function v13ReceiptMatchesRun(data,row,owner){
 return Boolean(data&&row&&owner&&row.account_id===owner&&row.id===data.runId&&row.assessment_version_id===data.definitionId&&(active.has(row.status)||row.status==='completed'))
}
export function v13Progress(entries,results,runs,owner,verify){
 const map=new Map(slots.map(s=>[s.slotId,{measured:[],started:[],startedDefinitionIds:[],unverified:0}]))
 if(!owner||typeof verify!=='function')return map
 const seen=new Set()
 for(const entry of Array.isArray(entries)?entries:[]){
  const data=readV13Receipt(entry)
  if(!data||seen.has(data.runId))continue
  seen.add(data.runId)
  const s=v13ReceiptSlot(data.slotId),p=pinFor(s,data.definitionId),out=map.get(s.slotId)
  const candidates=(Array.isArray(results)?results:[]).filter(r=>r?.runId===data.runId&&r.accountId===owner)
  const matching=candidates.length===1&&exact(candidates[0],s,p)&&verify(candidates[0])?candidates[0]:null
  if(matching){out.measured.push(matching);continue}
  const run=(Array.isArray(runs)?runs:[]).find(r=>r?.id===data.runId&&r.accountId===owner&&exact(r,s,p)&&active.has(r.status))
  if(run&&!candidates.length){
   out.started.push(run.id)
   out.startedDefinitionIds.push(run.definitionId)
  }
  else out.unverified++
 }
 return map
}
// Start/resume through the existing canonical API. Save a private link, verify it, only then navigate.
// The pending operation stays in memory for a safe retry. A canonical run already created by an
// interrupted request is resumed by the existing backend; deterministic receipt id prevents duplicates.
export async function launchV13Measurement({slot,pin,locale,entries,owner,fetcher,pending,isCurrent,lessonFlow=false,audio=false,inline=false,newId=()=>crypto.randomUUID(),saverFactory=createJournalSaver}){
 const current=()=>{if(!isCurrent())throw Error('ACCOUNT_CHANGED')}
 current()
 if(!v13LibraryHref(slot,pin,locale,entries)||!owner)throw Error('V13_TEST_UNAVAILABLE')
 if(!v13CanLaunchPin(slot.pins,locale,slot.slotId,pending.current,pin))throw Error('V13_RETRY_SAME_TEST')
 if(pending.current&&pending.current.definitionId!==pin.id){
  // Launches are serialized by the caller. Clear only local retry state, not
  // the old canonical run, receipt, saved answers or results.
  pending.current.saver?.discard()
  pending.current=null
 }
 const operation=pending.current||(pending.current={slotId:slot.slotId,definitionId:pin.id,instrumentLocale:pin.locale,operationId:newId(),run:null,saver:null})
 if(!operation.run)operation.run=await fetcher('runs',{
  definitionKey:slot.definitionKey,definitionVersion:pin.version,instrumentLocale:pin.locale,operationId:operation.operationId,
  ...(V14_REUSED_RU_IDS.includes(pin.id)?{v14CourseSlotId:slot.slotId}:{})
 },'POST',{accountId:owner})
 current()
 const run=operation.run,draft=v13ReceiptDraft(slot,pin,run,owner)
 const read=async()=>{
  try{return (await fetcher('daybook-journal?id='+encodeURIComponent(run.id),undefined,'GET',{accountId:owner})).entry}
  catch(e){if(e?.status===404)return null;throw e}
 }
 const assertSaved=entry=>{
  const data=readV13Receipt(entry)
  if(!data||data.slotId!==slot.slotId||data.definitionId!==pin.id||data.runId!==run.id)throw Error('V13_RECEIPT_UNVERIFIED')
 }
 const existing=await read()
 current()
 if(existing)assertSaved(existing)
 else{
  if(!operation.saver)operation.saver=saverFactory(fetcher,owner,newId)
  try{assertSaved(await operation.saver.save(draft))}
  catch(e){
   // A parallel tab or lost acknowledgement may have saved the identical link.
   // Only the exact owner-scoped readback can recover it; never overwrite.
   current()
   const recovered=await read()
   if(!recovered)throw e
   assertSaved(recovered)
  }
 }
 current()
 operation.saver?.discard()
 pending.current=null
 if(inline&&lessonFlow)return {runId:run.id,definitionId:pin.id,completed:run.status==='completed'}
 const lesson=lessonFlow?v13LessonForSlot(slot.slotId):null
 return run.status==='completed'?'/'+locale+'/app/daybook/self-discovery?version=13'+(lesson?'&lesson='+lesson+'&phase=practice'+(audio?'&audio=1':''):''):'/'+pin.locale+'/app/runs/'+encodeURIComponent(run.id)+'?mode=guided&'+v13SourceQuery(locale,lesson,audio)
}
