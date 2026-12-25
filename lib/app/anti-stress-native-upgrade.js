import 'server-only'
import {randomUUID} from 'node:crypto'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {sharedFreeCoachingAllowanceEnabled,readTrustedVoiceWindow} from './coaching-free-day-quota.js'
import {createAcquaintanceFreeAllowance} from './acquaintance-free-allowance.js'
import {transaction} from './database.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {SESSION as INTELLIGENCE_SESSION,RELEASE as INTELLIGENCE_RELEASE,rehearsalScope,buildContext as buildIntelligenceContext} from '../coaching/hh-coach-intelligence.mjs'
import {buildPublicMethodologyContext,PUBLIC_METHODOLOGY_SESSION,PUBLIC_METHODOLOGY_RELEASE} from '../coaching/hh-public-methodology.mjs'
import {AppError} from '../assessments/contracts.js'
import {configuredCoachNativeFreeProject,nativeFreeProjectUnavailableReason,authorizeNativeOwnerDirectFreeProject} from '../coaching/gemini-unbilled-project.mjs'
import {openGeminiLiveUpstream} from '../coaching/gemini-live-upstream.mjs'
import {smartStartEntry} from '../coaching/smart-start-live.mjs'
import {prepareStandardModuleEntry,standardModuleLiveUnavailableReason} from './standard-module-live.js'
import {STANDARD_MODULE_SEGMENT_SECONDS} from '../coaching/standard-module-live.mjs'
import {attachAntiStressNative} from '../coaching/anti-stress-free-native.mjs'
import {CLARITY_NATIVE_SEGMENT_SECONDS} from '../coaching/clarity-native-progress.mjs'
import {readClarityNativeProgress} from './clarity-native-progress.js'
export async function prepareCoachNativeRehearsal(request,config,{program,segmentDeadlineMs,upgrade=false,smartStart=false}={}){
 if(smartStart&&program!=='acquaintance')throw new AppError('ANTI_STRESS_NATIVE_UNAVAILABLE',503)
 if(upgrade)requireSameOrigin(request,config)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 const country=acquaintanceCountry(request),unavailable=reason=>({available:false,model:null,reason})
 let capability=unavailable('owner_required')
 const selected=configuredCoachNativeFreeProject(process.env,country,program)
 if(program==='standard'){
  // Use the very same owner/registry/allowance/provider gate as the engines
  // readiness response. A disabled registry must never advertise or upgrade
  // a standard voice socket that cannot load its versioned protocol.
  const reason=standardModuleLiveUnavailableReason(request,config,actor)
  capability=reason?unavailable(reason):selected?{available:true,model:selected.model,reason:'configured_pending_provider'}:unavailable('feature_disabled')
 }else if(verifiedCoachingQuotaOwner(actor)){
  capability=!selected?unavailable(nativeFreeProjectUnavailableReason(process.env,country,program)||'feature_disabled'):
   !sharedFreeCoachingAllowanceEnabled(config)?unavailable('allowance_unavailable'):
   {available:true,model:selected.model,reason:'configured_pending_provider'}
 }
 if(!upgrade){
  if(capability.available&&process.env.HH_MY_COACH_OWNER_NATIVE_RELAY_ENABLED==='true'&&['anti-stress','acquaintance'].includes(program))capability={...capability,ownerNativeRelay:true}
  if(capability.available){
   // Read-only readiness checks share the authenticated owner, but neither
   // depends on the other. Only the existing mint transaction can reserve.
   const windowSnapshot=async()=>{
    if(actor?.claims?.sub!==actor?.id)return {}
    try{return {voiceWindow:await readTrustedVoiceWindow(config,actor)}}
    catch{return {voiceWindow:null}}
   }
   try{
    const [progress,voice]=await Promise.all([program==='clarity'?readClarityNativeProgress(config,actor):null,windowSnapshot()])
    capability={...capability,...(program==='clarity'?{clarityProgress:progress}:{}),...voice}
   }catch{capability=unavailable('allowance_unavailable')}
  }
  // Log only a fixed owner-only readiness category, never credentials, country or account data.
  if(verifiedCoachingQuotaOwner(actor)&&!capability.available)console.warn('HH_COACH_NATIVE_READINESS',capability.reason)
  return {auth,capability}
 }
 if(!capability.available||request.headers.get('upgrade')?.toLowerCase()!=='websocket'||
   !Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=Date.now()+15000)throw new AppError('ANTI_STRESS_NATIVE_UNAVAILABLE',503)
 const allowance=createAcquaintanceFreeAllowance(config,actor,{nativeClarity:program==='clarity',nativeProgram:program})
 return {auth,attach:client=>attachAntiStressNative(client,{
  ...(smartStart?{readSmartStart:frame=>smartStartEntry(frame,{actor,key:config.encryptionKey})}:{}),
  ...(program==='standard'?{readStandard:frame=>prepareStandardModuleEntry(frame,config,actor)}:{}),
  owner:actor.id,program,deadlineAt:Math.min(segmentDeadlineMs,Date.now()+(program==='clarity'?CLARITY_NATIVE_SEGMENT_SECONDS+12:program==='standard'?STANDARD_MODULE_SEGMENT_SECONDS+12:192)*1000),uuid:randomUUID,
  // Owner, region, feature flags, nonpersonal entry and daily reservation remain mandatory.
  // The actual Gemini setup acknowledgement, not Cloud IAM, opens audio.
  verifyProject:({signal})=>authorizeNativeOwnerDirectFreeProject({env:process.env,program,country,owner:actor.id,signal}),
  loadVoiceDeliveryProfile:selection=>readPublishedCoachLiveVoice(config,actor,selection.personaId,selection.locale),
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
  attempt:async()=>{},delivered:async()=>{},
  openProvider:options=>openGeminiLiveUpstream({...options,handshakeTimeout:10000,maxBufferedBytes:256000})
 })}
}
