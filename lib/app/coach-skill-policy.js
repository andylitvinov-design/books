import 'server-only'
import {AppError} from '../assessments/contracts.js'
import {coachCharacterInstruction,withCoachCharacterPreference} from '../coaching/coach-character-preferences.mjs'
import {readPublishedSkillEditorial} from './coach-skill-editorial.js'
import {readMyCoachSkillPreference} from './personal-coaching.js'
import {coachSkillsModeForCourse,coachSkillsInstruction,withCoachSkillPolicy} from '../coaching/coach-dialogue-skills.mjs'
import {validCoachSkillScope} from '../personal-coaching/coach-skill-preferences.mjs'
async function readSavedProfile(config,actor,personaId,mode){
 const [saved,editorial]=await Promise.all([
  config&&actor?.id?readMyCoachSkillPreference(config,actor,personaId,mode):null,
  readPublishedSkillEditorial(config,actor,personaId,mode)
 ])
 // A signed-in launch may use defaults only after a successful read confirms
 // no preset. Storage failures or invalid scope must not silently start Live
 // with a different character profile. Editorial fallback remains independent.
 if(config&&actor?.id&&(!saved||saved.accountId!==actor.id||saved.personaId!==personaId||saved.mode!==mode))throw new AppError('MY_COACH_SKILLS_UNAVAILABLE',503)
 return {settings:saved?.settings||{},characteristics:saved?.characteristics||{},voicePreferences:saved?.voicePreferences||{},editorial}
}
export async function withSavedCoachSkillPolicy(config,actor,persona,courseSessionId,explicitMode,format='compact'){
 const mode=explicitMode||coachSkillsModeForCourse(courseSessionId)
 if(!persona||!validCoachSkillScope(persona.personaId,mode))return persona
 const {settings,characteristics,voicePreferences,editorial}=await readSavedProfile(config,actor,persona.personaId,mode)
 const policy=withCoachCharacterPreference(withCoachSkillPolicy(persona,mode,settings,editorial,format),characteristics)
 return Object.keys(voicePreferences).length?Object.freeze({...policy,voicePreferences}):policy
}
// Standalone server-owned Gemini setup constructors can use the same profile.
export async function readSavedCoachSkillInstruction(config,actor,personaId,mode='balanced',locale='en'){
 if(!validCoachSkillScope(personaId,mode))return ''
 const {settings,characteristics,editorial}=await readSavedProfile(config,actor,personaId,mode)
 return [coachSkillsInstruction(personaId,mode,settings,editorial),coachCharacterInstruction(personaId,characteristics,locale)].filter(Boolean).join('\n')
}
