// Immutable public guidance: never interpolate an answer, user name or session data.
import {NEW_YEAR_DREAM_RELEASE} from './new-year-dream-session.mjs'
import {APPROVED_COACH_LIVE_VOICES,resolveCoachLiveVoice,coachMeditationVoiceProfile} from './coach-live-voice-profiles.mjs'
export const DREAM_RECORDED_VOICE_VERSION='dream-narration-20261209-v2'
const guidance=Object.freeze({
 ground:['Устройтесь удобно. Почувствуйте опору стула и пола. Не меняйте дыхание специально. Если приятно, представьте спокойное место, в котором можно быть собой. Оставайтесь здесь, замечая свет, звуки или обычный предмет рядом.','Settle comfortably. Notice the chair and floor. Let breathing remain natural. If it feels pleasant, imagine a peaceful place where you can be yourself, or notice an ordinary object nearby. Stay with this support.','Póngase cómodo. Note la silla y el suelo. Deje que la respiración sea natural. Si le agrada, imagine un lugar tranquilo donde pueda ser usted mismo, o note un objeto cercano. Permanezca con ese apoyo.'],
 archetype:['Пусть нужное качество обретёт образ — человека, символа, животного или просто слова. Можно представить встречу на лесной тропе, в саду или в знакомом месте. Вы сами выбираете расстояние. Ничего не нужно видеть обязательно.','Let the quality you need take the form of a person, a symbol, an animal or a word. You might meet it on a path, in a garden or somewhere familiar. Choose the distance yourself. No image is required.','Deje que la cualidad que necesita tome la forma de una persona, un símbolo, un animal o una palabra. Puede encontrarla en un sendero, un jardín o un lugar familiar. Elija la distancia. No es necesario visualizar nada.'],
 resource:['Вспомните своё желание. Какое качество могло бы поддержать ваш следующий шаг? Представьте, что образ предлагает вам слово, жест, предмет или напоминание. Возьмите только то, что подходит. Останьтесь с этим ощущением.','Recall your wish. What quality might support your next step? Imagine that the image offers a word, gesture, object or reminder. Take only what feels right. Stay with this impression.','Recuerde su deseo. ¿Qué cualidad podría apoyar el siguiente paso? Imagine que la imagen ofrece una palabra, un gesto, un objeto o un recordatorio. Tome solo lo que le resulte adecuado. Permanezca con esa impresión.'],
 embody:['Если комфортно, почувствуйте, как выбранное качество отражается в положении тела. Можно чуть расправить плечи или просто почувствовать стопы. Дышите как обычно. Не нужно усиливать ощущение или добиваться какого-либо состояния.','If comfortable, notice how the chosen quality shows up in your posture. You might gently adjust your shoulders or simply notice your feet. Breathe normally. There is no need to intensify the feeling or reach a particular state.','Si le resulta cómodo, observe cómo la cualidad elegida se refleja en su postura. Puede ajustar suavemente los hombros o notar los pies. Respire normalmente. No necesita intensificar la sensación ni alcanzar un estado concreto.'],
 future:['Представьте один возможный день наступающего года. В нём вы делаете что-то маленькое, но важное для желания. Заметьте обстановку, свой выбор и доступную поддержку. Это возможный путь, а не предсказание. Затем постепенно вернитесь к настоящему.','Imagine one possible day in the coming year. You do something small but meaningful for your wish. Notice the setting, your choice and available support. This is a possible path, not a prediction. Gradually return to the present.','Imagine un día posible del año que viene. Realiza algo pequeño pero significativo para su deseo. Note el entorno, su elección y el apoyo disponible. Es un camino posible, no una predicción. Vuelva gradualmente al presente.']
})
export function dreamGuideText(locale,stage){const i=['ru','en','es'].indexOf(locale);return i>=0&&Object.hasOwn(guidance,stage)?guidance[stage][i]:null}
// Shared recorded-cue adapter; only admitted coach/locale and fixed public text.
export function createInteractiveGuidedNarration({release,slidePrefix,guideText,stages,version,cachePrefix='guided-practice-v1-'}){
 if(!/^[a-z][a-z0-9-]{1,95}$/.test(release)||!(/^[a-z][a-z0-9-]*-$/.test(slidePrefix))||!Array.isArray(stages)||!stages.length||new Set(stages).size!==stages.length||stages.some(id=>!(/^[a-z][a-z0-9-]*$/.test(id)))||typeof guideText!=='function')throw Error('SCENARIO_MODULE_INVALID')
 const authoredStages=Object.freeze(stages.slice())
 const trackFor=(locale,coach,stage)=>{
 const text=authoredStages.includes(stage)?guideText(locale,stage):null,voiceName=Object.hasOwn(APPROVED_COACH_LIVE_VOICES,coach)?APPROVED_COACH_LIVE_VOICES[coach]?.[locale]:null
 if(typeof text!=='string'||!text.trim()||text.length>500||!voiceName||!['ru','en'].includes(locale))return null
 const slide=slidePrefix+stage
 return {edition:release,slide,voiceName,text,href:'/api/coaching/practice-audio/'+locale+'/'+coach+'/'+slide+'?edition='+release}
}
function resolve(locale,coach,slide,edition){
 if(edition!==release||typeof slide!=='string'||!slide.startsWith(slidePrefix))return null
 const track=trackFor(locale,coach,slide.slice(slidePrefix.length))
 return track?.slide===slide?track:null
}

function style(input){
 // Server-owned fixed source only. Reject arbitrary text even if an internal
 // caller accidentally sets the meditation flag on a normal TTS request.
 if(input?.provider!=="gemini_tts_free"||input.preview===true)return null;
 const track=authoredStages.map(stage=>trackFor(input.locale,input.personaId,stage)).find(t=>t&&t.text===input.text&&t.voiceName===input.voiceName);
 if(!track)return null;
 const selected=resolveCoachLiveVoice(input.personaId,input.locale,input.voiceName);
 if(!selected)return null;
 const m=coachMeditationVoiceProfile(selected);
 // Unary narration has a 50-second PCM ceiling. Use the same approved
 // voice/register, keeping pauses inside this cue; longer intentional
 // quiet intervals are handled by the local practice timer.
 const words=track.text.trim().split(/\s+/u).length;
 const minimum=Math.max(m.wpmMin,Math.ceil(words*60/40));
 const maximum=Math.max(minimum,m.wpmMax);
 return "Recorded guided meditation, not a conversation. Preserve the approved "+selected.profile.voiceName+" voice, "+selected.profile.register+" and natural native accent. Read only the supplied authored text, verbatim. Aim for "+minimum+"–"+maximum+" words per minute, soft supported audible voice, gentle descending cadence and short natural pauses within a single cue. Finish this complete cue within 48 seconds without rushing; the application provides longer quiet intervals after playback. No questions beyond the authored words, extra phrases, directions read aloud, music, whispering or character impersonation.";
}

 return Object.freeze({track:trackFor,resolve,style,version,cachePrefix})
}
export const newYearDreamNarration=createInteractiveGuidedNarration({release:NEW_YEAR_DREAM_RELEASE,slidePrefix:'new-year-dream-',guideText:dreamGuideText,stages:Object.freeze(['ground','archetype','resource','embody','future']),version:DREAM_RECORDED_VOICE_VERSION,cachePrefix:'dream-practice-v1-'})
export const dreamNarrationTrack=newYearDreamNarration.track
export const resolveDreamNarration=newYearDreamNarration.resolve
export const dreamRecordedMeditation=newYearDreamNarration.style
