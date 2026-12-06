// Server-only, bounded one-turn AUDIO Live inference for reviewed public facts.
// This is not a microphone session and not a generateContent/TTS substitution.
import {openGeminiLiveUpstream} from '../coaching/gemini-live-upstream.mjs';
import {geminiFreeLiveConfig} from '../coaching/gemini-live-free.mjs';
import {geminiLiveTextMessage,appendGeminiLiveTranscript} from '../coaching/gemini-live-transport.mjs';
import {assessRoleReply} from './role-output-guard.mjs';
import {waveGeminiPublicReadiness} from './wave-gemini-public.mjs';
import {ihelpLivePrompt} from './ihelp-gemini-live-intent.mjs';

export function ihelpLiveConfig({eligible=false,env=process.env}={}){
 if(env.HH_IHELP_GEMINI_LIVE_ENABLED!=='true'||waveGeminiPublicReadiness({eligible,env})!=='ready_for_public_turn')return null;
 return geminiFreeLiveConfig(env);
}
export async function ihelpLiveReply({input,config,signal,open=openGeminiLiveUpstream}={}){
 const prompt=ihelpLivePrompt(input);
 if(!prompt||config?.provider!=='gemini_live_free'||config.model!=='gemini-3.1-flash-live-preview'||signal?.aborted)return null;
 const deadline=AbortSignal.timeout(9000);
 const stop=signal?AbortSignal.any([signal,deadline]):deadline;
 return new Promise(resolve=>{
  let upstream,done=false,ready=false,caption='',audioObserved=false;
  const finish=value=>{
   if(done)return;
   done=true;stop.removeEventListener('abort',cancel);
   try{upstream?.close()}catch{}
   resolve(value);
  };
  const cancel=()=>finish(null);
  try{
   upstream=open({apiKey:config.apiKey,signal:stop,handshakeTimeout:3500,maxBufferedBytes:65536});
   const socket=upstream.socket;
   socket.on('error',cancel);socket.on('close',cancel);
   stop.addEventListener('abort',cancel,{once:true});
   if(stop.aborted){cancel();return}
   socket.on('open',()=>{
    if(done)return;
    try{upstream.send({setup:{model:'models/'+config.model,generationConfig:{responseModalities:['AUDIO'],maxOutputTokens:256},systemInstruction:{parts:[{text:prompt.system}]},outputAudioTranscription:{}}})}catch{cancel()}
   });
   socket.on('message',raw=>{
    if(done)return;
    try{
     const frame=JSON.parse(raw.toString());
     if(frame.error||frame.goAway||frame.toolCall){cancel();return}
     if(Object.hasOwn(frame,'setupComplete')){
      if(ready){cancel();return}
      ready=true;upstream.send(geminiLiveTextMessage(prompt.fact));return
     }
     if(!ready)return;
     const content=frame.serverContent;
     if(!content)return;
     if(content.interrupted){cancel();return}
     if(Array.isArray(content.modelTurn?.parts)&&content.modelTurn.parts.some(p=>typeof p.inlineData?.data==='string'&&p.inlineData.data.length>0&&/^audio\/pcm(?:;|$)/i.test(p.inlineData.mimeType||'')))audioObserved=true;
     if(typeof content.outputTranscription?.text==='string')caption=appendGeminiLiveTranscript(caption,content.outputTranscription.text);
     if(caption.length>600){cancel();return}
     if(content.turnComplete!==true)return;
     const reply=caption.trim();
     if(!audioObserved||reply.length<10||/[?？<>]/u.test(reply)||/https?:|www\.|\d|\p{Sc}/iu.test(reply)||!assessRoleReply({text:reply,locale:input.locale,role:'secretary'}).ok){cancel();return}
     finish({schema:'ihelp-public-live-v1',reply,source:'gemini-live-public',modelUsed:true});
    }catch{cancel()}
   });
  }catch{cancel()}
 });
}
