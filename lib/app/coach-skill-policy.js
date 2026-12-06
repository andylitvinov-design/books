import 'server-only'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 const [settings,editorial]=await Promise.all([
  config&&actor?.id?readMyCoachSkillPreference(config,actor,persona.personaId,mode).then(value=>value.settings).catch(()=>null):null,
  readPublishedSkillEditorial(config,actor,persona.personaId,mode)
 ])
 return withCoachSkillPolicy(persona,mode,settings||{},editorial)
}
