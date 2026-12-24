// Reviewed projection for the existing encrypted protocol/Daybook pipeline.
 // Never contains the hidden deck, slots, account ID, raw ASR or provider cue.
import {cardCheckpoint,publicCardState} from './coach-card-state.mjs'
const clean=v=>typeof v==='string'&&v.trim()===v&&v.length<=1000&&!/[\u0000-\u001f\u007f]/u.test(v)
export function reviewedCardArtifact(state,actor,{review,allowSave=false}={}){
 if(allowSave!==true||!review||review.confirmed!==true||review.practiceId!==state?.id||review.revision!==state?.revision||!clean(review.reflection)||!clean(review.nextStep))return null
 if(state.status!=='completed')return null
 const cp=cardCheckpoint(state,actor),s=publicCardState(state,actor)
 return {schema:'HH_CARD_REVIEW_V1',practiceId:s.id,sessionId:cp.sessionId,deckId:s.deckId,deckVersion:s.deckVersion,spreadId:s.spreadId,spreadVersion:s.spreadVersion,locale:cp.locale,revision:s.revision,cards:s.revealed.map(r=>({positionId:r.positionId,cardId:r.card.id,orientation:r.orientation})),clientReflection:review.reflection,clientNextStep:review.nextStep,provenance:'client_reviewed_symbolic_reflection'}
}
