import {getScenarioModule} from './scenario-module-catalog.mjs'
// Server-owned editorial settings. A program type is not a provider reply,
// user-supplied switch, clinical diagnosis, consent or entitlement.
export const COACH_PROGRAM_TYPES=Object.freeze(['coaching','therapy'])
export const ANTI_STRESS_PROGRAM_ID='anti-stress-three-session'
export const ANTI_STRESS_SESSION_IDS=Object.freeze(['anti_stress_ground','anti_stress_calm','anti_stress_resource'])
const profiles=Object.freeze({
 coaching:Object.freeze({type:'coaching',pace:'responsive',intervention:'goal-and-action',questionPolicy:'one-at-a-time',silence:'respect',priority:'client-autonomy'}),
 therapy:Object.freeze({type:'therapy',pace:'slow',intervention:'empathic-regulation',questionPolicy:'one-at-a-time-or-none',silence:'allow-longer',priority:'safety-and-stabilization'})
})
// Existing courses preserve their previous coaching behaviour. The old
// "Clarity & Anti-stress" label does not enroll a client in the new program.
const byProgram=Object.freeze({clarity:'coaching','clarity-three-day':'coaching',goal:'coaching',goal_v2:'coaching',business:'coaching',business_daybook:'coaching','standard-modules':'coaching',[ANTI_STRESS_PROGRAM_ID]:'therapy'})
export function coachProgramSettings(programId=null){
 const guided=getScenarioModule(programId)
 const type=guided?.programType??(programId===null?'coaching':Object.hasOwn(byProgram,programId)?byProgram[programId]:null)
 if(!type||!Object.hasOwn(profiles,type))throw Error('COACH_PROGRAM_TYPE_UNKNOWN')
 return profiles[type]
}
export function coachProgramModeInstruction(programId=null){
 const p=coachProgramSettings(programId)
 return p.type==='therapy'?
  'PROGRAM MODE: THERAPY-ORIENTED SELF-REGULATION (AI support, not diagnosis or clinical treatment). Safety, consent and client pace override timing, persona style and goal-oriented methods. The agreed course session scenario, its resource practice and reviewed client outcome are the primary roadmap; the personal coaching model is only a compatible delivery toolbox. Use the course’s own 15-minute advisory windows; answer the client first, return gently to the next eligible course question, and omit optional depth before shortening safe closure. Do not import a competing goal-oriented roadmap. Use warm, slow, brief, empathic reflections; leave space for silence; never interrupt or fill silence with questions. Ask at most one gentle question, or none. Ask permission before each new practice; allow stop, skip, eyes open, external focus, or a smaller step. Never force breathing, disclosure, exposure, imagery, touch, or a positive result. Do not solicit traumatic memories or interpret symptoms. Distress worsening means stop the exercise, orient to the present, offer human support; imminent danger or urgent medical symptoms invoke the existing safety path. No action-plan pressure or invented progress.':
  'PROGRAM MODE: COACHING. Support client-led reflection, realistic goals, options and voluntary next steps; stay responsive, ask at most one useful question, respect refusal, silence, consent and safety. Never push goals or invent agreement.'
}
