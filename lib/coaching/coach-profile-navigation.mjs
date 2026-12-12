// Public browsing only; session permission remains in the existing runner.
export function coachProfileHref(locale,id){
 return ['ru','en','es'].includes(locale)&&typeof id==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(id)?'/'+locale+'/my-coach/profile/'+id:null
}
