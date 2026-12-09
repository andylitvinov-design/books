// New-module first-party assets only. Established renderers retain their own evidence.
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
export const COACH_MODULE_MOTION_MANIFESTS=Object.freeze(Object.fromEntries(COACH_MODULE_PACKAGES.staged.map(p=>[p.id,p.motion])))
