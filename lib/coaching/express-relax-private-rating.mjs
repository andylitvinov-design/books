import {isDeepRestSpec} from './express-deep-rest.mjs'
// First-party UI bridge for the unregistered guided-immersion/depth editions.
// Reuse the existing reviewed Daybook controller. No second persistence or model tool.
import {validTensionRating,validTensionTopic} from './relax-tension-rating.mjs';
const releases=new Set(['express-antistress-20261212-guided-immersion','express-antistress-20261212-attuned-depth']);
export const isAttunedRelaxRatingRelease=id=>releases.has(id);
const token=v=>typeof v==='string'&&v.length>0&&v.length<=160;
export function attunedRatingCheckpoint(spec,snapshot,assessment,when){
 const s=assessment?.scope;
 if(!isAttunedRelaxRatingRelease(spec?.releaseId)||!snapshot||!s||!['before','after'].includes(when)||assessment.when!==when||
  snapshot.id!==s.sessionId||spec.releaseId!==s.releaseId||snapshot.releaseId!==s.releaseId||
  spec.coachId!==s.coachId||snapshot.coachId!==s.coachId||spec.locale!==s.locale||snapshot.locale!==s.locale||
  !token(s.sessionId)||!token(s.attemptId)||!Number.isSafeInteger(s.revision)||s.revision<=0||
  !Number.isSafeInteger(assessment.sequence)||assessment.sequence<=0||
  !validTensionTopic(assessment.topic)||!token(assessment.target))return null;
 const target=assessment.target;
 if(target==='general'?assessment.topic!=='general':
  target.startsWith('body:')?assessment.topic!=='body'||!/^body:[a-z_]+(?:,[a-z_]+)*$/u.test(target):
  !/^focus:[a-z][a-z0-9_-]*$/u.test(target))return null;
 return {releaseId:s.releaseId,sessionId:s.sessionId,attemptId:s.attemptId,coachId:s.coachId,locale:s.locale,revision:s.revision,
  fieldId:when==='before'?'baseline_tension':'post_rating',sequence:assessment.sequence,source:'private-ui',finalInput:true,verified:true};
}
export function submitAttunedRating({spec,snapshot,assessment,when,value,skip=false,controller,onDecision}={}){
 const checkpoint=attunedRatingCheckpoint(spec,snapshot,assessment,when);
 if(!checkpoint||typeof onDecision!=='function')return false;
 if(skip===true)return onDecision({...checkpoint,outcome:'skipped'})!==false;
 if(!validTensionRating(value)||typeof controller?.setTension!=='function'||controller.setTension(snapshot,when,value,assessment.topic)!==true)return false;
 // Private browser callback only, not a realtime cue. The Director must independently
 // verify phase/sequence against its current attempt before accepting this evidence.
 return onDecision({...checkpoint,outcome:'rated',ratingValue:value,ratingTarget:assessment.target})!==false;
}

const neutralIds=new Set(['current_state','method_resonance','practice_focus','change_observation','final_state','feedback'])
export const attunedNeutralField=(spec,field)=>spec?.mode==='relax-preferences'&&isAttunedRelaxRatingRelease(spec.releaseId)&&neutralIds.has(field?.id)&&Array.isArray(field.options)

// Exactly one live rating window. An authored checkpoint is authoritative
// for the new editions. A matching stage alone must never open their form.
export function liveRelaxRatingWindow(spec,snapshot,stage,assessment){
 if(!snapshot)return null
 if(isAttunedRelaxRatingRelease(spec?.releaseId)){
  const when=assessment?.when
  return attunedRatingCheckpoint(spec,snapshot,assessment,when)?when:null
 }
 if(!isDeepRestSpec(spec))return null
 if(stage==='integration')return 'after'
 return ['state','need','resource'].includes(stage)?'before':null
}
