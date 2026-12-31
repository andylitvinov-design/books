// Editorial route aliases only. They cannot grant provider access or change
// the account, consent, recovery, or protocol publication decision.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {DREAMS_PROGRAM,standardScenarioTopic} from './standard-scenario-public.mjs'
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

// Exact public aliases for these two voice-first practices. This grants no session access.
export function hasVoicePracticeEntry(id) {
 return id === NEW_YEAR_DREAM_ID || id === NEW_YEAR_DREAM_LIVE_ID || standardScenarioTopic(id)?.slug==='new_year_dream_live' || id === 'tarot-session' || id === TAROT_SESSION_ID
}
export function standardVoicePracticeEntry(id,locale,coach) {
 const dreamsLesson=DREAMS_PROGRAM?.sessions.some(session=>session.id===id)===true
 return hasVoicePracticeEntry(id)||dreamsLesson?meditationLiveEntry(id,locale,coach):null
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
