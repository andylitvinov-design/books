import {CARMEN_ADMITTED} from './carmen-catalog-profile.mjs'
// Navigation uses the same public IDs as the full persona registry without loading the dialogue models.
export const PUBLIC_COACH_PERSONA_IDS = Object.freeze(['mira', 'max', 'sofia', 'alex', 'merlin', 'harry', 'genie', 'caesar', ...(CARMEN_ADMITTED?['carmen']:[])])
