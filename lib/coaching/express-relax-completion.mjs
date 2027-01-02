import {expressRelaxCatalogIds,expressRelaxCatalogCard} from './express-relax-catalog.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
import {guidedImmersionPractice} from './express-relax-guided-immersion.mjs'
import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
import {variedRestCourseCard} from './express-relax-varied-practices.mjs'
// Presentation-only routing and explicit private ratings. No entitlement or course credit.
import {EXPRESS_RELAX_LESSONS} from './express-relax.mjs'
import {coachSessionHref,getCoachPersona,localCoachText} from './persona-registry-public.mjs'
export {validCoachRating} from './coach-session-rating.mjs'
// Inflect the current public display name only for the Russian handoff CTA.
export const expressRelaxRussianCoachName=(id,name)=>({mira:'Мирой',max:'Максом',harry:'Гарри',alex:'Алексом',sofia:'Софией',merlin:'Мерлином',caesar:'Цезарем',genie:name==='Джинн Самир'?'Джинном Самиром':name==='Джин'||name==='Джинн'?name+'ом':name}[id]||name)
// A release pin is required to extend the original seven-lesson sequence.
export function expressRelaxCompletion(coachId,locale,releaseId){
 if(releaseId===FRESH_EXPRESS_SCENARIO_RELEASE&&locale!=='es'){
  const ids=expressRelaxCatalogIds(locale),index=ids.indexOf(coachId)
  const direct=index<0&&resolveExpressScenarioRelease(coachId,locale,releaseId);
  if(index<0&&!direct)return null
  const lesson=id=>{
   const card=expressRelaxCatalogCard(id,locale),release=resolveExpressScenarioRelease(id,locale,releaseId)
   return {id:'express_relax_'+id,coachId:id,methodId:card.methodId,title:{[locale]:card.title},description:{[locale]:card.description},durationSeconds:release.durationSeconds}
  }
  // A direct launch with a newly available coach is not an extra lesson in the signed course.
  if(direct)return {current:lesson(coachId),standalone:true,position:null,total:null,next:null}
  return {current:lesson(coachId),position:index+1,total:ids.length,next:ids[index+1]?lesson(ids[index+1]):null}
 }
 const index=EXPRESS_RELAX_LESSONS.findIndex(lesson=>lesson.coachId===coachId)
 if(index<0)return null
 return {current:EXPRESS_RELAX_LESSONS[index],position:index+1,total:EXPRESS_RELAX_LESSONS.length,next:EXPRESS_RELAX_LESSONS[index+1]||null}
}
export function expressRelaxSessionHref(locale,coachId){
 if(!expressRelaxCatalogIds(locale).includes(coachId)&&!resolveExpressScenarioRelease(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE))return null
 const href=coachSessionHref(locale,coachId)
 return href?href+'&expressRelax='+encodeURIComponent(coachId):null
}
// Keep the signed course sequence separate from a coach's admitted standalone.
export function expressRelaxLandingStart(locale,coach,rows){
 if(coach===undefined||coach===null)return rows[0]??null
 const row=rows.find(item=>item.coachId===coach)
 if(row)return row
 const standalone=expressRelaxCompletion(coach,locale,FRESH_EXPRESS_SCENARIO_RELEASE)
 if(standalone?.standalone!==true)return null
 const href=expressRelaxSessionHref(locale,coach),persona=getCoachPersona(coach)
 if(!href||!persona)return null
 return {coachId:coach,href,coachName:localCoachText(persona.name,locale),standalone:true}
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
 alex:'alex-still.webp',merlin:'merlin-still.webp',genie:'genie-calm-loop-poster.webp',max:'max-still.webp',caesar:'caesar-emblem.svg'
})
export function expressRelaxCompletionTarget(locale,coachId,releaseId){
 const model=expressRelaxCompletion(coachId,locale,releaseId)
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
