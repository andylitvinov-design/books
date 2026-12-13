import {coachGreetingPoster} from './coach-greeting-loops.mjs'
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {getCoachModulePackage} from './coach-modules/public-index.mjs'
import {COACH_MODULE_MOTION_MANIFESTS} from './coach-module-motion-manifests.mjs'
import {projectCoachModuleMotion} from './coach-module-media-contract.mjs'
const media=projectCoachModuleMotion(COACH_MODULE_REGISTRY,COACH_MODULE_MOTION_MANIFESTS)
export function coachModuleMotionMedia(id){return typeof id==='string'&&Object.hasOwn(media,id)?media[id]:null}

// Reuse the source-owned still already allowed for the editorial card.
// Never borrow another persona's likeness or advertise an unapproved MP4.
export function coachModuleStaticMedia(id){
 const p=getCoachModulePackage(id)
 if(p?.kind!=='new'||!COACH_MODULE_REGISTRY.isAdmitted(id))return null
 const preview=p.preview,staged=preview.mediaStaged===true
 const poster=(staged?preview.portrait:null)||preview.staticMedia?.poster.path||coachGreetingPoster(id)
 const directoryPortrait=poster?((staged?preview.directoryPortrait:null)||preview.staticMedia?.directory.path||poster):null
 return Object.freeze({poster,directoryPortrait,symbol:p.publicContent.persona.symbol})
}
