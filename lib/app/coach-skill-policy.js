import 'server-only'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,coachSkillsInstruction,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
async function readSavedProfile(config,actor,personaId,mode){
 const [settings,editorial]=await Promise.all([
  config&&actor?.id?readMyCoachSkillPreference(config,actor,personaId,mode).then(value=>value.settings).catch(()=>null):null,
  readPublishedSkillEditorial(config,actor,personaId,mode)
 ])
 return {settings:settings||{},editorial}
}
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode,format='compact'){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 const {settings,editorial}=await readSavedProfile(config,actor,persona.personaId,mode)
 return withCoachSkillPolicy(persona,mode,settings,editorial,format)
}
// Standalone server-owned Gemini setup constructors can use the same profile.
export async function readSavedCoachSkillInstruction(config,actor,personaId,mode='balanced'){
 if(!validCoachSkillScope(personaId,mode))return ''
 const {settings,editorial}=await readSavedProfile(config,actor,personaId,mode)
 return coachSkillsInstruction(personaId,mode,settings,editorial)
}
