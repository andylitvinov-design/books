import {INTERACTIVE_GUIDED_PUBLIC_IDS} from './scenario-modules/interactive-navigation-index.mjs'
import {standardScenarioTopic} from './standard-scenario-public.mjs'
// Public URL construction only. Keep full curricula and practice definitions out
// of the landing client; canonical program registries use these same stable IDs.
export const LEGACY_GOAL_TOPIC_SUFFIXES=Object.freeze(['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration'])
export const GOAL_V2_TOPIC_IDS=Object.freeze(Array.from({length:8},(_,index)=>'goal_v2_'+(index+1)))
export const INTRODUCTORY_COACH_SESSION_ID='introductory'
const goalTopicIds=new Set([...LEGACY_GOAL_TOPIC_SUFFIXES.map(id=>'goal_'+id),...GOAL_V2_TOPIC_IDS])

const interactiveTopicIds=new Set(INTERACTIVE_GUIDED_PUBLIC_IDS)

// Preserve a registered thematic session when choosing another coach.
export function goalCoachHref(href,id){
 if((!goalTopicIds.has(id)&&!standardScenarioTopic(id)&&!interactiveTopicIds.has(id))||typeof href!=='string'||!/^\/(?:en|ru|es)\/(?:my-coach|coaching\/sessions)(?:\?|$)/.test(href))return href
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


// Channel links carry navigation intent only, never permission or client data.
const channelDraftId=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
export function coachChannelEntry(query){
 const kind=query?.entry,draft=query?.chatDraft
 if(!['written-chat','resume-call'].includes(kind))return draft===undefined?null:{invalid:true}
 if(draft!==undefined&&(typeof draft!=='string'||!channelDraftId.test(draft)))return {invalid:true}
 if(kind==='resume-call'&&!draft)return {invalid:true}
 return {kind,draftId:draft?.toLowerCase()||null}
}
export function coachChannelHref(href,kind='written-chat',draftId=null){
 if(typeof href!=='string'||!/^\/(?:en|ru|es)\/coaching\/sessions\?/.test(href)||!['written-chat','resume-call'].includes(kind)||kind==='resume-call'&&!draftId||draftId!==null&&(typeof draftId!=='string'||!channelDraftId.test(draftId)))return null
 const url=new URL(href,'https://local.invalid')
 if(!url.searchParams.get('coach')||['clarityDay','courseRunId','goalCourse','businessCourse','businessRunId','acquaintance','greetingProgram','greetingTopic'].some(k=>url.searchParams.has(k)))return null
 url.searchParams.set('entry',kind)
 if(draftId)url.searchParams.set('chatDraft',draftId.toLowerCase())
 else url.searchParams.delete('chatDraft')
 return url.pathname+url.search
}
