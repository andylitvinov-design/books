import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'

// Canonical public destinations only. Re-read the authenticated owner's
// history on return. Never carry a draft ID or grant access via OAuth state.
export function coachChatPath(locale,coachId=null){
 if(!['ru','en','es'].includes(locale))return null
 if(coachId===null)return '/'+locale+'/app/messages?section=chats'
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coachId))return null
 return '/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coachId)+'&entry=written-chat'
}
export function isCoachChatPath(path,locale){
 if(typeof path!=='string')return false
 if(path===coachChatPath(locale))return true
 const match=/^\/(?:ru|en|es)\/coaching\/sessions\?coach=([a-z0-9_-]+)&entry=written-chat$/.exec(path)
 return Boolean(match&&path===coachChatPath(locale,match[1]))
}
