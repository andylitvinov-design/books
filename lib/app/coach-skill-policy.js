import 'server-only'
import {coachCharacterInstruction,withCoachCharacterPreference} from '../coaching/coach-character-preferences.mjs'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,coachSkillsInstruction,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
async function readSavedProfile(config,actor,personaId,mode){
 const [saved,editorial]=await Promise.all([
  config&&actor?.id?readMyCoachSkillPreference(config,actor,personaId,mode).catch(()=>null):null,
  readPublishedSkillEditorial(config,actor,personaId,mode)
 ])
 return {settings:saved?.settings||{},characteristics:saved?.characteristics||{},editorial}
}
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode,format='compact'){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 const {settings,characteristics,editorial}=await readSavedProfile(config,actor,persona.personaId,mode)
 return withCoachCharacterPreference(withCoachSkillPolicy(persona,mode,settings,editorial,format),characteristics)
}
// Standalone server-owned Gemini setup constructors can use the same profile.
export async function readSavedCoachSkillInstruction(config,actor,personaId,mode='balanced',locale='en'){
 if(!validCoachSkillScope(personaId,mode))return ''
 const {settings,characteristics,editorial}=await readSavedProfile(config,actor,personaId,mode)
 return [coachSkillsInstruction(personaId,mode,settings,editorial),coachCharacterInstruction(personaId,characteristics,locale)].filter(Boolean).join('\n')
}
