// Current shared editorial catalogue. Archived releases import their dated edition directly.
import {COACH_PERSONALITY_OPENING_QUESTIONS as archived} from './coach-opening-questions-20261128/personas.mjs'
import {carmenEntry} from './carmen-catalog-profile.mjs'
import {CARMEN_OPENING_QUESTIONS} from './carmen-opening-questions.mjs'
export const COACH_PERSONALITY_OPENING_QUESTIONS=Object.freeze({...archived,...carmenEntry(CARMEN_OPENING_QUESTIONS)})
