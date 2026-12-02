// One-use, server-constrained Google credential. No permanent key or private
// profile crosses into browser code; no paid fallback or automatic mint retry.
import {antiStressNativeSetup,ANTI_STRESS_NATIVE_MODEL} from './anti-stress-free-native.mjs'
import {geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerPracticeCanResume} from './gemini-live-transport.mjs'
const endpoint='https://generativelanguage.googleapis.com/v1beta/auth_tokens'
const lockedFields='model,generationConfig,systemInstruction,tools,realtimeInputConfig,contextWindowCompression,inputAudioTranscription,outputAudioTranscription,proactivity,historyConfig,labels'
function rejection(code,definitive=false){
 const error=Error(code)
 error.definitive=definitive
 return error
}
export async function issueOwnerNativeDirectToken(project,selection,program,expiresAtMs,{fetcher=globalThis.fetch,now=Date.now(),signal}={}){
 const courseSessionId=selection?.courseSessionId
 let maxSeconds
 try{maxSeconds=geminiOwnerPracticeWindow(program,courseSessionId)}catch{throw rejection('NATIVE_TOKEN_UNAVAILABLE')}
 const resumable=geminiOwnerPracticeCanResume(program,courseSessionId)
 if(project?.model!==ANTI_STRESS_NATIVE_MODEL||typeof project.apiKey!=='string'||!/^AIza[A-Za-z0-9_-]{24,}$/.test(project.apiKey)||
  !Number.isSafeInteger(now)||!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=now+1000||expiresAtMs>now+maxSeconds*1000||signal?.aborted)
  throw rejection('NATIVE_TOKEN_UNAVAILABLE')
 const reviewed=antiStressNativeSetup(selection,program)
 const voiceName=reviewed.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName
 const {setup}=geminiOwnerPracticeSetup(project.model,voiceName,selection.locale,program,courseSessionId)
 setup.systemInstruction=reviewed.systemInstruction
 setup.systemInstruction.parts[0].text+='\nWhen the application starts, offer a brief warm greeting and one general or fictional coaching invitation, then listen. Do not ask for real personal facts.'
 setup.tools=[]
 const expiresAt=new Date(expiresAtMs).toISOString()
 const connectUntilMs=Math.min(now+30000,expiresAtMs-1000)
 let response
 try{
  response=await fetcher(endpoint,{
   method:'POST',cache:'no-store',redirect:'error',signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':project.apiKey},
   body:JSON.stringify({uses:1,expireTime:expiresAt,newSessionExpireTime:new Date(connectUntilMs).toISOString(),
    fieldMask:lockedFields+(resumable?'':',sessionResumption'),bidiGenerateContentSetup:setup})
  })
 }catch{throw rejection('NATIVE_TOKEN_NETWORK')}
 const code={400:'NATIVE_TOKEN_SETUP',401:'NATIVE_TOKEN_AUTH',403:'NATIVE_TOKEN_AUTH',404:'NATIVE_TOKEN_MODEL',422:'NATIVE_TOKEN_SETUP',429:'NATIVE_TOKEN_QUOTA'}[response?.status]
 // A definitive HTTP rejection issued no usable token. An ambiguous transport
 // failure or success response with a missing token retains its full lease.
 if(code)throw rejection(code,true)
 if(!response?.ok){
  const status=response?.status
  if(Number.isInteger(status)&&status>=500&&status<600)throw rejection('NATIVE_TOKEN_PROVIDER_OUTAGE')
  throw rejection('NATIVE_TOKEN_PROVIDER_HTTP')
 }
 const reply=await response.json().catch(()=>null)
 const credential=reply?.name
 if(typeof credential!=='string'||credential===project.apiKey||credential.startsWith('AIza'))throw rejection('NATIVE_TOKEN_INVALID')
 try{geminiLiveSocketUrl(credential)}catch{throw rejection('NATIVE_TOKEN_INVALID')}
 if(signal?.aborted||Date.now()>=connectUntilMs)throw rejection('NATIVE_TOKEN_EXPIRED')
 return {schema:'HH_OWNER_NATIVE_DIRECT_V1',token:credential,model:project.model,voiceName,courseSessionId,sessionSeconds:maxSeconds,expiresAtMs,connectUntilMs}
}
