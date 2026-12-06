// Offline authoring only: no client data, arbitrary text or web-request TTS.
import { createHash } from 'node:crypto'
import { assessmentAudioItem,validAudioItem } from './assessment-audio.mjs'
import { findStudioVoice, buildStudioPayload, VOICE_STUDIO_MODEL } from '../mandala/voice-studio.mjs'
export const STANDARD_VOICE=Object.freeze({ru:'maya',en:'mark',es:'alisa'})
export const NEUTRAL_STYLE=Object.freeze({
 ru:'Нейтрально и спокойно прочитайте только точный текст. Естественный взрослый голос, без подсказок, акцента на ответах, комментариев или музыки.',
 en:'Read only the exact text in a calm neutral adult voice. No hints, emphasized answers, commentary or music.',
 es:'Lee solamente el texto exacto con voz adulta tranquila y neutral. Sin sugerencias, énfasis de respuestas, comentarios ni música.'
})
const hash=text=>createHash('sha256').update(text).digest('hex')
export function studioCandidate(item){
 if(!validAudioItem(item)||[...item.text].length>650||/[<>]/u.test(item.text))throw Error('UNSUPPORTED_AUDIO_TEXT')
 return {...item,voiceId:STANDARD_VOICE[item.locale],textHash:hash(item.text),reviewRequired:true}
}
export function canonicalCandidates(definitions){
 const rows=new Map()
 for(const def of definitions)for(const question of def.questions){
  const row=studioCandidate(assessmentAudioItem(def,question))
  const previous=rows.get(row.id)
  if(previous&&previous.textHash!==row.textHash)throw Error('QUESTION_ID_COLLISION')
  rows.set(row.id,row)
 }
 return [...rows.values()]
}
export function approvedCandidate(candidate,approval){
 if(!approval||approval.id!==candidate.id||approval.locale!==candidate.locale||approval.textHash!==candidate.textHash||
 approval.voiceId!==candidate.voiceId||approval.rightsApproved!==true||approval.modeApproved!==true||approval.providerApproved!==true||
 typeof approval.reviewer!=='string'||!approval.reviewer.trim())throw Error('AUDIO_APPROVAL_REQUIRED')
 return candidate
}
export function standardPayload(candidate){
 const row=studioCandidate(candidate)
 if(candidate.textHash!==row.textHash||candidate.voiceId!==row.voiceId)throw Error('STALE_AUDIO_CANDIDATE')
 const payload=buildStudioPayload({language:row.locale,voice:findStudioVoice(row.voiceId),text:row.text})
 payload.input[0].content[0].annotations[0].style=NEUTRAL_STYLE[row.locale]
 payload.store=false
 return payload
}
export function recordingCacheKey(candidate){
 return hash(JSON.stringify([VOICE_STUDIO_MODEL,candidate.locale,candidate.voiceId,NEUTRAL_STYLE[candidate.locale],candidate.textHash]))
}
