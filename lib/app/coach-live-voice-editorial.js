import 'server-only'
import {transaction} from './database.js'
import {coachLiveVoiceProfile,normalizeStoredCoachLiveVoice} from '../coaching/coach-live-voice-profiles.mjs'
import {resolveCoachSpeechStyle} from '../coaching/coach-speech-style.mjs'
// A release is pinned in code. A database row can supply it only when its
// exact version, approved ID and every reviewed value match. An unavailable
// editorial database never substitutes another voice or breaks an existing call.
export async function readPublishedCoachLiveVoice(config,actor,personaId,locale){
 const expected=coachLiveVoiceProfile(personaId,locale)
 if(!config||!actor?.id||expected?.admission!=='approved-live')return null
 try{
  const row=await transaction(config,actor,async db=>{
   await db.query("set local statement_timeout='1200ms'")
   return (await db.query("select voice_profile_key,provider_voice_ref,editorial_status,safe_config->'liveDelivery' as profile,safe_config->'liveMeditation' as meditation,safe_config->'liveSpeechStyle' as speech_style from app_private.coaching_voice_profiles where voice_profile_key=$1 and provider_kind='approved_external' and provider_key='gemini' and supported_locales=array[$2::text]",[expected.profileKey,locale])).rows[0]
  })
  const selection=normalizeStoredCoachLiveVoice(row,personaId,locale)
  return selection?Object.freeze({...selection,speechStyle:resolveCoachSpeechStyle(selection.profile,row.speech_style)}):null
 }catch{return null}
}
