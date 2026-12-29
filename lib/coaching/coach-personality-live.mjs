// Existing Gemini sideband only; no new provider request or authority.
import {coachAdaptiveReaction} from './coach-adaptive-reaction.mjs'
import {COACH_EARLY_CONTACT_CUE} from './coach-early-contact.mjs'
import {coachCharacterReplyGuidance} from './coach-character-signature.mjs'
import {buildCoachMemoryCue} from './coach-personality-memory-retrieval.mjs'
import {coachSignatureReplyGuidance,coachSessionSignatureGuidance} from './coach-signature-speech.mjs'
function coachLivePersonalityGuidance(guidance,turn,limit=620){
 if(typeof guidance!=="string"||guidance.length>limit||!turn)return guidance;
 const modes=["repair","answer","close","listen","contact","support","action","review","explore"];
 if(!modes.includes(turn.mode))return guidance;
 const s=turn.style||{};
 const level=v=>Number.isInteger(v)&&v>=1&&v<=5;
 if(!level(s.warmth)||!level(s.directness)||!["slow","balanced","fast"].includes(s.pace)||!["light","balanced","deep"].includes(s.depth))return guidance;
 // Existing provider checkpoint is authoritative. Append only complete fixed
 // editorial delivery instructions if they fit; never clip consent/course text.
 const prohibitions=(turn.humorAllowed===false?" No jokes.":"")+(turn.metaphorAllowed===false?" No metaphors.":"")+(turn.concise===true?" Brief.":"");
 const full=" Voice delivery: "+turn.mode+"; warmth "+s.warmth+"/5; directness "+s.directness+"/5; "+s.pace+" pace; "+s.depth+" depth."+prohibitions+" "+coachAdaptiveReaction(turn.mode);
 const short=" Delivery: "+turn.mode+", "+s.pace+", directness "+s.directness+"/5."+prohibitions+" "+coachAdaptiveReaction(turn.mode,true);
 // Keep the current conversational action even when the full delivery profile cannot fit.
 const compactMode={repair:" Clarify gently.",answer:" Answer briefly.",close:" Respect closure.",listen:" Listen.",contact:" Make contact.",support:" Support gently.",action:" Action focus.",review:" Review.",explore:" Explore."}[turn.mode];
 const minimal=compactMode+(s.directness<=2?" Gentle.":"")+prohibitions;
 // A direct invited opinion takes optional space ahead of signature material; mandatory text stays intact.
 if(turn.mode==='answer'&&turn.judgmentLiveGuidance===' Answer first: your character’s view + reason when invited; facts first.'&&guidance.length+turn.judgmentLiveGuidance.length+minimal.length<=limit)guidance+=turn.judgmentLiveGuidance;
 // Contextual memory is optional and cannot displace a due signature or mandatory course text.
 if(!turn.characterReply&&!turn.signatureDue){
  const memory=buildCoachMemoryCue(turn.personaId,turn.memoryEntryId,{mode:turn.mode,storyRequested:turn.memoryStoryRequested,compact:true});
  if(memory&&guidance.length+memory.length+short.length<=limit)guidance+=memory;
 }
 // Optional editorial signatures may share space with a complete delivery cue, never replace it.
 if(turn.characterReply){
  const cue=coachCharacterReplyGuidance(turn.characterReply,turn.personaId,turn.locale,true)
  for(const suffix of [full,short,minimal])if(cue&&guidance.length+suffix.length+cue.length<=limit)return guidance+suffix+cue
 }
 if(turn.signatureDue){
  const cue=coachSessionSignatureGuidance(turn.signatureReply,turn.personaId,turn.locale,true)
  for(const suffix of [full,short,minimal])if(cue&&guidance.length+suffix.length+cue.length<=limit)return guidance+suffix+cue
 }
 for(const suffix of [full,short,minimal]){
  if(suffix&&guidance.length+suffix.length<=limit){
   const required=guidance+suffix;
   const cue=turn.signatureDue?'':coachSignatureReplyGuidance(turn.signatureReply,turn.personaId,turn.locale,true);
   return cue&&required.length+cue.length<=limit?required+cue:required;
  }
 }
 // With only a few characters left, retain whole restrictions before the mode.
 // Do not add a signature after this fallback; it could crowd out the turn's needs.
 for(const cue of [turn.humorAllowed===false?" No jokes.":"",turn.metaphorAllowed===false?" No metaphors.":"",compactMode,turn.concise===true?" Brief.":"",s.directness<=2?" Gentle.":""]){
  if(cue&&guidance.length+cue.length<=limit)guidance+=cue;
 }
 return guidance;
}

function withCoachLivePersonality(checkpoint,turn,contactElapsedSeconds,dialogueScope){
 if(!checkpoint||typeof checkpoint!=="object")return checkpoint;
 const delivery=(checkpoint.openingProgress?.completed===false||checkpoint.profileProgress)&&turn?{...turn,characterReply:null,signatureReply:null,signatureDue:false,judgmentLiveGuidance:"",memoryEntryId:null,memoryStoryRequested:false}:turn;
 const opening=checkpoint.openingProgress
 const timing=Number.isFinite(contactElapsedSeconds)?' Contact elapsed '+Math.floor(contactElapsedSeconds)+'s.':''
 const cue=COACH_EARLY_CONTACT_CUE+timing
 const base=dialogueScope?.earlyContactPolicy!=='standard'&&opening?.completed===false&&!opening.declined&&!opening.pendingNameCorrection&&!checkpoint.profileProgress&&typeof checkpoint.guidance==='string'&&checkpoint.guidance.length+cue.length<=620?checkpoint.guidance+cue:checkpoint.guidance
 const guidance=coachLivePersonalityGuidance(base,delivery);
 return guidance===checkpoint.guidance?checkpoint:{...checkpoint,guidance};
}
export {coachLivePersonalityGuidance,withCoachLivePersonality}
