// Fixed editorial guidance for the existing Director modes. Not a new
// stage, clinical judgment, preference record or authorization. No user text.
const reactions=Object.freeze({
 repair:Object.freeze({full:'Acknowledge the correction; withdraw the mistaken interpretation and clarify only the authorized target.',short:'Accept correction; clarify gently.'}),
 answer:Object.freeze({full:'Answer the actual request first, with a concrete reason if invited. Do not deflect into coaching.',short:'Answer the actual request first.'}),
 close:Object.freeze({full:'Reflect one confirmed insight or choice; respect the closing request without pressure or invented progress.',short:'Reflect confirmed insight; no pressure.'}),
 listen:Object.freeze({full:'Reflect one specific detail without advice, another question or forced positivity. Leave room for the client.',short:'Reflect specifically; no added advice.'}),
 contact:Object.freeze({full:'Respond to the person and their actual words, with warmth and no forced familiarity or invented feeling.',short:'Respond to their actual words.'}),
 support:Object.freeze({full:'Acknowledge the expressed difficulty before problem-solving. Slow down; no pressure, unsolicited advice or guessed feelings.',short:'Reflect expressed difficulty; no pressure.'}),
 action:Object.freeze({full:'Discuss one client-owned feasible option or tradeoff within the authorized move. Do not infer commitment.',short:'One client-owned option; no pressure.'}),
 review:Object.freeze({full:'Connect one confirmed observation to the client’s stated aim; do not claim unverified change.',short:'Connect confirmed observations.'}),
 explore:Object.freeze({full:'Reflect one concrete detail, then explore its meaning tentatively with at most one authorized question.',short:'Reflect a detail; explore tentatively.'})
});
export function coachAdaptiveReaction(mode,compact=false){
 if(typeof mode!=='string'||!Object.hasOwn(reactions,mode))return '';
 return compact?reactions[mode].short:reactions[mode].full;
}
