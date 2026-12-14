// Server-runtime checkpoint contract for the 35 authored draft scopes.
// This is NOT a client event API, voice admission or enrollment. Only a
// trusted, owner-authorized adapter may construct delivery/ASR/save receipts.
import {canonicalJSON} from '../assessments/contracts.js'
import {createCoachFormatDraftGate,nextCoachFormatDraftField,resolveCoachFormatDraftTemplate,transitionCoachFormatDraftGate} from './coach-format-draft-gate.mjs'

export const COACH_FORMAT_CHECKPOINT_VERSION='hh-coach-format-checkpoint-v1'
const MAX_EVENTS=512,MAX_CHARS=750000
const keys=['accountId','courseRunId','protocolId','programId','sessionId','variant','templateVersion','scenarioVersion','locale','coachId']
const common=['id','type','expectedRevision','sessionId','courseSessionId','coachId','fieldId']
const eventFields=Object.freeze({
 issue:['questionId'],
 delivery:['questionId','deliveryId','final','interrupted'],
 answer:['questionId','deliveryId','turnId','final','text','recognitionUncertain','relevance','explicitFieldEntry'],
 echo_delivery:['questionId','deliveryId','final','interrupted','quote'],
 confirmation:['questionId','deliveryId','turnId','final','text','recognitionUncertain','relevance'],
 save_ack:['questionId','receipt','durableRevision'],
 continue_pending:['explicitContinuation'],
 reopen:['turnId','explicitCorrection']
})
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const fail=(code='COACH_FORMAT_CHECKPOINT_INVALID')=>{throw Error(code)}
const exact=(v,k)=>plain(v)&&Object.keys(v).length===k.length&&k.every(id=>Object.hasOwn(v,id))
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(v)
const bindingMatches=(a,b)=>exact(a,keys)&&keys.every(k=>a[k]===b?.[k])
function normalizeEvent(event){
 if(!plain(event)||!Object.hasOwn(eventFields,event.type)||common.some(k=>!Object.hasOwn(event,k))||
    Object.keys(event).some(k=>!common.includes(k)&&!eventFields[event.type].includes(k)))fail()
 for(const k of ['id','sessionId','courseSessionId','coachId','fieldId','questionId','deliveryId','turnId','receipt'])
  if(Object.hasOwn(event,k)&&!idOk(event[k]))fail()
 if(!Number.isSafeInteger(event.expectedRevision)||event.expectedRevision<0)fail()
 for(const k of ['text','quote'])if(Object.hasOwn(event,k)&&(typeof event[k]!=='string'||event[k].length>1200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(event[k])))fail()
 for(const k of ['final','interrupted','recognitionUncertain','explicitFieldEntry','explicitContinuation','explicitCorrection'])
  if(Object.hasOwn(event,k)&&typeof event[k]!=='boolean')fail()
 if(Object.hasOwn(event,'relevance')&&!['match','mismatch','unknown'].includes(event.relevance))fail()
 if(Object.hasOwn(event,'durableRevision')&&(!Number.isSafeInteger(event.durableRevision)||event.durableRevision<1))fail()
 // Deterministic order across JSON storage implementations. The underlying
 // reducer checks the type-specific mandatory evidence and replay identity.
 return Object.fromEntries([...common,...eventFields[event.type]].filter(k=>Object.hasOwn(event,k)).map(k=>[k,event[k]]))
}
function size(value){
 if(JSON.stringify(value).length>MAX_CHARS)fail('COACH_FORMAT_CHECKPOINT_TOO_LARGE')
 return value
}
export function createCoachFormatCheckpoint(binding){
 const state=createCoachFormatDraftGate(binding)
 return {version:COACH_FORMAT_CHECKPOINT_VERSION,binding:state.binding,revision:0,events:[]}
}
function restore(value,binding){
 if(!exact(value,['version','binding','revision','events'])||value.version!==COACH_FORMAT_CHECKPOINT_VERSION||
    !bindingMatches(value.binding,binding)||!Number.isSafeInteger(value.revision)||value.revision<0||
    !Array.isArray(value.events)||value.events.length!==value.revision||value.events.length>MAX_EVENTS)fail()
 size(value)
 let state=createCoachFormatDraftGate(binding)
 const events=[]
 for(const raw of value.events){
  const event=normalizeEvent(raw)
  if(!same(raw,event))fail()
  const previous=state.gate.revision
  state=transitionCoachFormatDraftGate(state,binding,event)
  if(state.gate.revision!==previous+1)fail() // no duplicate receipt in persisted history
  events.push(event)
 }
 if(state.gate.revision!==value.revision)fail()
 return {state,checkpoint:{version:COACH_FORMAT_CHECKPOINT_VERSION,binding:state.binding,revision:state.gate.revision,events}}
}
export function readCoachFormatCheckpoint(value,binding){return restore(value,binding).checkpoint}
export function advanceCoachFormatCheckpoint(value,binding,raw){
 const {state,checkpoint}=restore(value,binding),event=normalizeEvent(raw)
 const next=transitionCoachFormatDraftGate(state,binding,event)
 if(next.gate.revision===state.gate.revision)return checkpoint
 if(checkpoint.events.length>=MAX_EVENTS)fail('COACH_FORMAT_CHECKPOINT_TOO_LARGE')
 return size({...checkpoint,revision:next.gate.revision,events:[...checkpoint.events,event]})
}

// Authenticated owner-facing projection only; never pass this to a free
// model, analytics or another client. No history, candidate quotes or hidden
// source identifiers or Director guidance. Commands are reconstructed separately.
// Saved values come exclusively from gate acknowledgments.
export function coachFormatCheckpointView(value,binding){
 const {state,checkpoint}=restore(value,binding),template=resolveCoachFormatDraftTemplate(binding),gate=state.gate,locale=binding.locale
 const next=nextCoachFormatDraftField(state,binding)
 const fields=template.fields.map(f=>{
  const saved=gate.accepted[f.id],pending=gate.pending?.fieldId===f.id?gate.pending:null
  const status=saved?.status==='confirmed'?'saved':saved?.status==='skipped_by_client'?'skipped':
   pending?.phase==='awaiting_save'?'awaiting_save':pending&&['awaiting_echo','awaiting_confirmation','clarify'].includes(pending.phase)?'needs_confirmation':
   pending?'awaiting_answer':'pending'
  return {id:f.id,stageId:f.stageId,label:f.label[locale],kind:f.kind,status,...(status==='saved'?{value:saved.value}:{})}
 })
 const focus=template.fields.find(f=>f.id===next?.fieldId)
 const topic=gate.accepted.topic_consent
 const review=gate.accepted.client_review
 const status=topic?.status==='confirmed'&&topic.value!=='accepted'?'declined':next?'in_progress':
   review?.status==='confirmed'&&review.value==='accepted'?'reviewed':'unresolved'
 const stages=template.stages.map(stage=>{
  const items=fields.filter(f=>f.stageId===stage.id)
  return {id:stage.id,label:stage.label[locale],total:items.length,saved:items.filter(f=>f.status==='saved').length,
   skipped:items.filter(f=>f.status==='skipped').length,active:focus?.stageId===stage.id}
 })
 return {protocolId:binding.protocolId,courseRunId:binding.courseRunId,programId:binding.programId,sessionId:binding.sessionId,variant:binding.variant,
  templateVersion:binding.templateVersion,locale,coachId:binding.coachId,revision:checkpoint.revision,status,title:template.title[locale],
  durationSeconds:template.durationSeconds,stages,fields,next:focus?{fieldId:focus.id,stageId:focus.stageId,question:focus.question[locale],phase:next.phase}:null,
  // A completed field review is not a verified course completion.
  courseCompletionVerified:false}
}
// Internal adapter command from exact replay, never a public event API.
// The caller checks the current revision, admission and safe speech boundary.
export function coachFormatCheckpointDirectorCommand(value,binding){
 const {state,checkpoint}=restore(value,binding),next=nextCoachFormatDraftField(state,binding)
 return next?.repair?{revision:checkpoint.revision,...next.repair}:null
}
export function coachFormatResumePlan(value,binding){
 const {state,checkpoint}=restore(value,binding),next=nextCoachFormatDraftField(state,binding)
 if(!next)return {action:'review',revision:checkpoint.revision,fieldId:null,mayStartPractice:false}
 const repairAction=next.repair?.action
 return {action:repairAction==='stop'?'stop':repairAction==='leave_open'?'leave_field_open':next.phase==='awaiting_save'?'recover_pending_save':'request_fresh_readiness',revision:checkpoint.revision,
  fieldId:next.fieldId,mayStartPractice:false}
}

// Construct a save receipt from the server-read durable candidate, never from a posted ACK.
export function coachFormatDurableAck(value,binding,{id,durableRevision}){
 const {state,checkpoint}=restore(value,binding),p=state.gate.pending
 if(!p||p.phase!=='awaiting_save'||!p.candidate||!Number.isSafeInteger(durableRevision)||durableRevision!==checkpoint.revision+1||!idOk(id))fail()
 return normalizeEvent({id,type:'save_ack',expectedRevision:checkpoint.revision,sessionId:binding.protocolId,courseSessionId:binding.sessionId,coachId:binding.coachId,fieldId:p.fieldId,questionId:p.questionId,receipt:p.candidate.receipt,durableRevision})
}

// Adapter for the EXISTING owner-bound encrypted store. The trusted caller
// supplies authorization + read/CAS primitives; never expose raw events via an
// HTTP client action. A write is not successful until exact readback.
export async function persistCoachFormatCheckpointStep({binding,expectedRevision,event,store}){
 if(!store||typeof store.read!=='function'||typeof store.compareAndSwap!=='function')fail()
 const old=readCoachFormatCheckpoint(await store.read(binding),binding)
 const next=advanceCoachFormatCheckpoint(old,binding,event)
 if(next.revision===old.revision)return coachFormatCheckpointView(old,binding) // exact last-event retry
 if(expectedRevision!==old.revision)fail('COACH_FORMAT_CHECKPOINT_CONFLICT')
 const ack=await store.compareAndSwap(binding,old.revision,next)
 if(ack?.saved!==true||ack.revision!==next.revision||ack.protocolId!==binding.protocolId)fail('COACH_FORMAT_CHECKPOINT_SAVE_UNCONFIRMED')
 const actual=readCoachFormatCheckpoint(await store.read(binding),binding)
 if(!same(actual,next))fail('COACH_FORMAT_CHECKPOINT_READBACK_CONFLICT')
 return coachFormatCheckpointView(actual,binding)
}
