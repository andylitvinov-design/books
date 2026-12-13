// Server-rendered catalog model. Do not import from a client component.
// Keep canonical course definitions, prices, durations, routes and entitlement
// policy in their original modules; only public presentation crosses Flight.
import {getDiscoverableCoachPrograms,getCoachProgramComparison} from './coach-program-comparison.mjs'
import {publicCoachVariantSummary} from './coaching/public-coach-offers.mjs'
import {coachCourseSessionSummary} from './coaching/course-session-display.mjs'
import {coachCourseLaunchHref} from './coach-course-launch.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './coaching/public-persona-ids.mjs'
import {projectCatalogCourse} from './my-coach-catalog-view.mjs'
import {editorialCoachPreviews} from './coaching/editorial-coach-previews.mjs'

export function getMyCoachCatalogData(locale,legacyCourseId=null){
 const {lang,programs}=getDiscoverableCoachPrograms(locale)
 const project=course=>projectCatalogCourse(course,{
  sessionSummary:p=>coachCourseSessionSummary(lang,p),
  variantSummary:v=>publicCoachVariantSummary(lang,v),
  launchHref:(id,coach)=>coachCourseLaunchHref(lang,id,coach),
  coachIds:PUBLIC_COACH_PERSONA_IDS
 })
 const courseOptions=programs.filter(p=>p.id!=='acquaintance').map(project)
 // Direct validated Clarity/Goal resume routes retain their historical cards;
 // no other hidden course is serialized into the ordinary guest document.
 const legacyOptions=['clarity','goal'].includes(legacyCourseId)
  ? getCoachProgramComparison(lang).programs.filter(p=>p.id===legacyCourseId).map(project)
  : []
 return {courseOptions,legacyOptions,editorialPreviews:editorialCoachPreviews(lang)}
}
