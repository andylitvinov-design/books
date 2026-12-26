import {APPROVED_COACH_LIVE_VOICES, admittedCoachLiveVoiceProfile} from './coach-live-voice-profiles.mjs'
import {coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'

// References are editorial candidates only, never inherited admission or consent.
export const studioVoices = Object.fromEntries(['ru','en','es'].map(locale => {
  const choices = new Map()
  for (const [id, voices] of Object.entries(APPROVED_COACH_LIVE_VOICES)) {
    const name = voices[locale]
    if (!name || choices.has(name) || !coachModuleVoiceLocaleAllowed(id,locale,name)) continue
    const profile = admittedCoachLiveVoiceProfile(id,locale,name)
    if (!profile || !/^v[1-9][0-9]*$/.test(profile.presentationVersion)) continue
    choices.set(name, {
      name, register:profile.register, reference:id,
      sample:'/api/coaching/intro/'+locale+'/'+id+'?v='+profile.presentationVersion.slice(1)+'&archive=1',
    })
  }
  return [locale,[...choices.values()]]
}))

export function readStudioVoiceChoices(form) {
  const result = {}
  for (const [locale, options] of Object.entries(studioVoices)) {
    const values = form.getAll('candidate.'+locale)
    if (!values.length || (values.length===1 && values[0]==='')) continue
    if (values.length!==1 || !options.some(option=>option.name===values[0])) throw Error('INVALID_VOICE')
    result[locale]=values[0]
  }
  return result
}
