import {coachChannelHref} from '../coaching/goal-entry-link.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'

// Canonical public destinations only. Re-read the authenticated owner's
// history on return. Never carry a draft ID or grant access via OAuth state.
export function coachChatPath(locale,coachId=null){
 if(!['ru','en','es'].includes(locale))return null
 if(coachId===null)return '/'+locale+'/app/messages?section=chats'
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coachId))return null
 return coachChannelHref('/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coachId))
}
