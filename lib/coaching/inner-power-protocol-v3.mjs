// Pure authoring/evidence contract; the future trusted server must verify ownership,
// transcript provenance, consent, revisions and persistence. No live authorization.
import {innerPowerCourseBinding,innerPowerBoundSession} from './inner-power-session-scenarios.mjs'
export const INNER_POWER_EVIDENCE_VERSION='hh-inner-power-evidence-v3'
const locales=new Set(['en','ru','es'])
const fieldStatuses=new Set(['unanswered','candidate','confirmed','skipped','declined'])
const outcomes=new Set(['in_progress','paused','stopped','completed'])
const isText=x=>typeof x==='string'&&x.trim().length>0&&x.length<=4000
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
export function innerPowerEvidenceRecord(field,input,locale){
 if(!field||!input||input.fieldId!==field.id||!locales.has(locale)||input.locale!==locale||!fieldStatuses.has(input.status))return null
 const {status,value,sourceTurnId,confirmationTurnId}=input
 if(status==='unanswered'||status==='skipped'||status==='declined'){
  if(value!==null||sourceTurnId!==null||confirmationTurnId!==null)return null
 }else{
  if(!isText(sourceTurnId))return null
  if(status==='confirmed'&&(!isText(confirmationTurnId)||confirmationTurnId===sourceTurnId))return null
  if(status==='candidate'&&confirmationTurnId!==null)return null
  if(field.kind==='text'&&!isText(value))return null
  if(field.kind==='rating'&&(!Number.isInteger(value)||value<0||value>10))return null
  if(field.kind==='consent'&&typeof value!=='boolean')return null
  if(field.kind==='choice'&&!field.choices.includes(value))return null
  if(field.kind==='review'&&value!==true)return null
 }
 return {fieldId:field.id,locale,status,value,sourceTurnId,confirmationTurnId}
}
// status alone never proves a valid transcript turn or trusted clock. Caller must
// establish provenance; this checks shape, identity, gates and final review only.
export function validateInnerPowerProtocolDraft(binding,template,input){
 const scope=innerPowerCourseBinding(binding)
 if(!scope||!template||!input||!uuid(input.protocolId)||!Number.isSafeInteger(input.revision)||input.revision<0||
  input.courseId!==scope.courseId||input.runId!==scope.runId||input.coachId!==scope.coachId||input.locale!==scope.locale||
  input.templateVersion!==template.templateVersion||template.coachId!==scope.coachId||template.sessionId!==input.sessionId||
  !outcomes.has(input.outcome)||!Array.isArray(input.fields))return null
 const suffix=input.sessionId.replace(/^inner_power_/,'')
 if(!innerPowerBoundSession(scope,suffix,input.coachId,input.locale)||!template.stages.some(s=>s.id===input.stageId))return null
 const byId=new Map(template.fields.map(f=>[f.id,f])),records=new Map()
 for(const row of input.fields){
  if(records.has(row?.fieldId))return null
  const normalized=innerPowerEvidenceRecord(byId.get(row?.fieldId),row,scope.locale)
  if(!normalized)return null
  records.set(row.fieldId,normalized)
 }
 const confirmed=id=>records.get(id)?.status==='confirmed'&&records.get(id).value===true
 const actual=id=>records.get(id)?.status==='confirmed'?records.get(id).value:null
 for(const f of template.fields){
  const r=records.get(f.id)
  if(['candidate','confirmed'].includes(r?.status)&&f.requiresConsent&&!confirmed(f.requiresConsent))return null
 }
 const variant=actual('practice_variant')
 if(confirmed('practice_consent')&&!['imagery','external_anchor'].includes(variant))return null
 if(variant==='declined'&&[...records.values()].some(r=>byId.get(r.fieldId).requiresConsent==='practice_consent'&&['candidate','confirmed'].includes(r.status)))return null
 const stopped=actual('practice_status')==='stopped'
 if(stopped&&input.outcome!=='stopped')return null
 if(input.outcome==='completed'&&(!confirmed('session_consent')||!confirmed('summary_review')||
  input.stageId!=='return'||[...records.values()].some(r=>r.status==='candidate')||
  !['attempted','adapted','declined','not_attempted'].includes(actual('practice_status'))))return null
 // Return only normalized fields; arbitrary metadata and raw transcripts are excluded.
 return {version:INNER_POWER_EVIDENCE_VERSION,protocolId:input.protocolId,revision:input.revision,courseId:scope.courseId,runId:scope.runId,sessionId:input.sessionId,coachId:scope.coachId,locale:scope.locale,templateVersion:template.templateVersion,stageId:input.stageId,outcome:input.outcome,fields:[...records.values()]}
}
export function innerPowerResumeDecision(draft){
 if(!draft)return {action:'start_new',stageId:'contact'}
 if(draft.outcome==='stopped')return {action:'new_attempt_only',stageId:'contact',requiresFreshConsent:true}
 if(draft.outcome==='completed')return {action:'review_only',stageId:'return'}
 return {action:'offer_resume_or_new',stageId:draft.stageId,requiresFreshConsent:true}
}
// Never use this as a model input containing prior client fields. The only
// proposed free-transport continuation hint is a public stage ID; personal
// imagery is not approved for such transport.
export function innerPowerPublicResumeHint(draft){
 if(!draft||!['in_progress','paused'].includes(draft.outcome)||!['contact','continuity','consent','motif','dialogue','resource','integration','return'].includes(draft.stageId))return null
 return {stageId:draft.stageId,requiresFreshConsent:true}
}
