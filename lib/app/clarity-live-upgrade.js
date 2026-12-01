import 'server-only'
import {randomUUID} from 'node:crypto'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {clarityLiveRelayConfig} from './clarity-live-availability.js'
import {readClarityRunForRelay} from './clarity-course-runs.js'
import {openClarityLiveRelay} from './clarity-live-relay.js'
import {attachClarityRelayEntry} from '../coaching/clarity-relay-entry.mjs'
import {prepareCoachMethodRequest} from '../coaching/method-session-transport.mjs'
import {COACH_SESSION_COOKIE} from '../coaching/session-authority.mjs'
import {AppError} from '../assessments/contracts.js'
import {consumeRate} from './database.js'
import {clarityRelayRecovery} from './my-coach-protocol-drafts.js'
import {approvedExpressProvider,openMyCoachExpressRelay} from './coach-express-relay.js'
import {acquaintanceCountry,nativeAcquaintanceAvailable,openMyCoachAcquaintanceRelay} from './my-coach-acquaintance-live.js'
import {nativeMiniAvailable,openMyCoachMiniRelay} from './anti-stress-mini-live.js'
// Prepare BEFORE upgrade, on the same-origin /api/app/my-coach path, with
// server-verified cookies. The future Vercel adapter provides actual sockets
// and the upgrade response; do not expose a raw browser clock endpoint.
export async function prepareClarityLiveUpgrade(request,config,{createProviderSocket,segmentDeadlineMs,openApprovedExpressProvider=approvedExpressProvider}){
 requireSameOrigin(request,config)
 const clarityAvailable=Boolean(clarityLiveRelayConfig())
 const country=acquaintanceCountry(request)
 const acquaintanceAvailable=nativeAcquaintanceAvailable(country),miniAvailable=nativeMiniAvailable(config,country)
 if(!clarityAvailable&&!acquaintanceAvailable&&!miniAvailable&&!openApprovedExpressProvider)
  throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)
 if(request.headers.get('upgrade')?.toLowerCase()!=='websocket'||typeof createProviderSocket!=='function'||
    !Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=Date.now())
  throw new AppError('CLARITY_RELAY_REQUIRED',409)
 // No credential, account or course identifier in the request URL.
 if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 // Bound authenticated handshake attempts before creating a runtime socket.
 await consumeRate(config,{op:'clarity-live-upgrade',actor:actor.id},12,3600)
 const token=request.cookies.get(COACH_SESSION_COOKIE)?.value
 return {auth,attach:client=>attachClarityRelayEntry(client,{
  owner:actor.id,uuid:randomUUID,readRun:id=>readClarityRunForRelay(config,actor,id),
  authorizeRecovery:entry=>clarityRelayRecovery(config,actor,{runId:entry.runId,day:entry.day,
   personaId:entry.body.personaId,dialogueRelease:entry.body.dialogueRelease,recoveryProof:entry.body.recoveryProof,expectedTemplateVersion:entry.body.expectedTemplateVersion},{verify:true}),
  prepareBody:body=>{
   if(!clarityAvailable)throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)
   return prepareCoachMethodRequest(body,{token,config,actor})
  },
  openExpress:openApprovedExpressProvider?(frame,canOpen)=>openMyCoachExpressRelay(config,actor,{client,frame,canOpen,segmentDeadlineMs,openApprovedExpressProvider,country}):null,
  openMini:miniAvailable?(frame,canOpen)=>openMyCoachMiniRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,country,frame,canOpen}):null,
  openAcquaintance:(frame,canOpen)=>openMyCoachAcquaintanceRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,country,frame,canOpen}),
  open:({selection,body,methodSession,recovery})=>openClarityLiveRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,selection,body,methodSession,recovery})
 })}
}
