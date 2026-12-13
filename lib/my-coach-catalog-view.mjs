// Only the public fields actually rendered by the catalog cross the server/client boundary.
export function projectCatalogCourse(course,{sessionSummary,variantSummary,launchHref,coachIds}){
 return {id:course.id,title:course.title,description:course.description??'',price:course.price??null,
  available:Boolean(course.available),artId:course.artId??null,publicFormat:Boolean(course.publicFormat),
  previewOnly:Boolean(course.previewOnly),promotion:Boolean(course.promotion),
  ...(course.standardSession===true?{selectable:false}:{}),
  sessionSummary:sessionSummary(course),variants:(course.variants??[]).map(v=>({id:v.id,summary:variantSummary(v)})),
  href:launchHref(course.id,null),coachHrefs:Object.fromEntries(coachIds.map(id=>[id,launchHref(course.id,id)]))}
}
// Links are produced by the existing canonical server-side route builder.
export function catalogCourseHref(course,coachId){
 if(!course)return null
 return typeof coachId==='string'&&Object.hasOwn(course.coachHrefs,coachId)?course.coachHrefs[coachId]:course.href
}
