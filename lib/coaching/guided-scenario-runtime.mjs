import {createGuidedScenarioRegistry,guidedScenarioProfileProjection,guidedScenarioPlan} from './guided-scenario-contract.mjs'
import {GUIDED_SCENARIO_PUBLIC_ROWS} from './scenario-modules/guided-public-index.mjs'
import {GUIDED_SCENARIO_RUNTIME_ROWS} from './scenario-modules/guided-runtime-index.mjs'
const registry=createGuidedScenarioRegistry(GUIDED_SCENARIO_RUNTIME_ROWS,GUIDED_SCENARIO_PUBLIC_ROWS)
export const guidedScenarioProgram=(slug,edition)=>registry.program(slug,edition)
export const guidedScenarioTrackIds=coachId=>registry.tracks(coachId)
export const guidedScenarioById=(id,locale,coachId)=>registry.byId(id,locale,coachId)
export const guidedScenarioByTrack=(id,locale,coachId)=>registry.byTrack(id,locale,coachId)
export const guidedProfileTrack=(locale,coachId,id)=>guidedScenarioProfileProjection(registry.byTrack(id,locale,coachId),locale)
export function guidedDirectorPlan(id,locale,coachId,recordingHref){
 const row=registry.byId(id,locale,coachId)
 // A historical plan cannot silently play a newer edition's profile track.
 const current=row&&registry.byTrack(row.trackId,locale,coachId)?.id===row.id
 return guidedScenarioPlan(row,locale,current?recordingHref:null)
}
