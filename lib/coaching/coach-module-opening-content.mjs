// New-module opening projections; established archived question editions are untouched.
import {COACH_MODULE_CONTENT_REGISTRY} from './coach-module-admission.mjs'
import {createCoachContentProjection} from './coach-module-projection.mjs'
import {COACH_MODULE_OPENING_ROWS} from './coach-modules/opening-index.mjs'
export const COACH_MODULE_OPENING_CONTENT=createCoachContentProjection(COACH_MODULE_CONTENT_REGISTRY,COACH_MODULE_OPENING_ROWS,['questions','intro','recording'])
