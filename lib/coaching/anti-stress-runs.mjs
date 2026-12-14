import {antiStressTraversalLedger,antiStressTraversalTurns} from './anti-stress-session-recovery.mjs'
import {antiStressObservedBatch,antiStressPendingBatch,antiStressLiveFieldAnswer} from './anti-stress-observed-review.mjs'
// Internal domain for a separately authorized course run. No enrollment,
// payment, model or browser input may construct a trusted event directly.
import {ANTI_STRESS_PROGRAM_ID,ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {ANTI_STRESS_VERSION,antiStressScenario,antiStressDirective,antiStressResult,antiStressProtocolRows} from './anti-stress-course.mjs'
import {createAntiStressCourseClock,validateAntiStressCourseClock,advanceAntiStressCourseClock,antiStressClockSummary,antiStressClockResumeTime,antiStressClockNewDailyClaims,ANTI_STRESS_CLOCK_MAX_GAP_MS,ANTI_STRESS_LOGICAL_SESSION_MS} from './anti-stress-clock.mjs'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const validId=v=>typeof v==='string'&&uuid.test(v)
const stamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000
const fail=(code='ANTI_STRESS_RUN_INVALID')=>{throw Error(code)}
export function antiStressRunTemplate(run,sessionId){
 return run.protocolTemplates?.[ANTI_STRESS_SESSION_IDS.indexOf(sessionId)]
}
export function createAntiStressRun({id,protocolIds,createdAt,access,sharedAllowance=false,groundTemplateVersion,protocolTemplates}){
 if(sharedAllowance&&access!=='free')fail()
 return validateAntiStressRun({version:1,id,programId:ANTI_STRESS_PROGRAM_ID,programType:'therapy',scenarioVersion:ANTI_STRESS_VERSION,...(groundTemplateVersion===undefined?{}:{groundTemplateVersion}),...(protocolTemplates===undefined?{}:{protocolTemplates}),protocolIds:[...protocolIds],createdAt,access,clock:createAntiStressCourseClock({dailyPolicy:sharedAllowance?'shared_allowance':access})})
}
export function validateAntiStressRun(run){
 if(!run||run.version!==1||!validId(run.id)||run.programId!==ANTI_STRESS_PROGRAM_ID||run.programType!=='therapy'||run.scenarioVersion!==ANTI_STRESS_VERSION||!stamp(run.createdAt)||!['free','paid'].includes(run.access)||!Array.isArray(run.protocolIds)||run.protocolIds.length!==3||run.protocolIds.some(id=>!validId(id)||id===run.id)||new Set(run.protocolIds).size!==3)fail()
 if(run.groundTemplateVersion!==undefined&&!antiStressScenario(ANTI_STRESS_SESSION_IDS[0],'en',{version:run.groundTemplateVersion}))fail()
 if(run.protocolTemplates!==undefined&&(!Array.isArray(run.protocolTemplates)||run.protocolTemplates.length!==3||
    ANTI_STRESS_SESSION_IDS.some((sid,i)=>{
     const t=run.protocolTemplates[i]
     return !t||t.sessionId!==sid||t.programType!=='therapy'||!t.templateVersion||t.durationSeconds!==900||
      t.schemaVersion!==antiStressScenario(sid,'en',{version:i===0?run.groundTemplateVersion:undefined})?.version
    })))fail()
 if(run.recovery!==undefined&&(!run.recovery||typeof run.recovery!=='object'||!/^\d{1,16}\.[a-f0-9]{64}$/.test(run.recovery.proof)||
    !['start','continue','restart'].includes(run.recovery.mode)||!run.protocolIds.includes(run.recovery.protocolId)||
    typeof run.recovery.personaId!=='string'||!run.recovery.personaId||
    !(run.recovery.consentRevision===null||Number.isSafeInteger(run.recovery.consentRevision)&&run.recovery.consentRevision>=0)))fail()
 if(run.traversals!==undefined&&(!run.traversals||typeof run.traversals!=='object'||Array.isArray(run.traversals)||
    Object.entries(run.traversals).some(([sid,value])=>!ANTI_STRESS_SESSION_IDS.includes(sid)||!value||
     !(value.afterTurnId===null||typeof value.afterTurnId==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(value.afterTurnId))||
     !Array.isArray(value.previousEvidenceIds)||value.previousEvidenceIds.length>200||
     value.previousEvidenceIds.some(id=>typeof id!=='string'||!id||id.length>256))))fail()
 validateAntiStressCourseClock(run.clock)
 if((run.clock.dailyPolicy==='paid')!==(run.access==='paid'))fail()
 for(const d of run.clock.days){
  if(d.protocolId!==null&&d.protocolId!==run.protocolIds[d.day-1])fail()
  if(d.segments.some(s=>s.startedAt<run.createdAt))fail()
 }
 return run
}
export function antiStressRunBinding(run,sessionId,protocolId){
 validateAntiStressRun(run)
 const index=ANTI_STRESS_SESSION_IDS.indexOf(sessionId)
 if(index<0||run.protocolIds[index]!==protocolId)fail('ANTI_STRESS_RUN_CONFLICT')
 return {courseRunId:run.id,programId:run.programId,programType:run.programType,scenarioVersion:antiStressScenario(sessionId,'en',{version:index===0?run.groundTemplateVersion:undefined}).version,...(run.protocolTemplates?{templateVersion:run.protocolTemplates[index].templateVersion}:{}),sessionId,protocolId,number:index+1,time:antiStressClockResumeTime(run.clock,index+1,protocolId)}
}
export function advanceAntiStressRun(run,event){
 validateAntiStressRun(run)
 if(!event||event.courseRunId!==run.id||!stamp(event.atMs)||event.atMs<run.createdAt||![1,2,3].includes(event.day)||event.protocolId!==run.protocolIds[event.day-1]||event.sessionId!==ANTI_STRESS_SESSION_IDS[event.day-1])fail('ANTI_STRESS_RUN_CONFLICT')
 return validateAntiStressRun({...run,clock:advanceAntiStressCourseClock(run.clock,event)})
}
export function antiStressRunSummary(run){
 validateAntiStressRun(run)
 const s=antiStressClockSummary(run.clock)
 return {id:run.id,programId:run.programId,programType:run.programType,scenarioVersion:run.scenarioVersion,access:run.access,status:s.complete?'completed':s.days.every(d=>d.status==='not_started')?'ready':'in_progress',revision:s.revision,totalElapsedMs:s.totalElapsedMs,currentDay:s.currentDay,days:s.days.map((d,i)=>({...d,sessionId:ANTI_STRESS_SESSION_IDS[i],protocolId:run.protocolIds[i],...(run.protocolTemplates?{templateVersion:run.protocolTemplates[i].templateVersion}:{}),...(i===0&&run.groundTemplateVersion?{scenarioVersion:run.groundTemplateVersion}:{})}))}
}
export function antiStressRunNewDailyClaims(before,after){
 validateAntiStressRun(after)
 if(before){validateAntiStressRun(before);if(before.id!==after.id||before.access!==after.access||before.createdAt!==after.createdAt||before.groundTemplateVersion!==after.groundTemplateVersion||ANTI_STRESS_SESSION_IDS.some(sid=>antiStressRunTemplate(before,sid)?.templateVersion!==antiStressRunTemplate(after,sid)?.templateVersion)||before.protocolIds.some((id,i)=>id!==after.protocolIds[i]))fail('ANTI_STRESS_RUN_CONFLICT')}
 return antiStressClockNewDailyClaims(before?.clock??null,after.clock)
}
// Reviewed rows must originate from an authenticated, exact-run ledger reader.
// Never accept client-supplied reviewed flags as authoritative provenance.
export function antiStressBoundProtocol(run,sessionId,protocolId,ledger,locale='en'){
 const binding=antiStressRunBinding(run,sessionId,protocolId)
 if(!ledger||ledger.courseRunId!==run.id||ledger.protocolId!==protocolId||ledger.sessionId!==sessionId||ledger.scenarioVersion!==binding.scenarioVersion||!Array.isArray(ledger.rows))fail('ANTI_STRESS_LEDGER_CONFLICT')
 const options={version:binding.scenarioVersion,template:antiStressRunTemplate(run,sessionId)}
 const rows=antiStressProtocolRows(sessionId,ledger.rows,locale,options)
 const pending=ledger.pendingFieldIds??[]
 const finalization=ledger.finalization??null
 if(finalization&&(!reviewToken(finalization.eventId)||!stamp(finalization.atMs)||
    finalization.revision!==ledger.revision||binding.time?.status!=='time_limit'||pending.length))fail('ANTI_STRESS_LEDGER_CONFLICT')
 if(!Array.isArray(pending)||pending.length>3||new Set(pending).size!==pending.length||pending.some(id=>!rows.some(row=>row.fieldId===id)))fail('ANTI_STRESS_LEDGER_CONFLICT')
 return {binding,finalization,rows:rows.map(row=>row.status==='not_explored'&&pending.includes(row.fieldId)?{...row,status:'needs_confirmation'}:row),
  result:antiStressResult(sessionId,ledger.rows,locale,options)}
}
// This is the server-owned Director adapter. Actual consent/clock come from
// persisted observations. The trusted safety classifier must supply context.
// No elapsed time or sessionConsent from a browser/model can override binding.
export function antiStressRunDirective(run,sessionId,protocolId,ledger,context={},locale='en'){
 const {binding,rows}=antiStressBoundProtocol(run,sessionId,protocolId,ledger,locale)
 const consent=rows.find(r=>r.fieldId==='practice_consent'&&r.status==='confirmed')?.value
 const practiceStatus=rows.find(r=>r.fieldId==='practice_status'&&r.status==='confirmed')?.value
 const resolvedFieldIds=rows.filter(r=>r.status==='confirmed'||r.status==='skipped').map(r=>r.fieldId)
 const time=binding.time
 return antiStressDirective(sessionId,{template:antiStressRunTemplate(run,sessionId),scenarioVersion:binding.scenarioVersion,safetyState:context.safetyState,clientRequest:context.clientRequest,distressIncreased:context.distressIncreased,
  connected:context.connected===true,paused:time?.status==='paused',sessionConsent:time?'accepted':undefined,practiceConsent:consent,practiceStatus,resolvedFieldIds,elapsedSeconds:time?.elapsedSeconds},locale)
}

// Only an internal verified provider/Director adapter may construct these events.
// No browser/model-supplied confirmation flags. Corrections append history.
const reviewToken=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(v)
const rejectReview=()=>fail('ANTI_STRESS_REVIEW_CONFLICT')
// A batch is bound to its acknowledgement turn and shares that turn's
// revision. Historical single-field reviews keep their separate revisions.
export function antiStressObservationRevision(turns,reviews){
 return turns.length+reviews.filter(review=>review.kind!=='review_batch').length
}
export function appendAntiStressObservation(run,sessionId,protocolId,prior,event){
 const binding=antiStressRunBinding(run,sessionId,protocolId),day=run.clock.days[binding.number-1]
 const scope={courseRunId:run.id,sessionId,protocolId,scenarioVersion:binding.scenarioVersion}
 const matches=o=>o&&Object.entries(scope).every(([k,v])=>o[k]===v)
 if(!matches(event)||!stamp(event.atMs)||!reviewToken(event.eventId)||!['turn','review','review_batch'].includes(event.kind))rejectReview()
 const state=prior??{...scope,revision:0,turns:[],reviews:[],rows:[]}
 if(!matches(state)||!Array.isArray(state.turns)||!Array.isArray(state.reviews)||!Array.isArray(state.rows)||state.revision!==antiStressObservationRevision(state.turns,state.reviews))rejectReview()
 const history=[...state.turns,...state.reviews],seen=history.find(x=>x.eventId===event.eventId)
 if(seen){if(JSON.stringify(seen)!==JSON.stringify(event))rejectReview();return state}
 if(state.finalization||event.expectedRevision!==state.revision||state.revision>=4000)rejectReview()
 const seg=day.segments.find(x=>x.segmentId===event.segmentId&&x.connectionId===event.connectionId&&x.coachId===event.coachId)
 if(!seg||event.atMs<seg.startedAt||event.atMs>seg.observedAt||history.some(x=>x.atMs>event.atMs))rejectReview()
 if(event.kind==='turn'){
  if(event.proof!=='server_observed_final_turn'||!reviewToken(event.turnId)||!['client','coach'].includes(event.role)||typeof event.text!=='string'||!event.text.trim()||event.text.length>8000||state.turns.some(x=>x.turnId===event.turnId))rejectReview()
  return {...state,revision:state.revision+1,turns:[...state.turns,{...event}]}
 }
 if(event.kind==='review_batch'){
  const batch=antiStressObservedBatch({sessionId,template:antiStressRunTemplate(run,sessionId),scenarioVersion:binding.scenarioVersion,locale:event.locale,turns:antiStressTraversalTurns(run,sessionId,state),decision:true})
  if(!batch||Object.entries(batch).some(([key,value])=>JSON.stringify(value)!==JSON.stringify(event[key]))||
    state.reviews.some(review=>review.confirmationTurnId===batch.confirmationTurnId))rejectReview()
  const sourceTurnIds=[batch.questionTurnId,batch.answerTurnId,batch.echoTurnId,batch.confirmationTurnId]
  const rows=batch.fields.map(field=>({...field,scenarioVersion:scope.scenarioVersion,reviewed:true,
   evidenceId:event.eventId+':'+field.fieldId,sourceTurnIds,coachId:event.coachId,confirmedAt:event.atMs}))
  return {...state,reviews:[...state.reviews,{...event}],
   rows:[...state.rows.filter(row=>!rows.some(next=>next.fieldId===row.fieldId)),...rows]}
 }
 const field=antiStressScenario(sessionId,'en',{version:binding.scenarioVersion,template:antiStressRunTemplate(run,sessionId)}).fields.find(f=>f.id===event.fieldId)
 if(!field||event.proof!=='server_observed_explicit_field_review'||!['confirmed','skipped'].includes(event.status)||event.role!=='client')rejectReview()
 const question=state.turns.find(x=>x.turnId===event.questionTurnId),answer=state.turns.find(x=>x.turnId===event.answerTurnId),ack=state.turns.find(x=>x.turnId===event.confirmationTurnId)
 if(!question||question.role!=='coach'||!answer||answer.role!=='client'||!ack||ack.role!=='client'||answer===ack||question.atMs>answer.atMs||answer.atMs>ack.atMs||ack.atMs>event.atMs||ack.segmentId!==event.segmentId||state.reviews.some(x=>x.confirmationTurnId===ack.turnId))rejectReview()
 // The trusted adapter must bind the acknowledged question/value; raw model
 // guesses are not evidence. This reducer does not infer semantic agreement.
 const v=event.value,valid=field.kind==='rating'?Number.isInteger(v)&&v>=0&&v<=10:field.kind==='choice'?field.choices.includes(v):typeof v==='string'&&v.trim().length>0&&v.length<=2000
 if(event.status==='confirmed'?!valid:v!==null)rejectReview()
 const row={fieldId:field.id,scenarioVersion:scope.scenarioVersion,status:event.status,value:v,reviewed:true,evidenceId:event.eventId,sourceTurnIds:[question.turnId,answer.turnId,ack.turnId],coachId:event.coachId,confirmedAt:event.atMs}
 return {...state,revision:state.revision+1,reviews:[...state.reviews,{...event}],rows:[...state.rows.filter(x=>x.fieldId!==field.id),row]}
}

// Owner decisions have their own provenance. A typed correction is not a
// transcript quote and cannot change a deterministic consent or safety field.
export function applyAntiStressOwnerBatch(run,sessionId,protocolId,state,action){
 const binding=antiStressRunBinding(run,sessionId,protocolId)
 const {courseRunId,scenarioVersion}=binding
 if(!state||state.courseRunId!==courseRunId||state.sessionId!==sessionId||state.protocolId!==protocolId||
    state.scenarioVersion!==scenarioVersion||!reviewToken(action?.eventId)||!stamp(action.atMs)||
    !Array.isArray(state.turns)||!Array.isArray(state.reviews)||!Array.isArray(state.rows)||
    state.revision!==antiStressObservationRevision(state.turns,state.reviews))rejectReview()
 const receipt={eventId:action.eventId,batchId:action.batchId,expectedRevision:action.expectedRevision,decisions:action.decisions}
 const replay=state.reviews.find(review=>review.eventId===action.eventId)
 if(replay){
  if(replay.kind!=='owner_batch'||
    Object.entries(receipt).some(([key,value])=>JSON.stringify(replay[key])!==JSON.stringify(value)))rejectReview()
  return state
 }
 const active=antiStressTraversalLedger(run,sessionId,state)
 const day=run.clock.days[binding.number-1],batch=antiStressPendingBatch({...state,pendingFieldIds:active.pendingFieldIds,pendingEchoTurnId:active.pendingEchoTurnId},antiStressRunTemplate(run,sessionId))
 if(state.finalization||!['paused','time_limit'].includes(day.status)||state.revision!==action.expectedRevision||state.revision>=4000||
    [...state.turns,...state.reviews].some(entry=>entry.eventId===action.eventId||entry.atMs>action.atMs)||
    !batch||batch.echoTurnId!==action.batchId||!Array.isArray(action.decisions)||action.decisions.length!==batch.fields.length)rejectReview()
 const decisions=new Map(action.decisions.map(decision=>[decision?.fieldId,decision]))
 if(decisions.size!==batch.fields.length)rejectReview()
 const scenario=antiStressScenario(sessionId,batch.locale,{version:scenarioVersion,template:antiStressRunTemplate(run,sessionId)})
 if(!scenario)rejectReview()
 const rows=batch.fields.map(field=>{
  const entry=decisions.get(field.fieldId)
  const decision=entry?.decision
  if(!['confirm','skip','correct'].includes(decision)||Object.keys(entry).some(key=>!['fieldId','decision','value'].includes(key)))rejectReview()
  const correction=typeof entry.value==='string'?entry.value.trim():null
  if(decision==='correct'?(!correction||correction.length>2000):entry.value!==undefined)rejectReview()
  // A newly confirmed legacy pending batch is new evidence too. Replay above
  // remains immutable; an invalid old candidate may still be explicitly skipped.
  if(decision!=='skip'&&antiStressLiveFieldAnswer(scenario.fields.find(row=>row.id===field.fieldId),decision==='correct'?correction:field.value,batch.locale).status!=='valid')rejectReview()
  return {fieldId:field.fieldId,scenarioVersion,status:decision==='skip'?'skipped':'confirmed',
   value:decision==='correct'?correction:decision==='confirm'?field.value:null,reviewed:true,
   origin:'owner_batch_review',evidenceId:action.eventId+':'+field.fieldId,sourceTurnIds:decision==='correct'?[]:[batch.answerTurnId,batch.echoTurnId],
   coachId:batch.coachId,confirmedAt:action.atMs}
 })
 const review={...receipt,kind:'owner_batch',proof:'authenticated_owner_batch_review',atMs:action.atMs}
 return {...state,revision:state.revision+1,pendingFieldIds:[],pendingEchoTurnId:null,reviews:[...state.reviews,review],
  rows:[...state.rows.filter(row=>!decisions.has(row.fieldId)),...rows]}
}

// The archived protocol is the existing encrypted row at its final revision.
export function finalizeAntiStressProtocol(run,sessionId,protocolId,prior,action){
 const binding=antiStressRunBinding(run,sessionId,protocolId)
 const {courseRunId,scenarioVersion}=binding
 if(binding.time?.status!=='time_limit'||!reviewToken(action?.eventId)||!stamp(action.atMs))rejectReview()
 const scope={courseRunId,sessionId,protocolId,scenarioVersion}
 const original=prior??{...scope,revision:0,turns:[],reviews:[],rows:[],pendingFieldIds:[]}
 const active=antiStressTraversalLedger(run,sessionId,original)
 const state={...original,pendingFieldIds:active.pendingFieldIds??[],pendingEchoTurnId:active.pendingEchoTurnId??null}
 const {finalization}=antiStressBoundProtocol(run,sessionId,protocolId,state)
 if(!Array.isArray(state.turns)||!Array.isArray(state.reviews)||state.revision!==antiStressObservationRevision(state.turns,state.reviews))rejectReview()
 if(finalization)return original
 const completedAt=run.clock.days[binding.number-1].segments.at(-1)?.observedAt
 if(state.pendingFieldIds?.length||state.revision!==action.expectedRevision||state.revision>=4000||
    !stamp(completedAt)||completedAt>action.atMs||
    [...state.turns,...state.reviews].some(item=>item.eventId===action.eventId||item.atMs>action.atMs))rejectReview()
 const receipt={eventId:action.eventId,revision:state.revision+1,atMs:action.atMs}
 return {...state,revision:receipt.revision,finalization:receipt,
  reviews:[...state.reviews,{...receipt,kind:'finalize_protocol',proof:'authenticated_owner_finalize'}]}
}
export function antiStressFinalProtocolEntries(report,skippedLabel){
 if(!report?.finalization)return []
 return report.rows.filter(row=>row.status==='confirmed'||row.status==='skipped')
  .map(row=>({question:row.label,answer:row.status==='skipped'?skippedLabel:String(row.value)}))
}

// Independent meditation artifact; never overwrite client edits on projection.
export function antiStressMeditationArtifact(run,protocolId,ledger,prior,action,locale='en'){
 const sid=ANTI_STRESS_SESSION_IDS[0],report=antiStressBoundProtocol(run,sid,protocolId,ledger,locale),draft=report.result.meditation
 const scope={courseRunId:run.id,protocolId,sessionId:sid,scenarioVersion:report.binding.scenarioVersion}
 const ready=run.clock.days[0].status==='time_limit'&&draft?.status==='draft'
 const bad=()=>fail('ANTI_STRESS_MEDITATION_CONFLICT')
 const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=12000
 if(prior&&(!Object.entries(scope).every(([k,v])=>prior[k]===v)||!Number.isSafeInteger(prior.revision)||prior.revision<1||!['draft','saved','declined'].includes(prior.status)||!Array.isArray(prior.sourceEvidenceIds)||!['en','ru','es'].includes(prior.language)||!(prior.status==='declined'?prior.body===null:valid(prior.body))))bad()
 const current=ready&&prior&&JSON.stringify(prior.sourceEvidenceIds)===JSON.stringify(draft.sourceEvidenceIds)&&Array.isArray(prior.gateEvidenceIds)&&JSON.stringify(prior.gateEvidenceIds)===JSON.stringify(draft.gateEvidenceIds)
 if(action?.type==='availability')return !prior&&ready?{eligible:true,reviewRevision:ledger.revision}:null
 if(action?.type==='view')return !prior?null:prior.status==='declined'?{...scope,status:'declined',revision:prior.revision,body:null}:current?prior:{...scope,status:'needs_review',revision:prior.revision,body:null}
 if(!action||!stamp(action.atMs)||action.expectedRevision!==(prior?.revision??0))bad()
 if(action.type==='create'||action.type==='owner_request'){
  if(prior||!ready)bad()
  if(action.type==='create'&&(action.safeClosureVerified!==true||action.storageConsentVerified!==true))bad()
  // This separate post-session request records the owner's present choice,
  // not a clinical safety assessment or a trusted closure receipt.
  if(action.type==='owner_request'&&(action.ownerConfirmed!==true||action.storageConsent!==true||action.readyToRead!==true||!Number.isSafeInteger(ledger.revision)||ledger.revision<1||action.expectedReviewRevision!==ledger.revision))bad()
  return {...scope,revision:1,status:'draft',origin:action.type==='owner_request'?'owner_requested_after_session':'trusted_closure',title:draft.title,body:draft.body,language:draft.language,sourceEvidenceIds:[...draft.sourceEvidenceIds],gateEvidenceIds:[...draft.gateEvidenceIds],createdAt:action.atMs,updatedAt:action.atMs}
 }
 if(!prior||action.atMs<prior.updatedAt)bad()
 if(action.type==='decline')return {...prior,revision:prior.revision+1,status:'declined',body:null,updatedAt:action.atMs}
 if(action.type!=='save'||!current||prior.status==='declined'||!valid(action.body))bad()
 return {...prior,revision:prior.revision+1,status:'saved',body:action.body.trim(),updatedAt:action.atMs}
}

// Recovery uses server time, never guesses a disconnect, completion or consent.
export function expireAntiStressRunObservation(run,atMs){
 validateAntiStressRun(run)
 if(!stamp(atMs)||(run.clock.lastEventAt!==null&&atMs<run.clock.lastEventAt))fail('ANTI_STRESS_RUN_CONFLICT')
 const day=run.clock.days.find(d=>d.status==='active')
 if(!day)return run
 const segment=day.segments.at(-1)
 if(atMs-segment.observedAt<=ANTI_STRESS_CLOCK_MAX_GAP_MS)return run
 return advanceAntiStressRun(run,{courseRunId:run.id,sessionId:ANTI_STRESS_SESSION_IDS[day.day-1],expectedRevision:run.clock.revision,day:day.day,protocolId:day.protocolId,segmentId:segment.segmentId,connectionId:segment.connectionId,type:'lost_observation',atMs,evidence:'server_observed_stop'})
}
// A credential budget is not authorization or a connection receipt.
// Caller must reserve the latest possible expiry under the account-wide
// mint lock before issuing any token, including failed/ambiguous responses.
export function antiStressRunCredentialWindow(run,{sessionId,protocolId,now,previousCredentialExpiresAt,allowanceExpiresAtMs=null}={}){
 const binding=antiStressRunBinding(run,sessionId,protocolId)
 if(!stamp(now)||now<run.createdAt||(run.clock.lastEventAt!==null&&now<run.clock.lastEventAt))fail('ANTI_STRESS_RUN_CONFLICT')
 const current=run.clock.days.find(d=>d.status!=='time_limit')
 if(!current||current.day!==binding.number||current.status==='active')fail('ANTI_STRESS_RUN_CONFLICT')
 if(previousCredentialExpiresAt!==null&&(!stamp(previousCredentialExpiresAt)||previousCredentialExpiresAt>now))fail('ANTI_STRESS_CREDENTIAL_BUSY')
 const last=run.clock.days.flatMap(d=>d.segments).at(-1)
 if(last&&(previousCredentialExpiresAt===null||previousCredentialExpiresAt<last.observedAt))fail('ANTI_STRESS_CREDENTIAL_BUSY')
 if(allowanceExpiresAtMs!==null&&(run.access!=='free'||!stamp(allowanceExpiresAtMs)||allowanceExpiresAtMs<=now))fail('ANTI_STRESS_RUN_CONFLICT')
 const remainingMs=Math.min(ANTI_STRESS_LOGICAL_SESSION_MS-current.elapsedMs,
  allowanceExpiresAtMs===null?Infinity:allowanceExpiresAtMs-now)
 if(remainingMs<=0||!stamp(now+remainingMs))fail('ANTI_STRESS_RUN_CONFLICT')
 return {expiresAt:new Date(now+remainingMs).toISOString(),newSessionExpireTime:new Date(now+Math.min(45000,remainingMs)).toISOString()}
}

// A matching reservation is necessary, but never proof of actual provider
// connection, client consent or a reviewed turn.
export function assertAntiStressCredentialEvent(lease,event,{observation=false}={}){
 const bad=()=>fail('ANTI_STRESS_CREDENTIAL_EVENT_REJECTED')
 if(!lease||!event||lease.programKind!=='therapy'||!validId(lease.leaseId)||!validId(lease.courseRunId)||!validId(lease.protocolId)||
   ![1,2,3].includes(lease.day)||!stamp(lease.reservedAtMs)||!stamp(lease.possibleExpiresAtMs)||
   lease.possibleExpiresAtMs<=lease.reservedAtMs||lease.possibleExpiresAtMs-lease.reservedAtMs>ANTI_STRESS_LOGICAL_SESSION_MS)bad()
 if(event.connectionId!==lease.leaseId||event.courseRunId!==lease.courseRunId||event.protocolId!==lease.protocolId||
   event.sessionId!==ANTI_STRESS_SESSION_IDS[lease.day-1]||!stamp(event.atMs)||event.atMs<lease.reservedAtMs)bad()
 if(observation){
  if(!['turn','review','review_batch'].includes(event.kind)||event.type!==undefined||event.atMs>lease.possibleExpiresAtMs)bad()
 }else{
  if(event.kind!==undefined||event.day!==lease.day)bad()
  if(event.type==='begin'){
   if(event.atMs>=lease.possibleExpiresAtMs||event.consent?.connectionId!==lease.leaseId)bad()
  }else if(event.type==='observe'){
   if(event.atMs>lease.possibleExpiresAtMs)bad()
  }else if(!['pause','disconnect','coach_change','lost_observation'].includes(event.type))bad()
 }
 return true
}
