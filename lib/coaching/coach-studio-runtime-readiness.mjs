import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {getCoachModulePackage} from './coach-modules/public-index.mjs'
import {coachModuleMotionMedia} from './coach-module-media.mjs'
import {coachSessionPortrait} from './coach-greeting-loops.mjs'
import {lockedCoachSessionVoice} from './gemini-voice-catalog.mjs'

// Actual source registry, not draft values or inferred provider acceptance.
// A still/one silent portrait does not meet the two-clip motion contract.
export function coachStudioRuntimeReadiness(){
 return COACH_MODULE_REGISTRY.ids.map(id=>{
  const record=COACH_MODULE_REGISTRY.get(id),bundle=getCoachModulePackage(id)
  const pair=coachModuleMotionMedia(id),portrait=coachSessionPortrait(id,'session')
  return {id,name:bundle.publicContent.persona.name.ru,version:record.presentationVersion,publicCard:record.admitted,
   voice:Object.fromEntries(['ru','en'].map(locale=>{
    const approved=lockedCoachSessionVoice(id,locale)
    return [locale,{approved,candidate:approved?null:record.voices[locale]}]
   })),
   motion:pair?'opening-and-listening':portrait?'single-silent-portrait':'none',
   motionBlockedBy:[...record.motionBlockedBy],liveEvidence:'not-checked'}
 })
}
