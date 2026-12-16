import 'server-only'
import {withSavedCoachSkillPolicy} from './coach-skill-policy.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {reserveClarityRunCredential,startFirstClarityRun,applyTrustedClarityRunEvent,retireClarityCredential} from './clarity-course-runs.js'
import {clarityLiveRelayConfig} from './clarity-live-availability.js'
import {normalizeGeminiFreeLiveStart,issueGeminiFreeLiveToken} from '../coaching/gemini-live-free.mjs'
import {geminiLiveSocketUrl,geminiLiveSetupMessage} from '../coaching/gemini-live-transport.mjs'
import {bindClarityTrustedLiveConnection} from '../coaching/clarity-trusted-live-connection.mjs'
import {AppError} from '../assessments/contracts.js'
import {consumeRateBatch} from './database.js'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'
import {canFitNewLogicalSession} from '../coaching/relay-session-capacity.mjs'
import {CLARITY_LOGICAL_SESSION_MS} from '../coaching/clarity-course-clock.mjs'
// Private server relay composition. An authenticated same-origin upgrade
// adapter must supply the owner, server-selected run and actual server-side
// sockets. No public route, token JSON response or raw clock endpoint.
// Keep existing release vetoes: no paid transport or automatic fallback.
export async function openClarityLiveRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,selection,body,methodSession=null,memorySelection=null,recovery}){
 const vendor=clarityLiveRelayConfig()
 if(!vendor)throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)
 const startBody={...body}
 // Tokens from historical clients do not grant private memory to Gemini Free.
 delete startBody.openingMemoryStageToken
 delete startBody.openingMemoryTopicKey
 delete startBody.openingMemoryContextSessionToken
 // Select and validate the trusted run's release before allocating a credential.
 // Archived clients may omit the assertion. Current clients send either the exact ID or null for an untagged run.
 if(startBody.dialogueRelease!==undefined&&startBody.dialogueRelease!==selection.dialogueRelease)
  throw new AppError('CLARITY_RUN_CONFLICT',409)
 let start=normalizeGeminiFreeLiveStart({...startBody,dialogueRelease:selection.dialogueRelease},{methodSession})
 start={...start,policy:await withSavedCoachSkillPolicy(config,actor,start.policy,start.courseSessionId,'money','full')}
 if(start.courseSessionId!=='clarity_day_'+selection.day||typeof createProviderSocket!=='function')
  throw new AppError('CLARITY_RUN_CONFLICT',409)
 if(client?.readyState!==1||!Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=Date.now()+15000)
  throw new AppError('CLARITY_RUN_CONFLICT',409)
 start={...start,voiceDeliveryProfile:await readPublishedCoachLiveVoice(config,actor,start.personaId,start.locale)}
 // The relay must share the existing provider attempt and delivered-token
 // caps; no owner-trial escalation or new budget is inferred from a request.
 // A historical Free grant cannot authorize private memory on this transport.
 if(memorySelection)throw new AppError('ANTI_STRESS_CONTEXT_PROVIDER_MISMATCH',409)
 const quota=geminiLiveTokenQuota(actor.id)
 // Reject impossible first enrollment before any attempt or reservation.
 if(selection.firstProtocolIds!=null&&!canFitNewLogicalSession({remainingMs:CLARITY_LOGICAL_SESSION_MS,
    segmentMs:segmentDeadlineMs-Date.now(),quota}))throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)
 await consumeRateBatch(config,quota.attempts)
 const lease=await reserveClarityRunCredential(config,actor,selection,recovery?.verifyLocked)
 if(client.readyState!==1||segmentDeadlineMs<=Date.now()+12000)throw new AppError('CLARITY_RUN_CONFLICT',409)
 // The reservation verified the same pin against the encrypted run under the account lock.
 const token=await issueGeminiFreeLiveToken(vendor,start,{clarityLease:lease,signal:AbortSignal.timeout(12000)})
 await consumeRateBatch(config,quota.successful)
 // Provider token remains inside the relay. It is never sent to the browser.
 if(client.readyState!==1||segmentDeadlineMs<=Date.now())throw new AppError('CLARITY_RUN_CONFLICT',409)
 const provider=createProviderSocket(geminiLiveSocketUrl(token.token))
 const setup=geminiLiveSetupMessage(token.model,token.voiceName,start.locale)
 setup.setup.contextWindowCompression={slidingWindow:{}}
 let first=selection.firstProtocolIds!==null&&selection.firstProtocolIds!==undefined
 try{
  return bindClarityTrustedLiveConnection({client,provider,lease,coachId:start.personaId,setup,segmentDeadlineMs,restartOpening:recovery?.restartOpening===true,
   awaitClientTurn:recovery?.awaitClientTurn===true,
   resumeProgress:recovery?.progress??null,
   retireLease:binding=>retireClarityCredential(config,actor,binding),
   persist:async event=>{
    if(first){
     const result=await startFirstClarityRun(config,actor,{id:lease.run.id,protocolIds:lease.run.protocolIds,dialogueRelease:lease.run.dialogueRelease,protocolTemplates:lease.run.protocolTemplates,event})
     first=false;return result
    }
    return applyTrustedClarityRunEvent(config,actor,event,{verifyRecovery:recovery?.verifyLocked})
   }})
 }catch(error){try{provider.close()}catch{};try{client.close()}catch{};throw error}
}
