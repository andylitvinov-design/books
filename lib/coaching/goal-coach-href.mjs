export const goalIds=Object.freeze(['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration'])
const validGoalIds = new Set(goalIds.map(id => `goal_${id}`))

// Preserve a registered thematic session when choosing another coach.
export function goalCoachHref(href,id){
 if(!validGoalIds.has(id)||typeof href!=='string'||!/^\/(?:en|ru|es)\/(?:my-coach|coaching\/sessions)(?:\?|$)/.test(href))return href
 const url=new URL(href,'https://local.invalid')
 if(url.searchParams.has('clarityDay')||url.searchParams.has('courseRunId'))return href
 url.searchParams.set('goalCourse',id)
 return url.pathname+url.search
}
