import {LOVE_STORIES_TRIAL_ID} from './love-stories-identities.mjs'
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

// Voice delivery is editorial only, not clinical/protocol mode or entitlement.
// Use only server-resolved program/session or verified template type.
const therapyPrograms=new Set(["anti-stress","anti-stress-three-session","express-relax","advanced-anti-stress","dreams-coaching","love-coaching","erotic-fantasies"])
const therapySessions=new Set([LOVE_STORIES_TRIAL_ID,"anti_stress_mini","anti_stress_ground","anti_stress_calm","anti_stress_resource","dreams-safe-place","dreams_01","dreams_02","dreams_03","dreams_04","dreams_05","dreams_06","advanced_stress_01","advanced_stress_02","advanced_stress_03","advanced_stress_04","advanced_stress_05","advanced_stress_06","advanced_stress_07","advanced_stress_08","erotic_fantasies_01","erotic_fantasies_02","erotic_fantasies_03","erotic_fantasies_04","erotic_fantasies_05","erotic_fantasies_06","erotic_fantasies_07","erotic_fantasies_08"])
export function coachVoiceModeForScenario({programId=null,courseSessionId=null,scenarioType=null}={}){
 return therapyPrograms.has(programId)||therapySessions.has(courseSessionId)||scenarioType==='therapy'?'therapy':'coaching'
}
