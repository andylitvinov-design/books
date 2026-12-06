import 'server-only'
import {randomUUID} from 'node:crypto'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {sharedFreeCoachingAllowanceEnabled,readTrustedVoiceWindow} from './coaching-free-day-quota.js'
import {createAcquaintanceFreeAllowance} from './acquaintance-free-allowance.js'
import {consumeRate,consumeRateBatch,transaction} from './database.js'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {SESSION as INTELLIGENCE_SESSION,RELEASE as INTELLIGENCE_RELEASE,rehearsalScope,buildContext as buildIntelligenceContext} from '../coaching/hh-coach-intelligence.mjs'
import {buildPublicMethodologyContext,PUBLIC_METHODOLOGY_SESSION,PUBLIC_METHODOLOGY_RELEASE} from '../coaching/hh-public-methodology.mjs'
import {AppError} from '../assessments/contracts.js'
import {configuredCoachNativeFreeProject,authorizeNativeOwnerDirectFreeProject} from '../coaching/gemini-unbilled-project.mjs'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'
import {openGeminiLiveUpstream} from '../coaching/gemini-live-upstream.mjs'
import {attachAntiStressNative} from '../coaching/anti-stress-free-native.mjs'
import {CLARITY_NATIVE_SEGMENT_SECONDS} from '../coaching/clarity-native-progress.mjs'
import {readClarityNativeProgress} from './clarity-native-progress.js'
export async function prepareCoachNativeRehearsal(request,config,{program,segmentDeadlineMs,upgrade=false}={}){
 if(upgrade)requireSameOrigin(request,config)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 const country=acquaintanceCountry(request),unavailable=reason=>({available:false,model:null,reason})
 let capability=unavailable('owner_required')
 const selected=configuredCoachNativeFreeProject(process.env,country,program)
 if(practitionerEmailAllowed(actor)){
  capability=!selected?unavailable('feature_disabled'):
   !sharedFreeCoachingAllowanceEnabled(config)?unavailable('allowance_unavailable'):
   {available:true,model:selected.model,reason:'configured_pending_provider'}
 }
 if(!upgrade){
  if(program==='clarity'&&capability.available){
   try{capability={...capability,clarityProgress:await readClarityNativeProgress(config,actor)}}
   catch{capability=unavailable('allowance_unavailable')}
  }
  if(capability.available&&actor?.claims?.sub===actor?.id){
   try{capability={...capability,voiceWindow:await readTrustedVoiceWindow(config,actor)}}
   catch{capability={...capability,voiceWindow:null}}
  }
  return {auth,capability}
 }
 if(!capability.available||request.headers.get('upgrade')?.toLowerCase()!=='websocket'||
   !Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=Date.now()+15000)throw new AppError('ANTI_STRESS_NATIVE_UNAVAILABLE',503)
 await consumeRate(config,{op:'anti-stress-native-upgrade',actor:actor.id},12,3600)
 const allowance=createAcquaintanceFreeAllowance(config,actor,{nativeClarity:program==='clarity',nativeProgram:program}),quota=geminiLiveTokenQuota(actor.id,{ownerTrial:true})
 return {auth,attach:client=>attachAntiStressNative(client,{
  owner:actor.id,program,deadlineAt:Math.min(segmentDeadlineMs,Date.now()+(program==='clarity'?CLARITY_NATIVE_SEGMENT_SECONDS+12:192)*1000),uuid:randomUUID,
  // Owner, region, feature flags, nonpersonal entry and daily reservation remain mandatory.
  // The actual Gemini setup acknowledgement, not Cloud IAM, opens audio.
  verifyProject:({signal})=>authorizeNativeOwnerDirectFreeProject({env:process.env,program,country,owner:actor.id,signal}),
  ...(process.env.HH_MY_COACH_PUBLIC_METHODOLOGY_ENABLED==='true'?{loadPublicMethodology:async(selection,selectedProgram)=>{
   // Only an authenticated owner transaction and the published public scope; never read profiles or private session templates.
   const template=await transaction(config,actor,async db=>{
    await db.query("set local statement_timeout='1000ms'")
    return resolveProtocolTemplate(db,{sessionId:PUBLIC_METHODOLOGY_SESSION,releaseId:PUBLIC_METHODOLOGY_RELEASE})
   })
   return buildPublicMethodologyContext(template,{...selection,program:selectedProgram})
  }}:{}),
  ...(process.env.HH_MY_COACH_PUBLIC_INTELLIGENCE_ENABLED==='true'?{loadPublicIntelligence:async(selection,selectedProgram)=>{
   const scope=rehearsalScope(selection,selectedProgram)
   if(!scope)return null
   const template=await transaction(config,actor,async db=>{
     await db.query("set local statement_timeout='1000ms'")
     return resolveProtocolTemplate(db,{sessionId:INTELLIGENCE_SESSION,releaseId:INTELLIGENCE_RELEASE,allowIntelligence:true})
   })
   return buildIntelligenceContext(template,scope)
  }}:{}),
  reserve:allowance.reserveConnection,settle:allowance.settleConnection,
  attempt:()=>consumeRateBatch(config,quota.attempts),delivered:()=>consumeRateBatch(config,quota.successful),
  openProvider:options=>openGeminiLiveUpstream({...options,handshakeTimeout:10000,maxBufferedBytes:256000})
 })}
}
