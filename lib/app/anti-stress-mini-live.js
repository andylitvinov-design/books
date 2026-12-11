import 'server-only'
import {randomUUID} from 'node:crypto'
import {AppError} from '../assessments/contracts.js'
import {withMyCoachMini} from './personal-coaching.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {directCoachingWindowActive} from './coaching-free-day-quota.js'
import {acquaintanceModelLimits} from './my-coach-acquaintance-live.js'
import {miniPrivateProvider,readMiniLiveEntry} from '../coaching/anti-stress-mini-live.mjs'
import {antiStressMiniVoice} from '../coaching/anti-stress-mini.mjs'
import {createMiniLiveService} from '../coaching/anti-stress-mini-live-service.mjs'
import {GEMINI_LIVE_PRIVATE_WEBSOCKET} from '../coaching/gemini-live-provider.mjs'
import {bindAcquaintanceLiveConnection} from '../coaching/acquaintance-live-connection.mjs'

const unavailable=()=>{throw new AppError('MINI_SESSION_UNAVAILABLE',503)}
export function nativeMiniAvailable(config,country){
 // MyCoach now admits only eligible Gemini Live Free. The current Mini provider
 // carries private session context and cannot be relabelled or switched to Free.
 return miniPrivateProvider(process.env,country)?.provider==='gemini_live_free'
}
export function miniLiveService(config,actor,country){
 return createMiniLiveService({actor,key:config.encryptionKey,uuid:randomUUID,
  withRecord:(selection,work,options)=>withMyCoachMini(config,actor,selection,work,options),
  loadVoiceDeliveryProfile:selection=>readPublishedCoachLiveVoice(config,actor,selection.personaId,selection.locale),
  admit:selection=>{
   const vendor=miniPrivateProvider(process.env,country)
   if(!vendor||vendor.provider!=='gemini_live_free'||!antiStressMiniVoice(selection.personaId,selection.locale))unavailable()
   return vendor
  },directWindow:directCoachingWindowActive})
}
export function launchMiniLive(config,actor,body,country){
 const service=miniLiveService(config,actor,country)
 if(body?.action==='prepare')return service.prepare(body)
 if(body?.action==='start')return service.start(body)
 throw new AppError('MINI_SESSION_INVALID',400)
}
export async function openMyCoachMiniRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,country,frame,canOpen}){
 const selection=readMiniLiveEntry(frame,actor.id),service=miniLiveService(config,actor,country)
 const entry=await service.start({action:'start',recovery:selection.recovery,consent:selection.consent,voiceConsent:selection.voiceConsent})
 if(!canOpen()||(entry.deadlineAt??Date.now()+180000)>segmentDeadlineMs)unavailable()
 // Reuse the existing global private model budget; Mini cannot get a second
 // budget by choosing another entry point or persona.
 await acquaintanceModelLimits(config,actor)
 if(!canOpen())unavailable()
 const connection={...selection,connectionId:randomUUID()}
 const window=await service.reserveConnection(connection,{canOpen})
 const releaseConnection=receipt=>service.releaseConnection(connection,receipt)
 const authorize=()=>service.authorize(connection,{opening:true})
 let provider,attempted=false
 try{
  const binding=await authorize()
  if(!canOpen()||Date.now()>=window.providerDeadlineAt)unavailable()
  attempted=true
  provider=createProviderSocket(GEMINI_LIVE_PRIVATE_WEBSOCKET,{'x-goog-api-key':binding.vendor.apiKey})
  return bindAcquaintanceLiveConnection({client,provider,binding:{...binding,...window},sessionKind:'mini',authorize,
   recordTurn:turn=>service.recordTurn(connection,turn),finishEncounter:()=>service.finish(connection),releaseConnection})
 }catch(error){
  try{provider?.close()}catch{}
  await (attempted?releaseConnection(null):service.abandonBeforeProvider(connection)).catch(()=>{})
  throw error
 }
}
