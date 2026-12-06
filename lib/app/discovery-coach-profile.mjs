// Lesson-specific coach, not a new persona or a change to assessment scoring.
export const DISCOVERY_COACH_IDS=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie'])
export const V13_DISCOVERY_COACHES=Object.freeze({
 'v13.1-l01':'mira','v13.1-l02':'harry','v13.1-l03':'sofia','v13.1-l04':'mira',
 'v13.1-l05':'sofia','v13.1-l06':'sofia','v13.1-l07':'sofia','v13.1-l08':'harry',
 'v13.1-l09':'genie','v13.1-l10':'genie','v13.1-l11':'mira','v13.1-l12':'merlin',
 'v13.1-l13':'max','v13.1-l14':'harry','v13.1-l15':'alex','v13.1-l16':'merlin'
})
export const v13DiscoveryCoach=id=>Object.hasOwn(V13_DISCOVERY_COACHES,id)?V13_DISCOVERY_COACHES[id]:null
const WELCOME={
 ru:title=>'Сегодня мы исследуем тему «'+title+'». Вы можете отвечать в своём темпе. Выбирайте ответы, которые подходят именно вам. Здесь нет правильных и неправильных ответов.',
 en:title=>'Today we will explore “'+title+'”. Take your time. Choose the answers that fit your experience. There are no right or wrong answers.',
 es:title=>'Hoy exploraremos «'+title+'». Responde a tu ritmo. Elige lo que mejor refleje tu experiencia. No hay respuestas correctas ni incorrectas.'
}
export function v13DiscoveryWelcome(lesson,locale){return WELCOME[locale]&&lesson?.title?.[locale]?WELCOME[locale](lesson.title[locale]):null}
export const DISCOVERY_WELLBEING_WELCOME='Мне интересно, как вы себя чувствовали в последнее время. Сегодня попробуем увидеть, что требует внимания, а что помогает вам восстанавливаться.'
export const DISCOVERY_AUDIO_EDITION='discovery-coach-v1'
// A long authored introduction may require multiple bounded Free TTS calls.
export function discoveryAudioParts(text){
 if(typeof text!=='string'||!text.trim()||text.length>2500)return []
 const chunks=[];let current=''
 for(const word of text.trim().split(/\s+/u)){
  if(word.length>400)return []
  if(current.length+word.length+1>400){chunks.push(current);current=word}
  else current+=(current?' ':'')+word
 }
 if(current)chunks.push(current)
 return chunks
}
export function discoveryCoachAudioHref({id,locale,coachId,part,hash}){
 if(typeof id!=='string'||id.length>220||!DISCOVERY_COACH_IDS.includes(coachId)||!['ru','en'].includes(locale)||!Number.isInteger(part)||part<0||part>15||!(/^[a-f0-9]{64}$/).test(hash||''))return null
 return '/api/coaching/discovery-audio?'+new URLSearchParams({edition:DISCOVERY_AUDIO_EDITION,id,locale,coach:coachId,part:String(part),hash}).toString()
}
