// Metadata-only Session Brief v2 shadow for the admitted nonpersonal Smart Start relay.
// No provider call, new persistence, transcript, account ID, auth token or payload.
// Only the existing server relay may enable this after its normal entry and lease checks.
import {inspectCoachLivePrompt} from './coach-live-prompt.mjs'
import {SMART_START_DESCRIPTOR as scenario} from './scenario-modules/smart-start.mjs'
import {GEMINI_FREE_LIVE_MODEL} from './gemini-live-free.mjs'
import {lockedCoachSessionVoice} from './gemini-voice-catalog.mjs'

const invalid=()=>{throw Error('SESSION_BRIEF_SHADOW_INVALID')}
const map=Object.freeze({
 coreRules:['dialogue','guardrails','startFinish'],
 coachIdentity:['personality','speech'],
 behaviorMode:['behavior'],
 courseBrief:[],
 sessionBrief:['scenario','protocol','tools'],
 clientContext:[],
 runtimeState:[]
})
export function inspectSmartStartSessionBrief(options={}){
 if(options.enabled!==true)return null
 const {selection,setup,binding,deadlineAt,now}=options
 // The selector is not a course run. It has no private client context or resume token.
 if(selection?.courseSessionId!==scenario.id||selection?.scenarioReleaseId!==scenario.release||
    !['en','ru'].includes(selection?.locale))invalid()
 const voice=lockedCoachSessionVoice(selection.personaId,selection.locale)
 if(!voice||setup?.model!=='models/'+GEMINI_FREE_LIVE_MODEL||
    setup?.generationConfig?.speechConfig?.voiceConfig?.prebuiltVoiceConfig?.voiceName!==voice||
    setup?.sessionResumption!==undefined||setup?.inputAudioTranscription!==undefined||
    setup?.outputAudioTranscription!==undefined)invalid()
 if(![now,deadlineAt,binding?.startedAtMs,binding?.expiresAtMs,binding?.admissionExpiresAtMs].every(Number.isSafeInteger)||
    now<binding.startedAtMs||now>=binding.admissionExpiresAtMs||
    !Number.isSafeInteger(binding.reservedSeconds)||binding.reservedSeconds<1||binding.reservedSeconds>180)invalid()
 const remainingMs=Math.min(deadlineAt-now,binding.expiresAtMs-now,binding.reservedSeconds*1000)
 if(remainingMs<=0)invalid()
 // Do not copy prompt text, tool argument values, client history or exact clock stamps.
 const parts=setup?.systemInstruction?.parts
 if(!Array.isArray(parts)||parts.length!==1||typeof parts[0]?.text!=='string')invalid()
 const metrics=inspectCoachLivePrompt(parts[0].text)
 const layers=Object.fromEntries(Object.entries(map).map(([key,sections])=>[key,{
   sections:sections.slice(),characters:sections.reduce((sum,id)=>sum+metrics.sections.find(s=>s.key===id).characters,0)
 }]))
 return {version:'hh-session-brief-shadow-v1',promptVersion:metrics.version,scenario:scenario.id,
   scenarioRelease:scenario.release,locale:selection.locale,personaId:selection.personaId,voice,
   layers:{...layers,courseBrief:{...layers.courseBrief,active:false},clientContext:{...layers.clientContext,omitted:true},
     runtimeState:{...layers.runtimeState,phase:'reserved-before-provider',remainingMs}},
   metrics:{characters:metrics.characters,utf8Bytes:metrics.utf8Bytes,sectionCount:metrics.sectionCount,budget:metrics.budget}}
}
