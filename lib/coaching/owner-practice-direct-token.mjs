// Reuse November's locked ephemeral-token transport. No permanent key, personal
// profile, history or client-supplied system prompt may enter the browser token.
import {antiStressNativeSetup,ANTI_STRESS_NATIVE_MODEL} from './anti-stress-free-native.mjs'
import {geminiInputTranscriptionConfig} from './gemini-live-transport.mjs'
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
import {serverLockedLiveFields} from './gemini-live-free.mjs'

export const OWNER_PRACTICE_MAX_SECONDS=Object.freeze({'anti-stress':180,clarity:1200,acquaintance:180})
export const ownerPracticeSeconds=program=>Object.hasOwn(OWNER_PRACTICE_MAX_SECONDS,program)?OWNER_PRACTICE_MAX_SECONDS[program]:0
export function ownerPracticeTokenSetup(selection,program){
 if(!ownerPracticeSeconds(program))throw Error('GEMINI_LIVE_REQUEST_INVALID')
 const setup=antiStressNativeSetup(selection,program)
 setup.inputAudioTranscription=geminiInputTranscriptionConfig(selection.locale)
 setup.outputAudioTranscription={}
 setup.sessionResumption={}
 if(program==='clarity')setup.contextWindowCompression={slidingWindow:{}}
 setup.systemInstruction.parts[0].text+='\nStart with one brief welcoming sentence and one concrete question about the imaginary example or general exercise. Wait for an actual answer. Never request personal facts.'
 return setup
}
export async function issueOwnerPracticeToken(project,selection,program,{expiresAtMs,newSessionExpiresAtMs,signal,fetcher=globalThis.fetch,now=Date.now()}={}){
 const max=ownerPracticeSeconds(program)
 if(!max||project?.model!==ANTI_STRESS_NATIVE_MODEL||!validGeminiCoachApiKey(project.apiKey)||
   !Number.isSafeInteger(expiresAtMs)||!Number.isSafeInteger(newSessionExpiresAtMs)||
   now>=newSessionExpiresAtMs||newSessionExpiresAtMs>expiresAtMs||
   expiresAtMs-now>max*1000||signal?.aborted)throw Error('GEMINI_LIVE_REQUEST_INVALID')
 const setup=ownerPracticeTokenSetup(selection,program)
 const expiresAt=new Date(expiresAtMs).toISOString()
 let response
 try{response=await fetcher('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{
   method:'POST',cache:'no-store',redirect:'error',signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':project.apiKey},
   body:JSON.stringify({uses:1,expireTime:expiresAt,newSessionExpireTime:new Date(newSessionExpiresAtMs).toISOString(),
     fieldMask:serverLockedLiveFields,bidiGenerateContentSetup:setup})
 })}catch{throw Error('GEMINI_LIVE_TOKEN_UNAVAILABLE')}
 if(response?.status===429)throw Error('GEMINI_LIVE_RATE_LIMIT')
 if(response?.status===401||response?.status===403)throw Error('GEMINI_LIVE_AUTH_FAILURE')
 if(response?.status===400||response?.status===422)throw Error('GEMINI_LIVE_PROVIDER_BAD_REQUEST')
 if(response?.status===404)throw Error('GEMINI_LIVE_PROVIDER_MODEL_UNAVAILABLE')
 if(response?.status>=500)throw Error('GEMINI_LIVE_PROVIDER_UNAVAILABLE')
 if(!response?.ok)throw Error('GEMINI_LIVE_TOKEN_UNAVAILABLE')
 const value=await response.json().catch(()=>null)
 if(typeof value?.name!=='string'||!/^auth_tokens\/[A-Za-z0-9_.:/-]{6,8170}$/.test(value.name))throw Error('GEMINI_LIVE_TOKEN_INVALID')
 return {schema:'HH_GEMINI_OWNER_DIRECT_PRACTICE_V1',token:value.name,model:project.model,
  voiceName:setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,expiresAt}
}
