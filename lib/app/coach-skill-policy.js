import 'server-only'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 let settings=null
 if(config&&actor?.id){try{settings=(await readMyCoachSkillPreference(config,actor,persona.personaId,mode)).settings}catch{/* Optional style must not block safety or the dialogue. */}}
 const editorial=await readPublishedSkillEditorial(config,actor,persona.personaId,mode)
 return withCoachSkillPolicy(persona,mode,settings||{},editorial)
}
