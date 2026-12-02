// One-use, server-constrained Google credential. No permanent key or private
// profile crosses into browser code; no paid fallback or automatic mint retry.
import {antiStressNativeSetup,ANTI_STRESS_NATIVE_MODEL} from './anti-stress-free-native.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerPracticeCanResume} from './gemini-live-transport.mjs'
const endpoint='https://generativelanguage.googleapis.com/v1beta/auth_tokens'
const lockedFields='model,generationConfig,systemInstruction,tools,realtimeInputConfig,contextWindowCompression,inputAudioTranscription,outputAudioTranscription,proactivity,historyConfig,labels'
function rejection(code,definitive=false,providerStatus=null){
 const error=Error(code)
 error.definitive=definitive
 error.providerStatus=Number.isInteger(providerStatus)&&providerStatus>=100&&providerStatus<=599?providerStatus:null
 return error
}
// Both clocks are trusted server-side, but they need not have identical wall
// times. A minted token can only expire EARLIER than the durable reservation
// and must never exceed the actually granted seconds (including partial quota).
// Keep the original reservation unchanged for lock/settlement accounting.
export function ownerNativeMintDeadline(reservation,maxSeconds,now=Date.now()){
 const {expiresAtMs,reservedSeconds}=reservation||{}
 if(!Number.isSafeInteger(now)||now<=0||!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=0||
    !Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>1200||
    !Number.isInteger(reservedSeconds)||reservedSeconds<1||reservedSeconds>maxSeconds)
  throw rejection('NATIVE_TOKEN_WINDOW',true)
 const runtimeLimit=now+reservedSeconds*1000
 if(!Number.isSafeInteger(runtimeLimit))throw rejection('NATIVE_TOKEN_WINDOW',true)
 const deadline=Math.min(expiresAtMs,runtimeLimit)
 if(deadline<=now+1000)throw rejection('NATIVE_TOKEN_WINDOW_EXPIRED',true)
 return deadline
}
export async function issueOwnerNativeDirectToken(project,selection,program,expiresAtMs,{fetcher=globalThis.fetch,now=Date.now(),signal}={}){
 const courseSessionId=selection?.courseSessionId
 let maxSeconds
 try{maxSeconds=geminiOwnerPracticeWindow(program,courseSessionId)}catch{throw rejection('NATIVE_TOKEN_SELECTION',true)}
 if(project?.model!==ANTI_STRESS_NATIVE_MODEL||!validGeminiCoachApiKey(project.apiKey))
  throw rejection('NATIVE_TOKEN_CONFIG',true)
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(expiresAtMs))throw rejection('NATIVE_TOKEN_WINDOW',true)
 if(expiresAtMs<=now+1000)throw rejection('NATIVE_TOKEN_WINDOW_EXPIRED',true)
 // Database deadline compared to runtime clock; never silently extend a lease.
 if(expiresAtMs>now+maxSeconds*1000)throw rejection('NATIVE_TOKEN_WINDOW_OVER_MAX',true)
 if(signal?.aborted)throw rejection('NATIVE_TOKEN_ABORTED_BEFORE_MINT',true)
 const connectUntilMs=Math.min(now+30000,expiresAtMs-1000)
 let voiceName,body
 try{
  const reviewed=antiStressNativeSetup(selection,program)
  voiceName=reviewed.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName
  const {setup}=geminiOwnerPracticeSetup(project.model,voiceName,selection.locale,program,courseSessionId)
  setup.systemInstruction=reviewed.systemInstruction
  setup.systemInstruction.parts[0].text+='\nWhen the application starts, offer a brief warm greeting and one general or fictional coaching invitation, then listen. Do not ask for real personal facts.'
  setup.tools=[]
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
 if(code)throw rejection(code,true,response.status)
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
 return {schema:'HH_OWNER_NATIVE_DIRECT_V1',token:credential,model:project.model,voiceName,courseSessionId,sessionSeconds:maxSeconds,expiresAtMs,connectUntilMs}
}
