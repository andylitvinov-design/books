// Lightweight canonical candidate. Public release requires reviewed evidence, never request flags.
import {CARMEN_REVIEW_ROOT} from './carmen-release-evidence.mjs'
import {COACH_MODULE_REGISTRY,coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'
export const CARMEN_ADMITTED=COACH_MODULE_REGISTRY.isAdmitted('carmen')
export {CARMEN_PERSONA,CARMEN_PASSPORT,CARMEN_CHARACTER_V4,CARMEN_COMPACT_COPY} from './coach-modules/carmen/public-profile.mjs'
export const CARMEN_CATALOG_POSTER=CARMEN_REVIEW_ROOT+'carmen-anchor.jpg'
export const CARMEN_LISTENING_PATH=CARMEN_REVIEW_ROOT+'carmen-listening-silent.mp4'
export const CARMEN_GREETING_PATH=CARMEN_REVIEW_ROOT+'carmen-greeting-silent.mp4'
export function carmenEntry(value){return COACH_MODULE_REGISTRY.entry('carmen',value)}
// Compatibility alias for existing TTS and Live admission callers.
export function carmenVoiceLocaleAllowed(personaId,locale){return coachModuleVoiceLocaleAllowed(personaId,locale)}
