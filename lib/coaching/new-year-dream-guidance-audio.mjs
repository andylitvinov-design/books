// Trusted local guidance gesture -> optional, separately scoped soundtrack.
// Never starts a provider, microphone, or unconsented meditation.
import {createNewYearDreamMusic} from './new-year-dream-music.mjs'
import {newYearDreamMusicMode} from './new-year-dream-session.mjs'
export function createDreamGuidanceAudio({sessionId,release,createContext,createMusic=createNewYearDreamMusic,visible=()=>true,onUnavailable=()=>{},onInterrupted=()=>{},enabled=true}={}){
 let context=null,music=null,stage=null,generation=0,disposed=false,wanted=enabled===true,ready=false;
 const valid=()=>!disposed&&wanted&&stage!==null&&visible();
 function closeAudio(){
  const old=context;context=null;ready=false;
  try{music?.dispose()}catch{}music=null;
  if(old){try{old.onstatechange=null;void Promise.resolve(old.close()).catch(()=>{})}catch{}}
 }
 function park(){generation++;stage=null;closeAudio()}
 function scope(stageId){return {sessionId,release,localGuided:true,active:true,practiceConsent:true,safe:true,stageId}}
 async function ensure(){
  if(!valid())return false;
  const ticket=++generation;
  let current=null;
  try{
   // Called from the actual consent/Continue/Resume click, before any await.
   if(!context){
    context=createContext();ready=false;
    music=createMusic({context,sessionId,release,runtime:"local-guided",enabled:wanted});
    if(!music)throw Error("NO_MUSIC");
    const opened=context;
    context.onstatechange=()=>{
     if(context!==opened||!ready||opened.state==="running")return;
     const wasGuiding=stage!==null;park();if(wasGuiding)onInterrupted();
    };
   }
   current=context;
   const currentMusic=music;
   const stillCurrent=()=>ticket===generation&&current===context&&currentMusic===music&&valid();
   if(current.state!=="running")await current.resume();
   if(!stillCurrent())return false;
   if(current.state!=="running")throw Error("AUDIO_NOT_RUNNING");
   ready=true;
   currentMusic.updateStage(scope(stage));
   currentMusic.setActivity("quiet");
   const available=await currentMusic.prepare();
   if(!stillCurrent())return false;
   if(!available){closeAudio();onUnavailable();return false}
   return true;
  }catch{
   if(ticket===generation&&!disposed&&wanted&&stage!==null&&visible()){closeAudio();onUnavailable()}
   return false;
  }
 }
 function enter(step,consent){
  if(disposed||consent!==true||step?.kind!=="guide"||newYearDreamMusicMode(step.stage)!=="ambient"){
   silence();return Promise.resolve(false);
  }
  generation++;stage=step.stage;
  return ensure();
 }
 function silence(){generation++;stage=null;try{music?.setActivity("waiting")}catch{closeAudio()}}
 function leave(next,consent){
  generation++;stage=null;
  try{
   if(next?.kind==="return"&&consent===true)music?.updateStage(scope("close"));
   else music?.setActivity("waiting");
  }catch{closeAudio()}
 }
 function setEnabled(value){
  if(disposed)return Promise.resolve(false);
  generation++;wanted=value===true;
  try{music?.setEnabled(wanted)}catch{closeAudio()}
  return wanted?ensure():Promise.resolve(false);
 }
 function dispose(){if(disposed)return;disposed=true;park()}
 return Object.freeze({enter,silence,leave,setEnabled,park,dispose});
}
