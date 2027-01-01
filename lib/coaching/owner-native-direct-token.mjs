import {appendCoachLivePromptSection} from './coach-live-prompt.mjs'
import {nativeNavigationSetupPolicy,nativeSemanticNavigationEnabled} from './native-semantic-navigation.mjs'
import {coachVoiceDeliveryReceipt} from './coach-live-voice-profiles.mjs'
import {coachVoiceModeForScenario} from './coach-program-mode.mjs'
import {stagedCoachAuditionDescriptor,stagedCoachAuditionSetup} from './staged-coach-audition.mjs'
// One-use, server-constrained Google credential. No permanent key or private
// profile crosses into browser code; no paid fallback or automatic mint retry.
import {antiStressNativeSetup,ANTI_STRESS_NATIVE_MODEL,resolveNativeScenarioSelection} from './anti-stress-free-native.mjs'
import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
import {nativeScenarioReleaseId} from './native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from './native-attuned-clarity.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerTransportWindow,GEMINI_OWNER_TRANSPORT_MAX_SECONDS,geminiOwnerPracticeCanResume} from './gemini-live-transport.mjs'
const endpoint='https://generativelanguage.googleapis.com/v1beta/auth_tokens'
const lockedFields='model,generationConfig,systemInstruction,tools,realtimeInputConfig,contextWindowCompression,inputAudioTranscription,outputAudioTranscription,proactivity,historyConfig,labels'
function rejection(code,definitive=false,providerStatus=null,setupReason=null){
 const error=Error(code)
 error.definitive=definitive
 error.providerStatus=Number.isInteger(providerStatus)&&providerStatus>=100&&providerStatus<=599?providerStatus:null
 error.setupReason=setupReason
 return error
}
// Convert known Google bad-request categories to fixed safe enums. Never
// return or log raw provider text; it can contain setup contents or credentials.
const setupReasons=['MASK_FIELD_MISMATCH','MASK_INVALID','MODEL_UNSUPPORTED','VOICE_INVALID','KEY_INVALID','EXPIRY_INVALID','SETUP_OTHER']
async function providerSetupReason(response){
 try{
  const detail=(await response.json())?.error?.message
  if(typeof detail!=='string'||detail.length>4096)return 'SETUP_OTHER'
  if(/fields? that are not specified in (?:the )?field[_ ]?mask/i.test(detail))return 'MASK_FIELD_MISMATCH'
  if(/field[_ ]?mask|fieldMask/i.test(detail))return 'MASK_INVALID'
  if(/(?:model[^.]{0,100}(?:not supported|unsupported|not found|invalid)|(?:unsupported|invalid) model)/i.test(detail))return 'MODEL_UNSUPPORTED'
  if(/(?:voice(?:name|_name| name|config| config)[^.]{0,100}(?:invalid|unsupported|not found|not supported)|(?:invalid|unsupported) voice)/i.test(detail))return 'VOICE_INVALID'
  if(/(?:api key|authorization key)[^.]{0,100}(?:invalid|not valid|not supported|expired)/i.test(detail))return 'KEY_INVALID'
  if(/expire[_ ]?time|expiration|new[_ ]?session[_ ]?expire/i.test(detail))return 'EXPIRY_INVALID'
 }catch{}
 return 'SETUP_OTHER'
}
export const ownerNativeSetupReason=value=>setupReasons.includes(value)?value:null
// Both clocks are trusted server-side, but they need not have identical wall
// times. A minted token can only expire EARLIER than the durable reservation
// and must never exceed the actually granted seconds (including partial quota).
// Keep the original reservation unchanged for lock/settlement accounting.
export function ownerNativeMintDeadline(reservation,maxSeconds,now=Date.now()){
 const {expiresAtMs,reservedSeconds}=reservation||{}
 if(!Number.isSafeInteger(now)||now<=0||!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=0||
    !Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>GEMINI_OWNER_TRANSPORT_MAX_SECONDS||
    !Number.isInteger(reservedSeconds)||reservedSeconds<1||reservedSeconds>maxSeconds)
  throw rejection('NATIVE_TOKEN_WINDOW',true)
 const runtimeLimit=now+reservedSeconds*1000
 if(!Number.isSafeInteger(runtimeLimit))throw rejection('NATIVE_TOKEN_WINDOW',true)
 const deadline=Math.min(expiresAtMs,runtimeLimit)
 if(deadline<=now+1000)throw rejection('NATIVE_TOKEN_WINDOW_EXPIRED',true)
 return deadline
}
export async function issueOwnerNativeDirectToken(project,selection,program,expiresAtMs,{fetcher=globalThis.fetch,now=Date.now(),signal,transportSeconds=null,navigationMode=null,transcriptionVocabularyProfile=null,stagedAudition=false}={}){
 const courseSessionId=selection?.courseSessionId
 const studioAudition=selection?.studioAudition
 const audition=stagedAudition||Boolean(studioAudition)
 let maxSeconds
 try{maxSeconds=geminiOwnerPracticeWindow(program,courseSessionId,selection?.personaId,selection?.scenarioReleaseId)}catch{throw rejection('NATIVE_TOKEN_SELECTION',true)}
 if(project?.model!==ANTI_STRESS_NATIVE_MODEL||!validGeminiCoachApiKey(project.apiKey))
  throw rejection('NATIVE_TOKEN_CONFIG',true)
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(expiresAtMs))throw rejection('NATIVE_TOKEN_WINDOW',true)
 if(expiresAtMs<=now+1000)throw rejection('NATIVE_TOKEN_WINDOW_EXPIRED',true)
 // Database deadline compared to runtime clock; never silently extend a lease.
 const transportLimit=transportSeconds===null?maxSeconds:transportSeconds
 if(transportLimit!==maxSeconds&&transportLimit!==geminiOwnerTransportWindow(program,courseSessionId,selection?.personaId,selection?.scenarioReleaseId))throw rejection('NATIVE_TOKEN_WINDOW_OVER_MAX',true)
 if(expiresAtMs>now+transportLimit*1000)throw rejection('NATIVE_TOKEN_WINDOW_OVER_MAX',true)
 if(signal?.aborted)throw rejection('NATIVE_TOKEN_ABORTED_BEFORE_MINT',true)
 const connectUntilMs=Math.min(now+30000,expiresAtMs-1000)
 // Retire the disabled synchronous pilot for every newly issued token.
 // Legacy socket/setup code remains for compatibility, never new admission.
 let voiceName,body,scenarioReleaseId
 try{
  if(audition&&(program!=='acquaintance'||navigationMode!==null||transcriptionVocabularyProfile!==null))throw Error('STAGED_COACH_AUDITION_INVALID')
  if(!audition)scenarioReleaseId=nativeScenarioReleaseId(resolveNativeScenarioSelection(selection,program))
  const reviewed=studioAudition?null:stagedAudition?stagedCoachAuditionSetup(selection):antiStressNativeSetup(selection,program)
  voiceName=studioAudition?.choice.voiceName??reviewed.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName
  const {setup}=geminiOwnerPracticeSetup(project.model,voiceName,selection.locale,program,courseSessionId,null,null,selection.personaId,navigationMode,transcriptionVocabularyProfile,scenarioReleaseId)
  setup.systemInstruction=studioAudition?{parts:[{text:studioAudition.instructions}]}:reviewed.systemInstruction
  setup.systemInstruction.parts[0].text+=studioAudition?'':stagedAudition?'\n'+ 'For this staged audition, follow only the exact source-owned first introduction and fictional invitation above.':selection.dialogueEdition===NATIVE_ATTUNED_CLARITY_EDITION?'\nOn application start, use only the exact versioned attuned opening invitation from the scenario and wait; do not add another welcome, worldview or readiness question. Do not solicit a topic before separate work permission.':
   isAttunedRelaxRatingRelease(scenarioReleaseId)?'\nLIVE RELAX. Reply immediately in ordinary conversation without waiting for the application. Use the exact next scenario question only when appropriate. Never repeat the method after a clear response. Agreement with the method is not practice permission. On refusal or uncertainty listen without advancing. Only application cues authorize private rating prompts, exercise fragments and closure. Never repeat a greeting. Phase 0 navigation, stop, safety and the agreed farewell retain priority.':program==='anti-stress'&&courseSessionId==='anti_stress_mini'?'\nWhen the application starts, follow the Relax Chat greeting and question exactly, then listen. No fictional-dialogue preface. Do not ask for real personal facts.':'\nWhen the application starts, offer a brief warm greeting and one registered neutral coaching question, then listen. Speak to the actual listener without assigning roles. Do not ask for real personal facts. A verified saved-session Phase 0 invitation overrides this fresh opening.'
  setup.systemInstruction.parts[0].text+='\nCONTINUITY AND VOICE LOCK: The opening is only for the first application start. A transport reconnect or session resumption is not a new meeting: continue from the last completed exchange without greeting, introduction or restarting the exercise. After the first delivered opening, this rule applies to EVERY subsequent turn, including silence, client interruptions, application reminders, practice pacing, correction and verified continuation cues. Never restart Phase 0 or introduce yourself again. A reminder repeats only the unanswered question; a pacing cue continues only the current exercise. If uncertain about context, ask one brief relevant clarification rather than restart. Keep the same selected speaking voice, register and character for every utterance. Never imitate a different person or switch to a narrator voice; paraphrase any quoted words in your own voice.'
  if(program==='anti-stress'&&courseSessionId==='anti_stress_mini')setup.systemInstruction.parts[0].text+='\nEARLY END: A naturally finished or mutually ended practice is final, even if time remains. Do not fill the remaining timer, reopen contact, ask another question or repeat the greeting. After a genuine final closing, end with a clear standalone farewell in the selected language (Russian: Хорошего дня! English: Have a good day!). This is not a new protocol step or consent signal.'
  if(navigationMode===null)setup.tools=[]
  setup.systemInstruction.parts[0].text=appendCoachLivePromptSection(setup.systemInstruction.parts[0].text,'tools','No per-turn Director tool is available. Never wait for one. Separate application recovery, explicit review and consented practice controls remain distinct from ordinary dialogue.'+(audition?'':' '+nativeNavigationSetupPolicy(selection.locale,nativeSemanticNavigationEnabled(navigationMode))))
  // AuthToken fieldMask may only accompany setup fields covered by that mask.
  // For every practice format the resume handle must remain a socket-side field, not
  // a token setup field. Sending sessionResumption:{} outside the mask causes
  // Google INVALID_ARGUMENT. The client still supplies {} or its resume handle.
  delete setup.sessionResumption
  body=JSON.stringify({uses:1,expireTime:new Date(expiresAtMs).toISOString(),newSessionExpireTime:new Date(connectUntilMs).toISOString(),
   fieldMask:lockedFields+(geminiOwnerPracticeCanResume(program,courseSessionId)?'':',sessionResumption'),bidiGenerateContentSetup:setup})
 }catch{throw rejection('NATIVE_TOKEN_LOCAL_SETUP',true)}
 // No provider request above. Definite local failures can release a reservation.
 if(signal?.aborted)throw rejection('NATIVE_TOKEN_ABORTED_BEFORE_MINT',true)
 let response
 try{
  response=await fetcher(endpoint,{
   method:'POST',cache:'no-store',redirect:'error',signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':project.apiKey},body
  })
 }catch{throw rejection(signal?.reason?.name==='TimeoutError'?'NATIVE_TOKEN_PROVIDER_TIMEOUT':'NATIVE_TOKEN_NETWORK')}
 const code={400:'NATIVE_TOKEN_SETUP',401:'NATIVE_TOKEN_AUTH',403:'NATIVE_TOKEN_AUTH',404:'NATIVE_TOKEN_MODEL',422:'NATIVE_TOKEN_SETUP',429:'NATIVE_TOKEN_QUOTA'}[response?.status]
 // A definitive HTTP rejection issued no usable token. An ambiguous transport
 // failure or success response with a missing token retains its full lease.
 if(code)throw rejection(code,true,response.status,code==='NATIVE_TOKEN_SETUP'?await providerSetupReason(response):null)
 if(!response?.ok){
  const status=response?.status
  if(Number.isInteger(status)&&status>=500&&status<600)throw rejection('NATIVE_TOKEN_PROVIDER_OUTAGE',false,status)
  throw rejection('NATIVE_TOKEN_PROVIDER_HTTP',false,status)
 }
 const reply=await response.json().catch(()=>null)
 const credential=reply?.name
 if(typeof credential!=='string'||credential===project.apiKey||credential.startsWith('AIza')||credential.startsWith('AQ.'))throw rejection('NATIVE_TOKEN_INVALID')
 try{geminiLiveSocketUrl(credential)}catch{throw rejection('NATIVE_TOKEN_INVALID')}
 if(signal?.aborted||Date.now()>=connectUntilMs)throw rejection('NATIVE_TOKEN_EXPIRED')
 return {schema:'HH_OWNER_NATIVE_DIRECT_V1',...(transcriptionVocabularyProfile!==null?{transcriptionVocabularyProfile}:{}),...(nativeSemanticNavigationEnabled(navigationMode)?{navigationMode}:{}),token:credential,model:project.model,voiceName,courseSessionId,...(audition?{audition:studioAudition?.choice??stagedCoachAuditionDescriptor(selection.personaId,selection.locale)}:{}),voiceDelivery:audition?null:coachVoiceDeliveryReceipt(selection.personaId,selection.locale,voiceName,coachVoiceModeForScenario({programId:program,courseSessionId}),selection.voiceDeliveryProfile,selection.voicePreferences),...(selection.voicePreferences&&Object.keys(selection.voicePreferences).length?{voicePreferences:selection.voicePreferences}:{}),...(Object.hasOwn(selection,'scenarioReleaseId')?{scenarioReleaseId}:{}),sessionSeconds:maxSeconds,...(transportLimit!==maxSeconds?{transportSeconds:transportLimit}:{}),expiresAtMs,connectUntilMs,...(selection.dialogueEdition===NATIVE_ATTUNED_CLARITY_EDITION?{dialogueEdition:selection.dialogueEdition}:{})}
}
