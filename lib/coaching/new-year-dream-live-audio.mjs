// Private voice soundtrack bridge. No admission, API key, provider traffic,
// or protocol persistence. A verified private relay must supply the binding
// and monotonically ordered, current consent/guidance events. Do not use
// this module with public/free Live or an unverified speaker route.
import {createNewYearDreamMusic} from './new-year-dream-music.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,newYearDreamMusicMode as musicMode} from './new-year-dream-session.mjs'
const stages=Object.freeze(['contact','clarify','ground','archetype','resource','embody','future','close'])
export function createDreamLiveAudio({context,binding,createMusic=createNewYearDreamMusic,routeAccepted=()=>false,onUnavailable=()=>{},musicEnabled=false}={}){
 // The private relay controller, not a caption, URL or provider tool call, owns
 // this admission binding. Do not construct it from arbitrary browser input.
 if(!context||binding?.courseSessionId!==NEW_YEAR_DREAM_ID||binding.release!==NEW_YEAR_DREAM_RELEASE||
    binding.provider!=="gemini_live"||binding.authorizedPrivate!==true||
    typeof binding.sessionId!=="string"||!binding.sessionId||typeof binding.connectionId!=="string"||!binding.connectionId||
    typeof routeAccepted!=="function")return null;
 const {sessionId,connectionId,release}=binding;
 let music=null,closed=false,failed=false,revision=-1,position=-1,stageId=null,delivery="waiting",turnId=null;
 let speaking=false,clientActive=false,enabled=musicEnabled===true,muted=false,probeMuted=false,permitted=false,sourceTurn=null;
 function reportFailure(){if(failed)return;failed=true;try{music?.dispose()}catch{}music=null;try{onUnavailable()}catch{}}
 function optional(fn){if(!failed)try{return fn()}catch{reportFailure()}return undefined}
 function routeSafe(){try{return routeAccepted()===true}catch{return false}}
 function eligible(){return !closed&&!failed&&permitted&&enabled&&!muted&&!probeMuted&&!clientActive&&context.state==="running"&&routeSafe()}
 function activity(next){optional(()=>music?.setActivity(next))}
 function sync(){
  if(!eligible()){activity("waiting");return}
  if(delivery==="guidance"&&speaking&&sourceTurn===turnId)activity("coach");
  else if(delivery==="quiet"&&!speaking)activity("quiet");
  else activity("waiting");
 }
 function cut(){permitted=false;speaking=false;clientActive=false;sourceTurn=null;turnId=null;delivery="waiting";optional(()=>music?.pause());}
 function dispose(){if(closed)return;closed=true;cut();try{music?.dispose()}catch{}music=null}
 function applyCheckpoint(event){
  if(closed||failed||!event||event.sessionId!==sessionId||event.connectionId!==connectionId||event.release!==release||
     !Number.isSafeInteger(event.revision)||event.revision<=revision)return false;
  revision=event.revision;
  if(event.active!==true||event.safe!==true||event.practiceConsent==="revoked"||event.practiceConsent==="declined"||event.delivery==="stop"){
   // Safety/withdrawal/end is terminal for this connection. A new practice
   // needs a new admitted controller and fresh explicit permission.
   dispose();return false;
  }
  const next=stages.indexOf(event.stageId);
  if(next<0||next<position||!["waiting","guidance","quiet","question","return"].includes(event.delivery)){dispose();return false}
  if(event.stageId==="close"){
   permitted=false;delivery="return";optional(()=>music?.updateStage({sessionId,release,authorizedPrivate:true,active:true,practiceConsent:true,safe:true,stageId:"close"}));
   // Keep the normal fade only through the spoken return; a subsequent
   // client response, park, mute or end immediately cuts it.
   position=next;stageId="close";return true;
  }
  if(position===stages.length-1){dispose();return false}
  if(musicMode(event.stageId)!=="ambient"){
   if(permitted){dispose();return false}
   position=next;stageId=event.stageId;delivery="waiting";return true;
  }
  if(event.practiceConsent!=="accepted"||typeof event.consentTurnId!=="string"||!event.consentTurnId||
     (event.delivery==="guidance"&&(typeof event.turnId!=="string"||!event.turnId))||
     (event.delivery==="quiet"&&(typeof event.afterTurnId!=="string"||event.afterTurnId!==sourceTurn))){
   // A quiet interval needs the precise preceding audible guidance turn.
   // Incomplete evidence must never cause an audible transition.
   if(permitted){dispose();return false}
   return false;
  }
  if(!permitted&&event.stageId!=="ground")return false;
  if(!permitted&&event.delivery!=="guidance")return false;
  position=next;stageId=event.stageId;permitted=true;
  delivery=event.delivery;turnId=event.turnId??null;
  if(delivery==="guidance"){speaking=false;sourceTurn=null}
  optional(()=>{
   if(!music){
    music=createMusic({context,sessionId,release,enabled,runtime:"private-voice"});
    if(!music){reportFailure();return}
    // Download/decode must never delay voice or a protocol checkpoint.
    void Promise.resolve(music.prepare()).then(ok=>{if(!ok&&!closed&&enabled)reportFailure()},()=>{if(!closed)reportFailure()});
   }
   music.updateStage({sessionId,release,authorizedPrivate:true,active:true,practiceConsent:true,safe:true,stageId});
  });
  sync();return !failed;
 }
 function voiceScheduled(id){
  if(closed||failed||!permitted||delivery!=="guidance"||id!==turnId)return;
  sourceTurn=id;speaking=true;sync();
 }
 function voiceDrained(id){
  if(closed||failed||sourceTurn!==id)return;
  speaking=false;sync();
 }
 function clientSpeech(active=true){if(closed)return;clientActive=active===true;sync()}
 function interrupt(){speaking=false;sourceTurn=null;delivery="waiting";turnId=null;activity("client")}
 function setMuted(value){muted=value===true;optional(()=>music?.setMuted(muted));sync()}
 function setEnabled(value){enabled=value===true;optional(()=>music?.setEnabled(enabled));sync()}
 function setOutputSuppressed(value){probeMuted=value===true;if(probeMuted)activity("client");else sync()}
 function routeChanged(){if(!routeSafe()||context.state!=="running"){dispose();return}sync()}
 // Use with the existing PCM player callbacks. The relay supplies the exact
 // current spoken turn ID; do not derive it from model text. onStart can run
 // many times for one reply, and onScheduledPcm is the actual scheduled slice.
 function playerCallbacks(existing={},readTurnId=()=>null){
  let scheduledTurn=null;
  return {...existing,
   onScheduledPcm:(samples,start,ctx)=>{
    optional(()=>{const id=readTurnId();if(ctx===context&&samples?.length&&Number.isFinite(start)&&id){scheduledTurn=id;voiceScheduled(id)}});
    existing.onScheduledPcm?.(samples,start,ctx);
   },
   onEnd:()=>{
    optional(()=>{const id=scheduledTurn;scheduledTurn=null;if(id)voiceDrained(id)});
    existing.onEnd?.();
   },
   onPlaybackClear:()=>{scheduledTurn=null;optional(interrupt);existing.onPlaybackClear?.()},
   onError:(...args)=>{optional(interrupt);existing.onError?.(...args)}
  };
 }
 return Object.freeze({applyCheckpoint,voiceScheduled,voiceDrained,clientSpeech,interrupt,setMuted,setEnabled,setOutputSuppressed,routeChanged,playerCallbacks,dispose});
}
