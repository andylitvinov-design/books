import {NEW_YEAR_DREAM_ID} from './new-year-dream-session.mjs'
// Public URL construction only. Keep full curricula and practice definitions out
// of the landing client; canonical program registries use these same stable IDs.
export const LEGACY_GOAL_TOPIC_SUFFIXES=Object.freeze(['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration'])
export const GOAL_V2_TOPIC_IDS=Object.freeze(Array.from({length:8},(_,index)=>'goal_v2_'+(index+1)))
export const INTRODUCTORY_COACH_SESSION_ID='introductory'
const goalTopicIds=new Set([...LEGACY_GOAL_TOPIC_SUFFIXES.map(id=>'goal_'+id),...GOAL_V2_TOPIC_IDS,NEW_YEAR_DREAM_ID])

// Preserve a registered thematic session when choosing another coach.
export function goalCoachHref(href,id){
 if(!goalTopicIds.has(id)||typeof href!=='string'||!/^\/(?:en|ru|es)\/(?:my-coach|coaching\/sessions)(?:\?|$)/.test(href))return href
 const url=new URL(href,'https://local.invalid')
 if(url.searchParams.has('clarityDay')||url.searchParams.has('courseRunId'))return href
 url.searchParams.set('goalCourse',id)
 return url.pathname+url.search
}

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
