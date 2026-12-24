// Immutable v1 compatibility projection; authoring is in the guided manifest.
import {guidedScenarioProgram} from './guided-scenario-runtime.mjs'
import {guidedScenarioProfileProjection} from './guided-scenario-contract.mjs'
export const EGYPTIAN_PRACTICES_EDITION='egyptian-practices-v1'
const rows=guidedScenarioProgram('egyptian_practices',1)
export const EGYPTIAN_PRACTICE_IDS=Object.freeze(rows.map(r=>r.trackId))
export const EGYPTIAN_PRACTICE_DURATION=Object.freeze([300,420])
export function egyptianPractice(locale,coach,id){
 if(coach!=='cleopatra')return null
 return guidedScenarioProfileProjection(rows.find(r=>r.trackId===id),locale)
}
export function egyptianPractices(locale,coach){return EGYPTIAN_PRACTICE_IDS.map(id=>egyptianPractice(locale,coach,id)).filter(Boolean)}
