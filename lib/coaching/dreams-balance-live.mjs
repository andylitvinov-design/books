// Private live adaptation of the immutable original wheel. Use the established
// Clarity review reducer internally; no Clarity enrollment, clock or course credit.
import {DREAMS_INTRO_COPY,DREAMS_INTRO_SOURCE_RELEASE,DREAMS_INTRO_SOURCE_VERSION,dreamsIntroScenario} from './dreams-balance-intro.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {deriveClarityRelayReview,coachCourseProtocolRows,clarityDayOneReviewPrompt} from './coach-course-protocol-schema.mjs'
import {checkpointConfirmation} from './coach-course-question-binding.mjs'
import {protocolAnswerClass} from './coach-protocol-validation-gate.mjs'
import {compileCoachLivePrompt,coachLiveSessionLanguageInstruction} from './coach-live-prompt.mjs'
import {expressPersona} from './coach-express-intro.mjs'
import {lockedCoachSessionVoice,coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'
import {COACH_LIVE_BACKGROUND_INSTRUCTION,buildCoachBackgroundAccent} from './coach-background-director.mjs'
import {DREAMS_LIVE_SCHEMA,DREAMS_LIVE_TAG,isDreamsLiveJournalSource} from './express-analysis-journal-identity.mjs'
export {DREAMS_LIVE_SCHEMA,DREAMS_LIVE_TAG,isDreamsLiveJournalSource}
export const DREAMS_LIVE_MAX_MS=1200000
export const DREAMS_LIVE_SEGMENT_SECONDS=720
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v
const invalid=()=>{throw Error('DREAMS_LIVE_INVALID')}
export const dreamsLiveCoach=(id,locale)=>PUBLIC_COACH_PERSONA_IDS.includes(id)&&['ru','en'].includes(locale)&&Boolean(lockedCoachSessionVoice(id,locale))
export function normalizeDreamsLiveRecord(value){
 if(!exact(value,['schema','id','personaId','locale','sourceRelease','sourceVersion','startedAt','status','completedAt','turns'])||
  value.schema!==DREAMS_LIVE_SCHEMA||!uuid.test(value.id)||!dreamsLiveCoach(value.personaId,value.locale)||
  value.sourceRelease!==DREAMS_INTRO_SOURCE_RELEASE||value.sourceVersion!==DREAMS_INTRO_SOURCE_VERSION||!iso(value.startedAt)||
  !['draft','reviewed','superseded'].includes(value.status)||
  (value.status==='reviewed'?(!iso(value.completedAt)||value.completedAt<value.startedAt):value.completedAt!==null)||
  !Array.isArray(value.turns)||value.turns.length>220)invalid()
 const turns=value.turns.map(row=>{
  if(!exact(row,['role','content','coachId','visitId'])||!['assistant','user','boundary'].includes(row.role)||
   !dreamsLiveCoach(row.coachId,value.locale)||!uuid.test(row.visitId)||typeof row.content!=='string'||
   (row.role==='boundary'?row.content!=='':!row.content.trim())||row.content!==row.content.trim()||row.content.length>4096||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(row.content))invalid()
  return {role:row.role,content:row.content,coachId:row.coachId,visitId:row.visitId}
 })
 const record={schema:DREAMS_LIVE_SCHEMA,id:value.id,personaId:value.personaId,locale:value.locale,sourceRelease:DREAMS_INTRO_SOURCE_RELEASE,sourceVersion:DREAMS_INTRO_SOURCE_VERSION,startedAt:value.startedAt,status:value.status,completedAt:value.completedAt,turns}
 if(JSON.stringify(record).length>20000)invalid()
 return record
}
export function newDreamsLiveRecord({id,personaId,locale,startedAt}){
 return normalizeDreamsLiveRecord({schema:DREAMS_LIVE_SCHEMA,id,personaId,locale,sourceRelease:DREAMS_INTRO_SOURCE_RELEASE,sourceVersion:DREAMS_INTRO_SOURCE_VERSION,startedAt,status:'draft',completedAt:null,turns:[]})
}
export function dreamsLiveJournalText(record){return JSON.stringify(normalizeDreamsLiveRecord(record))}
export function readDreamsLiveJournal(row){
 if(!isDreamsLiveJournalSource(row)||row.kind!=='note'||row.goalId!==null||row.material!==undefined||row.nativeDraft!==undefined||
  !Number.isSafeInteger(row.revision)||row.revision<1||row.tags?.length!==1||row.tags[0]!==DREAMS_LIVE_TAG)return null
 try{
  const record=normalizeDreamsLiveRecord(JSON.parse(row.text))
  return record.id===row.id&&record.locale===row.locale&&dreamsLiveJournalText(record)===row.text?record:null
 }catch{return null}
}
// Only the relay's completed, microphone-gated upstream observations call this.
// No client-supplied transcript, text packet or course-run ID is accepted.
export function appendDreamsLiveObserved(record,rows,visitId){
 const p=normalizeDreamsLiveRecord(record)
 if(p.status!=='draft'||!uuid.test(visitId)||!Array.isArray(rows)||rows.length>2)invalid()
 const turns=rows.filter(r=>r?.rejected!==true&&typeof r?.text==='string'&&r.text.trim()).map(r=>{
  if(!['client','coach'].includes(r.role))invalid()
  return {role:r.role==='client'?'user':'assistant',content:r.text.trim(),coachId:p.personaId,visitId}
 })
 // A dropped or interrupted caption must never make two unrelated turns adjacent.
 if(rows.some(r=>r?.rejected===true))return normalizeDreamsLiveRecord({...p,turns:[...p.turns,{role:'boundary',content:'',coachId:p.personaId,visitId}]})
 return normalizeDreamsLiveRecord({...p,turns:[...p.turns,...turns]})
}
export function assertDreamsLiveTemplate(template){
 if(template?.sessionId!=='clarity_day_1'||template.releaseId!==DREAMS_INTRO_SOURCE_RELEASE||template.schemaVersion!==DREAMS_INTRO_SOURCE_VERSION||
  template.templateVersion!==DREAMS_INTRO_SOURCE_VERSION||template.durationSeconds!==1200)invalid()
 for(const locale of ['ru','en','es']){
  const scenario=dreamsIntroScenario(locale)
  if(!scenario||scenario.fields.some(field=>template.fields?.find(f=>f.id===field.id)?.question?.[locale]!==field.question))invalid()
 }
 return template
}
export function dreamsLiveProjection(record,template){
 const p=normalizeDreamsLiveRecord(record),t=assertDreamsLiveTemplate(template)
 const turns=p.turns.map(r=>r.role==='boundary'?{...r,role:'assistant',interrupted:true,authorPersonaId:r.coachId}:{...r,...(r.role==='assistant'?{authorPersonaId:r.coachId}:{})})
 const review=deriveClarityRelayReview('clarity_day_1',turns,-1,DREAMS_INTRO_SOURCE_RELEASE,t)
 const rows=coachCourseProtocolRows('clarity_day_1',turns,review,p.locale,{scenarioVersion:DREAMS_INTRO_SOURCE_VERSION,dialogueRelease:DREAMS_INTRO_SOURCE_RELEASE,template:t})
 const byId=new Map(rows.map(r=>[r.id,r])),fields=dreamsIntroScenario(p.locale).fields
 const completeField=f=>{
  const row=byId.get(f.id)
  if(row?.status!=='confirmed')return false
  if(f.id==='balance_consent')return row.methodDecision==='accepted'
  if(f.id==='balance_review'||f.id==='reviewed_summary')return row.reviewDecision==='accepted'
  if(f.kind==='rating')return Number.isInteger(row.current)&&row.current>=0&&row.current<=10
  return typeof row.quote==='string'&&Boolean(row.quote.trim())
 }
 const missing=fields.filter(f=>f.required&&!completeField(f))
 const latestReview=rows.reduce((n,r)=>Math.max(n,r.confirmationTurnIndex??r.turnIndex??-1),-1)
 const end=p.turns.slice(-3),copy=DREAMS_INTRO_COPY[p.locale]
 const spokenFinish=end.length===3&&p.turns.length-3>latestReview&&end[0].role==='assistant'&&end[0].content===copy.finishQuestion&&
  end[1].role==='user'&&protocolAnswerClass(end[1].content)==='affirm'&&end[2].role==='assistant'&&end[2].content===copy.thanks&&
  end.every(r=>r.visitId===end[0].visitId&&r.coachId===end[0].coachId)
 const next=missing[0]??null
 return {readyToSave:missing.length===0&&spokenFinish,missing:missing.map(f=>f.id),nextField:next?.id??null,
  confirmed:fields.filter(completeField).map(f=>f.id),rows,review,
  nextQuestion:next?.id==='balance_review'||next?.id==='reviewed_summary'?clarityDayOneReviewPrompt(next.id,rows,p.locale,false,'clarity_day_1',DREAMS_INTRO_SOURCE_RELEASE,t):next?.question??copy.finishQuestion}
}
export function dreamsLiveCompletion(record,template){
 try{return record?.status==='reviewed'&&dreamsLiveProjection(record,template).readyToSave===true}catch{return false}
}
// The provider receives only the pinned questions, current field status and
// next authorized review prompt. Do not replay raw saved conversations.
export function dreamsLivePrompt(record,template,skillInstruction,voiceDeliveryProfile){
 const p=normalizeDreamsLiveRecord(record)
 if(p.status!=='draft'||typeof skillInstruction!=='string'||!skillInstruction.trim())invalid()
 const progress=dreamsLiveProjection(p,template),voice=lockedCoachSessionVoice(p.personaId,p.locale),scenario=dreamsIntroScenario(p.locale),copy=DREAMS_INTRO_COPY[p.locale]
 const questions=scenario.fields.map(f=>f.id+': '+f.question).join(' | ')
 return compileCoachLivePrompt({
  personality:['Selected Holistic House AI coach. '+(expressPersona(p.personaId)?.style||'Natural and attentive.')],
  behavior:[skillInstruction],
  dialogue:[COACH_LIVE_BACKGROUND_INSTRUCTION,'After each actual human answer, acknowledge its meaning empathetically, then ask at most one relevant question. Use the exact registered question when binding evidence. Never label unverified answers as saved.'],
  speech:[coachLiveSessionLanguageInstruction(p.locale),coachLiveVocalDelivery(p.personaId,p.locale,voice,'coaching',voiceDeliveryProfile)],
  scenario:['Original life balance wheel, 20-minute introductory coaching conversation, release '+DREAMS_INTRO_SOURCE_RELEASE+'. Explore situation, life balance, needs, support and integration. Respect refusal and corrections. Eight separate current 0–10 ratings; never infer a desired rating.'],
  protocol:['Exact authored questions: '+questions,'For substantive evidence use the exact registered question, actual client answer, literal checkpoint confirmation and explicit assent. Example confirmation format: '+checkpointConfirmation(scenario.fields[0].question,p.locale==='ru'?'Пример ответа':'Example answer',p.locale)+'. Replace the example with the actual question and words. Keep the registered question and confirmation exact; never supply a client answer yourself. Ask consent once before the eight ratings. The application validates each answer and its review. A correction reopens dependent reviews.','Confirmed field IDs only: '+(progress.confirmed.join(', ')||'none')+'. Outstanding required fields: '+(progress.missing.join(', ')||'none')+'.'],
  tools:['No provider tool may persist or complete a session. Server-observed captions and owner-reviewed archive are authoritative. Background cues never count as client speech or consent.'],
  guardrails:['Do not request contact information, passwords, diagnoses, or details not needed for this conversation. Do not promise treatment, infer feelings, pressure a client to answer, or continue after a request to stop. Acute danger takes priority; encourage appropriate human help.'],
  startFinish:[p.turns.length?'Continuation has already been explicitly chosen in the application. Briefly acknowledge the choice and proceed, without asking again whether to continue or restart. Do not replay earlier personal answers.':'The explicit start has already been selected. Briefly establish contact and ask the first substantive question without another general confirmation.',
   'Next unresolved checkpoint: '+(progress.nextQuestion||'Follow the next verified checkpoint.'),
   'Only when the core review is complete, ask exactly: '+copy.finishQuestion+' Wait for one clear affirmative answer, then say exactly: '+copy.thanks+' No further question. If the client stops early, respect it without claiming completion.']
 })
}
export function dreamsLiveBackground(record,template){
 const p=dreamsLiveProjection(record,template)
 if(p.readyToSave)return null
 const base=buildCoachBackgroundAccent({fieldRepair:p.nextField?{fieldId:p.nextField,action:'clarify',reason:'insufficient'}:null})
 const next=p.nextQuestion
 if(!next||next.length>520)return base
 const cue=(base?base+' ':'')+'At the next natural transition, use the outstanding registered question: '+next
 return cue.length<=620?cue:next.length<=540?'At the next natural transition, use exactly: '+next:base
}
