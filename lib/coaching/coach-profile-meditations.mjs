// Original authored public tracks; visitor input and substitute voices are excluded.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {approvedGeminiVoice} from './gemini-voice-catalog.mjs'
import {coachAudioDirection} from './coach-audio-profiles.mjs'
import {PROFILE_MEDITATION_SCRIPTS as tracks} from './coach-profile-meditation-scripts.mjs'
import {guidedProfileTrack,guidedScenarioTrackIds} from './guided-scenario-runtime.mjs'

export const PROFILE_MEDITATION_EDITION='profile-meditation-v2'
export const PROFILE_MEDITATION_AUDIO_REVISION='recorded-meditation-v1-pcm-gaps-v1'
export const PROFILE_MEDITATION_GAPS_SECONDS=Object.freeze([12,15,3])
export function profileMeditation(locale,coach,id='rest-01'){
 const index=['ru','en','es'].indexOf(locale)
 if(index<0||!Object.hasOwn(tracks,coach))return null
 const lesson=id==='rest-01'?null:guidedProfileTrack(locale,coach,id)
 if(id!=='rest-01'&&!lesson)return null
 const [title,...segments]=lesson?[lesson.title,...lesson.segments]:tracks[coach][index]
 const voiceAvailable=PUBLIC_COACH_PERSONA_IDS.includes(coach)&&['ru','en'].includes(locale)&&!!approvedGeminiVoice(coach,locale)
 return {id,title,body:segments.join('\n\n'),segments,durationRangeSeconds:[120,180],...(lesson?{temple:lesson.temple}:{}),audioHref:voiceAvailable?'/api/coaching/profile-meditation/'+locale+'/'+coach+'/'+id+'?edition='+PROFILE_MEDITATION_EDITION:null}
}
export function profileMeditations(locale,coach){const track=profileMeditation(locale,coach);return track?[track,...guidedScenarioTrackIds(coach).map(id=>profileMeditation(locale,coach,id)).filter(Boolean)]:[]}
export function profileMeditationVoiceDirection(coach,locale,voiceName){
 const track=profileMeditation(locale,coach)
 return track?.audioHref&&approvedGeminiVoice(coach,locale)===voiceName?coachAudioDirection(coach,locale,'meditation'):null
}
