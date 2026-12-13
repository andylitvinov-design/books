import {guidedImmersionPractice} from './express-relax-guided-immersion.mjs'
import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
import {variedRestCourseCard} from './express-relax-varied-practices.mjs'
// Presentation-only routing and explicit private ratings. No entitlement or course credit.
import {EXPRESS_RELAX_LESSONS} from './express-relax.mjs'
import {coachSessionHref,getCoachPersona,localCoachText} from './persona-registry.mjs'
export {validCoachRating} from './coach-session-rating.mjs'
// Inflect the current public display name only for the Russian handoff CTA.
export const expressRelaxRussianCoachName=(id,name)=>({mira:'Мирой',max:'Максом',harry:'Гарри',alex:'Алексом',sofia:'Софией',merlin:'Мерлином',genie:name==='Джинн Самир'?'Джинном Самиром':name==='Джин'||name==='Джинн'?name+'ом':name}[id]||name)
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
 return '/'+locale+'/app/daybook/practice/'+coachId
}

export function expressRelaxPracticeCourseHref(locale,coachId=null,number=null){
 if(!['ru','en','es'].includes(locale)||coachId!==null&&!expressRelaxCompletion(coachId)||number!==null&&(!coachId||!Number.isInteger(number)||number<1||number>4))return null
 return '/'+locale+'/app/daybook?program=express-relax'+(coachId?'&coachId='+coachId:'')+(number!==null?'&start=practice-'+number:'')
}
// Shared, presentation-only continuation. Never starts a microphone or grants course credit.
const portraits=Object.freeze({
 mira:'mira-still.webp',harry:'harry-soft-still.webp',sofia:'sofia-still.webp',
 alex:'alex-still.webp',merlin:'merlin-still.webp',genie:'genie-calm-loop-poster.webp',max:'max-still.webp'
})
export function expressRelaxCompletionTarget(locale,coachId,releaseId){
 const model=expressRelaxCompletion(coachId)
 if(!model||!['ru','en','es'].includes(locale))return null
 const {next,position,total}=model
 if(!next)return {kind:'results',href:'/'+locale+'/app/daybook?program=express-relax'}
 const guided=isAttunedRelaxRatingRelease(releaseId)?guidedImmersionPractice(next.coachId,locale):null
 const href=expressRelaxSessionHref(locale,next.coachId),portrait=portraits[next.coachId],card=variedRestCourseCard(next.coachId,locale)
 if(!href||!portrait)return null
 return {kind:'next',coachId:next.coachId,name:localCoachText(getCoachPersona(next.coachId)?.name,locale),
  title:guided?.title||card?.title||next.title[locale],description:guided?.perspective||card?.description||next.description[locale],position:position+1,total,minutes:next.durationSeconds/60,
  portrait:'/images/holistic-house/my-coach-motion/'+portrait,href}
}
