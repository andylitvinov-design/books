// Local guided recording + separate soundtrack. Only fixed authored audio, never a private live microphone.
import {createNewYearDreamMusic} from './new-year-dream-music.mjs'
import {newYearDreamMusicMode} from './new-year-dream-session.mjs'
export const DREAM_NARRATION_LOAD_MS=45000
export const DREAM_MIN_QUIET_MS=12000
// Local presentation clock only. Loading must not consume a meditation pause,
// and the end of a voice cue must leave room to experience the instruction.
// This clock never establishes consent, protocol progress or completion.
export function createDreamGuideClock(seconds,{startedAt,expectsVoice=false}={}){
 if(!Number.isSafeInteger(seconds)||seconds<1||seconds>180||!Number.isFinite(startedAt))throw Error('DREAM_GUIDE_CLOCK_INVALID');
 let last=startedAt,deadline=startedAt+seconds*1000,phase=expectsVoice?'loading':'idle',loadingAt=expectsVoice?startedAt:null;
 function time(value){if(Number.isFinite(value))last=Math.max(last,value);return last}
 function snapshot(value){
  const at=time(value),paused=phase==='loading';
  const remaining=Math.max(0,Math.ceil((deadline-(paused?loadingAt:at))/1000));
  return {remaining,phase,loadingExpired:paused&&at-loadingAt>=DREAM_NARRATION_LOAD_MS,busy:paused||phase==='playing'};
 }
 function observe(next,value){
  const at=time(value);
  if(!['idle','loading','playing','unavailable'].includes(next)||next===phase)return snapshot(at);
  if(phase==='loading'){deadline+=Math.min(DREAM_NARRATION_LOAD_MS,Math.max(0,at-loadingAt));loadingAt=null}
  if(phase==='playing')deadline=Math.max(deadline,at+DREAM_MIN_QUIET_MS);
  if(next==='loading'){if(deadline<=at)return snapshot(at);loadingAt=at}
  phase=next;return snapshot(at);
 }
 return Object.freeze({snapshot,observe});
}
export function createDreamGuidanceAudio({sessionId,release,createContext,createMusic=createNewYearDreamMusic,isGuideStage=stage=>newYearDreamMusicMode(stage)==='ambient',visible=()=>true,onUnavailable=()=>{},onInterrupted=()=>{},enabled=true,narrationEnabled=false,narrationTrack=()=>null,onNarrationStatus=()=>{},fetcher=globalThis.fetch,createAbortController=()=>new AbortController(),schedule=setTimeout,cancel=clearTimeout}={}){
 let context=null,music=null,stage=null,step=null,generation=0,disposed=false,wanted=enabled===true,ready=false;
 let voiceWanted=narrationEnabled===true,voiceTicket=0,voiceAbort=null,voiceSource=null,voiceGain=null,voiceAttempted=false,voiceStatus="idle",voiceLoadTimer=null;
 const valid=()=>!disposed&&stage!==null&&visible();
 function status(value){if(voiceStatus!==value){voiceStatus=value;try{onNarrationStatus(value)}catch{}}}
 function clearVoiceTimer(){if(voiceLoadTimer!==null){try{cancel(voiceLoadTimer)}catch{}voiceLoadTimer=null}}
 function clearVoice(next="idle"){
  clearVoiceTimer();voiceTicket++;try{voiceAbort?.abort()}catch{}voiceAbort=null;
  const source=voiceSource,gain=voiceGain;voiceSource=null;voiceGain=null;
  if(source){source.onended=null;try{source.stop()}catch{}try{source.disconnect()}catch{}}
  try{gain?.disconnect()}catch{}status(next);
 }
 function closeAudio(){
  clearVoice();const old=context;context=null;ready=false;
  try{music?.dispose()}catch{}music=null;
  if(old){try{old.onstatechange=null;void Promise.resolve(old.close()).catch(()=>{})}catch{}}
 }
 function park(){generation++;stage=null;step=null;voiceAttempted=false;closeAudio()}
 function scope(stageId){return {sessionId,release,localGuided:true,active:true,practiceConsent:true,safe:true,stageId}}
 function syncMusic(){if(!music)return;try{music.setActivity(valid()?(voiceWanted&&(!voiceAttempted||voiceStatus==="loading"||voiceStatus==="playing")?"coach":"quiet"):"waiting")}catch{try{music.dispose()}catch{}music=null;try{onUnavailable()}catch{}}}
 function cancelNarrationLoad(){
  if(!valid()||!voiceWanted||voiceStatus==="playing")return false;
  voiceAttempted=true;clearVoice("unavailable");syncMusic();return true;
 }
 async function startVoice(ticket,current,currentStep){
  if(!valid()||!voiceWanted||voiceAttempted||!currentStep||typeof fetcher!=="function")return;
  voiceAttempted=true;
  let track;try{track=narrationTrack(currentStep)}catch{status("unavailable");syncMusic();return}
  if(!track?.href||typeof track.href!=="string"||!track.href.startsWith("/api/coaching/practice-audio/")){status("unavailable");syncMusic();return}
  const id=++voiceTicket;
  const live=()=>valid()&&voiceWanted&&id===voiceTicket&&ticket===generation&&context===current&&current.state==="running";
  try{
   voiceAbort=createAbortController();status("loading");syncMusic();
   voiceLoadTimer=schedule(()=>{if(live()&&voiceStatus==="loading")cancelNarrationLoad()},DREAM_NARRATION_LOAD_MS);
   voiceLoadTimer?.unref?.();
   // Only the public edition/coach/stage URL. No answer, transcript, microphone or user text.
   const response=await fetcher(track.href,{credentials:"same-origin",redirect:"error",signal:voiceAbort.signal});
   if(!live())return;
   if(!response?.ok||!/^audio\/mpeg\b/i.test(response.headers?.get("content-type")||""))throw Error("NARRATION_UNAVAILABLE");
   const size=Number(response.headers.get("content-length"));
   if(!Number.isFinite(size)||size<1024||size>1024*1024)throw Error("NARRATION_SIZE");
   const bytes=await response.arrayBuffer();
   if(!live())return;
   if(bytes.byteLength!==size)throw Error("NARRATION_SIZE");
   const audio=await current.decodeAudioData(bytes);
   if(!live())return;
   if(!Number.isFinite(audio?.duration)||audio.duration<=0||audio.duration>55)throw Error("NARRATION_DURATION");
   clearVoiceTimer();voiceAbort=null;
   voiceSource=current.createBufferSource();voiceGain=current.createGain();
   voiceSource.buffer=audio;voiceGain.gain.value=.9;voiceSource.connect(voiceGain);voiceGain.connect(current.destination);
   const source=voiceSource,gain=voiceGain;
   source.onended=()=>{
    if(!live()||voiceSource!==source)return;
    voiceSource=null;voiceGain=null;try{source.disconnect()}catch{}try{gain.disconnect()}catch{}
    status("idle");syncMusic();
   };
   // Set the soundtrack gain first. Voice and music share the unlocked output
   // clock but stay independent; no mix enters a microphone or provider stream.
   status("playing");syncMusic();source.start(current.currentTime+.06);
  }catch{if(live()){clearVoice("unavailable");syncMusic()}}
 }
 async function ensure(){
  if(!valid()||!wanted&&!voiceWanted)return false;
  const ticket=generation;
  let current=null,currentMusic=null;
  const stillCurrent=()=>ticket===generation&&current===context&&valid();
  try{
   // Real consent / Continue gesture, before first await.
   if(!context){
    context=createContext();ready=false;
    const opened=context;
    context.onstatechange=()=>{
     if(context!==opened||!ready||opened.state==="running")return;
     const wasGuiding=stage!==null;park();if(wasGuiding)onInterrupted();
    };
   }
   current=context;
   if(current.state!=="running")await current.resume();
   if(!stillCurrent())return false;
   if(current.state!=="running")throw Error("AUDIO_NOT_RUNNING");
   ready=true;
   if(wanted){
    try{
     if(!music)music=createMusic({context:current,sessionId,release,runtime:"local-guided",enabled:true});
     if(!music)throw Error("NO_MUSIC");
     currentMusic=music;music.updateStage(scope(stage));syncMusic();
    }catch{try{music?.dispose()}catch{}music=null;currentMusic=null;onUnavailable()}
   }
   if(voiceWanted&&!voiceAttempted)void startVoice(ticket,current,step);
   // No waiting for background music before playing the coach's recording.
   if(!currentMusic)return voiceWanted;
   const available=await currentMusic.prepare();
   if(!stillCurrent()||currentMusic!==music||!wanted)return false;
   if(!available){try{music.dispose()}catch{}music=null;onUnavailable();if(!voiceWanted)closeAudio();return false}
   return true;
  }catch{
   if(ticket===generation&&!disposed&&visible()){closeAudio();if(wanted)onUnavailable();if(voiceWanted)status("unavailable")}
   return false;
  }
 }
 function enter(next,consent){
  if(disposed||consent!==true||next?.kind!=="guide"||!isGuideStage(next.stage)){silence();return Promise.resolve(false)}
  generation++;clearVoice();stage=next.stage;step=next;voiceAttempted=false;
  return ensure();
 }
 function silence(){generation++;stage=null;step=null;clearVoice();try{music?.setActivity("waiting")}catch{closeAudio()}}
 function leave(next,consent){
  generation++;stage=null;step=null;clearVoice();
  try{if(next?.kind==="return"&&consent===true)music?.updateStage(scope("close"));else music?.setActivity("waiting")}catch{closeAudio()}
 }
 function setEnabled(value){
  if(disposed)return Promise.resolve(false);
  wanted=value===true;
  try{music?.setEnabled(wanted)}catch{try{music?.dispose()}catch{}music=null}
  return wanted?ensure():Promise.resolve(false);
 }
 function setNarrationEnabled(value){
  if(disposed)return Promise.resolve(false);
  const next=value===true;if(next===voiceWanted)return Promise.resolve(false);
  voiceWanted=next;
  if(!voiceWanted){clearVoice();syncMusic();return Promise.resolve(false)}
  // A manual retry is a fresh gesture. Never automatically repeat a spoken cue.
  voiceAttempted=false;return ensure();
 }
 function dispose(){if(disposed)return;disposed=true;park()}
 return Object.freeze({enter,silence,leave,setEnabled,setNarrationEnabled,cancelNarrationLoad,park,dispose});
}
