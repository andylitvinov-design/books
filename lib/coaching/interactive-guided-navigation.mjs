// Shared URL serialization only. Publication, coach eligibility and entry
// permissions are checked by the caller. Never load scenario bodies here.
export function interactiveGuidedHref(id,locale,coach){
 return '/'+locale+'/my-coach/programs/'+id+'?coach='+encodeURIComponent(coach)
}
