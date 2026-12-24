import {expressPracticeBudget,expressTimingForCoach,EXPRESS_TURN_REACTION_RULE} from './express-dialogue-timing.mjs'
// Experimental synchronous local Director for the existing owner-only Free
// Express Relax socket. No model call, network, storage or private context.
// Tool results contain only authored questions, allowlisted neutral choices
// and delivery instructions. Provider ASR may arrive late: preview is advisory;
// actual completed-turn evidence remains with the existing protocol capture.
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {isExplicitReflectionRequest} from './coach-dialogue-clarification.mjs'
import {advanceCoachConversationNeeds,COACH_CONVERSATION_NEEDS_INSTRUCTION} from './coach-conversation-needs.mjs'
import {nativeVoiceSafetyDecision} from './native-voice-safety.mjs'
export const FREE_TURN_DIRECTOR_VERSION='hh-free-turn-director-v1'
export const FREE_TURN_DIRECTOR_TOOL='hh_next_coach_turn'
const ids=new Set(['mira','harry','sofia','alex','merlin','genie','max'])
export function freeTurnDirectorEligible(program,sessionId,personaId){
 return program==='anti-stress'&&sessionId==='anti_stress_mini'&&ids.has(personaId)
}
export function freeTurnDirectorDeclaration(){
 return {name:FREE_TURN_DIRECTOR_TOOL,description:'Before any spoken reply to actual human audio, request the local application Director. No arguments. Never call for application start, continuation or pacing control messages.'}
}
export const FREE_TURN_DIRECTOR_INSTRUCTION='SYNCHRONOUS TURN DIRECTOR: after each actual human audio turn, BEFORE emitting any audio, words or output transcription, call hh_next_coach_turn once with NO arguments. Wait for the response. This is application control, not a human statement, consent or evidence. Follow the returned delivery instruction and exact authorized question if supplied; use only the neutral canonical choice when one is supplied, no personal facts or inferred feelings. If it says wait silently, produce no spoken reply and let the application continue after verification. Do not begin practice until the separate APPLICATION VERIFIED PRACTICE START cue. The application start, verified continuation and pacing events are NOT human turns: follow them without calling the tool. Never read any control cue aloud. Stop and safety remain prior; do not pressure or guess.'
const exactObject=(v)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===0
export function createFreeTurnDirector({capture,practiceGate=null,coachId=null}={}){
 if(typeof capture?.planHumanReply!=='function'||typeof capture?.verifiedContinuation!=='function')throw Error('FREE_TURN_DIRECTOR_INVALID')
 let state='idle',callId=null,plan=null,continuation=null,practiceStarted=false,approvedPracticeCue=null,practiceBlocked=false,practiceBeforeHuman=false
 // reset() retires a transport turn, not the person's completed boundaries.
 let conversationNeeds=advanceCoachConversationNeeds(null,'')
 const seen=new Set(),preview=createAntiStressObservedTranscript()
 function clearInput(){preview.reset()}
 function reset(){state='idle';callId=null;plan=null;continuation=null;practiceStarted=false;approvedPracticeCue=null;practiceBlocked=false;practiceBeforeHuman=false;clearInput()}
 function authorizeGuidedCue(cue,timing){
  if(state!=='idle'||practiceBlocked||capture.canPractice?.()!==true||capture.practicePacer?.ownsCue?.(cue)!==true)return false
  if(practiceGate===null||practiceStarted)return true
  // Check private history once before the first fragment. The remaining
  // fragments and a transport retry still require the current wire identity.
  let chosen=null
  try{chosen=practiceGate({...timing,guidedCue:cue})}catch{}
  if(chosen!==cue){practiceBlocked=true;approvedPracticeCue=null;return false}
  approvedPracticeCue=cue
  return true
 }
 function appTurn(cue){
  if(state!=='idle')throw Error('FREE_TURN_DIRECTOR_BOUNDARY')
  if(cue?.realtimeInput?.text?.startsWith('[APPLICATION VERIFIED GUIDED PRACTICE')){
   if(practiceBlocked||capture.canPractice?.()!==true||capture.practicePacer?.ownsCue?.(cue)!==true||practiceGate!==null&&!practiceStarted&&approvedPracticeCue!==cue)throw Error('FREE_TURN_DIRECTOR_BOUNDARY')
   approvedPracticeCue=null;practiceStarted=true
  }else if(cue?.realtimeInput?.text?.startsWith('[APPLICATION VERIFIED PRACTICE START')){
   if(capture.canPractice?.()!==true||(practiceGate!==null&&(approvedPracticeCue!==cue||practiceBlocked)))throw Error('FREE_TURN_DIRECTOR_BOUNDARY')
   approvedPracticeCue=null
   practiceStarted=true
  }
  continuation=null;state='application';clearInput()
 }
 function humanTurn(){
  if(state!=='idle')throw Error('FREE_TURN_DIRECTOR_BOUNDARY')
  continuation=null;approvedPracticeCue=null;practiceBeforeHuman=practiceStarted||practiceBeforeHuman&&capture.practiceCheckIn?.()==='waiting';practiceStarted=false;state='human';clearInput()
 }
 function observeInput(content){
  if(state!=='human'||!content)return
  // Use exactly the same input reducer as the dialogue and protocol.
  // Preview deliberately ignores the provider's completion boundary;
  // the tool takes a provisional snapshot, never commits an answer.
  preview.observe({inputTranscription:content.inputTranscription,interimInputTranscription:content.interimInputTranscription,inputRejected:content.inputRejected,interrupted:content.interrupted},0)
 }
 function toolCall(value){
  const calls=value?.functionCalls
  if(state!=='human'||!Array.isArray(calls)||calls.length!==1||seen.size>=48)throw Error('FREE_TURN_DIRECTOR_TOOL_INVALID')
  const c=calls[0]
  if(!c||c.name!==FREE_TURN_DIRECTOR_TOOL||typeof c.id!=='string'||!/^[A-Za-z0-9_.:-]{1,120}$/u.test(c.id)||seen.has(c.id)||
     (c.args!==undefined&&!exactObject(c.args)))throw Error('FREE_TURN_DIRECTOR_TOOL_INVALID')
  seen.add(c.id);callId=c.id
  const row=preview.observe({turnComplete:true},0).find(value=>value.role==='client')
  const rejected=!row||row.rejected===true||!row.text||row.text.length>1200
  const currentNeeds=rejected?null:advanceCoachConversationNeeds(null,row.text)
  if(!rejected)conversationNeeds=advanceCoachConversationNeeds(conversationNeeds,row.text)
  const safety=!rejected&&nativeVoiceSafetyDecision(row.text)
  // These are delivery decisions only; completed protocol capture still owns
  // every answer and consent. The existing stop/safety route always wins.
  if(safety)plan={scene:'closure',instruction:'The existing stop or safety boundary takes priority. Follow the authorized stop or safety response now. Do not continue the exercise, ask an exploratory question, or treat this turn as a protocol answer.'}
  else if(!rejected&&isExplicitReflectionRequest(row.text)&&!practiceBlocked)
   plan={instruction:'The speaker explicitly requested time to think. Wait silently for actual human speech. No new question, practice, consent, or claim of progress.',holdAudio:true}
  else if(practiceBlocked)plan={instruction:'Close warmly without another practice, invitation, feedback about an unperformed exercise or any claim of completion. Respect the participant’s decision. No new question.',scene:'closure'}
  else if(conversationNeeds.noQuestions||conversationNeeds.listeningRequested||conversationNeeds.repairRequested||currentNeeds?.noAdvice){
   plan={scene:'calm',instruction:COACH_CONVERSATION_NEEDS_INSTRUCTION+' On this turn, respond briefly without a question or unsolicited advice. '+(conversationNeeds.repairRequested?'Acknowledge that you missed the speaker’s meaning; do not restate your interpretation as fact. ':'')+'Leave the current checkpoint unanswered and wait for actual human speech. No automatic continuation to another field or new exercise.'}
   // Asking for no questions during an already authorized exercise is not a
   // revocation of permission. A request to just listen does pause guidance.
   if(conversationNeeds.noQuestions&&!conversationNeeds.listeningRequested&&!conversationNeeds.noAdvice&&practiceBeforeHuman&&capture.canPractice?.()===true)
    practiceStarted=true
  }else{
   plan=capture.planHumanReply(rejected?'':row.text,{rejected})
   if(plan&&conversationNeeds.noAdvice)plan={...plan,instruction:plan.instruction+' The speaker has asked for no advice: do not add advice or unsolicited exercises. This does not grant permission for any practice.'}
  }
  if(!plan||typeof plan.instruction!=='string')throw Error('FREE_TURN_DIRECTOR_PLAN_INVALID')
  state='directed';clearInput()
  return {toolResponse:{functionResponses:[{id:callId,name:FREE_TURN_DIRECTOR_TOOL,response:{result:plan.holdAudio?plan.instruction:EXPRESS_TURN_REACTION_RULE+' '+plan.instruction}}]}}
 }
 // No unapproved speech or caption is played. App-generated greeting and
 // paced practice cues have separate explicit permits, never human consent.
 function mayOutput(){return state==='application'||state==='directed'}
 function suppressOutput(){return state==='directed'&&plan?.holdAudio===true}
 function complete(){
  if(state==='human')throw Error('FREE_TURN_DIRECTOR_BYPASS')
  if(state==='directed'&&plan?.awaitVerification)continuation=capture.verifiedContinuation(plan.awaitVerification)
  else continuation=null
  if(state==='directed'&&practiceBeforeHuman&&plan?.awaitVerification==='practice_midpoint'&&capture.practiceCheckIn?.()==='continued')practiceStarted=true
  state='idle';callId=null;plan=null;clearInput()
 }
 function nextContinuation({elapsedSeconds=0,remainingSeconds=expressTimingForCoach(coachId).durationSeconds}={}){
  const cue=continuation;continuation=null
  if(cue?.realtimeInput?.text?.startsWith('[APPLICATION VERIFIED PRACTICE START')&&expressPracticeBudget(elapsedSeconds,remainingSeconds,coachId)===null){
   if(practiceGate!==null){practiceBlocked=true;approvedPracticeCue=null;practiceStarted=false}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] There is not enough time for the assigned exercise. Thank the participant and close briefly without an exercise, pressure, new questions or a claim of completion. Never read the control event aloud.'}}
  }
  if(cue?.realtimeInput?.text?.startsWith('[APPLICATION VERIFIED PRACTICE START')&&practiceGate!==null){
   let chosen=null
   try{if(!practiceBlocked&&capture.canPractice?.()===true)chosen=practiceGate({elapsedSeconds,remainingSeconds})}catch{chosen=null}
   if(!chosen?.realtimeInput?.text?.startsWith('[APPLICATION VERIFIED PRACTICE START')){
    practiceBlocked=true;approvedPracticeCue=null;practiceStarted=false
    return {realtimeInput:{text:"[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Close warmly without an exercise, further invitation, personal explanation, feedback about an unperformed exercise or any claim of completion. Never read this control event aloud."}}
   }
   approvedPracticeCue=chosen;return chosen
  }
  return cue
 }
 function cancel(ids){if(callId&&Array.isArray(ids)&&ids.includes(callId))reset()}
 return {reset,appTurn,authorizeGuidedCue,humanTurn,observeInput,toolCall,mayOutput,suppressOutput,complete,nextContinuation,cancel,allowPacing:()=>practiceStarted,
  activeScene:()=>state==='directed'?plan?.scene||null:null,awaitingHuman:()=>state==='human'}
}
