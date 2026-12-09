// Lightweight public data derived from registered source packages.
import {COACH_MODULE_CONTENT_REGISTRY} from './coach-module-admission.mjs'
import {createCoachContentProjection} from './coach-module-projection.mjs'
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
export const COACH_MODULE_PUBLIC_CONTENT=createCoachContentProjection(COACH_MODULE_CONTENT_REGISTRY,Object.fromEntries(COACH_MODULE_PACKAGES.all.map(p=>[p.id,p.publicContent])),['persona','passport','characterV4','compact'])
