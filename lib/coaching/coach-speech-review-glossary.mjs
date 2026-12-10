// Public editorial spelling hints only. Never derive this from client history.
const glossaries=Object.freeze({
 ru:'Коучинг, психотерапия, психосоматика, системные расстановки, архетип, эмоциональная регуляция, телесная осознанность, когнитивный диссонанс, гомеопатия, Рейки, бизнес-стратегия, медитация.',
 en:'Coaching, psychotherapy, psychosomatic, systemic constellations, archetype, emotional regulation, somatic awareness, cognitive dissonance, homeopathy, Reiki, business strategy, meditation.',
 es:'Coaching, psicoterapia, psicosomática, constelaciones sistémicas, arquetipo, regulación emocional, conciencia corporal, disonancia cognitiva, homeopatía, Reiki, estrategia empresarial, meditación.'
})
// Only the optional speech-review lane, not Basic dictation, Video Studio or Ali.
// The clip filename is a routing convention (not an authorization boundary).
// The caller must still pass the existing server-side auth, consent and quota gates.
export function coachSpeechReviewGlossary({purpose,textOnly,filename,language,enabled}={}){
 if(enabled!==true||purpose!=='my_coach'||textOnly!==true||filename!=='coach-review.wav')return ''
 return Object.hasOwn(glossaries,language)?glossaries[language]:''
}

// The V1 public glossary is immutable for an admitted token and reconnects.
// Future changes to these terms must use a new profile, retaining V1.
export const NATIVE_ASR_VOCABULARY_V1='hh-native-asr-vocabulary-v1'
export const NATIVE_ASR_VOCABULARY_HEADER='x-hh-native-asr-vocabulary'
export function nativeAsrVocabulary(locale,profile=null){
 if(profile===null)return null
 if(profile!==NATIVE_ASR_VOCABULARY_V1||!Object.hasOwn(glossaries,locale))throw Error('GEMINI_LIVE_SETUP_INVALID')
 return glossaries[locale].replace(/\.$/u,'').split(', ')
}
export function selectNativeAsrVocabulary(enabled,capability){
 return enabled==='true'&&capability===NATIVE_ASR_VOCABULARY_V1?NATIVE_ASR_VOCABULARY_V1:null
}
