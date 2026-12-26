import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'

// Silent, first-party portrait cuts only. These are not dialogue reactions.
// Keep the poster on screen until the shared presentation player decodes a frame.
function portrait(id,version,width,frames){
 const stem='/images/holistic-house/my-coach-motion/'+id+'-portrait-'+version+'-v1'
 return Object.freeze({id:id+'-portrait',poster:stem+'.webp',src:stem+'.mp4',width,height:840,duration:frames/24})
}
const portraits=Object.freeze({
 carmen:portrait('carmen','d8991be6',630,124),
 cleopatra:portrait('cleopatra','a4cc6529',480,96),
 dion:portrait('dion','20fcbd63',630,124),
})

export function coachGreetingPoster(id){
 return coachGreetingLoop(id,'greeting')?.poster??null
}

export function coachGreetingLoop(id,context){
 if(context!=='greeting'||!COACH_MODULE_REGISTRY.isAdmitted(id)||!Object.hasOwn(portraits,id))return null
 return portraits[id]
}

// Silent portrait presence only. Never register a greeting as a reaction
// camera, a speaking avatar or a two-clip motion package.
// Owner-approved breathing take V5, normalized to the existing portrait framing, 243 frames/24fps, silent faststart.
const carmenListening=Object.freeze({id:'carmen-listening',poster:'/images/holistic-house/my-coach-motion/carmen-listening-1ec6ffe2-v2.webp',src:'/images/holistic-house/my-coach-motion/carmen-listening-1ec6ffe2-v2.mp4',width:630,height:840,duration:243/24,sha256:'1ec6ffe273bfdbce9d29e75bccad7329ca3e6de89f92d4e4eb8083bebec9b1ca'})
// Both endpoints are the approved anchor. A phase change is only allowed at a
// genuine loop wrap, not an arbitrary mid-expression cut or a seek.
export function coachPresenceLoopWrapped(previous,current,duration){
 return [previous,current,duration].every(Number.isFinite)&&duration>1&&previous>=duration-.6&&previous<=duration&&current>=0&&current<=.45&&previous-current>1
}
const sessionPortraitVersions=Object.freeze({carmen:'v15',cleopatra:'v16',dion:'v18'})
export function coachSessionPortrait(id,context,phase='idle'){
 if(context!=='session'||!Object.hasOwn(sessionPortraitVersions,id))return null
 const coach=COACH_MODULE_REGISTRY.get(id)
 if(!coach?.admitted||coach.motionAdmitted||coach.presentationVersion!==sessionPortraitVersions[id])return null
 return id==='carmen'&&phase==='listening'?carmenListening:portraits[id]
}
