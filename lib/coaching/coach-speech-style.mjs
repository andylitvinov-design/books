// Versioned editorial delivery only: no voice selection, new behaviour score,
// provider control, account preference, session progression or data storage.
export const COACH_SPEECH_STYLE_VERSION='hh-coach-speech-style-20261209-v1'
const styles=Object.freeze({
 mira:Object.freeze(['connected','gentle','reflective']),
 sofia:Object.freeze(['connected','nuanced','reflective']),
 max:Object.freeze(['crisp','lively','direct']),
 alex:Object.freeze(['crisp','restrained','direct']),
 merlin:Object.freeze(['reflective','restrained','reflective']),
 harry:Object.freeze(['connected','lively','direct']),
 genie:Object.freeze(['connected','nuanced','flowing']),
 caesar:Object.freeze(['measured','restrained','direct']),
 carmen:Object.freeze(['connected','lively','flowing']),
 cleopatra:Object.freeze(['measured','nuanced','reflective'])
})
const neutral=Object.freeze(['connected','nuanced','flowing'])
const phrasing=Object.freeze({connected:'Connect related thoughts naturally; vary sentence length with meaning.',crisp:'Use clear, distinct thoughts without sounding clipped or reciting a list.',reflective:'Let a thoughtful observation unfold naturally, without a long monologue.',measured:'Use deliberate, coherent phrasing without a rigid sentence template.'})
const emphasis=Object.freeze({gentle:'Use gentle, audible emphasis on the significant detail.',nuanced:'Vary emphasis subtly with the actual meaning of the exchange.',lively:'Use natural conversational emphasis when welcomed, not a performance.',restrained:'Use understated but audible emphasis; do not flatten the speech.'})
const transitions=Object.freeze({reflective:'Let reflection lead naturally into a relevant question or silence.',direct:'Move clearly from the response to a useful question or clarification, without interrogation.',flowing:'Connect the response and the next topic naturally, without scripted transitions.'})

// This metadata is scoped to the already resolved immutable voice passport.
// Editorial-only records can be prepared; they cannot authorize Live.
export function coachSpeechStyleRecord(profile){
 if(!profile||typeof profile.profileKey!=='string'||typeof profile.version!=='string'||typeof profile.personaId!=='string'||!['ru','en','es'].includes(profile.locale))return null
 const [sentenceFlow,expressiveEmphasis,transitionStyle]=Object.hasOwn(styles,profile.personaId)?styles[profile.personaId]:neutral
 return Object.freeze({version:COACH_SPEECH_STYLE_VERSION,profileKey:profile.profileKey,profileVersion:profile.version,personaId:profile.personaId,locale:profile.locale,sentenceFlow,expressiveEmphasis,transitionStyle})
}
export function resolveCoachSpeechStyle(profile,stored=null){
 if(profile?.admission!=='approved-live')return null
 const record=coachSpeechStyleRecord(profile)
 if(!record)return null
 const keys=Object.keys(record)
 const verified=stored!==null&&typeof stored==='object'&&!Array.isArray(stored)&&Object.keys(stored).length===keys.length&&keys.every(k=>Object.hasOwn(stored,k)&&stored[k]===record[k])
 // Always return the release-owned immutable record, not arbitrary DB text.
 return Object.freeze({source:verified?'database-verified':'release-pinned',record})
}
export function coachSpeechStyleDirection(profile,mode='coaching',stored=null){
 const selected=resolveCoachSpeechStyle(profile,stored)
 if(!selected)return ''
 const {record:r}=selected
 const tone=mode==='therapy'?'In therapy, keep the delivery especially gentle and clear. ':''
 return 'LIVE SPEECH STYLE '+r.version+': '+phrasing[r.sentenceFlow]+' '+emphasis[r.expressiveEmphasis]+' '+transitions[r.transitionStyle]+' '+tone+'These are delivery preferences, not a new speaking turn or a word quota. Respect the client’s stated preferences; soften emphasis when difficulty is expressed, and answer direct questions or listen without forcing emotional reflection. Preserve the approved voice, numeric pace, consented meditation mode, scenario questions, client boundaries, safety and protocol authority. Never read these directions aloud.'
}
