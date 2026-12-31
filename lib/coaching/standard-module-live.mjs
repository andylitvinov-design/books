// Shared owner-nonpersonal audio adapter for every published standard module.
import {standardScenarioTopic,standardScenarioInteraction,STANDARD_SCENARIO_SECONDS,standardScenarioDurationSeconds} from './standard-scenario-public.mjs'
import {thematicScenarioVersion} from './session-blueprint.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry-public.mjs'
import {lockedCoachSessionVoice} from './gemini-voice-catalog.mjs'
import {coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'
import {requireDirectCoachRecovery} from './coach-session-recovery.mjs'
import {normalizeGeminiFreeLiveStart,geminiFreeLiveSetup} from './gemini-live-free.mjs'
import {geminiLiveDuplexSetup,geminiLiveTextMessage} from './gemini-live-transport.mjs'
import {appendCoachLivePromptSection} from './coach-live-prompt.mjs'
import {checkpointConfirmation} from './coach-course-question-binding.mjs'
import {NEW_YEAR_DREAM_LIVE_ID,NEW_YEAR_DREAM_LEGACY_LIVE_ID} from './new-year-dream-live-id.mjs'
import {NEW_YEAR_RESOURCE_POLICY} from './new-year-resource-policy.mjs'

export const STANDARD_MODULE_SEGMENT_SECONDS=600
export const STANDARD_MODULE_LIVE_SECONDS=STANDARD_SCENARIO_SECONDS
export function standardModuleLiveSeconds(id){
 if(!standardScenarioTopic(id))invalid()
 return standardScenarioDurationSeconds(id)
}
const invalid=()=>{throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')}
const exact=(row,keys)=>row&&typeof row==='object'&&!Array.isArray(row)&&Object.keys(row).length===keys.length&&keys.every(k=>Object.hasOwn(row,k))
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)
// Parse only the bounded selection; an authenticated recovery proof is still required.
export function standardModuleEntryScope(frame,{actor}){
 if(typeof frame!=='string'||frame.length>4096)invalid()
 const row=JSON.parse(frame)
 const baseKeys=['type','accountId','personaId','locale','courseSessionId','courseScenarioVersion','templateVersion','protocolId','sessionId','recoveryProof','adult','nonpersonalOnly','voiceConsent','trainingUseConsent']
 const restored=Object.hasOwn(row??{},'recoveryMode')
 if(!exact(row,restored?[...baseKeys,'draftId','recoveryMode']:baseKeys)||
  (restored&&(!['continue','restart'].includes(row.recoveryMode)||row.draftId!==row.protocolId))||
  row.type!=='hh_standard_module_enter'||row.accountId!==actor?.id||!actor?.claims?.session_id||
  !uuid(row.protocolId)||!uuid(row.sessionId)||!['ru','en'].includes(row.locale)||
  row.adult!==true||row.nonpersonalOnly!==true||row.voiceConsent!==true||row.trainingUseConsent!==true||
  !PUBLIC_COACH_PERSONA_IDS.includes(row.personaId)||!standardScenarioTopic(row.courseSessionId)||
  row.courseScenarioVersion!==thematicScenarioVersion(row.courseSessionId)||
  typeof row.templateVersion!=='string'||!row.templateVersion||row.templateVersion.length>128)invalid()
 const voiceName=lockedCoachSessionVoice(row.personaId,row.locale)
 if(!voiceName||!coachModuleVoiceLocaleAllowed(row.personaId,row.locale,voiceName))invalid()
 const {personaId,locale,courseSessionId,courseScenarioVersion,templateVersion,protocolId,sessionId}=row
 return {personaId,locale,courseSessionId,courseScenarioVersion,templateVersion,protocolId,sessionId,voiceName,...(restored?{draftId:row.draftId,recoveryMode:row.recoveryMode}:{})}
}

// The stored decision must be supplied by the locked owner transaction, never
// the browser. A start proof cannot authorize a restored draft or vice versa.
export function readStandardModuleEntry(frame,{actor,key,decision=null}){
 const selection=standardModuleEntryScope(frame,{actor})
 const {personaId,courseSessionId,courseScenarioVersion,protocolId,sessionId,draftId,recoveryMode}=selection
 if(recoveryMode&&(typeof decision!=='string'||!decision))invalid()
 if(!recoveryMode&&decision!==null)invalid()
 requireDirectCoachRecovery({personaId,courseSessionId,courseScenarioVersion,protocolId,sessionId,draftId,mode:recoveryMode||'start'},JSON.parse(frame).recoveryProof,{actor,key,decision})
 return selection
}

export function standardModuleLiveSetup(selection,model){
 const {personaId,locale,voiceName,courseSessionId,courseScenarioVersion,template,decidedFieldIds,voiceDeliveryProfile}=selection
 if(!standardScenarioTopic(courseSessionId)||template?.sessionId!==courseSessionId||template.templateVersion!==selection.templateVersion)invalid()
 const input=normalizeGeminiFreeLiveStart({personaId,locale,voiceName,settings:{},courseSessionId,courseScenarioVersion,consent:true,voiceConsent:true,trainingUseConsent:true},{courseTemplate:template,decidedFieldIds})
 const reviewed=geminiFreeLiveSetup({...input,voiceDeliveryProfile})
 const {setup}=geminiLiveDuplexSetup(model,voiceName,locale)
 delete setup.sessionResumption
 const protocolPrompt=appendCoachLivePromptSection(reviewed.systemInstruction.parts[0].text,'protocol',
  'Use the exact registered question and this literal localized confirmation format: '+checkpointConfirmation('[exact question]','[exact answer]',locale)+'. Wait for explicit client assent before counting any answer; a correction is not assent. The application verifies the transcript, never the model.')
 const newYearGuard=[NEW_YEAR_DREAM_LIVE_ID,NEW_YEAR_DREAM_LEGACY_LIVE_ID].includes(courseSessionId)?
  ' NEW YEAR VOICE SPECIALIZATION: Use only general or fictional examples from the first spoken turn. Explicitly say the actual wish remains private. Ask separately and wait for an unambiguous current yes before any optional imagery; if declined, skipped or unclear, keep talking without imagery. Never turn an answer to another question, silence or the microphone tap into practice consent. Offer eyes open or no imagery. Do not force breathing, diagnose or make a prediction. Treat images as metaphors. Return attention to the room before reflection or closure. Do not imply prerecorded guidance or music is playing. Start the response without waiting for Director guidance.': ''
 const meditationPacing=courseSessionId===NEW_YEAR_DREAM_LIVE_ID?NEW_YEAR_RESOURCE_POLICY:courseSessionId===NEW_YEAR_DREAM_LEGACY_LIVE_ID?
  ' MEDITATION DELIVERY: After the existing explicit opening/consent gates, treat this as a gentle vision meditation, not an interview. Speak warmly and slowly in brief flowing passages, with natural pauses; give the listener space to rest. Keep the mandatory registered question and exact confirmation only when its stage requires it; no additional goal probing, ratings, deadline, homework, interpretation of private wishes or pressure. Begin with ordinary grounding in the room; only after an unambiguous separately confirmed yes to imagery, invite an optional calm metaphor of an open horizon or path of possibilities. Let the listener notice a quiet supporting quality without needing to describe personal images; if imagery is declined, unclear or withdrawn, remain with ordinary sensory orientation, not another visualization. Allow natural breath, eyes open, skip, correction and stopping. At the end return attention to the chair, feet and room. The final registered voluntary first-step/timing questions may be passed or answered with no action; do not solicit a commitment. No prediction, diagnosis or promise.' :
  standardScenarioInteraction(courseSessionId,'tarot-selection-v1')?
  ' TAROT MEDITATION DELIVERY: After the existing explicit opening/consent gates, speak with a slow, warm, restful voice rather than an assessment interview. Keep the registered question and exact review only when required; do not add goal probing, rating, deadlines, extra questions or homework. Offer the existing card picker if it is available on the screen; do not claim it is visible or that a card has been drawn without actual selection. Give space for deliberate one, three or five card choice, skip or stopping. After the exact selection and its separate confirmation, describe each actually selected card in its position, slowly, one symbolic detail and tentative meaning at a time. Do not invent, replace or silently draw cards; no predictions, diagnosis or factual certainty. Invite impressions gently, avoid pushing toward a decision, and honor no action. Close with a brief return to ordinary surroundings.' : ''
 setup.systemInstruction={parts:[{text:appendCoachLivePromptSection(protocolPrompt,'guardrails',
  'OWNER NONPERSONAL PRACTICE ONLY: General or fictional examples, never solicit real identifying, medical, financial or confidential details; allow a nickname or no name. No private history or archived answers are provided. Never claim that an answer was saved. When the app indicates continuation, do not restart the opening or ask again for a decided field.'+(standardScenarioInteraction(courseSessionId,'tarot-selection-v1')?' An explicit current card selection is symbolic reflection, not prediction or diagnosis. Preserve the literal question, selected order and exact review questions. Never invent a selected card.':'')+newYearGuard+meditationPacing)} ]}
 return setup
}

// Reconstruct the exact supported provider content. Do not forward raw
// provider metadata, resumption credentials, tool calls or arbitrary frames.
export function standardModuleProviderPacket(event,content){
 const out={}
 const caption=(v,allowMarker=false)=>{
  if(!v||typeof v!=='object'||Array.isArray(v))return null
  const textPresent=Object.hasOwn(v,'text')
  if(textPresent&&(typeof v.text!=='string'||v.text.length>4096))return null
  // The provider can finalize its own buffered input stream with only
  // finished:true (or invalidate with finished:false). Preserve that marker
  // without inventing text or promoting a separate interim hypothesis.
  if(!textPresent&&(!allowMarker||typeof v.finished!=='boolean'))return null
  const c=textPresent?{text:v.text}:{}
  if(typeof v.finished==='boolean')c.finished=v.finished
  for(const k of ['startOffset','endOffset'])if(typeof v[k]==='string'&&/^\d{1,6}(?:\.\d{1,9})?s$/.test(v[k]))c[k]=v[k]
  if(typeof v.languageCode==='string'&&/^[a-zA-Z-]{2,20}$/.test(v.languageCode))c.languageCode=v.languageCode
  return c
 }
 for(const k of ['inputTranscription','interimInputTranscription','outputTranscription']){
  if(event.inputRejected&&k!=='outputTranscription')continue
  const c=caption(content?.[k],k==='inputTranscription');if(c)out[k]=c
 }
 if(event.inputRejected)out.inputRejected=true
 if(event.interrupted)out.interrupted=true
 if(event.turnComplete)out.turnComplete=true
 if(event.audio.length)out.modelTurn={parts:event.audio.map(data=>({inlineData:{data,mimeType:'audio/pcm;rate=24000'}}))}
 return Object.keys(out).length?{serverContent:out}:null
}
export function standardModuleTextPacket(value){
 if(!exact(value,['type','text'])||value.type!=='hh_standard_module_text'||typeof value.text!=='string'||
    /\[APPLICATION\b/i.test(value.text))invalid()
 return geminiLiveTextMessage(value.text)
}
