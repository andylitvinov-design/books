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
export function resolveCoachFormatDraftTemplate(binding){
 if(!binding||!ids.every(id=>validId(binding[id]))||!['en','ru','es'].includes(binding.locale)||!PUBLIC_COACH_PERSONA_IDS.includes(binding.coachId))return null
 return coachFormatDraftTemplates().find(t=>t.programId===binding.programId&&t.sessionId===binding.sessionId&&t.variant===binding.variant&&t.templateVersion===binding.templateVersion&&t.sourceScenarioVersion===binding.scenarioVersion)||null
}
export function createCoachFormatDraftGate(binding){
 const template=resolveCoachFormatDraftTemplate(binding)
 if(!template)fail()
 const fields=template.fields.map((f,i)=>{
  const dependencies=[...new Set([f.ratingTarget,f.pairedWith].filter(Boolean))]
  return {id:f.id,kind:f.kind,...(f.requiresConsent?{requiresConsent:f.requiresConsent}:{}),...(dependencies.length?{requiresConfirmed:dependencies}:{}),
   ...(f.kind==='rating'?{min:f.min,max:f.max}:f.kind==='choice'?{options:f.choices}:f.kind==='review'?{reviewOf:template.fields.slice(0,i).filter(x=>x.kind!=='review'&&x.kind!=='consent').map(x=>x.id)}:{})}
 })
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
