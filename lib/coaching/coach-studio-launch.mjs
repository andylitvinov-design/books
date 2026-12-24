import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {STANDARD_SCENARIO_GROUPS,standardScenarioTopic} from './standard-scenario-public.mjs'
import {NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-live-id.mjs'
import {meditationLiveEntry} from './meditation-live-entry.mjs'
import {APPROVED_COACH_LIVE_VOICES,admittedCoachLiveVoiceProfile} from './coach-live-voice-profiles.mjs'
import {coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'

// Server projection of current public entries. Never pass draft input to a launch URL.
export function studioLaunchCatalog() {
  const ids=new Set(STANDARD_SCENARIO_GROUPS.flatMap(group=>group.sessions.map(item=>item.id)))
  ids.add(NEW_YEAR_DREAM_LIVE_ID)
  return [...ids].map(id=>standardScenarioTopic(id)).filter(Boolean).map(topic=>({
    id:topic.id,title:topic.title,
    entries:PUBLIC_COACH_PERSONA_IDS.map(coach=>({
      coach,locales:Object.fromEntries(['ru','en','es'].map(lang=>{
        const target=meditationLiveEntry(topic.id,lang,coach)
        const name=APPROVED_COACH_LIVE_VOICES[coach]?.[lang]
        const allowed=Boolean(name && admittedCoachLiveVoiceProfile(coach,lang,name) &&
          coachModuleVoiceLocaleAllowed(coach,lang,name))
        return [lang,{voice:allowed?name:null,href:allowed && target?.target===topic.id ? target.href : null}]
      }))
    }))
  }))
}
