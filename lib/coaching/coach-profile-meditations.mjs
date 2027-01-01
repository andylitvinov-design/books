// Original authored public tracks; visitor input and substitute voices are excluded.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {approvedGeminiVoice,coachVocalDelivery} from './gemini-voice-catalog.mjs'
import {coachAudioDirection} from './coach-audio-profiles.mjs'
import {PROFILE_MEDITATION_SCRIPTS as tracks} from './coach-profile-meditation-scripts.mjs'
import {templeRecording} from './egyptian-temple-recording.mjs'
import {guidedProfileTrack,guidedScenarioTrackIds,guidedScenarioByTrack,guidedDirectorPlan} from './guided-scenario-runtime.mjs'

export const PROFILE_MEDITATION_EDITION='profile-meditation-v2'
export const PROFILE_MEDITATION_AUDIO_REVISION='recorded-meditation-v1-pcm-gaps-v1'
export const PROFILE_MEDITATION_GAPS_SECONDS=Object.freeze([12,15,3])
// 6 s / minimum encoder tempo 0.8 = 7.5 s maximum gap between stanzas.
export const TEMPLE_GAPS_SECONDS=Object.freeze([6,6,3])
export function profileMeditation(locale,coach,id='rest-01'){
 const index=['ru','en','es'].indexOf(locale)
 if(index<0||!Object.hasOwn(tracks,coach))return null
 const lesson=id==='rest-01'?null:guidedProfileTrack(locale,coach,id)
 if(id!=='rest-01'&&!lesson)return null
 const [title,...segments]=lesson?[lesson.title,...lesson.segments]:tracks[coach][index]
 const voice=PUBLIC_COACH_PERSONA_IDS.includes(coach)&&['ru','en'].includes(locale)&&approvedGeminiVoice(coach,locale)
 const href=voice?'/api/coaching/profile-meditation/'+locale+'/'+coach+'/'+id+'?edition='+PROFILE_MEDITATION_EDITION:null
 const row=lesson&&guidedScenarioByTrack(id,locale,coach)
 const plan=row&&guidedDirectorPlan(row.id,locale,coach,href)
 // Optional recorded guidance is pinned to the specific manifest edition.
 // New programs retain their own profile, voice, track and source.
 const temple=lesson&&(templeRecording(lesson,locale,plan)||lesson.temple)
 const audioHref=temple?.recording?(voice==='Callirrhoe'?plan.phases[3].href:null):href
 return {id,title,body:segments.join('\n\n'),segments,durationRangeSeconds:[120,180],...(lesson?{temple}:{}),audioHref}
}
export function profileMeditations(locale,coach){const track=profileMeditation(locale,coach);return track?[track,...guidedScenarioTrackIds(coach).map(id=>profileMeditation(locale,coach,id)).filter(Boolean)]:[]}
// Only the server-selected lesson supplies text. A part selector cannot be
// combined with an ordinary profile track or smuggle in a fourth clip.
export function profileMeditationPart(locale,coach,id,part=null){
 const item=profileMeditation(locale,coach,id)
 if(!item||part===null)return item
 if(!item.temple?.recording||!['opening','return'].includes(part))return null
 const segments=part==='opening'?item.temple.recording.opening:[item.temple.recording.closing]
 return {...item,segments,body:segments.join('\n\n'),durationRangeSeconds:part==='return'?[30,45]:[120,180],
  audioHref:item.audioHref?item.audioHref+'&part='+part:null}
}
export function profileMeditationVoiceDirection(coach,locale,voiceName,temple=false){
 if(temple)return coach==='cleopatra'&&approvedGeminiVoice(coach,locale)===voiceName&&voiceName==='Callirrhoe'
  ?coachVocalDelivery(coach,locale,voiceName,'temple-meditation'):null
 const track=profileMeditation(locale,coach)
 return track?.audioHref&&approvedGeminiVoice(coach,locale)===voiceName?coachAudioDirection(coach,locale,'meditation'):null
}
