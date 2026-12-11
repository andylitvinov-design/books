// One public navigation scope for every paid-course introduction. This route
// carries catalog choices only; it is never a run, entitlement or consent.
import {getCoachCourseLaunch,coachCourseLaunchHref} from '../../coach-course-launch.mjs'
import {getCoachProgramComparison} from '../../coach-program-comparison.mjs'
import {coachCourseOffer} from '../../commerce/course-cart.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../public-persona-ids.mjs'
export function paidCourseEntrySelection(locale,programId,variant='standard',coachId='unassigned'){
 if(!['en','ru','es'].includes(locale)||typeof programId!=='string'||!/^[a-z][a-z0-9-]{0,79}$/u.test(programId)||
  typeof variant!=='string'||!(coachId==='unassigned'||PUBLIC_COACH_PERSONA_IDS.includes(coachId)))return null
 const launch=getCoachCourseLaunch(locale,programId),course=launch?.course
 if(!course||course.id!==programId||!course.price||course.price===getCoachProgramComparison(locale).copy.free||!(coachCourseOffer(programId,locale)||!course.available))return null
 const format=programId==='bright-mind-coaching'&&variant==='standard'?'tao':variant
 let selected=course
 if(programId==='advanced-anti-stress'){
  if(!['standard','relaxed-style'].includes(format))return null
  if(format!=='standard'){
   const v=course.variants?.find(row=>row.id===format)
   if(!v)return null
   selected={...course,price:v.price,count:v.count,durationMinutes:v.durationMinutes}
  }
 }else if(programId==='bright-mind-coaching'){
  const v=course.traditions?.find(row=>row.id===format&&row.status==='authored')
  if(!v)return null
  selected={...course,title:v.title,description:v.description}
 }else if(format!=='standard')return null
 return {locale,programId,variant:format,coachId,course:selected}
}
export function paidCourseEntryHref(locale,programId,variant='standard',coachId='unassigned'){
 const selected=paidCourseEntrySelection(locale,programId,variant,coachId)
 if(!selected)return null
 return '/'+locale+'/coaching/sessions?'+new URLSearchParams({paidCourse:programId,variant:selected.variant,...(coachId==='unassigned'?{}:{coach:coachId})})
}
export function readPaidCourseEntryRoute(locale,query){
 if(!query||typeof query!=='object'||Array.isArray(query)||typeof query.paidCourse!=='string'||
  Object.keys(query).some(k=>!['paidCourse','variant','coach'].includes(k))||
  (query.variant!==undefined&&typeof query.variant!=='string')||(query.coach!==undefined&&typeof query.coach!=='string'))return null
 const result=paidCourseEntrySelection(locale,query.paidCourse,query.variant??'standard',query.coach??'unassigned')
 if(!result)return null
 const base=coachCourseLaunchHref(locale,result.programId,result.coachId)
 const details=base&&result.variant!=='standard'?base+(base.includes('?')?'&':'?')+(result.programId==='bright-mind-coaching'?'tradition':'variant')+'='+encodeURIComponent(result.variant):base
 return {...result,details}
}
