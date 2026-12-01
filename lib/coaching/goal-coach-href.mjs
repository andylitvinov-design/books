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

export const INTRODUCTORY_COACH_SESSION_ID='introductory'

// The generic portrait now defaults to a course. An explicit request to talk
// with a coach opens the ordinary conversation while retaining any course choice.
export function introductoryCoachHref(href) {
  if (typeof href !== 'string' || !/^\/(?:en|ru|es)\/coaching\/sessions\?/.test(href)) return href
  const url = new URL(href, 'https://local.invalid')
  const selected = ['clarityDay', 'courseRunId', 'goalCourse', 'greetingProgram', 'greetingTopic']
  if (!url.searchParams.has('coach') || selected.some(key => url.searchParams.has(key))) return href
  url.searchParams.set('greetingProgram', 'clarity')
  url.searchParams.set('greetingTopic', INTRODUCTORY_COACH_SESSION_ID)
  return url.pathname + url.search + url.hash
}
