// Fixed legacy compatibility roster plus source-registered new modules.
import {COACH_MODULE_REGISTRY} from '../../lib/coaching/coach-module-admission.mjs'
export const LEGACY_PUBLIC_COACH_IDS=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie','caesar'])
export const LEGACY_PERSONA_IDS=Object.freeze([...LEGACY_PUBLIC_COACH_IDS,'lea','noah','iris','ray'])
export const EXPECTED_PUBLIC_COACH_IDS=Object.freeze([...LEGACY_PUBLIC_COACH_IDS,...COACH_MODULE_REGISTRY.admittedIds])
export const EXPECTED_PERSONA_IDS=Object.freeze([...LEGACY_PERSONA_IDS,...COACH_MODULE_REGISTRY.admittedIds])
