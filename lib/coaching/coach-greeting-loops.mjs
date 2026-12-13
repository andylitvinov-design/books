import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'

// Silent, first-party portrait cuts only. These are not dialogue reactions.
// Keep the poster on screen until the shared presentation player decodes a frame.
function portrait(id,version,width,frames){
 const stem='/images/holistic-house/my-coach-motion/'+id+'-portrait-'+version+'-v1'
 return Object.freeze({id:id+'-portrait',poster:stem+'.webp',src:stem+'.mp4',width,height:840,duration:frames/24})
}
const portraits=Object.freeze({
 carmen:portrait('carmen','d8991be6',630,124),
 cleopatra:portrait('cleopatra','2854c878',480,116),
 dion:portrait('dion','20fcbd63',630,124),
})

export function coachGreetingPoster(id){
 return coachGreetingLoop(id,'greeting')?.poster??null
}

export function coachGreetingLoop(id,context){
 if(context!=='greeting'||!COACH_MODULE_REGISTRY.isAdmitted(id)||!Object.hasOwn(portraits,id))return null
 return portraits[id]
}
