// Lightweight release registry: no biographies, client data, provider calls or request flags.
import {createCoachModuleRegistry} from './coach-module-registry.mjs'
import {COACH_MODULE_MOTION_MANIFESTS} from './coach-module-motion-manifests.mjs'
import {validCoachModuleMotionManifest} from './coach-module-media-contract.mjs'
import {CARMEN_MEDIA_STAGED} from './carmen-media-staged.mjs'
import {CARMEN_RELEASE_QA} from './carmen-release-evidence.mjs'
import {CARMEN_GREETING_VERSION,CARMEN_VOICE_IDENTITY} from './carmen-editorial-audio.mjs'
import {CLEOPATRA_RELEASE_QA as q} from './cleopatra-release-evidence.mjs'
import {CLEOPATRA_GREETING_VERSION,CLEOPATRA_VOICE_IDENTITY} from './cleopatra-editorial-audio.mjs'
const voices=voice=>({ru:voice,en:voice,es:null})
export const COACH_MODULE_REGISTRY=createCoachModuleRegistry([
 {id:'carmen',version:'hh-coach-carmen-pilot-v4',presentationVersion:CARMEN_GREETING_VERSION,voices:voices(CARMEN_VOICE_IDENTITY.voice),gates:{
  mediaStaged:CARMEN_MEDIA_STAGED===true&&validCoachModuleMotionManifest(COACH_MODULE_MOTION_MANIFESTS.carmen),visualDeviceAccepted:CARMEN_RELEASE_QA.fullSpeedVisualAndDeviceAcceptance===true,
  acousticReviewed:CARMEN_RELEASE_QA.acousticVoiceAndNativeDictionReviewed===true,runtimeWired:true,publicAdmission:CARMEN_RELEASE_QA.publicPersonaAdmission===true,
 }},
 {id:'cleopatra',version:'hh-coach-cleopatra-pilot-v4',presentationVersion:CLEOPATRA_GREETING_VERSION,voices:voices(CLEOPATRA_VOICE_IDENTITY.voice),gates:{
  mediaStaged:q.sourceAnchorVerified&&q.silentStreamsVerified&&q.loopVerified&&q.firstPartyPathsVerified&&validCoachModuleMotionManifest(COACH_MODULE_MOTION_MANIFESTS.cleopatra),
  visualDeviceAccepted:q.fullSpeedVisualAndDeviceAcceptance,acousticReviewed:q.recordingAccepted&&q.recordingsVerified,
  runtimeWired:q.runtimeWired,publicAdmission:q.publicPersonaAdmission,
 }},
])
// Legacy personas retain their existing checks; staged modules never inherit Mira's voice.
export function coachModuleVoiceLocaleAllowed(id,locale){return !COACH_MODULE_REGISTRY.get(id)||COACH_MODULE_REGISTRY.voiceAllowed(id,locale)}
