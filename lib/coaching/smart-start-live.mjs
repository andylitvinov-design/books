import {SMART_START_DESCRIPTOR as scenario,smartStartCopy} from './scenario-modules/smart-start.mjs'
import {smartStartCatalog,smartStartGuide,smartStartSuggestion} from './smart-start-guide.mjs'
import {compileCoachLivePrompt,coachLiveSessionLanguageInstruction} from './coach-live-prompt.mjs'
import {coachCharacterV4DefaultsInstruction} from './coach-character-preferences.mjs'
import {coachSkillsInstruction} from './coach-dialogue-skills.mjs'
import {lockedCoachSessionVoice,coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'
import {geminiLiveDuplexSetup} from './gemini-live-transport.mjs'
import {requireDirectCoachRecovery} from './coach-session-recovery.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry-public.mjs'

const tool='show_session_choice'
const reject=()=>{throw Error('SMART_START_UNAVAILABLE')}
const exact=(row,names)=>row&&typeof row==='object'&&!Array.isArray(row)&&
 Object.keys(row).length===names.length&&names.every(name=>Object.hasOwn(row,name))

// Invoked only in the authenticated, nonpersonal server relay. Never admit
// this purpose on the browser token API, even with an acquaintance grant.
export function smartStartEntry(frame,{actor,key}){
 if(typeof frame!=='string'||frame.length>2048)reject()
 const row=JSON.parse(frame)
 if(!exact(row,['type','accountId','sessionId','recoveryProof','personaId','locale','courseSessionId','scenarioReleaseId','adult','voiceConsent','nonpersonalOnly','trainingUseConsent',
    ...(row?.omitLife===true?['omitLife']:[])])||
    row.type!=='hh_smart_start_enter'||row.accountId!==actor?.id||!actor?.id||
    row.courseSessionId!==scenario.id||row.scenarioReleaseId!==scenario.release||
    row.adult!==true||row.voiceConsent!==true||row.nonpersonalOnly!==true||row.trainingUseConsent!==true||
    !['ru','en'].includes(row.locale)||!PUBLIC_COACH_PERSONA_IDS.includes(row.personaId)||
    !lockedCoachSessionVoice(row.personaId,row.locale))reject()
 const {personaId,locale,sessionId,courseSessionId,scenarioReleaseId}=row
 requireDirectCoachRecovery({personaId,sessionId,courseSessionId,courseScenarioVersion:scenarioReleaseId,mode:'start'},row.recoveryProof,{actor,key})
 return {personaId,locale,courseSessionId,scenarioReleaseId,omitLife:row.omitLife===true}
}

// Model output can suggest or clear a card only. A trusted local click plus
// the destination's own independent session admission are always required.
export function smartStartLiveDirector(selection,model){
 const {locale,personaId,voiceDeliveryProfile}=selection
 if(selection.courseSessionId!==scenario.id||selection.scenarioReleaseId!==scenario.release)reject()
 const {choices,tree}=smartStartCatalog(locale,personaId,null,{nativeOwner:true,allowNewLife:!selection.omitLife})
 const voice=lockedCoachSessionVoice(personaId,locale)
 const {setup}=geminiLiveDuplexSetup(model,voice,locale)
 delete setup.inputAudioTranscription
 delete setup.outputAudioTranscription
 delete setup.sessionResumption
 const keys=choices.filter(row=>smartStartSuggestion(choices,row.sessionId||row.id)).map(row=>row.sessionId||row.id)
 setup.tools=[{functionDeclarations:[{name:tool,description:'Display one eligible option for review or clear a stale suggestion. Never start, enroll or charge.',
  parameters:{type:'OBJECT',properties:{choice:{type:'STRING',enum:['clear',...keys]}},required:['choice']}}]}]
 setup.systemInstruction={parts:[{text:compileCoachLivePrompt({
  personality:[coachCharacterV4DefaultsInstruction(personaId,locale)],
  behavior:[coachSkillsInstruction(personaId,'balanced')],
  dialogue:['Use a short empathic acknowledgement, then at most one question. Resolve the request for a format before asking about anything else.'],
  speech:[coachLiveSessionLanguageInstruction(locale),coachLiveVocalDelivery(personaId,locale,voice,'coaching',voiceDeliveryProfile)],
  scenario:[smartStartGuide(locale,personaId,tree)],
  protocol:['This is the independent free selection step. There is no active course here. Do not collect practice data, confirm facts or update memory.'],
  tools:['When recommending a specific open format or after a clear direct choice, call '+tool+' with its exact key BEFORE inviting the user to tap the card. If uncertain, declined or corrected, use clear. If unavailable, clarify or give one available alternative. Never use a key as spoken text.'],
  guardrails:['18+ general preferences only. No private history, names, symptoms, diagnosis, treatment, practice or billing. Stop and prioritize immediate human help for urgent danger.'],
  startFinish:['At fresh application start, warmly welcome the listener, introduce your own AI coach name and approach using the public coach profile above in one or two short natural sentences, then ask exactly: '+smartStartCopy(locale).intent+' Wait for the answer. Do not repeat the introduction on later turns. If the listener interrupts with a clear choice, honor it. Never treat a timeout or a recommendation as a start.']
 },{courseSessionId:scenario.id})}]}
 return {setup,handle(call,hasInput){
  const requested=call.name===tool&&exact(call.args,['choice'])?call.args.choice:null
  const row=hasInput&&smartStartSuggestion(choices,requested)
  const choice=row?(row.sessionId||row.id):null
  const status=choice?'shown_for_review':requested==='clear'?'cleared':'unavailable'
  return {choice,response:{id:call.id,name:tool,response:{status,started:false}}}
 }}
}
