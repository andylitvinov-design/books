// Runtime personality projections, loaded separately from the public package index.
import {COACH_MODULE_CONTENT_REGISTRY} from './coach-module-admission.mjs'
import {createCoachContentProjection} from './coach-module-projection.mjs'
import {COACH_MODULE_CORE_ROWS} from './coach-modules/core-index.mjs'
export const COACH_MODULE_CORE_CONTENT=createCoachContentProjection(COACH_MODULE_CONTENT_REGISTRY,COACH_MODULE_CORE_ROWS,["core","biography","memory","memoryIndex","personalExample","matrix","earlyContact","audio"])
