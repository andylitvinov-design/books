import {COACH_COURSE_IDS} from '../coaching/course-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {coachChannelEntry} from '../coaching/goal-entry-link.mjs'
import {coachPresentationFormat,isUnboundCoachPresentation} from '../coaching/coach-profile-navigation.mjs'
import {getScenarioModule} from '../coaching/scenario-module-catalog.mjs'
import {coachChatPath} from './coach-chat-navigation.mjs'
import {protocolPageAuthPath} from './my-coach-protocol-page.mjs'
// Navigation only: never store auth tokens, account IDs, client text or consent.
export const PAGE_AUTH_KEY='hh-google-page-action-v1'
export const PAGE_AUTH_MARKER='hh_resume'
const TTL=15*60*1000
const CONTINUATIONS=new Set(['my-coach-action','energywork-daybook','clarity-daybook','goal-daybook','business-daybook','anti-stress-daybook','self-discovery-daybook','self-discovery-v13-daybook','business-efficiency-daybook'])
const SOURCE=/^\/(en|ru|es)(?:\/(?:my-coach(?:\/programs(?:\/[a-z-]+)?)?|coaching(?:\/sessions)?|academy(?:\/principles-of-energywork(?:\/(?:daybook|learn))?)?|app(?:\/(?:portrait|profile|daybook|courses|my-courses|clarity|progress|coaching|course))?|holistic-support(?:\/mobile)?|practice|development-vectors))?\/?$/
const PUBLIC_QUERY=new Set(['coach','method','warmth','directness','pace','depth','goalCourse','goalVersion','businessCourse','businessRunId','program','week','tab','coachId','start','clarityDay','greetingProgram','greetingTopic','courseRunId','entry','coachFormat'])
const ORIGIN='https://holistichouse.vercel.app'
const V13_CONTINUATION='self-discovery-v13-daybook'
const BUSINESS_CONTINUATION='business-efficiency-daybook'
const V13_QUERY=new Set(['version','lesson','phase','audio','tab'])
const LESSON=/^(?:[1-9]|1[0-6])$/
// Preserve only public V13 navigation, never private client data or arbitrary URLs.
function validV13Return(url,locale){
 if(!['en','ru','es'].includes(locale)||url.pathname!=='/'+locale+'/app/daybook/self-discovery'||url.searchParams.get('version')!=='13')return false
 for(const [key] of url.searchParams)if(!V13_QUERY.has(key)||url.searchParams.getAll(key).length!==1)return false
 const lesson=url.searchParams.get('lesson'),phase=url.searchParams.get('phase'),audio=url.searchParams.get('audio')
 if(url.searchParams.has('tab'))return url.searchParams.get('tab')==='results'&&lesson===null&&phase===null&&audio===null
 if(lesson!==null&&!LESSON.test(lesson))return false
 if(phase!==null&&(phase!=='practice'||lesson===null))return false
 if(audio!==null&&(audio!=='1'||lesson===null))return false
 return true
}
const validPublicQuery=(key,value)=>PUBLIC_QUERY.has(key)&&(key!=='coachFormat'||coachPresentationFormat(value)===value)&&(key!=='goalVersion'||value==='2')&&(key!=='entry'||value==='express-coaching')&&/^[-_a-zA-Z0-9]{1,80}$/.test(value)&&(key!=='businessCourse'||/^business_daybook_[1-8]$/.test(value))&&(key!=='clarityDay'||/^[123]$/.test(value))&&(key!=='greetingTopic'||/^(introductory|clarity_day_[123])$/.test(value))&&(key!=='greetingProgram'||COACH_COURSE_IDS.includes(value)||['business','love','health'].includes(value))&&(!['courseRunId','businessRunId'].includes(key)||/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))
// This hint preserves the bound admission view, never account or voice authority.
// Validate before sanitizing so a malformed hint cannot become another entry.
function validDirectCoachingReturn(url,continuation,locale){
 if(continuation!=='my-coach-action'||url.pathname!=='/'+locale+'/coaching/sessions'||url.searchParams.get('entry')!=='express-coaching')return false
 if(!['coach','clarityDay','courseRunId'].every(key=>url.searchParams.has(key)&&validPublicQuery(key,url.searchParams.get(key))))return false
 if(['goalCourse','goalVersion','businessCourse','businessRunId','greetingProgram','greetingTopic','coachFormat'].some(key=>url.searchParams.has(key)))return false
 for(const [key] of url.searchParams)if(url.searchParams.getAll(key).length!==1)return false
 return true
}
// Express Relax carries only a public coach/format selection. The destination
// still checks its signed scenario, account, provider and a fresh microphone tap.
function validExpressRelaxReturn(url,continuation,locale){
 const coach=url.searchParams.get('coach')
 if(continuation!=='my-coach-action'||!['ru','en','es'].includes(locale)||url.pathname!=='/'+locale+'/coaching/sessions'||
   !PUBLIC_COACH_PERSONA_IDS.includes(coach)||url.searchParams.get('expressRelax')!==coach)return false
 for(const [key,value] of url.searchParams){
  if(url.searchParams.getAll(key).length!==1)return false
  if(key==='expressRelax')continue
  if(!['coach','method','warmth','directness','pace','depth'].includes(key)||!validPublicQuery(key,value))return false
 }
 return true
}
// A draft ID can be restored only from this tab's validated navigation action.
// Never send it to OAuth or the Cabinet onboarding page.
function chatReturn(url,locale,local=false){
 if(url.pathname!=='/'+locale+'/coaching/sessions'||!PUBLIC_COACH_PERSONA_IDS.includes(url.searchParams.get('coach')))return false
 const entry=coachChannelEntry(Object.fromEntries(url.searchParams))
 if(!entry||entry.invalid||(!local&&entry.draftId))return false
 for(const [key,value] of url.searchParams){
  if(url.searchParams.getAll(key).length!==1)return false
  if(key==='entry'||key==='chatDraft')continue
  if(!['coach','method','warmth','directness','pace','depth'].includes(key)||!validPublicQuery(key,value))return false
 }
 return true
}
export function isPageAuthContinuation(value){return CONTINUATIONS.has(value)}
const MY_PAGE_TABS=new Set(['profile','daybook','my-profile','my-reports','my-sessions','my-settings','my-wellbeing','my-progress','my-resources','my-courses','my-journal','my-page-name','my-page-entry','my-daybook-resources'])
export function myPageAuthPath(locale,tab){
 if(!['en','ru','es'].includes(locale))return null
 return '/'+locale+'/my-page'+(MY_PAGE_TABS.has(tab)?'?tab='+tab:'')
}
export function safePageAuthReturnPath(value,continuation,locale){
 if(!isPageAuthContinuation(continuation)||typeof value!=='string'||value.length>600||!value.startsWith('/')||value.startsWith('//')||/[%\\\u0000-\u0020#]/.test(value))return false
 if(continuation==='my-coach-action'&&value===coachChatPath(locale))return true
 if(continuation==='my-coach-action'&&protocolPageAuthPath(value,locale))return true
 let url
 try{url=new URL(value,ORIGIN)}catch{return false}
 if(continuation==='my-coach-action'&&['en','ru','es'].includes(locale)&&
    PUBLIC_COACH_PERSONA_IDS.some(id=>url.pathname==='/'+locale+'/my-coach/profile/'+id)){
  return url.origin===ORIGIN&&url.pathname===value.split('?')[0]&&(!url.search||[...url.searchParams].length===1&&url.searchParams.has('coachFormat')&&validPublicQuery('coachFormat',url.searchParams.get('coachFormat')))
 }
 const guidedId=url.pathname.startsWith('/'+locale+'/my-coach/programs/')?url.pathname.split('/').at(-1):null
 const guided=getScenarioModule(guidedId)
 if(continuation==='my-coach-action'&&guided){
  const coach=url.searchParams.get('coach')
  if(!PUBLIC_COACH_PERSONA_IDS.includes(coach))return false
  const canonical=guided.href(locale,coach)
  return value===canonical||(guidedId==='new-year-dream-session'&&value===canonical+'&view=archive')
 }
 if(continuation==='my-coach-action'&&value===myPageAuthPath(locale,url.searchParams.get('tab')))return true
 if(url.searchParams.has('expressRelax'))return url.origin===ORIGIN&&url.pathname===value.split('?')[0]&&validExpressRelaxReturn(url,continuation,locale)
 if(continuation==='my-coach-action'&&url.origin===ORIGIN&&url.pathname===value.split('?')[0]&&chatReturn(url,locale))return true
 if(url.searchParams.has('entry')&&!validDirectCoachingReturn(url,continuation,locale))return false
 if(continuation===BUSINESS_CONTINUATION){
  const root='/'+locale+'/app/daybook/courses/business-efficiency'
  const lesson=url.searchParams.get('lesson')
  return ['ru','en','es'].includes(locale)&&(value===root||(LESSON.test(lesson)&&value===root+'?lesson='+lesson))
 }
 if(continuation===V13_CONTINUATION)return url.origin===ORIGIN&&url.pathname===value.split('?')[0]&&validV13Return(url,locale)
 // Private Express Analysis navigation only. The destination repeats owner
 // authorization; the optional attempt UUID is never a credential.
 if(continuation==='my-coach-action'&&/^\/(en|ru|es)\/coaching\/intake$/.test(url.pathname)){
  const coach=url.searchParams.get('coach'),attempt=url.searchParams.get('attempt')
  return url.origin===ORIGIN&&url.pathname==='/'+locale+'/coaching/intake'&&url.pathname===value.split('?')[0]&&
   url.searchParams.get('express')==='1'&&PUBLIC_COACH_PERSONA_IDS.includes(coach)&&
   (attempt===null||/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu.test(attempt))&&
   [...url.searchParams.keys()].every(k=>['express','coach','attempt'].includes(k)&&url.searchParams.getAll(k).length===1)
 }
 const match=url.pathname.match(SOURCE)
  || (continuation==='self-discovery-daybook'&&url.pathname.match(/^\/(en|ru|es)\/app\/daybook\/self-discovery$/))
  || (continuation==='clarity-daybook'&&url.pathname.match(/^\/(en|ru|es)\/coaching\/clarity$/))
 if(url.origin!==ORIGIN||!match||url.pathname!==value.split('?')[0])return false
 if(match[1]!==locale&&!(continuation==='energywork-daybook'&&locale==='en'&&match[1]==='es'))return false
 if(url.searchParams.has('coachFormat')&&(continuation!=='my-coach-action'||url.pathname!=='/'+locale+'/coaching/sessions'||!PUBLIC_COACH_PERSONA_IDS.includes(url.searchParams.get('coach'))||!isUnboundCoachPresentation(url.searchParams)))return false
 if(url.searchParams.has('goalVersion')&&(continuation!=='goal-daybook'||!/^\/(en|ru|es)\/app\/daybook$/.test(url.pathname)))return false
 if(url.searchParams.has('greetingTopic')&&(continuation!=='my-coach-action'||!/^\/(en|ru|es)\/coaching\/sessions$/.test(url.pathname)||url.searchParams.get('greetingProgram')!=='clarity'||['clarityDay','courseRunId','goalCourse','businessCourse','businessRunId'].some(key=>url.searchParams.has(key))))return false
 if(url.searchParams.has('courseRunId')&&(continuation!=='my-coach-action'||!/^\/(en|ru|es)\/(my-coach|coaching\/sessions)$/.test(url.pathname)||!(/^[123]$/).test(url.searchParams.get('clarityDay')||'')))return false
 if(url.searchParams.has('businessRunId')&&(!url.searchParams.has('businessCourse')||continuation!=='my-coach-action'))return false
 if(url.searchParams.has('businessCourse')&&(!url.searchParams.has('businessRunId')||continuation!=='my-coach-action'||!/^\/(en|ru|es)\/coaching\/sessions$/.test(url.pathname)||!url.searchParams.has('coach')||['clarityDay','courseRunId','goalCourse','greetingTopic','greetingProgram'].some(k=>url.searchParams.has(k))))return false
 for(const [key,val] of url.searchParams){
  if(!validPublicQuery(key,val)||url.searchParams.getAll(key).length!==1)return false
 }
 return true
}
export function pageAuthReturnPath(href,continuation,locale){
 const url=new URL(href,ORIGIN),query=new URLSearchParams()
 if(url.searchParams.has('expressRelax')){
  if(url.hash||url.username||url.password||(url.origin!==ORIGIN&&(typeof window==='undefined'||url.origin!==window.location.origin)))return null
  if([PAGE_AUTH_MARKER,'auth'].some(key=>url.searchParams.getAll(key).length>1))return null
  url.searchParams.delete(PAGE_AUTH_MARKER)
  url.searchParams.delete('auth')
  const path=url.pathname+url.search
  return safePageAuthReturnPath(path,continuation,locale)?path:null
 }
 if(url.pathname==='/'+locale+'/app/messages'||['written-chat','resume-call'].includes(url.searchParams.get('entry'))){
  if(continuation!=='my-coach-action'||url.hash||url.username||url.password||
    (url.origin!==ORIGIN&&(typeof window==='undefined'||url.origin!==window.location.origin)))return null
  if(url.pathname==='/'+locale+'/app/messages'){
   const raw=url.pathname+url.search,path=coachChatPath(locale)
   return path&&(raw===path||raw===path+'&'+PAGE_AUTH_MARKER+'='+continuation)?path:null
  }
  url.searchParams.delete(PAGE_AUTH_MARKER)
  url.searchParams.delete('auth')
  if(!chatReturn(url,locale,true))return null
  url.searchParams.delete('chatDraft')
  url.searchParams.set('entry','written-chat')
  const path=url.pathname+url.search
  return safePageAuthReturnPath(path,continuation,locale)?path:null
 }
 if(url.searchParams.has('entry')&&!validDirectCoachingReturn(url,continuation,locale))return null
 if(continuation===V13_CONTINUATION||continuation===BUSINESS_CONTINUATION){
  for(const [key,value] of url.searchParams)if(continuation===V13_CONTINUATION?V13_QUERY.has(key):key==='lesson'){
   if(url.searchParams.getAll(key).length!==1)return null
   query.set(key,value)
  }
 }else if(continuation==='my-coach-action'&&url.pathname==='/'+locale+'/my-coach/programs/new-year-dream-session'&&url.searchParams.has('view')){
  if(url.username||url.password||(url.origin!==ORIGIN&&(typeof window==='undefined'||url.origin!==window.location.origin)))return null
  const coach=url.searchParams.get('coach')
  if(url.searchParams.getAll('coach').length!==1||url.searchParams.getAll('view').length!==1||url.searchParams.get('view')!=='archive'||!PUBLIC_COACH_PERSONA_IDS.includes(coach))return null
  if([...url.searchParams.keys()].some(key=>!['coach','view',PAGE_AUTH_MARKER,'auth'].includes(key)))return null
  query.set('coach',coach)
  query.set('view','archive')
 }else if(continuation==='my-coach-action'&&url.pathname==='/'+locale+'/coaching/intake'){
  for(const [key,value] of url.searchParams)if(['express','coach','attempt'].includes(key)){
   if(url.searchParams.getAll(key).length!==1)return null
   query.set(key,value)
  }
 }else for(const [key,value] of url.searchParams)if(validPublicQuery(key,value)&&url.searchParams.getAll(key).length===1)query.set(key,value)
 const path=url.pathname+(query.toString()?'?'+query.toString():'')
 return safePageAuthReturnPath(path,continuation,locale)?path:null
}
export function pageAuthSuccessPath(path,continuation,locale){
 if(!safePageAuthReturnPath(path,continuation,locale))return null
 const url=new URL(path,ORIGIN)
 if(url.pathname==='/'+locale+'/my-page')return url.pathname+(url.search?'#'+url.searchParams.get('tab'):'')
 url.searchParams.set(PAGE_AUTH_MARKER,continuation)
 return url.pathname+url.search
}
// Use the existing EN Cabinet bridge for Spanish accounts, restoring ES after
// consent. Validate again on return, even for hand-edited Cabinet URLs.
export function coachOnboardingPath(path,locale,resume=false){
 if(!['ru','en','es'].includes(locale)||!safePageAuthReturnPath(path,'my-coach-action',locale))return null
 const params=new URLSearchParams({afterSignIn:'my-coach',coachLocale:locale,coachPage:path})
 if(resume)params.set('coachResume','1')
 return '/'+(locale==='es'?'en':locale)+'/app/portrait?'+params
}
export function coachOnboardingReturn(params){
 if(params.get('afterSignIn')!=='my-coach'||['afterSignIn','coachLocale','coachPage','coachResume'].some(key=>params.getAll(key).length>1))return null
 const path=params.get('coachPage'),locale=params.get('coachLocale')
 if(!coachOnboardingPath(path,locale))return null
 return params.get('coachResume')==='1'?pageAuthSuccessPath(path,'my-coach-action',locale):path
}
function validAction(kind,action,locale){
 if(!action||typeof action!=='object'||Array.isArray(action))return false
 if(kind==='reiki')return Object.keys(action).length===0
 if(kind==='coach-link')return Object.keys(action).length===1&&typeof action.href==='string'&&/^\/(?:en|ru|es)\/coaching\/sessions\?coach=/.test(action.href)&&
   (safePageAuthReturnPath(action.href,'my-coach-action',locale)||action.href.length<=600&&!/[%\\\u0000-\u0020#]/.test(action.href)&&chatReturn(new URL(action.href,ORIGIN),locale,true))
 if(kind==='coach-topic')return Object.keys(action).every(key=>key==='id'||key==='locale')&&
   typeof action.id==='string'&&/^[a-z0-9_-]{1,100}$/.test(action.id)&&
   (!Object.hasOwn(action,'locale')||['en','ru','es'].includes(action.locale))
 if(kind==='program')return Object.keys(action).length===1&&(action.coachId===null||typeof action.coachId==='string'&&/^[a-z0-9-]{1,40}$/.test(action.coachId))
 return false
}
export function rememberPageAuthAction({continuation,locale,kind,action},browser=window,now=Date.now()){
 const source=pageAuthReturnPath(browser.location.href,continuation,locale)
 if(!source||!validAction(kind,action,locale))throw Error('INVALID_PAGE_AUTH_ACTION')
 // Google can return in a different tab. Put the public chat destination in
 // the callback itself, keeping any private draft reference in this tab only.
 const target=kind==='coach-link'&&continuation==='my-coach-action'?new URL(action.href,ORIGIN):null
 const path=(target?.searchParams.get('entry')==='written-chat'||target?.searchParams.has('expressRelax'))
   ?pageAuthReturnPath(target.href,continuation,locale):source
 if(!path)throw Error('INVALID_PAGE_AUTH_ACTION')
 const hash=path===source&&/^#[a-zA-Z0-9_-]{1,80}$/.test(browser.location.hash)?browser.location.hash:''
 browser.sessionStorage.setItem(PAGE_AUTH_KEY,JSON.stringify({continuation,locale,kind,action,path,hash,expires:now+TTL}))
 return path
}
export function takePageAuthAction({continuation,locale,kind},browser=window,now=Date.now()){
 const url=new URL(browser.location.href)
 const resumed=url.searchParams.getAll(PAGE_AUTH_MARKER).length===1&&url.searchParams.get(PAGE_AUTH_MARKER)===continuation
 const failed=['cancelled','failed'].includes(url.searchParams.get('auth'))
 if(!resumed&&!failed)return null
 let record
 try{record=JSON.parse(browser.sessionStorage.getItem(PAGE_AUTH_KEY)||'null')}catch{return null}
 if(record?.kind!==kind||record.continuation!==continuation||record.locale!==locale)return null
 const path=pageAuthReturnPath(url.href,continuation,locale)
 if(record.path!==path)return null
 // Claim before async work: multiple CTAs and StrictMode cannot replay the action.
 try{browser.sessionStorage.removeItem(PAGE_AUTH_KEY)}catch{return null}
 url.searchParams.delete(PAGE_AUTH_MARKER)
 url.searchParams.delete('auth')
 if(/^#[a-zA-Z0-9_-]{1,80}$/.test(record.hash||''))url.hash=record.hash
 browser.history.replaceState(browser.history.state,'',url.pathname+url.search+url.hash)
 if(!resumed||failed||!Number.isFinite(record.expires)||record.expires<=now||record.expires>now+TTL||!validAction(kind,record.action,locale))return null
 return record.action
}
