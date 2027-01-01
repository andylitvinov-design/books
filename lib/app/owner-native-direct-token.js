import 'server-only'
import {readStudioAuditionEntry} from '../coaching/coach-studio-audition.mjs'
import {randomUUID} from 'node:crypto'
import {issueExpressReviewGrantForNativeToken} from '../coaching/express-stt-review-server.mjs'
import {AppError} from '../assessments/contracts.js'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {nativeCoachAccessReason} from './native-coach-admission.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {readBody} from './http.js'
import {transaction} from './database.js'
import {lockCourseOwner} from './course-access.js'
import {directCoachingWindowActive,reserveTrustedFreeCoachingTime,reserveUnlimitedOwnerCoachingTime,settleTrustedFreeCoachingTime} from './coaching-free-day-quota.js'
import {authorizeNativeOwnerDirectFreeProject,consumeNativeOwnerDirectAdmission,nativeFreeProjectUnavailableReason} from '../coaching/gemini-unbilled-project.mjs'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForNative} from '../coaching/coach-dialogue-skills.mjs'
import {readAntiStressNativeEntry} from '../coaching/anti-stress-free-native.mjs'
import {NATIVE_ASR_VOCABULARY_HEADER,selectNativeAsrVocabulary} from '../coaching/coach-speech-review-glossary.mjs'
import {readStagedCoachAuditionEntry} from '../coaching/staged-coach-audition.mjs'
import {NATIVE_SEMANTIC_NAVIGATION,NATIVE_NAVIGATION_HEADER} from '../coaching/native-semantic-navigation.mjs'
import {geminiOwnerPracticeWindow,geminiOwnerTransportWindow} from '../coaching/gemini-live-transport.mjs'
import {caesarVoiceTicket} from '../coaching/caesar-voice-window.mjs'
import {issueCaesarVideoGrant} from '../coaching/caesar-owner-video-grant.mjs'
import {issueOwnerNativeDirectToken,ownerNativeMintDeadline,ownerNativeSetupReason} from '../coaching/owner-native-direct-token.mjs'

const unavailable=()=>new AppError('NATIVE_TOKEN_UNAVAILABLE',503)
const busy=()=>new AppError('NATIVE_TOKEN_BUSY',409)
const clock=async db=>Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0]?.now_ms)
const definitiveCodes=new Set(['NATIVE_TOKEN_SETUP','NATIVE_TOKEN_AUTH','NATIVE_TOKEN_MODEL','NATIVE_TOKEN_QUOTA','NATIVE_TOKEN_SELECTION','NATIVE_TOKEN_CONFIG','NATIVE_TOKEN_WINDOW','NATIVE_TOKEN_WINDOW_EXPIRED','NATIVE_TOKEN_WINDOW_OVER_MAX','NATIVE_TOKEN_ABORTED_BEFORE_MINT','NATIVE_TOKEN_LOCAL_SETUP'])
const ambiguousCodes=new Set(['NATIVE_TOKEN_NETWORK','NATIVE_TOKEN_EXPIRED','NATIVE_TOKEN_INVALID','NATIVE_TOKEN_PROVIDER_OUTAGE','NATIVE_TOKEN_PROVIDER_HTTP','NATIVE_TOKEN_PROVIDER_TIMEOUT'])

// Same account lock and quota ledger as the previous live transports. Reserve
// the entire possible direct credential window, not untrusted browser time.
// This random practice protocol must NEVER credit verified Clarity minutes.
async function reserve(config,actor,project,program,maxSeconds){
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const now=await clock(db)
  if(!Number.isSafeInteger(now)||now<=0)throw unavailable()
  if(await directCoachingWindowActive(db,actor,now))throw busy()
  const relay=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
  if(relay){
   const expiry=Number(relay.possible_expires_at_ms),closed=relay.provider_closed_at_ms===null?expiry:Number(relay.provider_closed_at_ms)
   if(!Number.isSafeInteger(expiry)||!Number.isSafeInteger(closed)||Math.min(expiry,closed)>now)throw busy()
  }
  const admission=consumeNativeOwnerDirectAdmission(project,{owner:actor.id,program})
  if(!admission||Date.now()>=admission.expiresAtMs)throw unavailable()
  const operationId=randomUUID(),protocolId=randomUUID()
  const grant=verifiedCoachingQuotaOwner(actor)
   ?await reserveUnlimitedOwnerCoachingTime(db,actor,operationId,protocolId,maxSeconds)
   :await reserveTrustedFreeCoachingTime(db,operationId,protocolId,maxSeconds,{withReservation:true})
  // A direct credential cannot be cut short by the server. Roll back a partial
  // reservation before minting so that the remaining time is still available.
  if(grant.reservedSeconds!==maxSeconds)throw new AppError('COACHING_FREE_DAILY_LIMIT',409)
  if(Date.now()>=admission.expiresAtMs||!Number.isSafeInteger(grant.expiresAtMs)||grant.expiresAtMs<=Date.now()+1000)throw unavailable()
  const row=(await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2) on conflict(account_id) do update set possible_expires_at_ms=greatest(coaching_direct_live_windows.possible_expires_at_ms,excluded.possible_expires_at_ms) returning possible_expires_at_ms',[actor.id,grant.expiresAtMs])).rows[0]
  if(Number(row?.possible_expires_at_ms)!==grant.expiresAtMs)throw unavailable()
  return {operationId,protocolId,expiresAtMs:grant.expiresAtMs,reservedSeconds:grant.reservedSeconds}
 })
}

// A definitive local pre-mint or provider rejection allows returning an unused reservation.
// Never trust a browser stop, a timeout or an ambiguous provider response.
async function retireRejected(config,actor,grant){
 return settleNativeGrant(config,actor,grant,0,null)
}

// Only a server-owned socket may use this closure. The browser never receives it.
async function retireServerOwned(config,actor,grant,openedAtMs,closedAtMs){
 if(!Number.isSafeInteger(openedAtMs)||!Number.isSafeInteger(closedAtMs)||
    openedAtMs<grant.expiresAtMs-grant.reservedSeconds*1000||
    closedAtMs<openedAtMs||closedAtMs>grant.expiresAtMs)return false
 return settleNativeGrant(config,actor,grant,closedAtMs-openedAtMs,closedAtMs)
}

async function settleNativeGrant(config,actor,grant,elapsedMs,closedAtMs){
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const row=(await db.query('select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=$1 for update',[actor.id])).rows[0]
  if(Number(row?.possible_expires_at_ms)!==grant.expiresAtMs)return false
  const now=await clock(db)
  if(!Number.isSafeInteger(now)||(closedAtMs!==null&&now<closedAtMs)||now>=grant.expiresAtMs)return false
  // Native reservations start immediately. The observed-end overload is
  // exclusively for delayed grants and rejects these as unverified.
  const result=await settleTrustedFreeCoachingTime(db,grant.operationId,grant.protocolId,elapsedMs)
  // A replay may refer to a replaced window with the same expiry.
  if(result!=='settled')return false
  const changed=await db.query('update app_private.coaching_direct_live_windows set possible_expires_at_ms=$2 where account_id=$1 and possible_expires_at_ms=$3 returning possible_expires_at_ms',[actor.id,now,grant.expiresAtMs])
  if(Number(changed.rows[0]?.possible_expires_at_ms)!==now)throw unavailable()
  return true
 })
}

export async function prepareOwnerNativeDirectToken(request,config,program,{stagedAudition=false,studioAudition=false,serverOwned=false}={}){
 const audition=stagedAudition||studioAudition
 if(serverOwned&&audition)throw unavailable()
 requireSameOrigin(request,config)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 const quotaOwner=verifiedCoachingQuotaOwner(actor)
 if((audition||serverOwned)&&!quotaOwner)throw new AppError('NATIVE_TOKEN_OWNER_REQUIRED',403)
 const denied=nativeCoachAccessReason(config,actor,program)
 if(denied==='login')throw new AppError('SIGN_IN_REQUIRED',401)
 if(denied){
  if(audition&&denied==='allowance_unavailable')throw new AppError('NATIVE_TOKEN_ALLOWANCE_UNAVAILABLE',503)
  throw unavailable()
 }
 const body=await readBody(request,2048)
 let selection
 try{
  if(audition&&program!=='acquaintance')throw Error('STAGED_COACH_AUDITION_INVALID')
  selection=studioAudition?readStudioAuditionEntry(body,actor.id):stagedAudition?readStagedCoachAuditionEntry(JSON.stringify(body),actor.id):readAntiStressNativeEntry(JSON.stringify(body),actor.id,program)
 }
 catch{throw new AppError('NATIVE_TOKEN_CONSENT_REQUIRED',400)}
 // No token and no rate/DB operation until the signed-in account, exact
 // nonpersonal consent, current region, model and existing Free flag pass.
 if(studioAudition){
  const {loadStudioAudition}=await import('./my-coach-studio-drafts.js')
  selection=await loadStudioAudition(actor,selection)
 }
 const country=acquaintanceCountry(request)
 if(audition){
  const reason=nativeFreeProjectUnavailableReason(process.env,country,program,{detailed:true})
  if(reason)throw new AppError('NATIVE_TOKEN_'+reason.toUpperCase(),503)
 }
 const project=authorizeNativeOwnerDirectFreeProject({env:process.env,country,program,owner:actor.id,signal:request.signal})
 const keyKind=project.apiKey.startsWith('AQ.')?'authorization':project.apiKey.startsWith('AIza')?'standard':'other'
 // The attestation is single-use and expires in 30 seconds. The DB transaction
 // must complete within it, otherwise it rolls back before provider work.
 if(!audition){
  const skillMode=coachSkillsModeForNative(program)
  // The authenticated account's committed settings, not a browser draft,
  // are authoritative before the locked Gemini setup is constructed.
  const [skillEditorial,savedSkills,voiceDeliveryProfile]=await Promise.all([
   readPublishedSkillEditorial(config,actor,selection.personaId,skillMode),
   readMyCoachSkillPreference(config,actor,selection.personaId,skillMode),
   readPublishedCoachLiveVoice(config,actor,selection.personaId,selection.locale)
  ])
  selection={...selection,voiceDeliveryProfile,dialogueSkills:savedSkills.settings||{},dialogueCharacteristics:savedSkills.characteristics||{},voicePreferences:savedSkills.voicePreferences||{},...(skillEditorial?{skillEditorial}:{})}
 }
 const maxSeconds=geminiOwnerPracticeWindow(program,selection.courseSessionId,selection.personaId,selection.scenarioReleaseId)
 const transportSeconds=geminiOwnerTransportWindow(program,selection.courseSessionId,selection.personaId,selection.scenarioReleaseId)
 if(serverOwned&&transportSeconds>600)throw unavailable()
 const grant=await reserve(config,actor,project,program,transportSeconds)
 // Provider and single-window guards apply to every account.
 let token
 try{
  const mintNow=Date.now()
  const mintExpiry=ownerNativeMintDeadline(grant,transportSeconds,mintNow)
  token=await issueOwnerNativeDirectToken(project,selection,program,mintExpiry,{
   // Incident #6273: restore the original tool-free native Free handshake.
   // Keep the experimental Director implementation for isolated testing; do
   // not admit its provider tool until real Free handshake acceptance.
   now:mintNow,transportSeconds,enableTurnDirector:false,signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)]),stagedAudition,
   // Old clients never receive a tool-enabled token. The pilot stays off until
   // the existing Free constrained handshake and real audio path are accepted.
   ...(quotaOwner?{
    navigationMode:!serverOwned&&!audition&&process.env.HH_OWNER_NATIVE_SEMANTIC_NAVIGATION_ENABLED==='true'&&request.headers.get(NATIVE_NAVIGATION_HEADER)===NATIVE_SEMANTIC_NAVIGATION?NATIVE_SEMANTIC_NAVIGATION:null,
    transcriptionVocabularyProfile:audition?null:selectNativeAsrVocabulary(process.env.HH_OWNER_NATIVE_TRANSCRIPTION_VOCABULARY_ENABLED,request.headers.get(NATIVE_ASR_VOCABULARY_HEADER))
   }:{})
  })
 }catch(error){
  if(error?.definitive===true&&definitiveCodes.has(error.message)){
   await retireRejected(config,actor,grant).catch(()=>{})
  }
  const code=definitiveCodes.has(error?.message)||ambiguousCodes.has(error?.message)?error.message:'NATIVE_TOKEN_UNAVAILABLE'
  // Fixed category and actual HTTP status only (0 = none observed).
  const status=Number.isInteger(error?.providerStatus)&&error.providerStatus>=100&&error.providerStatus<=599?error.providerStatus:0
  console.warn('HH_OWNER_NATIVE_TOKEN_MINT',code,status,keyKind,ownerNativeSetupReason(error?.setupReason)||'none')
  throw new AppError(code,code==='NATIVE_TOKEN_QUOTA'?429:503)
 }
 // A provider-issued credential retains its audit window even if delivery fails.
 console.info('HH_OWNER_NATIVE_TOKEN_MINT_OK',keyKind,maxSeconds,transportSeconds)
 if(quotaOwner&&!audition&&process.env.HH_SIMLI_OWNER_DIALOGUE_PILOT==='owner-caesar-non-sensitive-only'){
  const caesarVideoGrant=issueCaesarVideoGrant({key:config.encryptionKey,owner:actor.id,program,selection,token,grant})
  if(caesarVideoGrant)token={...token,caesarVideoGrant}
 }
 if(!audition&&!token.caesarVideoGrant&&token.courseSessionId===selection.courseSessionId){
  const motionTicket=caesarVoiceTicket({key:config.encryptionKey,account:actor.id,selection,binding:grant,
   remainingMs:token.sessionSeconds*1000,enabled:process.env.HH_CAESAR_MOTION_PREVIEW==='reviewed-timing-v1'})
  if(motionTicket)token={...token,motionTicket}
 }
 const expressReview=!quotaOwner||audition?null:issueExpressReviewGrantForNativeToken({owner:actor.id,program,selection,country:acquaintanceCountry(request),token})
 if(!serverOwned)return {auth,token:expressReview?{...token,expressReview}:token}
 return {
  auth,token:expressReview?{...token,expressReview}:token,
  finalizeServerClose:(openedAtMs,closedAtMs)=>retireServerOwned(config,actor,grant,openedAtMs,closedAtMs),
  finalizeUnusedServerToken:()=>retireRejected(config,actor,grant)
 }
}
