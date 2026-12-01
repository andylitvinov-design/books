// Therapy adapter for the existing owner-verified S00 recovery protocol.
// Only authenticated store code may supply the decrypted run/log and consent revision.
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const fail=()=>{throw Error('COACH_RECOVERY_REQUIRED')}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const requestKeys=['runId','candidateRunId','protocolIds','sessionId','personaId','locale','templateVersion','storageConsent']
export function normalizeAntiStressRecoveryRequest(input){
 if(!object(input)||Object.keys(input).length!==requestKeys.length||requestKeys.some(k=>!Object.hasOwn(input,k))||
    !(input.runId===null||uuid(input.runId))||!uuid(input.candidateRunId)||
    input.runId!==null&&input.runId!==input.candidateRunId||
    !Array.isArray(input.protocolIds)||input.protocolIds.length!==3||input.protocolIds.some(v=>!uuid(v)||v===input.candidateRunId)||
    new Set(input.protocolIds).size!==3||!ANTI_STRESS_SESSION_IDS.includes(input.sessionId)||
    input.runId===null&&input.sessionId!==ANTI_STRESS_SESSION_IDS[0]||
    !PUBLIC_COACH_PERSONA_IDS.includes(input.personaId)||!['en','ru','es'].includes(input.locale)||
    typeof input.templateVersion!=='string'||!input.templateVersion||input.templateVersion.length>160||
    typeof input.storageConsent!=='boolean')fail()
 return {runId:input.runId,candidateRunId:input.candidateRunId,protocolIds:[...input.protocolIds],
  sessionId:input.sessionId,personaId:input.personaId,locale:input.locale,templateVersion:input.templateVersion,storageConsent:input.storageConsent}
}
export function antiStressRecoveryScope(actor,request){
 if(!uuid(actor?.id)||typeof actor.claims?.session_id!=='string'||!actor.claims.session_id)fail()
 const r=normalizeAntiStressRecoveryRequest(request)
 return ['therapy-s00',actor.id,actor.claims.session_id,r.candidateRunId,r.protocolIds,r.runId,r.sessionId,r.personaId,r.locale,r.templateVersion,r.storageConsent]
}
export function antiStressTraversalTurns(run,sessionId,log){
 const turns=log?.turns??[],cut=run?.traversals?.[sessionId]?.afterTurnId
 if(!Array.isArray(turns))fail()
 if(cut==null)return turns
 const index=turns.findIndex(turn=>turn.turnId===cut)
 if(index<0)fail()
 return turns.slice(index+1)
}
// Previous reviewed facts stay in the encrypted history and result. Restart
// changes the current traversal only, never the logical clock or template pin.
export function antiStressTraversalLedger(run,sessionId,ledger){
 if(!ledger)return ledger
 const traversal=run?.traversals?.[sessionId]
 if(!traversal)return ledger
 if(!Array.isArray(traversal.previousEvidenceIds))fail()
 const pending=ledger.pendingEchoTurnId??null
 const current=antiStressTraversalTurns(run,sessionId,ledger)
 const pendingCurrent=pending!==null&&current.some(turn=>turn.turnId===pending)
 return {...ledger,rows:ledger.rows.filter(row=>!traversal.previousEvidenceIds.includes(row.evidenceId)),
  pendingFieldIds:pendingCurrent?ledger.pendingFieldIds??[]:[],pendingEchoTurnId:pendingCurrent?pending:null}
}
export function antiStressRecoveryState({actor,request,run,log,template,consentRevision=null}){
 const normalized=normalizeAntiStressRecoveryRequest(request),day=ANTI_STRESS_SESSION_IDS.indexOf(normalized.sessionId)
 antiStressRecoveryScope(actor,normalized)
 if(!template||template.sessionId!==normalized.sessionId||template.programType!=='therapy'||template.durationSeconds!==900||
    template.templateVersion!==normalized.templateVersion||!Array.isArray(log?.turns??[])||!Array.isArray(log?.rows??[])||
    !(consentRevision===null||Number.isSafeInteger(consentRevision)&&consentRevision>=0))fail()
 if(run&&(run.id!==normalized.candidateRunId||!equal(run.protocolIds,normalized.protocolIds)))fail()
 if(!run&&normalized.runId!==null)fail()
 const current=run?.clock?.days?.[day]
 if(run&&(!current||['active','time_limit'].includes(current.status)||run.clock.days.find(d=>d.status!=='time_limit')!==current))fail()
 const reviewRevision=log?.revision??0,clockRevision=run?.clock.revision??0,elapsedMs=current?.elapsedMs??0
 if(!Number.isSafeInteger(reviewRevision)||reviewRevision<0||!Number.isSafeInteger(clockRevision)||clockRevision<0||
    !Number.isSafeInteger(elapsedMs)||elapsedMs<0||elapsedMs>=900000)fail()
 const turns=log?.turns??[]
 const previous=turns.findLast(turn=>turn.kind==='turn'&&turn.role==='client'&&turn.proof==='server_observed_final_turn')
 const active=antiStressTraversalLedger(run,normalized.sessionId,log)
 const modes=elapsedMs>0||turns.length?['continue','restart']:['start']
 const last=turns.at(-1),echo=active?.pendingEchoTurnId?turns.find(turn=>turn.turnId===active.pendingEchoTurnId):null
 const pendingQuestion=echo?.role==='coach'?echo.text:last?.role==='coach'?last.text:null
 const preview={facts:(active?.rows??[]).filter(row=>row.reviewed===true&&row.status==='confirmed').slice(-6).map(row=>String(row.value)),
  pendingQuestion:typeof pendingQuestion==='string'?pendingQuestion.slice(0,2000):null,
  previousCoachId:previous?.coachId??null,previousMeetingAt:previous?new Date(previous.atMs).toISOString():null,
  elapsedSeconds:Math.floor(elapsedMs/1000),remainingSeconds:Math.ceil((900000-elapsedMs)/1000)}
 const snapshot=[clockRevision,reviewRevision,consentRevision,run?.recovery?.proof??null,previous?.turnId??null,current?.status??'not_started',elapsedMs]
 return {request:normalized,modes,preview,snapshot}
}
export function applyAntiStressRecovery(run,grant,log,{consentRevision=null}={}){
 const request=normalizeAntiStressRecoveryRequest(grant.request)
 if(run.id!==request.candidateRunId||!equal(run.protocolIds,request.protocolIds))fail()
 if(run.recovery?.proof===grant.proof)return run
 const traversals={...run.traversals}
 if(grant.mode==='restart')traversals[request.sessionId]={afterTurnId:log?.turns?.at(-1)?.turnId??null,
  previousEvidenceIds:(log?.rows??[]).map(row=>row.evidenceId)}
 return {...run,traversals,recovery:{proof:grant.proof,mode:grant.mode,protocolId:request.protocolIds[ANTI_STRESS_SESSION_IDS.indexOf(request.sessionId)],
  personaId:request.personaId,consentRevision}}
}
