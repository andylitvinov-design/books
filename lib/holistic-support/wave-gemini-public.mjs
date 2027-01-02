// Shared Wave public-knowledge adapter. Never send raw messages, history,
 // identifiers, personal facts, private prompts or CRM data to Gemini Free.
import {geminiCoachTextConfig,verifiedGeminiCoachingReply} from '../coaching/gemini-coach-text.mjs';
import {assessRoleReply} from './role-output-guard.mjs';

import {waveGeminiPublicIntent,waveGeminiPublicPrompt} from './wave-public-intents.mjs';
export {waveGeminiPublicTopic,waveGeminiPublicIntent} from './wave-public-intents.mjs';

export function waveGeminiPublicEligibility(metadata){
 // This is server-controlled app_metadata from auth.getUser, never user_metadata
 // or untrusted request fields. Absent/expired consent or unknown region => no calls.
 return metadata?.version===1&&metadata?.adultVerified===true&&
  metadata?.eligibleRegionVerified===true&&metadata?.publicGeminiConsent===true&&
  Number.isSafeInteger(metadata?.expiresAtMs)&&metadata.expiresAtMs>Date.now();
}
export function waveGeminiPublicQuota(actorId){
 return [
  {bucket:{op:'my-coach-gemini_free-global-day'},limit:30,seconds:86400},
  {bucket:{op:'my-coach-gemini_free-actor-day',actor:actorId},limit:16,seconds:86400},
  {bucket:{op:'wave-gemini-free-public-actor-minute',actor:actorId},limit:4,seconds:60},
 ];
}
// Read-only configuration readiness: never a provider call or a claim of live inference.
 // Return only a finite status code, never the API key, metadata or account identity.
 export function waveGeminiPublicReadiness({eligible=false,env=process.env}={}){
  if(env.HH_WAVE_GEMINI_PUBLIC_ENABLED!=='true')return 'disabled';
  if(env.HH_WAVE_GEMINI_FREE_BILLING_DISABLED_CONFIRMED!=='true')return 'billing_unconfirmed';
  if(!geminiCoachTextConfig(env,'gemini_free'))return 'provider_unconfigured';
  if(eligible!==true)return 'account_ineligible';
  return 'ready_for_public_turn';
 }
export async function waveGeminiPublicReply({message,locale,history=[],eligible=false,env=process.env,reserve,signal,fetcher}={}){
 if(signal?.aborted||waveGeminiPublicReadiness({eligible,env})!=='ready_for_public_turn'||
  typeof reserve!=='function')return null;
 const intent=waveGeminiPublicIntent(message,locale,history);
 if(!intent)return null;
 const prompt=waveGeminiPublicPrompt({...intent,locale});
 if(!prompt)return null;
 const config=geminiCoachTextConfig(env,'gemini_free');
 if(!config)return null;
 // Only constants leave the server; no request-derived strings other than
 // finite language/topic selection. Director retains actions and state.
 const messages=[
  {role:'system',content:'Return only JSON {"reply":"..."} in '+prompt.language+'. Answer in 1–3 useful sentences. '+prompt.action+' Do not assume facts about a client. No medical or financial advice, service recommendations, prices, URLs, questions, personal claims or actions.'},
  {role:'user',content:prompt.fact},
 ];
 try{
  await reserve();
  if(signal?.aborted)return null;
  const result=await verifiedGeminiCoachingReply(config,{messages},fetcher,signal);
  if(signal?.aborted)return null;
  const obj=JSON.parse(result.text);
  if(!obj||Object.keys(obj).length!==1||typeof obj.reply!=='string')return null;
  const reply=obj.reply.trim();
  if(reply.length<10||reply.length>600||/[?？<>]/u.test(reply)||/https?:|www\.|\d|\p{Sc}/iu.test(reply)||
    !assessRoleReply({text:reply,locale,role:'secretary'}).ok)return null;
  return {reply,source:'gemini-free-public',modelUsed:true};
 }catch{return null;}
}
