// Owner-bound adapter for the existing My Coach draft checkpoint and voice passport.
// No browser-supplied checkpoint/event or provider admission may be trusted here.
import {coachFormatScenario} from './coach-format-curriculum.mjs'
import {coachFormatCheckpointView} from './coach-format-runtime-checkpoint.mjs'
import {resolveCoachFormatDraftTemplate} from './coach-format-draft-gate.mjs'
import {resolveCoachLiveVoice,coachMeditationVoiceDirection} from './coach-live-voice-profiles.mjs'
import {nativeCompletionInstruction} from './native-completion-consent.mjs'
import {PRO_RELAX_RESOURCE_VERSION} from './pro-relax-resource-v3.mjs'
import {createProRelaxPacing,proRelaxPracticePlan} from './pro-relax-v3-pacing.mjs'
export function prepareProRelaxRuntime({binding,readTrustedCheckpoint,voiceName,storedVoice=null,now}){
 const b=structuredClone(binding)
 if(b?.programId!=='advanced-anti-stress'||b.scenarioVersion!==PRO_RELAX_RESOURCE_VERSION||typeof readTrustedCheckpoint!=='function')return null
 const template=resolveCoachFormatDraftTemplate(b)
 const scenario=coachFormatScenario(b.programId,b.sessionId,b.locale,b.variant)
 const voice=resolveCoachLiveVoice(b.coachId,b.locale,voiceName,storedVoice)
 if(!template||!scenario||scenario.version!==b.scenarioVersion||!voice)return null
 const view=()=>coachFormatCheckpointView(readTrustedCheckpoint(),b)
 const accepted=(v,id)=>v.fields.some(f=>f.id===id&&f.status==='saved'&&f.value==='accepted')
 const authorized=()=>{const v=view();return accepted(v,'topic_consent')&&accepted(v,'method_consent')}
 const reviewed=()=>{const v=view();return authorized()&&v.status==='reviewed'&&accepted(v,'client_review')}
 const pacing=createProRelaxPacing({variant:b.variant,locale:b.locale,now,authorized,reviewed})
 return {scenario,template,practicePlan:proRelaxPracticePlan(b.variant),voiceInstruction:coachMeditationVoiceDirection(voice,'therapy'),completionInstruction:nativeCompletionInstruction(b.locale),pacing,admissionGranted:false}
}
