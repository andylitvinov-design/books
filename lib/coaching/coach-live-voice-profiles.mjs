import {normalizeCoachSpeechStyleRecord} from './coach-speech-style.mjs'
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
// Versioned editorial targets, NOT measured acoustic equivalence or provider controls.
// Existing approved IDs and presentation masters remain unchanged; editorial-only
// profiles are not authorization for a Live session. No customer data belongs here.
export const COACH_LIVE_VOICE_PROFILE_VERSION="hh-coach-live-voice-passports-20261208-v1"
const raw = [
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "mira-gemini-ru",
    "personaId": "mira",
    "locale": "ru",
    "voiceName": "Erinome",
    "presentationVersion": "v2",
    "admission": "approved-live",
    "register": "warm rounded female middle register",
    "coaching": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1500
    },
    "therapy": {
      "wpmMin": 80,
      "wpmMax": 95,
      "pauseMinMs": 1300,
      "pauseMaxMs": 2200
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "mira-gemini-en",
    "personaId": "mira",
    "locale": "en",
    "voiceName": "Sulafat",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "warm rounded female middle register",
    "coaching": {
      "wpmMin": 100,
      "wpmMax": 115,
      "pauseMinMs": 900,
      "pauseMaxMs": 1500
    },
    "therapy": {
      "wpmMin": 85,
      "wpmMax": 100,
      "pauseMinMs": 1300,
      "pauseMaxMs": 2200
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "max-gemini-ru",
    "personaId": "max",
    "locale": "ru",
    "voiceName": "Alnilam",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "firm crisp masculine mid-low register",
    "coaching": {
      "wpmMin": 120,
      "wpmMax": 135,
      "pauseMinMs": 600,
      "pauseMaxMs": 1100
    },
    "therapy": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1600
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "max-gemini-en",
    "personaId": "max",
    "locale": "en",
    "voiceName": "Charon",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "firm crisp masculine mid-low register",
    "coaching": {
      "wpmMin": 125,
      "wpmMax": 140,
      "pauseMinMs": 600,
      "pauseMaxMs": 1100
    },
    "therapy": {
      "wpmMin": 100,
      "wpmMax": 115,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1600
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "sofia-gemini-ru",
    "personaId": "sofia",
    "locale": "ru",
    "voiceName": "Vindemiatrix",
    "presentationVersion": "v2",
    "admission": "approved-live",
    "register": "mature velvety feminine mid-low register",
    "coaching": {
      "wpmMin": 100,
      "wpmMax": 115,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1700
    },
    "therapy": {
      "wpmMin": 85,
      "wpmMax": 95,
      "pauseMinMs": 1300,
      "pauseMaxMs": 2200
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "sofia-gemini-en",
    "personaId": "sofia",
    "locale": "en",
    "voiceName": "Gacrux",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "mature velvety feminine mid-low register",
    "coaching": {
      "wpmMin": 105,
      "wpmMax": 120,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1700
    },
    "therapy": {
      "wpmMin": 85,
      "wpmMax": 100,
      "pauseMinMs": 1300,
      "pauseMaxMs": 2200
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "alex-gemini-ru",
    "personaId": "alex",
    "locale": "ru",
    "voiceName": "Enceladus",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "composed projected masculine mid-low register",
    "coaching": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1600
    },
    "therapy": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1600
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.19,
      "maxGain": 6,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "alex-gemini-en",
    "personaId": "alex",
    "locale": "en",
    "voiceName": "Orus",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "composed projected masculine mid-low register",
    "coaching": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1600
    },
    "therapy": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1600
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.19,
      "maxGain": 6,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "merlin-gemini-ru",
    "personaId": "merlin",
    "locale": "ru",
    "voiceName": "Algieba",
    "presentationVersion": "v10",
    "admission": "approved-live",
    "register": "deep warm mature textured baritone",
    "coaching": {
      "wpmMin": 70,
      "wpmMax": 80,
      "pauseMinMs": 1500,
      "pauseMaxMs": 2500
    },
    "therapy": {
      "wpmMin": 70,
      "wpmMax": 80,
      "pauseMinMs": 1500,
      "pauseMaxMs": 2500
    },
    "output": {
      "ratePercent": 92,
      "pitchShiftSemitones": -1.44,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "merlin-gemini-en",
    "personaId": "merlin",
    "locale": "en",
    "voiceName": "Algenib",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "low warm mature lightly husky baritone",
    "coaching": {
      "wpmMin": 75,
      "wpmMax": 85,
      "pauseMinMs": 1500,
      "pauseMaxMs": 2500
    },
    "therapy": {
      "wpmMin": 75,
      "wpmMax": 85,
      "pauseMinMs": 1500,
      "pauseMaxMs": 2500
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "harry-gemini-ru",
    "personaId": "harry",
    "locale": "ru",
    "voiceName": "Achird",
    "presentationVersion": "v6",
    "admission": "approved-live",
    "register": "youthful friendly male middle register",
    "coaching": {
      "wpmMin": 115,
      "wpmMax": 130,
      "pauseMinMs": 700,
      "pauseMaxMs": 1200
    },
    "therapy": {
      "wpmMin": 90,
      "wpmMax": 105,
      "pauseMinMs": 900,
      "pauseMaxMs": 1800
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "harry-gemini-en",
    "personaId": "harry",
    "locale": "en",
    "voiceName": "Orus",
    "presentationVersion": "v6",
    "admission": "approved-live",
    "register": "youthful friendly male middle register",
    "coaching": {
      "wpmMin": 120,
      "wpmMax": 135,
      "pauseMinMs": 700,
      "pauseMaxMs": 1200
    },
    "therapy": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1800
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "genie-gemini-ru",
    "personaId": "genie",
    "locale": "ru",
    "voiceName": "Puck",
    "presentationVersion": "v3",
    "admission": "approved-live",
    "register": "warm expressive charismatic male middle register",
    "coaching": {
      "wpmMin": 115,
      "wpmMax": 130,
      "pauseMinMs": 700,
      "pauseMaxMs": 1200
    },
    "therapy": {
      "wpmMin": 90,
      "wpmMax": 105,
      "pauseMinMs": 1000,
      "pauseMaxMs": 2000
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "genie-gemini-en",
    "personaId": "genie",
    "locale": "en",
    "voiceName": "Achird",
    "presentationVersion": "v4",
    "admission": "approved-live",
    "register": "warm expressive charismatic male middle register",
    "coaching": {
      "wpmMin": 120,
      "wpmMax": 135,
      "pauseMinMs": 700,
      "pauseMaxMs": 1200
    },
    "therapy": {
      "wpmMin": 95,
      "wpmMax": 110,
      "pauseMinMs": 1000,
      "pauseMaxMs": 2000
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "caesar-gemini-ru",
    "personaId": "caesar",
    "locale": "ru",
    "voiceName": "Algenib",
    "presentationVersion": "v5",
    "admission": "approved-live",
    "register": "deep mature firm naturally textured baritone",
    "coaching": {
      "wpmMin": 80,
      "wpmMax": 95,
      "pauseMinMs": 1000,
      "pauseMaxMs": 2000
    },
    "therapy": {
      "wpmMin": 80,
      "wpmMax": 95,
      "pauseMinMs": 1000,
      "pauseMaxMs": 2000
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.19,
      "maxGain": 6,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "caesar-gemini-en",
    "personaId": "caesar",
    "locale": "en",
    "voiceName": "Alnilam",
    "presentationVersion": "v5",
    "admission": "approved-live",
    "register": "deep mature firm naturally textured baritone",
    "coaching": {
      "wpmMin": 75,
      "wpmMax": 85,
      "pauseMinMs": 2000,
      "pauseMaxMs": 3000
    },
    "therapy": {
      "wpmMin": 75,
      "wpmMax": 85,
      "pauseMinMs": 2000,
      "pauseMaxMs": 3000
    },
    "output": {
      "ratePercent": 84,
      "pitchShiftSemitones": -3.02,
      "fallbackRms": 0.19,
      "maxGain": 6,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "carmen-gemini-ru",
    "personaId": "carmen",
    "locale": "ru",
    "voiceName": "Despina",
    "presentationVersion": "v15",
    "admission": "editorial-only",
    "register": "warm rich lower-middle feminine register",
    "coaching": {
      "wpmMin": 120,
      "wpmMax": 132,
      "pauseMinMs": 500,
      "pauseMaxMs": 1100
    },
    "therapy": {
      "wpmMin": 100,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1700
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "carmen-gemini-en",
    "personaId": "carmen",
    "locale": "en",
    "voiceName": "Despina",
    "presentationVersion": "v15",
    "admission": "editorial-only",
    "register": "warm rich lower-middle feminine register",
    "coaching": {
      "wpmMin": 120,
      "wpmMax": 132,
      "pauseMinMs": 500,
      "pauseMaxMs": 1100
    },
    "therapy": {
      "wpmMin": 100,
      "wpmMax": 110,
      "pauseMinMs": 900,
      "pauseMaxMs": 1700
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "cleopatra-gemini-ru",
    "personaId": "cleopatra",
    "locale": "ru",
    "voiceName": "Callirrhoe",
    "presentationVersion": "v16",
    "admission": "editorial-only",
    "register": "mature regal velvety lower-middle feminine register",
    "coaching": {
      "wpmMin": 90,
      "wpmMax": 105,
      "pauseMinMs": 800,
      "pauseMaxMs": 1400
    },
    "therapy": {
      "wpmMin": 85,
      "wpmMax": 100,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1700
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  },
  {
    "version": "hh-coach-live-voice-passports-20261208-v1",
    "profileKey": "cleopatra-gemini-en",
    "personaId": "cleopatra",
    "locale": "en",
    "voiceName": "Callirrhoe",
    "presentationVersion": "v16",
    "admission": "editorial-only",
    "register": "mature regal velvety lower-middle feminine register",
    "coaching": {
      "wpmMin": 90,
      "wpmMax": 105,
      "pauseMinMs": 800,
      "pauseMaxMs": 1400
    },
    "therapy": {
      "wpmMin": 85,
      "wpmMax": 100,
      "pauseMinMs": 1000,
      "pauseMaxMs": 1700
    },
    "output": {
      "ratePercent": 100,
      "pitchShiftSemitones": 0,
      "fallbackRms": 0.12,
      "maxGain": 3,
      "referenceMaxGain": 6
    },
    "acousticStatus": "provisional-not-measured"
  }
]
// A registered module must match its exact archived voice identity and release evidence.
// Preserve the existing numeric passports and legacy admissions verbatim.
for(const p of raw){const admission=COACH_MODULE_REGISTRY.voiceAdmission(p);if(admission!==null)p.admission=admission}
const freeze=value=>{if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value)}return value}
export const COACH_LIVE_VOICE_PROFILES=freeze(raw)
const byKey=new Map(raw.map(p=>[p.profileKey,p]))
export function coachLiveVoiceProfile(personaId,locale){
 return byKey.get(personaId+'-gemini-'+locale)||null
}
export function admittedCoachLiveVoiceProfile(personaId,locale,voiceName){
 const p=coachLiveVoiceProfile(personaId,locale)
 return p?.admission==='approved-live'&&p.voiceName===voiceName?p:null
}
const voiceMap={}
for(const p of raw)if(p.admission==='approved-live'){(voiceMap[p.personaId]??={})[p.locale]=p.voiceName}
export const APPROVED_COACH_LIVE_VOICES=freeze(voiceMap)
const stable=value=>Array.isArray(value)?'['+value.map(stable).join(',')+']':value&&typeof value==='object'?'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}':JSON.stringify(value)
export function normalizeStoredCoachLiveVoice(row,personaId,locale){
 const expected=coachLiveVoiceProfile(personaId,locale)
 if(!expected)return null
 if(row?.voice_profile_key!==expected.profileKey||row?.provider_voice_ref!==expected.voiceName||row?.editorial_status!=='approved'||expected.admission!=='approved-live'||stable(row.profile)!==stable(expected))return null
 const expectedMeditation=coachMeditationVoiceRecord(expected)
 const meditation=stable(row.meditation)===stable(expectedMeditation)?row.meditation:expectedMeditation
 const speechStyle=normalizeCoachSpeechStyleRecord(row.speech_style,personaId,locale)
 return freeze({source:'database-verified',profile:row.profile,meditation,meditationSource:meditation===row.meditation?'database-verified':'release-pinned',...(speechStyle?{speechStyle}:{})})
}
export function resolveCoachLiveVoice(personaId,locale,voiceName,stored=null){
 const expected=admittedCoachLiveVoiceProfile(personaId,locale,voiceName)
 if(!expected)return null
 const meditation=coachMeditationVoiceRecord(expected)
 if(stored?.source==='database-verified'&&stable(stored.profile)===stable(expected)){
  const verified=stored.meditationSource==='database-verified'&&stable(stored.meditation)===stable(meditation)
  return freeze({source:'database-verified',profile:stored.profile,meditation,meditationSource:verified?'database-verified':'release-pinned'})
 }
 return freeze({source:'release-pinned',profile:expected,meditation,meditationSource:'release-pinned'})
}
// A third Live delivery mode, derived from the approved base passport rather than
// changing the exact database-verified passport or its immutable voice identity.
// Editorial targets before existing playback correction, not provider controls.
export const COACH_MEDITATION_VOICE_VERSION='hh-coach-meditation-voice-20261208-v1'
export function coachMeditationVoiceProfile(selection=null){
 const p=selection?.profile
 const slow=p?Math.min(p.coaching.wpmMin,p.therapy.wpmMin):85
 const min=Math.max(35,Math.min(60,Math.round(slow*.60/5)*5))
 const max=Math.max(min+5,Math.min(70,Math.round(slow*.78/5)*5))
 return Object.freeze({wpmMin:min,wpmMax:max,pauseMinMs:3000,pauseMaxMs:5000,quietPauseMinMs:8000,quietPauseMaxMs:15000})
}
export function coachMeditationVoiceRecord(profile){
 return Object.freeze({version:COACH_MEDITATION_VOICE_VERSION,profileVersion:profile.version,profileKey:profile.profileKey,...coachMeditationVoiceProfile({profile})})
}
export function coachMeditationVoiceDirection(selection=null,baseMode='coaching'){
 const expected=selection?.profile?coachMeditationVoiceRecord(selection.profile):null
 const m=expected&&stable(selection.meditation)===stable(expected)?selection.meditation:coachMeditationVoiceProfile(selection),ordinary=baseMode==='therapy'?'therapy':'coaching'
 return 'PHASE-DEPENDENT LIVE VOICE MODE '+COACH_MEDITATION_VOICE_VERSION+': Start in '+ordinary+' delivery. Only when the current scenario permits guided meditation or relaxation AND the listener explicitly agrees to begin that practice, switch to MEDITATION before the first spoken guidance cue. A greeting, explanation, invitation, timer, or unrelated yes is NOT practice consent. Keep MEDITATION throughout the guided cues, intentional silence and gentle return to the room, including authorized APPLICATION PRACTICE PACING continuation/return events. Do not speak the mode name or app events. In MEDITATION only, these tempo, intensity and pause targets supersede ALL ordinary coaching/therapy numeric and character pace directions: aim for '+m.wpmMin+'–'+m.wpmMax+' words per minute, soft supported audible voice, relaxed articulation, gently descending endings, short phrases, '+m.pauseMinMs/1000+'–'+m.pauseMaxMs/1000+' seconds between complete thoughts. Leave '+m.quietPauseMinMs/1000+'–'+m.quietPauseMaxMs/1000+' seconds of quiet between guidance cues when the scenario and available time permit; honor longer authored pauses and existing application pacing. Give one cue at a time, allow genuine silence, never fill it with questions, count aloud or pronounce stage directions. Do not rush, whisper, change accent, voice ID, register or recognizable timbre. Use fewer words rather than racing a deadline. Listen immediately to real speech; pause the exercise on interruption, discomfort or uncertainty, stop on refusal or safety concerns. Resume MEDITATION only if practice remains authorized and welcome; reconnect alone neither starts nor restarts it. After the final reorientation, return to '+ordinary+' BEFORE asking how the listener feels, taking a post-practice rating, requesting readiness to finish or continuing conversation. Never infer completion or consent from voice mode or elapsed time. Preserve the scenario, safety, privacy, timebox and explicit closing gates; this mode does not authorize a new exercise.'
}
export function coachVoiceNumericDirection(selection,mode='coaching'){
 if(!selection)return ''
 const p=selection.profile,m=p[mode==='therapy'?'therapy':'coaching']
 return 'VOICE DELIVERY PROFILE '+p.version+' / '+p.profileKey+' / '+(mode==='therapy'?'therapy':'coaching')+': keep the approved '+p.voiceName+' voice and '+p.register+' of the archived presentation '+p.presentationVersion+'. Aim for '+m.wpmMin+'–'+m.wpmMax+' words per minute before playback correction and meaningful pauses of '+m.pauseMinMs/1000+'–'+m.pauseMaxMs/1000+' seconds between completed thoughts. This is the sole numerical spoken pace target outside the consented guided meditation phase. Other personality, scenario and dialogue pace preferences control the length and content of replies, not a competing acoustic rate. Keep your recognizable timbre and accent throughout every response and reconnect. Within the approved delivery profile, vary emphasis, warmth and phrase contour naturally with the actual meaning; allow space for reflection, an ordinary direct answer, or suitable encouragement without changing voice identity. Numeric pace and pause ranges are editorial aims, not a forced cadence; authored practice pacing and safety remain authoritative. Shorten replies instead of accelerating; allow genuine silence, respect interruptions, consent, the scenario and safety. Never read the voice profile aloud.'
}
export function coachVoiceDeliveryReceipt(personaId,locale,voiceName,mode,stored=null){
 const selected=resolveCoachLiveVoice(personaId,locale,voiceName,stored)
 if(!selected)return null
 const p=selected.profile,m=mode==='therapy'?'therapy':'coaching'
 return {version:p.version,profileKey:p.profileKey,voiceName:p.voiceName,locale:p.locale,presentationVersion:p.presentationVersion,source:selected.source,mode:m,...p[m],output:p.output,meditation:{...selected.meditation,source:selected.meditationSource},acousticStatus:p.acousticStatus}
}
