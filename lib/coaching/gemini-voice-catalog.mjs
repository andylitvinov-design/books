import {coachVoicePreferenceInstruction} from './coach-voice-preferences.mjs'
import {COACH_MODULE_REGISTRY,coachModuleVoiceLocaleAllowed} from './coach-module-admission.mjs'
import {getCoachModulePackage} from './coach-modules/public-index.mjs'
import {coachAudioDirection} from './coach-audio-profiles.mjs'
import {APPROVED_COACH_LIVE_VOICES,resolveCoachLiveVoice,coachVoiceNumericDirection,coachMeditationVoiceDirection,COACH_THERAPEUTIC_VOICE_VERSION} from './coach-live-voice-profiles.mjs'
import {coachSpeechStyleInstruction} from './coach-speech-style.mjs'
import {getCoachPresentation} from './persona-presentations.mjs'
import {getCoachPersona,localCoachText} from './persona-registry.mjs'

// Approved by the Holistic House owner on 2026-11-20; EN pairs swapped on 2026-11-24.
// These are voice ID selections, not certification of native-sounding RU/EN
// or authorization to activate Gemini providers, data processing, or spending.
// Spanish has not been selected and must not silently inherit the English voice.
export const APPROVED_GEMINI_VOICES = Object.freeze({
  ...APPROVED_COACH_LIVE_VOICES,
  meditations: Object.freeze({ru:'Algieba',en:'Algieba'}),
})

// Compatibility export; the owner-selected locale voices are authoritative.
export const GENIE_INITIAL_GEMINI_VOICE=APPROVED_GEMINI_VOICES.genie
export function approvedGeminiVoice(personaId,locale) {
  if(COACH_MODULE_REGISTRY.get(personaId))return COACH_MODULE_REGISTRY.voiceAllowed(personaId,locale)?APPROVED_GEMINI_VOICES[personaId]?.[locale]??null:null
  if(locale!=='ru' && locale!=='en')return null
  return APPROVED_GEMINI_VOICES[personaId]?.[locale] ?? (personaId==='genie'?GENIE_INITIAL_GEMINI_VOICE[locale]:null) ?? null
}

// Candidates are for opt-in preview/QA only; the owner-approved defaults above
// are the source of truth for each coaching persona and selected language.
export const GEMINI_COACH_VOICE_OPTIONS=Object.freeze({
  ...COACH_MODULE_REGISTRY.project(m=>COACH_MODULE_REGISTRY.voiceOptions(m.id)),
  mira:['Erinome','Gacrux','Sulafat','Vindemiatrix','Charon','Achird'],
  max:['Alnilam','Orus','Charon','Puck','Laomedeia','Fenrir','Zephyr'],
  sofia:['Vindemiatrix','Sulafat','Gacrux','Kore','Despina','Orus','Callirrhoe'],
  alex:['Enceladus','Alnilam','Charon','Orus','Iapetus','Aoede'],
  merlin:['Sadaltager','Algenib','Gacrux','Rasalgethi','Achernar','Algieba'],
  harry:['Achird','Orus','Puck','Leda','Fenrir'],
  genie:['Puck','Orus','Algieba','Algenib','Achird'],
  caesar:['Algenib','Alnilam'],
  lea:['Leda','Autonoe','Rasalgethi','Zephyr'],
  noah:['Achird','Callirrhoe','Puck','Aoede'],
  iris:['Zephyr','Laomedeia','Orus','Sulafat'],
  ray:['Algenib','Puck','Aoede','Sadachbia'],
})
export function coachGeminiVoiceOptions(personaId){
  if(COACH_MODULE_REGISTRY.get(personaId))return COACH_MODULE_REGISTRY.voiceOptions(personaId)
  return GEMINI_COACH_VOICE_OPTIONS[personaId]||GEMINI_COACH_VOICE_OPTIONS.mira
}
export function allowedGeminiCoachVoice(personaId,name){
  return Object.hasOwn(GEMINI_COACH_VOICE_OPTIONS,personaId)&&
    typeof name==='string'&&GEMINI_COACH_VOICE_OPTIONS[personaId].includes(name)
}

// Every approved public coach uses the same RU/EN voice as the recorded presentation.
// Preview candidates remain available for explicit auditions, not session overrides.
export function lockedCoachSessionVoice(personaId,locale){
  return Object.hasOwn(GEMINI_COACH_VOICE_OPTIONS,personaId)?approvedGeminiVoice(personaId,locale):null
}
export function selectGeminiCoachVoice(personaId,locale,selected){
  if(!coachModuleVoiceLocaleAllowed(personaId,locale))return null
  const options=coachGeminiVoiceOptions(personaId)
  return lockedCoachSessionVoice(personaId,locale)||(options.includes(selected)?selected:options[0])
}
export const MERLIN_VOCAL_DELIVERY='Warm, soft, mature male mentor voice; gentle resonant tone, relaxed articulation, slightly slower than ordinary conversation (approximately 90% of normal pace), short natural pauses, quietly attentive and grounded. Avoid a bright announcer, theatrical wizard voice, rushed delivery, dramatic gravel or exaggerated whispering.'

/** Shared recorded/turn TTS and duplex Live speech direction.
 * Preserve the existing style of recorded tracks. Character dialogue policy
 * independently controls vocabulary, empathy and interventions. */
export const MERLIN_RU_VOCAL_DELIVERY='Natural native Russian. Mature male mentor with a naturally low, deep, warm and resonant baritone; calm, slow, thoughtful and contemplative. Speak in short, gently connected phrases, with unhurried articulation, restrained pitch movement, soft descending endings and meaningful natural pauses. No forced gravel, theatrical wizard voice, whispering, bright announcer tone or rushing. Remain clearly intelligible and responsive to interruption.'

export function coachVocalDelivery(personaId,locale,voiceName,mode='coaching'){
  if(mode==='temple-meditation')return voiceName==='Callirrhoe'?coachAudioDirection(personaId,locale,mode):''
  if(mode==='meditation')return coachAudioDirection(personaId,locale,mode)
  const coachPackage=getCoachModulePackage(personaId)
  if(coachPackage?.kind==='new'){
    const authored=coachPackage.vocalDirection(locale,voiceName,mode)
    // A missing locale or unapproved voice stays unavailable. The fixed recorded
    // coaching direction is immutable; therapeutic turns also need shared consent and pacing.
    if(!authored||mode!=='therapy')return authored
    return [authored,coachAudioDirection(personaId,locale,mode)].filter(Boolean).join(' ')
  }
  const direction=coachAudioDirection(personaId,locale,mode)
  if(personaId==='merlin'&&locale==='ru'&&voiceName==='Algieba')return [MERLIN_RU_VOCAL_DELIVERY,direction].filter(Boolean).join(' ')
  if(direction){
    // Preserve the approved voice identity; old Merlin baseline only in Coaching.
    return personaId==='merlin'&&mode!=='therapy'?MERLIN_VOCAL_DELIVERY+' '+direction:direction
  }
  if(personaId==='merlin')return ({ru:'Natural native Russian. ',en:'Natural English. ',es:'Natural Spanish. '}[locale]||'')+MERLIN_VOCAL_DELIVERY
  if(personaId==='caesar'&&locale==='ru')return 'Native Russian, mature masculine gravelly baritone, calm authority and firm measured delivery; clear articulation, restrained emphasis, natural pauses, never harsh toward the listener or shouted'
  if(personaId==='caesar'&&locale==='en')return 'Native English, mature masculine firm resonant voice, measured pace, calm authority and precise articulation; restrained expressive pauses, no shouting, no commands or theatrical exaggeration'
  if(personaId==='genie'&&locale==='ru'&&voiceName==='Puck')return 'Natural native Russian, youthful confident male adventurer, playful warmth, audible smile, elegant light irony and lively natural rhythm; never shout or exaggerate'
  if(personaId==='genie'&&locale==='en'&&['Orus','Achird'].includes(voiceName))return 'Natural English, charismatic confident young adult male adventurer, playful warmth, audible smile and light theatrical wit; never shout or exaggerate'
  return locale==='ru'?'Natural clear Russian speech, calm conversational pace':locale==='es'?'Natural clear Spanish speech, calm conversational pace':'Natural clear English speech, calm conversational pace'
}

// Live-only correction: the approved English presentation MP3 remains immutable.
// Numeric pace and pauses are provider guidance, never guaranteed DSP controls.
export const MERLIN_EN_LIVE_DELIVERY='ENGLISH MERLIN LIVE VOICE CONTINUITY: retain the approved Algenib identity and the grounded, low, warm, mature resonance of the welcome. Use a naturally lightly textured, slightly husky baritone, without artificial growling, breathy whispering, strain or theatrical gravel. Keep the vocal energy comfortably audible and steady, not fading away. Speak deliberately with meaningful natural pauses between thoughts. Follow the numeric voice profile. Keep pitch movement restrained and endings gently descending. Sustain that delivery after the greeting, throughout all later replies and after reconnecting. Give shorter, thoughtful replies instead of compressing more words into the remaining time; do not speed up as the timer runs down. Leave genuine space for listening; never fill silence or override interruption, consent, safety or the session deadline.'

// RU-only Live direction. Keep the approved archived presentation unchanged.
// The explicit numeric target supersedes the generic shared coaching/therapy profile.
export const MERLIN_RU_LIVE_DELIVERY='RUSSIAN MERLIN LIVE VOICE CONTINUITY: retain the approved Algieba identity and the low, deep, warm, naturally textured mature male resonance of the Russian welcome. Speak native Russian in a grounded, thoughtful, attentive and discerning manner, with quiet confidence and a soft descending cadence. Follow the numeric voice profile, with deliberate phrasing and meaningful natural pauses between thoughts. Let the listener hear each word clearly; avoid quick bright speech, high pitch, forced gravel, whispering, theatrical exaggeration or artificial vocal strain. Maintain the same measured timbre, articulation and pauses throughout every reply, after the opening and after reconnecting. Keep replies concise, one thought or question at a time, rather than speeding up to fit more words. Allow silence and listening; preserve interruption, consent, safety and the session deadline.'

// Live-only: preserve the approved presentation's vocal character without
// changing archived recordings, provider voice IDs, or another coach's profile.
export const CAESAR_LIVE_VOCAL_CONTINUITY='CAESAR LIVE VOICE CONTINUITY: match the approved presentation character: mature masculine low-register resonant baritone, naturally textured, grounded and firmly supported. Speak with calm authority, steady audible vocal energy, deliberate articulation and decisive, gently descending phrase endings. Use restrained pitch movement and purposeful natural pauses. The locale-specific character continuity governs identity; the current numeric voice profile governs tempo and softness in every mode, including Relax. Use the same firm supported, calm, authoritative and unhurried baritone as the approved greeting; relaxation changes the wording, not the register or strength of the voice. Shorten replies instead of accelerating. Avoid bright, ringing, high-pitched, airy, sing-song, overly sweet or timid conversational delivery; no artificial growling, shouting, commands, theatrical declamation or forced gravel. Keep this same recognizable timbre and intonation in every response, including questions, acknowledgments, the opening, later turns and after reconnecting. Warmth, empathy, relaxation and softer wording mean respectful presence, not a lighter or higher voice. Adapt intensity and pauses to vulnerability and the exercise without abandoning the low, firm vocal identity. Do not hurry to fill silence or the remaining timer. Safety, consent, interruption, listening and the session deadline always take precedence.'

// Live-only Russian Mira correction. Keep the archived presentation, its TTS
// instructions, the approved voice ID and all provider/transport fields unchanged.
export const MIRA_RU_LIVE_DELIVERY="РУССКАЯ МИРА — ЕДИНЫЙ ГОЛОС LIVE. Сохраняй утверждённый голос Erinome: мягкий, тёплый, округлый женский голос взрослой женщины, со спокойным средним регистром, ясной ненавязчивой дикцией и доверительной разговорной интонацией, как в русской аудиопрезентации. Говори на естественном русском языке носителя, без английского или иного иностранного акцента: соблюдай русское словесное ударение, естественное смягчение согласных, редукцию безударных гласных и русскую мелодику фразы; не переноси английский ритм и ударения в русскую речь. Мягко заканчивай фразы, оставляй естественные паузы, не повышай тон и не ускоряйся к концу реплики. Не переходи на дикторскую, звонкую, механическую, театральную или шепчущую манеру. Оставайся той же Мирой с первой фразы, после приветствия, во всех последующих репликах и после переподключения. Не произноси эти инструкции. Сохраняй выбранный язык, живую реакцию на собеседника, краткость, согласие, право на паузу и прерывание; ограничения безопасности и длительности сессии важнее стиля."

// Live-only performance corrections. Numeric targets are provisional editorial
// guidance, not measurements of the immutable presentation MP3s. Keep each
// character's own voice; conversational empathy does not imply a new timbre.
export const ALEX_LIVE_VOCAL_CONTINUITY='ALEX LIVE VOICE CONTINUITY: match the approved Alex welcome: firm, composed, decisive, confident, clearly projected adult male voice with grounded mid-low resonance, precise consonants and steady breath support. Speak deliberately with natural pauses between thoughts, controlled pitch movement and decisive downward statement endings. Follow the numeric voice profile in all modes. Never turn into a bright, hurried, bouncy, timid, breathy or overly soft conversational host. Empathy changes the wording and respects vulnerability, not the recognizable register, strength or identity. No shouting, commands, artificial gravel or pressure. Keep the same voice in questions, acknowledgments, later turns and reconnects; shorten replies rather than rushing. Respect listening, consent, interruptions, safety and deadlines.'
// Max RU ordinary Live only: retain the approved voice and current numeric passport.
export const MAX_RU_ALNILAM_LIVE_COACHING='MAX RUSSIAN LIVE COACHING DIRECTION: preserve the recognizable Alnilam voice and natural Russian stress. Use athletic, grounded masculine energy, compact resonant phrases, precise consonants, confident downward endings and vivid controlled emphasis on meaningful decisions and action verbs. Keep the existing numeric voice profile and natural rhythmic pauses; energy means clear support and varied emphasis, not increased speed or volume. Shorten phrases rather than rush. Never shout, growl, bark commands or pressure the listener. Remain responsive to interruptions, allow a complete answer and maintain this delivery after the greeting and reconnects.'
const LIVE_PRESENTATION_CHARACTER=Object.freeze({
 mira:'Warm, rounded, gently unhurried and clearly audible; avoid a bright announcer or whisper.',
 max:'Firm, grounded mid-low resonance; steady projected energy, crisp decisive articulation and downward statement endings. Warmth without fading or breathiness; no rushing, shouting or pressure.',
 sofia:'Mature, dignified, velvety and warm, with measured flowing phrases and supported audible resonance; avoid breathy fading or excessive pitch excursions.',
 harry:'Friendly, youthful, sincere and grounded; retain natural approachable rhythm and audible smile without racing or cartoon-like excitement.',
 genie:'Charismatic, playful, warm and resonant; use varied but deliberate phrases, a supported voice and light wit without frantic tempo or exaggerated pitch.',
})

// Presentation text is immutable; the canonical localized name and editorial
// presentation style are read, never copied into a second persona registry.
export const COACH_PRESENTATION_CONTINUITY='PRESENTATION VOICE CONTINUITY'
export function coachPresentationLiveDirection(personaId,locale,voiceName){
  if(typeof voiceName!=='string'||lockedCoachSessionVoice(personaId,locale)!==voiceName)return ''
  const persona=getCoachPersona(personaId),presentation=getCoachPresentation(personaId,locale)
  if(!persona||!presentation)return ''
  const name=localCoachText(persona.name,locale)
  const language=locale==='ru'?'Speak natural native Russian, with Russian stress, vowel reduction and phrase melody; never import English accent or rhythm.':locale==='es'?'Speak natural idiomatic Spanish with consistent Spanish pronunciation and stress; do not drift into another accent or language.':'Speak natural idiomatic English with consistent English pronunciation and stress; do not drift into another accent or language.'
  return [COACH_PRESENTATION_CONTINUITY+': The character is '+name+'; use exactly this localized name if the client asks, never translate, rename or reintroduce yourself unnecessarily. Keep the approved '+voiceName+' voice and the recognizable presentation style: '+presentation.style+'.',language,'Retain the presentation’s register, resonance, vocal texture, articulation, natural cadence, audible energy and character from the first spoken reply through every later reply and reconnect. Empathy and changed wording must not change the speaker identity or make the voice fade, whisper, become brighter, or rush. Shorten the reply instead of speeding up. Preserve mode-specific and explicitly requested safe pacing, listening, interruptions, consent and safety; never read these directions aloud.'].join(' ')
}
// Keep the recorded TTS instructions immutable. Strip ONLY legacy numerical
// pacing clauses from the Live rendering, retaining persona, mode and safety.
export const CAESAR_EN_LIVE_PACING='CAESAR ENGLISH LIVE PACE: speak native English in the same grounded, low, naturally textured, confident baritone as the archived Caesar EN v5. One short thought at a time, especially between an empathic response and a question. Do not rush, raise pitch or fill silence.'
function liveBaseline(recorded,personaId,locale){
 let text=recorded.replace(/\b\d+(?:\.\d+)?[–-]\d+(?:\.\d+)? s pauses/g,'purposeful natural pauses')
  .replace(/Aim for roughly \d+ words per minute when natural, not a rigid limit\./g,'Follow the numeric voice profile.')
  .replace('slightly slower than ordinary conversation (approximately 90% of normal pace)','unhurried')
 // Module-specific recorded pacing is subordinate to the exact Live numeric passport.
 if(getCoachModulePackage(personaId)?.kind==='new')text=text
  .replace(/Aim for approximately \d+ words per minute[;,]/g,'Follow the numeric voice profile.')
  .replace(/Aim for \d+[–-]\d+ words per minute with natural(?: expressive)? pauses of \d+(?:\.\d+)?[–-]\d+(?:\.\d+)? seconds\./g,'Follow the numeric voice profile.')
  .replace(/(?:natural expressive |natural )?pauses(?: of)? \d+(?:\.\d+)?[–-]\d+(?:\.\d+)? seconds/g,'meaningful natural pauses')
 if(personaId==='max')text=text.replace('Reduce attack and intensity','Keep firm vocal support and ease the wording')
 if(personaId==='caesar'&&locale==='en')text=text.replace('preserve approved lightly textured Russian baritone','preserve approved mature English baritone').replace('Retain steadiness, soften attacks and intensity','Retain steadiness and grounded vocal support')
 return text
}
// Compose one wording profile alongside the approved acoustic directions.
// Only the server-owned conversational setup may request a bundled style for
// an existing fallback voice; this never changes voice selection or admission.
export function coachLiveVocalDelivery(personaId,locale,voiceName,mode='coaching',stored=null,{includeSpeechStyle=true,fallbackSpeechStyle=false,voicePreferences=null}={}){
 const recorded=coachVocalDelivery(personaId,locale,voiceName,mode)
 const selected=resolveCoachLiveVoice(personaId,locale,voiceName,stored)
 const speechStyle=includeSpeechStyle&&(selected||fallbackSpeechStyle)?coachSpeechStyleInstruction(personaId,locale,mode,selected?.source==='database-verified'?stored:null):''
 if(!selected)return [recorded,speechStyle].filter(Boolean).join(' ')
 const baseline=liveBaseline(recorded,personaId,locale)
 const continuity=coachPresentationLiveDirection(personaId,locale,voiceName)
 const character=continuity?LIVE_PRESENTATION_CHARACTER[personaId]:''
 const special=personaId==='max'&&locale==='ru'&&voiceName==='Alnilam'&&mode==='coaching'?MAX_RU_ALNILAM_LIVE_COACHING:personaId==='alex'?ALEX_LIVE_VOCAL_CONTINUITY:personaId==='mira'&&locale==='ru'?MIRA_RU_LIVE_DELIVERY:personaId==='caesar'?[CAESAR_LIVE_VOCAL_CONTINUITY,locale==='en'?CAESAR_EN_LIVE_PACING:''].join(' '):personaId==='merlin'?(locale==='ru'?MERLIN_RU_LIVE_DELIVERY:MERLIN_EN_LIVE_DELIVERY):''
 return [baseline,continuity,character,special,coachVoiceNumericDirection(selected,mode,voicePreferences),speechStyle,coachVoicePreferenceInstruction(voicePreferences),mode==='therapy'?COACH_THERAPEUTIC_VOICE_VERSION+': '+"THERAPEUTIC LIVE DELIVERY — from the very first greeting, every acknowledgement, question, explanation, correction, return and closing, including reconnects. Maintain the selected character's natural register, resonance, accent and recognizable timbre; use comfortably supported, warmer, rounded, deeper-resonant speech within that register, never artificial pitch lowering, breathy whispering or seduction. Ease the attack of consonants, use gentle descending contours and clearly separate complete thoughts with the profile's meaningful pauses. Speak one short complete thought at a time; wait for the listener and do not rush into the next question. The therapy numeric profile and this gentle delivery override conflicting ordinary character cadence, enthusiasm, presentation tempo or account preference. Do not speed up when time is short; use fewer optional words. Do not pad with sound, force silence or delay responding to actual speech. In a consented guided practice the distinct MEDITATION profile takes precedence; return to therapy before feedback. Respect authored scenario, evidence, safety, consent, refusal and deadline; never claim a therapeutic outcome.":'',coachMeditationVoiceDirection(selected,mode)].filter(Boolean).join(' ')
}
