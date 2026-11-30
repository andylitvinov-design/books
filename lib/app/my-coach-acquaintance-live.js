import 'server-only'
import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {geolocation} from '@vercel/functions'
import {AppError} from '../assessments/contracts.js'
import {consumeRateBatch} from './database.js'
import {authorizeMyCoachAcquaintanceSession,finishMyCoachAcquaintanceSession,recordMyCoachAcquaintanceLiveTurn,selectMyCoachAcquaintanceQuestion,reserveMyCoachAcquaintanceConnection,releaseMyCoachAcquaintanceConnection} from './my-coach-acquaintance.js'
import {privateAcquaintanceGeminiConfig} from '../coaching/acquaintance-gemini-live.mjs'
import {mayUsePrivateGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'
import {GEMINI_LIVE_PRIVATE_WEBSOCKET} from '../coaching/gemini-live-provider.mjs'
import {bindAcquaintanceLiveConnection,readAcquaintanceRelayEntry} from '../coaching/acquaintance-live-connection.mjs'

// Vercel overwrites this geolocation metadata at ingress. Unknown regions
// cannot open a private Gemini conversation.
export function acquaintanceCountry(request){
 return process.env.VERCEL==='1'?geolocation(request).country:null
}

export function nativeAcquaintanceAvailable(country){
 return mayUsePrivateGeminiAudio(country)&&Boolean(privateAcquaintanceGeminiConfig(process.env))
}

export function acquaintanceModelLimits(config,actor){
 return consumeRateBatch(config,[
  {bucket:{op:'my-coach-acquaintance-gemini-live-actor-minute',actor:actor.id},limit:4,seconds:60},
  {bucket:{op:'my-coach-acquaintance-gemini-live-actor-day',actor:actor.id},limit:12,seconds:86400},
  {bucket:{op:'my-coach-acquaintance-gemini-live-global-day'},limit:90,seconds:86400},
 ])
}

export async function openMyCoachAcquaintanceRelay(config,actor,{client,createProviderSocket,segmentDeadlineMs,country,frame,canOpen}){
 const selection=readAcquaintanceRelayEntry(frame,actor.id)
 const entry=await authorizeMyCoachAcquaintanceSession(config,actor,selection,{country,includeContext:false})
 if(!canOpen()||entry.deadlineAt>segmentDeadlineMs)throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
 await acquaintanceModelLimits(config,actor)
 if(!canOpen())throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
 const connection={...selection,connectionId:randomUUID()}
 const notBefore=await reserveMyCoachAcquaintanceConnection(config,actor,connection)
 const releaseConnection=()=>releaseMyCoachAcquaintanceConnection(config,actor,connection)
 const authorize=({opening=false}={})=>authorizeMyCoachAcquaintanceSession(config,actor,connection,{country,includeContext:opening})
 let provider
 try{
  if(notBefore>Date.now())await wait(notBefore-Date.now())
  // Recheck after any old relay's consent window, before connecting. Setup
  // acknowledgement is followed by another check before private data leaves.
  const binding=await authorize({opening:true})
  if(!canOpen()||Date.now()>=binding.deadlineAt)throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
  provider=createProviderSocket(GEMINI_LIVE_PRIVATE_WEBSOCKET,{'x-goog-api-key':binding.vendor.apiKey})
  return bindAcquaintanceLiveConnection({client,provider,binding,authorize,
   selectQuestion:turn=>selectMyCoachAcquaintanceQuestion(config,actor,{...connection,...turn}),
   recordTurn:turn=>recordMyCoachAcquaintanceLiveTurn(config,actor,{...connection,...turn}),
   finishEncounter:()=>finishMyCoachAcquaintanceSession(config,actor,connection),releaseConnection})
 }catch(error){try{provider?.close()}catch{};await releaseConnection().catch(()=>{});throw error}
}
