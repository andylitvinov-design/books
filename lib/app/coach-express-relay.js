import 'server-only'
import {requireDirectCoachRecovery} from '../coaching/coach-session-recovery.mjs'
import {COACH_EXPRESS_SECONDS} from '../coaching/coach-express-intro.mjs'
import {readExpressEntry,bindExpressRelay} from '../coaching/coach-express-relay.mjs'
import {takeExpressConnection,activateExpressConnection,releaseExpressConnection} from './coach-express-relay-session.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {createAppRepository} from './repository.js'
import {consumeRateBatch} from './database.js'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'

// No eligible zero-spend provider has been approved for real Express microphone audio.
export const approvedExpressProvider=null

export async function openMyCoachExpressRelay(config,actor,{client,frame,canOpen,segmentDeadlineMs,openApprovedExpressProvider,country}){
  const entry=readExpressEntry(frame)
  requireDirectCoachRecovery({sessionId:entry.sessionId,personaId:entry.personaId,mode:'start'},entry.recoveryProof,
    {key:config.encryptionKey,actor})
  if(typeof openApprovedExpressProvider!=='function'||!canOpen())throw Error('EXPRESS_RELAY_UNAVAILABLE')
  const admin=practitionerEmailAllowed(actor)&&await createAppRepository(config).isPractitioner(actor)
  const quota=geminiLiveTokenQuota(actor.id,{ownerTrial:admin})
  await consumeRateBatch(config,quota.attempts)
  const binding=await takeExpressConnection(config,actor,entry,{admin})
  const release=()=>releaseExpressConnection(config,actor,binding)
  let upstream
  try{
    const latestEnd=binding.deadlineAt+(binding.activated?0:COACH_EXPRESS_SECONDS*1000)
    if(!canOpen()||Date.now()>=binding.deadlineAt||latestEnd>segmentDeadlineMs)throw Error('EXPRESS_RELAY_UNAVAILABLE')
    // Only a server-registered provider may establish a socket. No browser-provided URL, model, credential or data.
    // This runtime intentionally has no registered Express provider pending independent privacy and cost acceptance.
    upstream=openApprovedExpressProvider({country,personaId:entry.personaId,locale:entry.locale})
    return bindExpressRelay({client,provider:upstream.socket,model:upstream.model,entry,binding,
      activate:async()=>{
        await consumeRateBatch(config,quota.successful)
        return activateExpressConnection(config,actor,binding)
      },release})
  }catch(error){
    if(upstream?.socket){
      if(upstream.socket.readyState===3)await release().catch(()=>{})
      else{upstream.socket.once('close',()=>release().catch(()=>{}));upstream.socket.on('error',()=>{});try{upstream.socket.terminate()}catch{}}
    }else await release().catch(()=>{})
    throw error
  }
}
