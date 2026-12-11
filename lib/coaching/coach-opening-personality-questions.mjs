// Current shared editorial catalogue. Archived releases import their dated edition directly.
import {COACH_PERSONALITY_OPENING_QUESTIONS as archived} from './coach-opening-questions-20261128/personas.mjs'
import {COACH_MODULE_OPENING_CONTENT} from './coach-module-opening-content.mjs'
export const COACH_PERSONALITY_OPENING_QUESTIONS=Object.freeze({...archived,...COACH_MODULE_OPENING_CONTENT.project('questions')})
