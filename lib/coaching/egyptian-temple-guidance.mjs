// Immutable compatibility projection; no second authored text bank.
import {guidedScenarioProgram} from './guided-scenario-runtime.mjs'
import {guidedScenarioSpeechDirection} from './guided-scenario-contract.mjs'
export const TEMPLE_GUIDANCE_EDITION='egyptian-temple-guidance-v2'
const rows=guidedScenarioProgram('egyptian_practices',1)
export const TEMPLE_GUIDANCE_IDS=Object.freeze(rows.map(r=>r.trackId))
export const TEMPLE_VOICE_STYLE=rows[0].voiceStyle
export function templeGuidance(id,locale){
 const row=rows.find(r=>r.trackId===id)
 if(!row||!['ru','en','es'].includes(locale))return null
 const {segments,...content}=row.content[locale]
 return Object.freeze({id,locale,edition:row.guidanceEdition,source:row.source,...content})
}
export function templeSpeechDirection(){return guidedScenarioSpeechDirection(TEMPLE_VOICE_STYLE)}
