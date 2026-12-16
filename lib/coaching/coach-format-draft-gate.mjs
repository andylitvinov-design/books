// Server-adapter building block only: no provider admission, persistence, checkout or API.
// Call only with a server-owned binding and verified delivery/recognition/durable ACK events.
import {coachFormatDraftTemplates} from './coach-format-draft-templates.mjs'
import {createCoachProtocolGate,coachProtocolGateNext,coachProtocolPendingRepair,transitionCoachProtocolGate} from './coach-protocol-validation-gate.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {courseFieldRepairCue} from './coach-field-repair.mjs'
const ids=['accountId','courseRunId','protocolId','programId','sessionId','variant','templateVersion','scenarioVersion','locale','coachId']
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(v)
const same=(a,b)=>ids.every(id=>a?.[id]===b?.[id])
const fail=()=>{throw Error('COACH_FORMAT_SCOPE_INVALID')}
// Only validated, process-local authored definitions are indexed. No account,
// run, protocol, locale, coach, candidate answer, receipt or admission is cached.
// Static modules are replaced on deployment; no dynamic storage is consulted.
let draftTemplateIndex
const templateKey=(programId,sessionId,variant,version,scenarioVersion)=>
 JSON.stringify([programId,sessionId,variant,version,scenarioVersion])
function authoredDraftIndex(){
 if(draftTemplateIndex)return draftTemplateIndex
 const next=new Map()
 for(const template of coachFormatDraftTemplates()){
  const key=templateKey(template.programId,template.sessionId,template.variant,template.templateVersion,template.sourceScenarioVersion)
  if(next.has(key))throw Error('COACH_FORMAT_DUPLICATE_TEMPLATE')
  // Own a detached snapshot, including nested localized labels and choices.
  next.set(key,structuredClone(template))
 }
 draftTemplateIndex=next
 return next
}
export function resolveCoachFormatDraftTemplate(binding){
 if(!binding||!ids.every(id=>validId(binding[id]))||!['en','ru','es'].includes(binding.locale)||!PUBLIC_COACH_PERSONA_IDS.includes(binding.coachId))return null
 const key=templateKey(binding.programId,binding.sessionId,binding.variant,binding.templateVersion,binding.scenarioVersion)
 const template=authoredDraftIndex().get(key)
 // Callers may edit their own copy; never expose the shared indexed object.
 return template?structuredClone(template):null
}
// Shared projection for authored-template QA and the existing trusted gate.
// Calling this does not register a draft, admit a course, or create storage.
export function coachFormatGateFields(template){
 return template.fields.map((f,i)=>{
  const dependencies=[...new Set([f.ratingTarget,f.pairedWith].filter(Boolean))]
  return {id:f.id,kind:f.kind,...(f.requiresConsent?{requiresConsent:f.requiresConsent}:{}),...(dependencies.length?{requiresConfirmed:dependencies}:{}),
   ...(f.kind==='rating'?{min:f.min,max:f.max}:f.kind==='choice'?{options:f.choices}:f.kind==='review'?{reviewOf:template.fields.slice(0,i).filter(x=>x.kind!=='review'&&x.kind!=='consent').map(x=>x.id)}:{})}
 })
}
export function createCoachFormatDraftGate(binding){
 const template=resolveCoachFormatDraftTemplate(binding)
 if(!template)fail()
 const fields=coachFormatGateFields(template)
 return {binding:Object.fromEntries(ids.map(id=>[id,binding[id]])),gate:createCoachProtocolGate({sessionId:binding.protocolId,courseSessionId:binding.sessionId,fields})}
}
export function nextCoachFormatDraftField(state,binding){
 if(!same(state?.binding,binding))fail()
 const next=coachProtocolGateNext(state.gate),request=coachProtocolPendingRepair(state.gate)
 if(!next||!request||request.fieldId!==next.fieldId)return next
 const field=resolveCoachFormatDraftTemplate(binding)?.fields.find(f=>f.id===request.fieldId)
 const cue=courseFieldRepairCue(field,binding.locale,request.reason,request.action==='leave_open')
 return cue?{...next,repair:{...cue,attempt:request.attempt}}:next
}
export function transitionCoachFormatDraftGate(state,binding,event){
 if(!same(state?.binding,binding)||event?.coachId!==binding.coachId||event?.sessionId!==binding.protocolId||event?.courseSessionId!==binding.sessionId)fail()
 // The caller MUST construct events from authenticated transport/storage evidence.
 return {...state,gate:transitionCoachProtocolGate(state.gate,event)}
}
