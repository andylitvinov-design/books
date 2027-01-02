// An advisory UI affordance, not a protocol review or permission to advance.
// Only a fresh, fully heard question from the existing admitted voice attempt
// can open/submit the selector; an archived transcript cannot do either.
import {TAROT_SESSION_ID,TAROT_SELECTION_FIELD_ID} from './coach-tarot-session-id.mjs'
import {checkpointQuestionMatches} from './coach-course-question-binding.mjs'
import {literalSpokenCheckpointQuestion} from './coach-spoken-checkpoint.mjs'
import {readTarotCheckpointAnswer} from './coach-tarot-catalog.mjs'
const present=v=>typeof v==='string'&&v.length>0
const scopeKeys=['owner','protocol','coach','locale','course']
const validScope=s=>s&&scopeKeys.every(k=>present(s[k]))&&s.course===TAROT_SESSION_ID&&['ru','en'].includes(s.locale)
export function captureTarotLivePrompt(turn,field,scope){
 if(!validScope(scope)||field?.id!==TAROT_SELECTION_FIELD_ID||field.kind!=='text'||!field.scenarioVersion||
  field.requiresConsent||field.requiresSeparateReview||field.archived||!present(field.question)||
  turn?.role!=='assistant'||turn.mode!=='ai'||turn.coachId!==scope.coach||turn.locale!==scope.locale||
  turn.inference?.provider!=='gemini_live_free'||turn.interrupted||turn.requestedSavedContext||turn.unanswered||turn.recognitionUncertain||
  !present(turn.content))return null
 // The optional trailing catalogue guidance is part of the authored question.
 // Accept the literal question itself for UI display only, never as a review receipt.
 const q=field.question,question=q.slice(0,q.indexOf('?')+1)
 if(!checkpointQuestionMatches(field,scope.locale,turn.content)&&
  !literalSpokenCheckpointQuestion(turn.content,question?[question]:[]))return null
 return {scope:{...scope},turn}
}
export function currentTarotLivePrompt(prompt,scope,rows){
 if(!prompt||!validScope(scope)||!scopeKeys.every(k=>prompt.scope?.[k]===scope[k])||
  rows?.at(-1)!==prompt.turn)return null
 return prompt
}
// Existing same-socket text path, but a card submission must never interrupt
// an in-flight spoken answer, queued playback, or a different coach/scenario.
export function tarotLiveRelayCanSend(r,selection,expected,now=Date.now()){
 return Boolean(r&&r.nativeAcquaintance?.mode==='standard'&&r.courseSessionId===TAROT_SESSION_ID&&
  r.ready&&r.introSent&&!r.ended&&!r.paused&&!r.relayDraining&&!r.stalledAwaitInput&&
  r.lastAssistantTurnFinished&&present(expected)&&r.lastAudibleCaption===expected&&
  !r.speaking&&!r.humanTurnPending&&!r.modelTurnComplete&&!r.player?.playing&&!r.pendingAudio?.length&&
  !r.inputText&&!r.interimInput&&!r.pendingInputCaption&&!r.inputUnfinished&&!r.bargeDetector?.userActive&&
  !r.postBarge&&!r.awaitingBargeReply&&!r.reconnectSoon&&!r.reconnectTimer&&
  now-(r.lastHumanAudioAt||0)>350&&r.clarityRelay?.snapshot?.()?.canSendAudio===true&&
  ['ru','en'].includes(r.locale)&&readTarotCheckpointAnswer(selection,r.locale))
}
