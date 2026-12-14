import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
// Navigation uses the same public IDs as the full persona registry without loading the dialogue models.
export const PUBLIC_COACH_PERSONA_IDS = Object.freeze(['mira', 'max', 'sofia', 'alex', 'merlin', 'harry', 'genie', 'caesar', ...COACH_MODULE_REGISTRY.admittedIds])
