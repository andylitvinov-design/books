import 'server-only'
import {withCoachCharacterPreference} from '../coaching/coach-character-preferences.mjs'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 const [saved,editorial]=await Promise.all([
  config&&actor?.id?readMyCoachSkillPreference(config,actor,persona.personaId,mode):null,
  readPublishedSkillEditorial(config,actor,persona.personaId,mode)
 ])
 return withCoachCharacterPreference(withCoachSkillPolicy(persona,mode,saved?.settings||{},editorial),saved?.characteristics)
}
