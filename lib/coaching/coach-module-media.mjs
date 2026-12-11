import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {COACH_MODULE_MOTION_MANIFESTS} from './coach-module-motion-manifests.mjs'
import {projectCoachModuleMotion} from './coach-module-media-contract.mjs'
const media=projectCoachModuleMotion(COACH_MODULE_REGISTRY,COACH_MODULE_MOTION_MANIFESTS)
export function coachModuleMotionMedia(id){return typeof id==='string'&&Object.hasOwn(media,id)?media[id]:null}
