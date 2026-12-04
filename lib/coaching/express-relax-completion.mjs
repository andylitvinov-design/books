// Presentation-only routing and explicit private ratings. No entitlement or course credit.
import {EXPRESS_RELAX_LESSONS} from './express-relax.mjs'
import {coachSessionHref} from './persona-registry.mjs'
export {validCoachRating} from './coach-session-rating.mjs'
export function expressRelaxCompletion(coachId){
 const index=EXPRESS_RELAX_LESSONS.findIndex(lesson=>lesson.coachId===coachId)
 if(index<0)return null
 return {current:EXPRESS_RELAX_LESSONS[index],position:index+1,total:EXPRESS_RELAX_LESSONS.length,next:EXPRESS_RELAX_LESSONS[index+1]||null}
}
export function expressRelaxSessionHref(locale,coachId){
 if(!expressRelaxCompletion(coachId)||!['ru','en','es'].includes(locale))return null
 const href=coachSessionHref(locale,coachId)
 return href?href+'&expressRelax='+encodeURIComponent(coachId):null
}
export function expressRelaxExercisesHref(locale,coachId){
 if(!['ru','en','es'].includes(locale)||!expressRelaxCompletion(coachId))return null
 return '/'+locale+'/app/daybook?program=express-relax#exercise-'+coachId
}
