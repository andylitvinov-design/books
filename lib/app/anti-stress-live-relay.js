import 'server-only'
import {withSavedCoachSkillPolicy} from './coach-skill-policy.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {antiStressLiveEnabled,reserveAntiStressRunCredential,beginTrustedAntiStressRun,applyTrustedAntiStressRunEvent,retireAntiStressCredential,appendTrustedAntiStressObservation,readAntiStressSession} from './anti-stress-runs.js'
import {geminiAntiStressLiveConfigured,normalizeGeminiAntiStressLiveStart,issueGeminiAntiStressLiveToken} from '../coaching/gemini-live-free.mjs'
import {geminiLiveSocketUrl,geminiLiveSetupMessage} from '../coaching/gemini-live-transport.mjs'
import {bindAntiStressTrustedLiveConnection} from '../coaching/anti-stress-trusted-live-connection.mjs'
import {ANTI_STRESS_SESSION_IDS} from '../coaching/coach-program-mode.mjs'
import {lockedCoachSessionVoice} from '../coaching/gemini-voice-catalog.mjs'
import {AppError} from '../assessments/contracts.js'
import {consumeRateBatch} from './database.js'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'
import {canFitNewLogicalSession} from '../coaching/relay-session-capacity.mjs'
import {ANTI_STRESS_LOGICAL_SESSION_MS} from '../coaching/anti-stress-clock.mjs'
// Internal composition only. Actual same-origin upgrade, entitlement and
// reviewed transcript/Director integration are separate activation gates.
export async function openAntiStressLiveRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,selection,body,methodSession=null,storageConsent=false,memorySelection=null,materialSelection=null,recovery=null}){
 if(!antiStressLiveEnabled())throw new AppError('ANTI_STRESS_UNAVAILABLE',503)
 if(typeof recovery?.verifyLocked!=='function'||typeof recovery?.applyLocked!=='function')throw new AppError('COACH_RECOVERY_REQUIRED',409)
 if(!geminiAntiStressLiveConfigured(process.env))throw new AppError('ANTI_STRESS_UNAVAILABLE',503)
 // Existing context grants are scoped to the Free provider. Require a
 // separate provider-bound permission before these records can be forwarded.
 if(memorySelection||materialSelection)throw new AppError('ANTI_STRESS_CONTEXT_PROVIDER_MISMATCH',409)
 if(!ANTI_STRESS_SESSION_IDS.includes(selection?.sessionId)||body?.courseSessionId!==selection.sessionId||typeof createProviderSocket!=='function'||client?.readyState!==1||!Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=Date.now()+15000)throw new AppError('ANTI_STRESS_CONFLICT',409)
 // Public normalization still denies therapy selection; the private owner/run
 // selection, not the browser body, supplies the locked program mode.
 const approved=lockedCoachSessionVoice(body.personaId,body.locale)
 if(!approved||body.voiceName!==approved)throw new AppError('ANTI_STRESS_CONFLICT',409)
 let start=normalizeGeminiAntiStressLiveStart(body,{methodSession})
 const [policy,voiceDeliveryProfile]=await Promise.all([withSavedCoachSkillPolicy(config,actor,start.policy,start.courseSessionId,'relax','full'),readPublishedCoachLiveVoice(config,actor,start.personaId,start.locale)])
 start={...start,policy,voiceDeliveryProfile}
 // Same global/actor provider budgets as Coaching. No owner-trial escalation.
 const quota=geminiLiveTokenQuota(actor.id)
 // A new course may not start when even the full existing hourly quota
 // cannot accommodate one logical session. Never increase token allowances.
 if(selection.firstProtocolIds!=null&&!canFitNewLogicalSession({remainingMs:ANTI_STRESS_LOGICAL_SESSION_MS,segmentMs:segmentDeadlineMs-Date.now(),quota}))throw new AppError('ANTI_STRESS_UNAVAILABLE',503)
 await consumeRateBatch(config,quota.attempts)
 const lease=await reserveAntiStressRunCredential(config,actor,{...selection,recovery})
 if(client.readyState!==1||segmentDeadlineMs<=Date.now()+12000)throw new AppError('ANTI_STRESS_CONFLICT',409)
 const token=await issueGeminiAntiStressLiveToken(process.env,start,{antiStressLease:lease,signal:AbortSignal.timeout(12000)})
 await consumeRateBatch(config,quota.successful)
 if(client.readyState!==1||segmentDeadlineMs<=Date.now())throw new AppError('ANTI_STRESS_CONFLICT',409)
 // Mirror the approved Therapy VAD/voice setup; token remains server-side.
 const setup=geminiLiveSetupMessage(token.model,token.voiceName,start.locale,'therapy')
 const provider=createProviderSocket(geminiLiveSocketUrl(token.token))
 let first=selection.firstProtocolIds!==null&&selection.firstProtocolIds!==undefined
 let reviewRevision=lease.reviewRevision
 const permission=storageConsent===true?{accountId:actor.id,courseRunId:lease.run.id,protocolId:lease.protocolId,verified:true,decision:'accepted'}:null
 try{
  return bindAntiStressTrustedLiveConnection({client,provider,lease,coachId:start.personaId,setup,segmentDeadlineMs,retireLease:binding=>retireAntiStressCredential(config,actor,binding),
   restartOpening:recovery.mode==='restart',
   readProgress:permission?async()=>{
    const data=await readAntiStressSession(config,actor,lease.run.id,selection.sessionId,start.locale,'protocol')
    if(data.binding.protocolId!==lease.protocolId||data.binding.time?.status!=='active'||data.reviewRevision<reviewRevision)
     throw new AppError('ANTI_STRESS_CONFLICT',409)
    reviewRevision=data.reviewRevision
    const rows=data.protocol.rows
    return {resolvedFieldIds:rows.filter(row=>['confirmed','skipped'].includes(row.status)).map(row=>row.fieldId),
     pendingFieldIds:rows.filter(row=>row.status==='needs_confirmation').map(row=>row.fieldId).slice(0,3)}
   }:null,
   persistTurn:permission?async event=>{
    const result=await appendTrustedAntiStressObservation(config,actor,{...event,expectedRevision:reviewRevision},permission,{locale:start.locale,recovery})
    if(![reviewRevision+1,reviewRevision+2].includes(result?.reviewRevision))throw new AppError('ANTI_STRESS_CONFLICT',409)
    reviewRevision=result.reviewRevision
    return result
   }:null,persist:async event=>{
   if(first){const result=await beginTrustedAntiStressRun(config,actor,{id:lease.run.id,protocolIds:lease.run.protocolIds,groundTemplateVersion:lease.run.groundTemplateVersion,protocolTemplates:lease.run.protocolTemplates,entitlement:selection.entitlement,event,recovery});first=false;return result}
   return applyTrustedAntiStressRunEvent(config,actor,event,{recovery})
  }})
 }catch(error){try{provider.close()}catch{};try{client.close()}catch{};throw error}
}
