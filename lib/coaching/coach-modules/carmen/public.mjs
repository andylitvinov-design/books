import {skillScores} from './skills.mjs'
// Canonical source package. Public copy, immutable admission evidence and voice/media adapters only.
import {CARMEN_PERSONA,CARMEN_PASSPORT,CARMEN_CHARACTER_V4,CARMEN_COMPACT_COPY} from './public-profile.mjs'
import {CARMEN_MEDIA_STAGED} from '../../carmen-media-staged.mjs'
import {CARMEN_REVIEW_MEDIA,CARMEN_REVIEW_ROOT,CARMEN_RELEASE_QA} from '../../carmen-release-evidence.mjs'
import {CARMEN_GREETING_VERSION,CARMEN_VOICE_IDENTITY,CARMEN_GREETING_TEXT,carmenEditorialPresentation,carmenVocalDirection,isCarmenEditorialGreeting} from '../../carmen-editorial-audio.mjs'
import {validCoachModuleMotionManifest} from '../../coach-module-media-contract.mjs'
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
const asset=id=>{const a=CARMEN_REVIEW_MEDIA.find(m=>m.id===id);return Object.freeze({path:CARMEN_REVIEW_ROOT+a.file,sha256:a.sha256})}
const motion=freeze({poster:asset('anchor'),opening:asset('greeting'),listening:asset('listening')})
export const coachModule=freeze({
 skillScores,
 speechStyle:["connected","lively","flowing"],
 id:'carmen',kind:'new',ownerAudition:true,
 admission:{id:'carmen',voiceRelease:{approvedBy:'owner',approvedOn:'2026-12-12',presentationVersion:'v15',voices:{ru:'Despina',en:'Despina',es:null}},version:'hh-coach-carmen-pilot-v4',presentationVersion:CARMEN_GREETING_VERSION,voices:{ru:CARMEN_VOICE_IDENTITY.voice,en:CARMEN_VOICE_IDENTITY.voice,es:null},gates:{
  mediaStaged:CARMEN_MEDIA_STAGED===true&&validCoachModuleMotionManifest(motion),visualDeviceAccepted:CARMEN_RELEASE_QA.fullSpeedVisualAndDeviceAcceptance===true,acousticReviewed:CARMEN_RELEASE_QA.acousticVoiceAndNativeDictionReviewed===true,runtimeWired:true,publicAdmission:CARMEN_RELEASE_QA.publicPersonaAdmission===true,
 }},
 publicContent:{persona:CARMEN_PERSONA,passport:CARMEN_PASSPORT,characterV4:CARMEN_CHARACTER_V4,compact:CARMEN_COMPACT_COPY},
 motion,preview:{greeting:CARMEN_GREETING_TEXT,mediaStaged:CARMEN_MEDIA_STAGED===true,portrait:motion.poster.path,directoryPortrait:'/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp',motion:{opening:motion.opening.path,listening:motion.listening.path}},
 voiceProfiles:[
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
  }
],
 presentation:carmenEditorialPresentation,vocalDirection:carmenVocalDirection,isEditorialGreeting:isCarmenEditorialGreeting
})
