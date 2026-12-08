// Optional local soundtrack, never sent to Gemini/Simli or a protocol record.
// Call from the existing unlocked AudioContext of the admitted New Year attempt.
import {NEW_YEAR_DREAM_RELEASE as RELEASE,newYearDreamMusicMode} from './new-year-dream-session.mjs'
export const NEW_YEAR_DREAM_MUSIC=Object.freeze({"asset":"/audio/holistic-house-soft-melody-gentle-waves-96s.wav","durationSeconds":96,"profile":"dream-ambient","fadeIn":3,"fadeOut":4,"duckSeconds":0.15,"restoreSeconds":1.5,"coachGain":0.42,"quietGain":0.72})
const MUSIC=NEW_YEAR_DREAM_MUSIC
export function createNewYearDreamMusic({context,sessionId,release,fetcher=globalThis.fetch,enabled=true,runtime='private-voice',createAbortController=()=>new AbortController()}={}) {
 // Accept only the admitted private runtime's own verified stage snapshot.
 // Never infer a transition or consent from model speech or elapsed time.
 if(!context||typeof context.createGain!=="function"||typeof context.createBufferSource!=="function"||
    typeof context.decodeAudioData!=="function"||typeof sessionId!=="string"||!sessionId||
    release!==RELEASE||!['private-voice','local-guided'].includes(runtime)||typeof fetcher!=="function")return null;
 let abort;
 try{abort=createAbortController()}catch{return null}
 let buffer=null,loading=null,failed=false,disposed=false,source=null,gain=null;
 let stage=null,activity="waiting",wanted=Boolean(enabled),muted=false,closing=false;
 const tails=new Set();
 function cut(node,at) {
  try{node.source.stop(at)}catch{}
  if(at===0){try{node.source.disconnect()}catch{}try{node.gain.disconnect()}catch{}}
 }
 function halt() {
  if(source){cut({source,gain},0);source=null;gain=null;}
  for(const node of tails)cut(node,0);
  tails.clear();
 }
 function ramp(target,seconds) {
  if(!gain)return;
  const p=gain.gain,now=context.currentTime;
  if(typeof p.cancelAndHoldAtTime==="function")p.cancelAndHoldAtTime(now);
  else{p.cancelScheduledValues(now);p.setValueAtTime(p.value,now)}
  p.linearRampToValueAtTime(target,now+seconds);
 }
 function target() {
  if(muted||!wanted||activity==="waiting"||activity==="client")return 0;
  return activity==="coach"?MUSIC.coachGain:activity==="quiet"?MUSIC.quietGain:0;
 }
 function eligible() {
  return !disposed&&!failed&&!closing&&wanted&&!muted&&stage!==null&&
   newYearDreamMusicMode(stage)==="ambient"&&context.state==="running";
 }
 function reconcile(seconds=MUSIC.restoreSeconds) {
  if(closing)return;
  if(!eligible()){halt();return}
  const volume=target();
  if(!source&&volume===0)return;
  if(!buffer){void prepare();return}
  if(!source) {
   try{
    gain=context.createGain();source=context.createBufferSource();
    gain.gain.value=0;gain.connect(context.destination);
    source.buffer=buffer;source.loop=true;source.connect(gain);
    source.start();
    ramp(volume,MUSIC.fadeIn);
   }catch{failed=true;halt();try{gain?.disconnect()}catch{}gain=null}
  }else{
   try{ramp(volume,seconds)}catch{failed=true;halt()}
  }
 }
 function prepare() {
  if(disposed||failed||!wanted||closing)return Promise.resolve(false);
  if(buffer)return Promise.resolve(true);
  if(loading)return loading;
  loading=Promise.resolve().then(async()=>{
   try{
    // Static first-party score; no provider traffic, voice or personal data.
    const response=await fetcher(MUSIC.asset,{signal:abort.signal,credentials:"same-origin",redirect:"error"});
    if(disposed||!response?.ok)return false;
    const bytes=await response.arrayBuffer();
    if(disposed||bytes.byteLength!==44+96*24000*2)return false;
    const decoded=await context.decodeAudioData(bytes);
    if(disposed||Math.abs(decoded.duration-MUSIC.durationSeconds)>.1)return false;
    buffer=decoded;
    reconcile();
    return true;
   }catch{return false}
  }).then(ok=>{if(!ok&&!disposed)failed=true;return ok});
  return loading;
 }
 function exitPractice() {
  stage=null;
  if(closing)return;
  closing=true;
  if(!source)return;
  try{
   ramp(0,MUSIC.fadeOut);
   const tail={source,gain};
   tails.add(tail);
   source.onended=()=>{tails.delete(tail);try{tail.source.disconnect()}catch{}try{tail.gain.disconnect()}catch{}};
   source.stop(context.currentTime+MUSIC.fadeOut+.02);
   source=null;gain=null;
  }catch{halt()}
 }
 function updateStage(snapshot) {
  if(disposed)return;
  if(snapshot?.sessionId!==sessionId||snapshot?.release!==release||
     (runtime==='private-voice'?snapshot.authorizedPrivate!==true:snapshot.localGuided!==true)||snapshot.active!==true||snapshot.practiceConsent!==true||snapshot.safe!==true){
   if(stage!==null||closing){closing=true}
   stage=null;activity="waiting";halt();return;
  }
  if(closing)return;
  const mode=newYearDreamMusicMode(snapshot.stageId);
  if(mode==="fade-out"){exitPractice();return}
  if(mode!=="ambient"){if(stage!==null)closing=true;stage=null;activity="waiting";halt();return}
  stage=snapshot.stageId;
  reconcile();
 }
 function setActivity(next) {
  if(disposed)return;
  if(!["coach","quiet","client","waiting"].includes(next))next="waiting";
  activity=next;
  if(closing){if(next==="client"||next==="waiting")halt();return}
  reconcile(next==="coach"||next==="client"||next==="waiting"?MUSIC.duckSeconds:MUSIC.restoreSeconds);
 }
 // A reconnect needs a fresh controller and fresh verified practice consent.
 function pause(){closing=true;stage=null;activity="waiting";halt();}
 function setEnabled(value){wanted=value===true;if(!wanted)halt();else reconcile();}
 function setMuted(value){muted=value===true;if(muted)halt();else reconcile();}
 function dispose(){if(disposed)return;disposed=true;try{abort.abort()}catch{}pause();buffer=null;}
 return Object.freeze({prepare,updateStage,setActivity,setEnabled,setMuted,pause,dispose});
}
