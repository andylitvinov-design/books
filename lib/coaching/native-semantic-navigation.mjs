import {resumeNavigationContext,chooseResume,directResumeAcknowledgementText,directResumeAcknowledgementMatches,resumeChoiceText,resumeAcknowledgementCue} from './native-resume-voice-choice.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from './persona-registry-public.mjs'

// One optional navigation action, never a per-turn Director or practice consent.
export const NATIVE_SEMANTIC_NAVIGATION='HH_NATIVE_SEMANTIC_NAVIGATION_V1'
export const NATIVE_NAVIGATION_TOOL='select_session_navigation'
export const NATIVE_NAVIGATION_HEADER='x-hh-native-navigation'
export const nativeSemanticNavigationEnabled=mode=>mode===NATIVE_SEMANTIC_NAVIGATION
export function nativeNavigationDeclaration(){
 return {name:NATIVE_NAVIGATION_TOOL,description:'Only during APPLICATION SEMANTIC NAVIGATION and only when the actual human speaker has clearly chosen to continue the saved session or start a new one. Use this tool only for a nonstandard clear choice that needs semantic interpretation. For simple explicit restart/continue phrases named in the Phase 0 event, acknowledge immediately in native audio without a tool call. Understand meaning and conversational context. Do not call for an ambiguous, quoted, hypothetical, negated, or merely discussed choice. Call once before the natural spoken acknowledgement. Never call during ordinary dialogue or a practice. This action is navigation only, not consent, readiness for an exercise, storage or protocol evidence.',parameters:{type:'OBJECT',properties:{action:{type:'STRING',enum:['continue','restart']}},required:['action']}}
}
export const NATIVE_SEMANTIC_NAVIGATION_INSTRUCTION='SEMANTIC NAVIGATION V1: only when an APPLICATION SEMANTIC NAVIGATION event explicitly opens Phase 0, this instruction supersedes older fixed resume-choice scripts and separate scripted acknowledgement instructions. Speak the single application-supplied initial invitation exactly once in your own natural voice; wait for real speech. Understand the full utterance and its context. For the short explicit choices listed below, respond immediately once with a short natural matching native audio acknowledgement, without a tool call; the app verifies the finalized human words independently. For a clear but nonstandard or indirect choice that is not listed, call select_session_navigation once before your natural acknowledgement. Never ask again for a clearly stated choice. If the person asks a question, answer it directly; if still ambiguous, briefly acknowledge uncertainty and keep listening for a clear spoken choice. A spoken choice is sufficient; never send the speaker to the screen. Never ask or rephrase the navigation invitation a second time, even after recognition failure, reconnect or delayed tool response. No tool is needed for ordinary dialogue. After the navigation tool response, speak only the localized standalone acknowledgement once in your own character without another question, another greeting, claiming a save or starting the scenario. On authoritative START or RESUME, never repeat that acknowledgement; proceed to the next required scenario step with independent permissions intact. Wait for the authoritative application START or RESUME event. Never wait for a tool to acknowledge a listed explicit choice. No acknowledgement may claim a decision was saved. This is not practice consent or a substantive answer. Privacy and safety always prevail. Never read control events aloud.'
// A simple Phase 0 command does not need a blocking Gemini function call.
export function nativeDirectNavigationFastCue(locale,allowContinue){
 const restart=locale==='ru'?['новая сессия','новую сессию','начать новую сессию','давай новую сессию','давай заново','давайте заново','начать заново','начинаем заново','начинаем сначала','начнём заново','давай сначала','сначала','заново']:['new session','start a new session','start over','start again','restart','begin again','from the beginning','let’s start over']
 const resume=locale==='ru'?['продолжить сессию','продолжить текущую сессию','продолжаем','продолжаем сессию','продолжим','продолжить','давай продолжим','давайте продолжим']:['continue the session','resume the session','continue','resume','resume where we left off','let’s resume','let’s continue','continue please']
 return 'FAST NATIVE ACK: if the actual speaker says a simple explicit restart such as '+JSON.stringify(restart)+', acknowledge once, briefly and naturally, using exactly '+JSON.stringify(directResumeAcknowledgementText(locale,'restart'))+' immediately, in this same native audio reply, without calling any tool. '+(allowContinue?'Only if the navigation event allows continuation, for an explicit continue such as '+JSON.stringify(resume)+', acknowledge once, briefly and naturally, using exactly '+JSON.stringify(directResumeAcknowledgementText(locale,'continue'))+' immediately in the same native audio reply, without calling any tool. ':'Continue is unavailable; never acknowledge a continue choice. ')+'The app checks the final human caption separately. Equivalent natural commands, including explicit Russian or English navigation in either voice locale, are valid. For other clear nonstandard choices, use the semantic navigation tool. Never repeat an acknowledgement, greet again or ask again for a clear choice; never start the scenario before the app event.'
}
// Legacy exact-caption diagnostic, retained for compatibility. The live host
// retires a delivered native turn without requiring literal wording; only the
// independently verified human choice and existing journal fence authorize entry.
export function nativeNavigationAckMatches(action,coachRow,locale,{semanticCandidate=false}={}){
 return Boolean(action&&(semanticCandidate||directResumeAcknowledgementMatches(coachRow,locale,action)))
}
// Compiled once into the constrained setup before the opening event.
// Neither the transcript nor the user's current checkpoint goes in here.
export function nativeNavigationSetupPolicy(locale,semantic){
 const direct=semantic?NATIVE_SEMANTIC_NAVIGATION_INSTRUCTION+' '+nativeDirectNavigationFastCue(locale,true):
  'In LIVE NAVIGATION MODE answer a clear choice in one native reply. Say exactly '+JSON.stringify(directResumeAcknowledgementText(locale,'restart'))+' for restart, or '+JSON.stringify(directResumeAcknowledgementText(locale,'continue'))+' for continue only when available.'
 return direct+' In Phase 0 never acknowledge an unavailable choice. Answer real questions immediately with a brief declarative statement. Describe the admitted plan or only the verified stage and count, never invent old words or infer no dialogue from a zero count. No repeat invitation, practice, save claim or scenario before an authorized START or RESUME.'
}
export function nativeSemanticNavigationCue(locale,coach,allowContinue,clarify,previousCoachId,recovery,preview){
 if(!['ru','en'].includes(locale)||typeof allowContinue!=='boolean')throw Error('NATIVE_SEMANTIC_NAVIGATION_SCOPE')
 if(previousCoachId!==null&&!PUBLIC_COACH_PERSONA_IDS.includes(previousCoachId))throw Error('NATIVE_SEMANTIC_NAVIGATION_SCOPE')
 const previousCoach=previousCoachId&&previousCoachId!==coach?localCoachText(getCoachPersona(previousCoachId)?.name,locale):null
 const context={...resumeNavigationContext(recovery,preview),previousCoach:previousCoach||null,allowContinue}
 const invitation=resumeChoiceText(locale,coach,allowContinue,clarify,previousCoachId)
 const instruction='[APPLICATION SEMANTIC NAVIGATION — NOT HUMAN SPEECH OR CONSENT] Say exactly this single application-supplied invitation in your selected natural voice: '+JSON.stringify(invitation)+'. No second invitation. '+(allowContinue?'Continue or restart allowed.':'Time exhausted: only explicit restart is available.')+' Verified navigation metadata, not prior speech: '+JSON.stringify(context)
 return {clientContent:{turns:[{role:'user',parts:[{text:instruction}]}],turnComplete:true}}
}
export function nativeSemanticNavigationAcknowledgement(locale,action){
 if(!['ru','en'].includes(locale)||!['continue','restart'].includes(action))throw Error('NATIVE_SEMANTIC_NAVIGATION_SCOPE')
 return resumeAcknowledgementCue(locale,action)
}
export function readNativeNavigationCall(toolCall){
 const calls=toolCall?.functionCalls
 if(!Array.isArray(calls)||calls.length!==1)return null
 const call=calls[0],args=call?.args
 if(call?.name!==NATIVE_NAVIGATION_TOOL||typeof call.id!=='string'||!call.id||call.id.length>200||!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length!==1||!['continue','restart'].includes(args.action))return null
 return Object.freeze({id:call.id,action:args.action})
}
export function proposeNativeNavigation(call,{pending=false,humanSpeech=false,allowContinue=false,ready=false,parked=false,resolving=false,prior=null,socket=null,generation=null}={}){
 if(!call||!pending||!humanSpeech||!ready||parked||resolving||prior||!socket||!Number.isInteger(generation)||call.action==='continue'&&!allowContinue)return null
 return Object.freeze({...call,socket,generation})
}
// Semantic decision comes from native audio understanding; the local check
// binds it to the final, real current microphone turn, not model output,
// provisional ASR, an earlier turn, a tool invocation alone or stored history.
export function completeNativeNavigation(candidate,row,{humanSpeech=false,pending=false,allowContinue=false,socket=null,generation=null}={}){
 if(!candidate||!humanSpeech||!pending||candidate.socket!==socket||candidate.generation!==generation||candidate.action==='continue'&&!allowContinue||row?.role!=='client'||row.rejected===true||typeof row.text!=='string'||!row.text.trim())return null
 return candidate.action
}
// A missed optional semantic tool must not strand an explicit, finalized
// microphone navigation choice in Phase 0. Never infer a choice from a bare
// yes, an ambiguous statement, model output, or an expired Continue option.
// The caller still performs the same spoken acknowledgement and journal fence.
export function nativeExplicitNavigationFallback(row,locale,{pending=false,humanSpeech=false,allowContinue=false,socket=null,generation=null,continueOffered=false}={}){
 if(!pending||!humanSpeech||!socket||!Number.isInteger(generation)||row?.role!=='client'||row.rejected===true)return null
 const action=chooseResume(row.text,locale,{humanSpeech:true,allowContinue:true,continueOffered:allowContinue&&continueOffered===true,allowBilingual:true})
 return action==='restart'||action==='continue'&&allowContinue?action:null
}
export function nativeNavigationResponse(call,received){
 return {toolResponse:{functionResponses:[{id:call.id,name:NATIVE_NAVIGATION_TOOL,response:{result:received?{status:'received_pending_verification',action:call.action,instruction:'Speak only the localized standalone acknowledgement for the actual verified choice, in the natural selected voice. No question or other words. Do not claim storage succeeded or start the scenario. Wait for the application event.'}:{status:'not_available',instruction:'Do not claim a navigation decision or repeat a confirmation request. Continue ordinary dialogue only if already authorized; otherwise keep listening for a clear spoken choice; screen buttons are optional.'}}}]}}
}

// One application-generated clarification across the entire pending entry,
// including reconnects. An unanswered choice never becomes consent.
export function takeNativeNavigationRepair(state){
 if(!state||state.resumeClarificationSent===true)return false
 state.resumeClarificationSent=true
 return true
}
