/** Gemini Live is a separately consented future transport for My Coach.
 * The expensive/free-data-use API must not silently replace owner-approved Groq.
 * Real client sessions are blocked until a Director-authoritative voice bridge,
 * provider privacy, cost, and hardware acceptance have all been approved. */
import {validGeminiCoachApiKey} from './gemini-coach-text.mjs'
const models=new Set(['gemini-3.1-flash-live-preview','gemini-3.8-live'])
// The owner's production secret uses this exact case. Preserve legacy
// names, but never guess between conflicting configured private credentials.
const privateKeyNames=['HH_GEMINI_API_KEY_Paid','HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY']
function privateLiveKey(env){
  const configured=privateKeyNames.map(name=>env[name]).filter(value=>value!==undefined&&value!==null&&value!=='')
  if(!configured.length||configured.some(value=>!validGeminiCoachApiKey(value)||value!==configured[0]||value===env.HH_GEMINI_FREE_API_KEY))return null
  return configured[0]
}
export const GEMINI_COACH_DEFAULT_MODEL='gemini-3.8-live'
export const GEMINI_LIVE_PRIVATE_WEBSOCKET='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent'
export const supportsPrivateGeminiLiveModel=model=>models.has(model)

function approvedPrivateLiveConfig(env,featureFlag){
  if(env[featureFlag]!=='true' ||
    env.HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED!=='true' ||
    env.HH_MY_COACH_GEMINI_SPEND_APPROVED!=='true' ||
    env.HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED!=='true')return null
  const apiKey=privateLiveKey(env)
  const selected=env.HH_MY_COACH_GEMINI_MODEL||GEMINI_COACH_DEFAULT_MODEL
  // A Free key must never enter the separately approved private transport.
  if(!validGeminiCoachApiKey(apiKey)||apiKey===env.HH_GEMINI_FREE_API_KEY||!models.has(selected))return null
  return {provider:'gemini_live',model:selected,apiKey}
}
export function geminiCoachLiveConfig(env={}){
  return approvedPrivateLiveConfig(env,'HH_MY_COACH_GEMINI_LIVE_ENABLED')
}
// Express Analysis is independently enabled; other courses do not inherit it.
export function geminiCoachExpressAnalysisConfig(env={}){
  return approvedPrivateLiveConfig(env,'HH_MY_COACH_EXPRESS_ANALYSIS_LIVE_ENABLED')
}
// Independently reviewed personal introduction. Never inherits the diagnostic
// or nonpersonal Gemini Free flag.
export function geminiCoachDreamsIntroConfig(env={}){
  return approvedPrivateLiveConfig(env,'HH_MY_COACH_DREAMS_INTRO_LIVE_ENABLED')
}

/** A narrowly scoped model-locked, one-use browser token. Never use a permanent
 * API key in client code. This helper is not an activation endpoint; it must
 * only be invoked by a separately authenticated, consented, rate-limited route
 * after the clinical/privacy review and real Coach Director bridge exist. */
export async function createGeminiCoachEphemeralToken(config,{
  fetcher=globalThis.fetch,now=Date.now(),signal
}={}){
  if(config?.provider!=='gemini_live'||!models.has(config.model)||
    !validGeminiCoachApiKey(config.apiKey))
    throw Error('GEMINI_COACH_NOT_CONFIGURED')
  const expires=new Date(now+25*60*1000).toISOString()
  const newSessionExpires=new Date(now+60*1000).toISOString()
  const response=await fetcher('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{
    method:'POST',redirect:'error',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','x-goog-api-key':config.apiKey},
    body:JSON.stringify({uses:1,expireTime:expires,newSessionExpireTime:newSessionExpires,
      liveConnectConstraints:{
        model:'models/'+config.model,
        config:{sessionResumption:{},responseModalities:['AUDIO'],
          contextWindowCompression:{slidingWindow:{}}}
      }}),
  })
  if(!response?.ok)throw Error('GEMINI_COACH_TOKEN_UNAVAILABLE')
  const reply=await response.json().catch(()=>null)
  if(typeof reply?.name!=='string'||reply.name.length<16||reply.name.length>8192)
    throw Error('GEMINI_COACH_TOKEN_INVALID')
  return {token:reply.name,model:config.model,expiresAt:expires}
}

/** Explicit deterministic picker, never a client-provided model ID or API key.
 * Gemini remains unavailable until ALL independently approved gates are true. */
export function resolveCoachVoiceEngine(choice,{geminiLiveEnabled=false}={}){
  if(choice==='gemini'&&geminiLiveEnabled===true)return 'gemini'
  return 'groq'
}
