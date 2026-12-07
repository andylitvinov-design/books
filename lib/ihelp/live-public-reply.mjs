// Real, bounded server-side Gemini Live call using public constants only.
import {openGeminiLiveUpstream} from '../coaching/gemini-live-upstream.mjs';
import {readGeminiLiveServerMessage,appendGeminiLiveTranscript,geminiLiveTextMessage} from '../coaching/gemini-live-transport.mjs';
import {geminiCoachTextConfig} from '../coaching/gemini-coach-text.mjs';
import {waveGeminiPublicReadiness} from '../holistic-support/wave-gemini-public.mjs';
import {assessRoleReply} from '../holistic-support/role-output-guard.mjs';
import {mayRenderPublicGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs';
import {ihelpLivePrompt,IHELP_LIVE_MODEL} from './live-public-intent.mjs';
export function ihelpLiveConfig({env=process.env,eligible=false,country}={}){
 if(env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED!=='true'||waveGeminiPublicReadiness({eligible,env})!=='ready_for_public_turn'||!mayRenderPublicGeminiAudio(country))return null;
 const c=geminiCoachTextConfig(env,'gemini_free');
 return c?{apiKey:c.apiKey,model:IHELP_LIVE_MODEL}:null;
}
function checkedReply(text,locale){
 const reply=text.trim();
 return reply.length>=10&&reply.length<=600&&!/[<>]/u.test(reply)&&!/https?:|www\.|\d|\p{Sc}/iu.test(reply)&&assessRoleReply({text:reply,locale,role:'secretary'}).ok?reply:null;
}
export async function requestIHelpLiveReply({input,env=process.env,eligible=false,country,signal,open=openGeminiLiveUpstream}={}){
 const prompt=ihelpLivePrompt(input),config=ihelpLiveConfig({env,eligible,country});
 if(!prompt||!config||signal?.aborted)throw Error('IHELP_LIVE_UNAVAILABLE');
 const instructions='You are iHelp, the nonclinical Holistic House public information guide. Speak in '+prompt.language+
  '. Answer naturally in two or three short sentences under 60 words. '+prompt.action+
  ' Use only the supplied public facts. Do not infer personal circumstances. No diagnosis, medical or financial advice, prices, URLs, invented resources, promises, fabricated actions or private data. No coaching protocol. At most one optional clarification question.';
 const reply=await new Promise((resolve,reject)=>{
  let upstream,timer,settled=false,opened=false,setup=false,hadAudio=false,transcript='';
  const finish=(value=null)=>{
   if(settled)return;
   settled=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);
   try{upstream?.close();}catch{}
   if(value)resolve(value);else reject(Error('IHELP_LIVE_UNAVAILABLE'));
  };
  const cancel=()=>finish();
  timer=setTimeout(cancel,16000);signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted){finish();return;}
  try{
   upstream=open({apiKey:config.apiKey,signal,handshakeTimeout:6000,maxBufferedBytes:600000});
   const {socket,send}=upstream;
   socket.on('error',cancel);socket.on('close',cancel);
   socket.on('open',()=>{
    if(settled||opened)return;
    opened=true;
    try{send({setup:{model:'models/'+config.model,generationConfig:{responseModalities:['AUDIO'],maxOutputTokens:1100},systemInstruction:{parts:[{text:instructions}]},outputAudioTranscription:{}}});}catch{finish();}
   });
   socket.on('message',raw=>{
    if(settled)return;
    try{
     const frame=readGeminiLiveServerMessage(typeof raw==='string'?raw:raw.toString('utf8'));
     if(frame.setupComplete){if(!opened||setup){finish();return;}setup=true;send(geminiLiveTextMessage(prompt.fact));}
     if(!setup)return;
     if(frame.interrupted){finish();return;}
     if(frame.audio.some(chunk=>chunk.length>=8))hadAudio=true;
     if(frame.output){transcript=appendGeminiLiveTranscript(transcript,frame.output);if(transcript.length>600){finish();return;}}
     if(frame.turnComplete){finish(hadAudio?checkedReply(transcript,input.locale):null);return;}
     if(frame.goAway)finish();
    }catch{finish();}
   });
  }catch{finish();}
 });
 return {schema:'HH_IHELP_LIVE_PUBLIC_V1',source:'gemini-live-public',model:IHELP_LIVE_MODEL,modelUsed:true,reply};
}
