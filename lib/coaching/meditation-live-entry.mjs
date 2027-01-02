// Editorial route aliases only. They cannot grant provider access or change
// the account, consent, recovery, or protocol publication decision.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {boundariesLessons,boundariesTrial} from '../commerce/personal-boundaries-offer.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS,standardScenarioTopic} from './standard-scenario-public.mjs'
import {TAROT_SESSION_ID} from './coach-tarot-session-id.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-session.mjs'

export function createMeditationLiveEntries(rows,lookup=standardScenarioTopic){
 const aliases=new Map()
 for(const row of rows){
  if(typeof row?.id!=='string'||!/^[a-z][a-z0-9-]{1,55}$/.test(row.id)||
     typeof row?.target!=='string'||!/^module_[a-z0-9_]+_v[1-9][0-9]*$/.test(row.target)||aliases.has(row.id))
    throw Error('MEDITATION_LIVE_ALIAS_INVALID')
  aliases.set(row.id,row.target)
 }
 return function meditationLiveEntry(id,locale,coach){
  const target=aliases.get(id)||lookup(id)?.id
  if(!target||lookup(target)?.id!==target||!PUBLIC_COACH_PERSONA_IDS.includes(coach)||!['ru','en','es'].includes(locale))return null
  // Registry metadata can be localized to ES without admission to ES live.
  const href=lang=>'/'+lang+'/coaching/sessions?'+new URLSearchParams({coach,goalCourse:target})
  return Object.freeze({target,href:locale==='es'?null:href(locale),alternatives:locale==='es'?Object.freeze([href('en'),href('ru')]):null})
 }
}
export const meditationLiveEntry=createMeditationLiveEntries([{id:NEW_YEAR_DREAM_ID,target:NEW_YEAR_DREAM_LIVE_ID},{id:'tarot-session',target:TAROT_SESSION_ID}])

// Registered, exact lesson IDs, never a client-provided price or ordinal.
// This is presentation/navigation only; paid lessons must recheck server entitlement.
export const BOUNDARIES_VOICE_PROGRAM_ID='module-program-personal_boundaries-v1'
function registeredBoundariesLesson(id){
 const topic=boundariesLessons.includes(id)?standardScenarioTopic(id):null
 return topic?.program?.id===BOUNDARIES_VOICE_PROGRAM_ID&&topic.program.access==='personal-boundaries-v1'?topic:null
}
export function boundariesLessonVoiceEntry(id,locale,coach){
 return registeredBoundariesLesson(id)?meditationLiveEntry(id,locale,coach):null
}
// A retained title or group link cannot reactivate an unavailable lesson.
export function boundariesMenuLessonHref(entry,id,locale,coach){
 if(entry?.id!==BOUNDARIES_VOICE_PROGRAM_ID||entry.status||entry.available===false||!Array.isArray(entry.sessions))return null
 const matches=entry.sessions.filter(session=>session?.id===id)
 if(matches.length!==1||matches[0].available===false||matches[0].status)return null
 const href=boundariesLessonVoiceEntry(id,locale,coach)?.href
 return href&&matches[0].href===href?href:null
}
export function boundariesSessionPickerChoices(entry,locale,coach){
 if(entry?.id!==BOUNDARIES_VOICE_PROGRAM_ID||entry.status||entry.available===false||!Array.isArray(entry.sessions)||!['ru','en','es'].includes(locale))return null
 const labels=({ru:{trial:'Бесплатно',paid:'Требуется подтверждённая покупка курса · 20 USD'},en:{trial:'Free trial',paid:'Verified course purchase required · USD 20'},es:{trial:'Prueba gratuita',paid:'Compra verificada del curso · USD 20'}})[locale]
 return boundariesLessons.flatMap((id,i)=>{
  const topic=registeredBoundariesLesson(id)
  if(!topic||!entry.sessions.some(session=>session?.id===id))return []
  return [{id,title:(i+1)+'. '+topic.title[locale],href:boundariesMenuLessonHref(entry,id,locale,coach),duration:entry.duration,status:boundariesTrial(id)?labels.trial:labels.paid}]
 })
}

// Only current public editions are switch targets. A previous edition may
// still be present in the protocol registry for recovery of a saved session.
function listedTopic(id){
 const topic=standardScenarioTopic(id)
 if(!topic)return false
 if(!topic.program)return STANDARD_SCENARIO_GROUP.sessions.some(row=>row.id===id)
 if(topic.program.access==='personal-boundaries-v1')return Boolean(registeredBoundariesLesson(id))
 return topic.program.access==='free'&&STANDARD_PROGRAM_GROUPS.some(group=>group.id===topic.program.id)
}
export function hasVoicePracticeEntry(id) {
 return id===NEW_YEAR_DREAM_ID||id===NEW_YEAR_DREAM_LIVE_ID||id==='tarot-session'||id===TAROT_SESSION_ID||listedTopic(id)
}
export function standardVoicePracticeEntry(id,locale,coach) {
 return hasVoicePracticeEntry(id)?meditationLiveEntry(id,locale,coach):null
}

export function standardProgramChoices(entry,locale,coach){
 if(!entry?.id?.startsWith('module-program-'))return null
 if(entry.status||entry.available===false||entry.program?.available===false||!Array.isArray(entry.sessions))return []
 if(entry.id===BOUNDARIES_VOICE_PROGRAM_ID)return boundariesSessionPickerChoices(entry,locale,coach)??[]
 const group=STANDARD_PROGRAM_GROUPS.find(group=>group.id===entry.id&&group.access==='free')
 if(!group||!['ru','en'].includes(locale))return []
 return group.sessions.map(topic=>{
  const links=entry.sessions.filter(row=>row?.id===topic.id)
  const href=standardVoicePracticeEntry(topic.id,locale,coach)?.href
  const enabled=links.length===1&&!links[0].status&&links[0].available!==false&&href&&links[0].href===href
  return {id:topic.id,title:topic.number+'. '+topic.title[locale],duration:entry.duration,href:enabled?href:null}
 })
}

// The active-session header is a switch to the canonical live entry, not
// a visit to the local guided catalogue. Spanish remains guided-only.
// Server admission, consent, payments and transport remain authoritative.
export function nativeVoicePickerEntry(row,locale,coach){
 if(!row?.href||row.status||row.available===false||row.program?.available===false||row.id!==NEW_YEAR_DREAM_ID)return row
 const guided='/'+locale+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach='+encodeURIComponent(coach)
 if(row.href!==guided)return row
 const direct=standardVoicePracticeEntry(row.id,locale,coach)
 return direct?.href?{...row,href:direct.href}:row
}
