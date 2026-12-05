import {EXPRESS_RELAX_ARTS} from './express-relax-arts.mjs'
// Editorial course arc, not completion, progress, admission or consent evidence.
const local=values=>Object.freeze(Object.fromEntries(['en','ru','es'].map((locale,i)=>[locale,values[i]])))
export const EXPRESS_RELAX_JOURNEY=Object.freeze(EXPRESS_RELAX_ARTS.map((art,index)=>Object.freeze({coachId:art.id,number:index+1,label:local(art.title),description:local(art.desc),direction:art.direction})))
export function expressRelaxJourneyStage(coachId){return EXPRESS_RELAX_JOURNEY.find(stage=>stage.coachId===coachId)||null}
export function expressRelaxImmersionInstruction(coachId){
 const stage=expressRelaxJourneyStage(coachId)
 if(!stage)return null
 return 'CONTINUOUS REST JOURNEY: stage '+stage.number+' of 7. '+stage.direction+' Treat every session as independently usable. Never assume previous attendance, progress or sensations. Keep the required dialogue and consent checkpoints brief; after explicit practice consent, use one gentle sensory invitation at a time, unhurried delivery and real quiet space. During the practice ask no analytical questions and request no spoken response. Do not treat silence as consent, an answer or evidence. Adapt to the actual chosen neutral preference. If uncomfortable, let the person return attention to the room or stop. End without demanding an outcome, a decision or a next action.'
}
