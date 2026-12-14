// One source-owned admission registry for newly introduced personas; established
// compatibility packages do not alter their existing access or acceptance.
import {createCoachModuleRegistry} from './coach-module-registry.mjs'
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
import {createCoachPackageContentRegistry} from './coach-modules/package-contract.mjs'
export const COACH_MODULE_REGISTRY=createCoachModuleRegistry(COACH_MODULE_PACKAGES.staged.map(p=>p.admission))
export const COACH_MODULE_CONTENT_REGISTRY=createCoachPackageContentRegistry(COACH_MODULE_REGISTRY,COACH_MODULE_PACKAGES)
export function coachModuleVoiceLocaleAllowed(id,locale,voiceName){return !COACH_MODULE_REGISTRY.get(id)||COACH_MODULE_REGISTRY.voiceAllowed(id,locale,voiceName)}
