import {NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-live-id.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS,standardScenarioTopic} from './standard-scenario-public.mjs'
import {getScenarioModule} from './scenario-module-catalog.mjs'

// Public browsing intent only. Existing session, provider, payment and consent
// gates remain authoritative. The default is independent of browser history.
export const DEFAULT_COACH_PRESENTATION_FORMAT='smart-start'
export const COACH_MENU_IDS=Object.freeze(['express-coaching','express-relax','new-year-dream-session','life-coaching','dreams-coaching','advanced-anti-stress','erotic-fantasies'])
export function coachPresentationFormat(value){
 if(typeof value!=='string'||!/^[-_a-zA-Z0-9]{1,80}$/.test(value))return null
 const id=value==='basic-coaching'?'life-coaching':value
 return id===DEFAULT_COACH_PRESENTATION_FORMAT||COACH_MENU_IDS.includes(id)||Boolean(getScenarioModule(id))||STANDARD_SCENARIO_GROUP.sessions.some(s=>s.id===id)||
  STANDARD_PROGRAM_GROUPS.some(g=>g.id===id||g.sessions.some(s=>s.id===id))?id:null
}
// A section is only a default hint: an explicit program is always more specific.
export function coachPresentationFormatForSource(format,direction){
 const directions={relax:'express-relax',business:'life-coaching',love:'erotic-fantasies'}
 return coachPresentationFormat(format)||(typeof direction==='string'&&Object.hasOwn(directions,direction)?directions[direction]:null)
}
export function resolveCoachPresentationFormat(entries,requested){
 const id=coachPresentationFormat(requested)
 const entry=entries.find(e=>e.id===(id||DEFAULT_COACH_PRESENTATION_FORMAT)||
  Boolean(id&&e.sessions?.some(s=>s.id===id)))||null
 // A known but unavailable format must not be silently replaced by another.
 const session=entry?.sessions?.find(s=>s.id===id)||(entry?.sessions?.length===1||entry?.id==='dreams-coaching'&&entry.sessions?.length?entry.sessions[0]:null)
 return {entry,session}
}
const genericScopeKeys=['clarityDay','courseRunId','goalCourse','goalVersion','businessCourse','businessRunId','acquaintance','expressRelax','selfDiscoveryLesson','nativeResumeSession','entry','chatDraft','audition']
export function isUnboundCoachPresentation(params){
 if(!params?.get('coach')||genericScopeKeys.some(key=>params.has(key)))return false
 return !params.has('greetingProgram')&&!params.has('greetingTopic')||
  params.get('greetingProgram')==='clarity'&&params.get('greetingTopic')==='introductory'
}
export function coachPresentationHref(href,format){
 const id=coachPresentationFormat(format)
 if(!id||typeof href!=='string'||!/^\/(?:ru|en|es)\/coaching\/sessions\?/.test(href))return href
 const url=new URL(href,'https://local.invalid')
 if(!isUnboundCoachPresentation(url.searchParams))return href
 url.searchParams.set('coachFormat',id)
 return url.pathname+url.search+url.hash
}
// The social profile is a public destination. Never forward account or run IDs.
export function coachProfileHref(locale,id,format=null){
 if(!['ru','en','es'].includes(locale)||typeof id!=='string'||!/^[a-z][a-z0-9-]{0,63}$/.test(id))return null
 const selected=coachPresentationFormat(format)
 return '/'+locale+'/my-coach/profile/'+id+(selected?'?coachFormat='+encodeURIComponent(selected):'')
}


// A public link selects a format on the regular portrait. No run, draft,
// login receipt, microphone permission or provider consent is manufactured.
export function standardCoachPortraitHref(locale,coach,topic,query={}){
 if(!['ru','en'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(coach)||!standardScenarioTopic(topic))return null
 const format=coachPresentationFormat(topic===NEW_YEAR_DREAM_LIVE_ID?'new-year-dream-session':topic)
 if(!format)return null
 const params=new URLSearchParams({coach})
 for(const key of ['method','warmth','directness','pace','depth']){
   if(typeof query[key]==='string'&&/^[-_a-zA-Z0-9]{1,80}$/.test(query[key]))params.set(key,query[key])
 }
 return coachPresentationHref('/'+locale+'/coaching/sessions?'+params,format)
}
