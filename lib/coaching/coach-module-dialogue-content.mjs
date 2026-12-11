// Runtime dialogue projections, never imported by the lightweight public index.
import {COACH_MODULE_CONTENT_REGISTRY} from './coach-module-admission.mjs'
import {createCoachContentProjection} from './coach-module-projection.mjs'
import {COACH_MODULE_DIALOGUE_ROWS} from './coach-modules/dialogue-index.mjs'
export const COACH_MODULE_DIALOGUE_CONTENT=createCoachContentProjection(COACH_MODULE_CONTENT_REGISTRY,COACH_MODULE_DIALOGUE_ROWS,["dialogue","living","distinctive","characterSignature","signatureSpeech","speechVariants","reference","practice","conversation","flexibility"])
