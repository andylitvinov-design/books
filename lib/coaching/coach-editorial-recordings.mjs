import {CLEOPATRA_GREETING_VERSION,CLEOPATRA_VOICE_IDENTITY} from './cleopatra-editorial-audio.mjs'
// Fixed original Russian hymn. Never accept arbitrary visitor text or voice.
const item=Object.freeze({id:'cleopatra-ra-hymn-v1',personaId:'cleopatra',locale:'ru',version:'editorial-ra-hymn-v1',voiceName:'Callirrhoe',voiceVersion:'v16',
 segments:Object.freeze([
 'Слава тебе, о Ра,\nВладыка света и вечности.\n\nТы восходишь над горизонтом,\nПробуждая землю своим сиянием.',
 'Небеса радуются твоему появлению,\nВоды Нила отражают твоё великолепие.\n\nТвой свет наполняет моё тело,\nТвоё тепло пробуждает моё сердце.',
 'Ты шествуешь по небесам в покое,\nИ бессмертные звёзды поют тебе хвалу.\n\nО Ра, вечно возрождающийся,\nПрекрасный на рассвете и на закате,\nПусть вместе с тобой\nВозродится свет во мне.'
 ]),gaps:Object.freeze([5,5,5]),
 style:'Temple Meditation. Native Russian, mature regal warm velvety feminine lower-middle register, supported audible tone. Preserve Callirrhoe. Read the exact hymn once, 65–70 words/min, quiet 4–6 second pauses between stanzas. No whisper, theatrical delivery, extra words, music or spoken instructions.'})
export function coachEditorialRecording(id,locale){return id===item.id&&locale===item.locale&&CLEOPATRA_GREETING_VERSION===item.voiceVersion&&CLEOPATRA_VOICE_IDENTITY.voice===item.voiceName?item:null}
export function coachEditorialRecordingKey(personaId,locale,version){return personaId===item.personaId&&locale===item.locale&&version===item.version?'editorial-recordings/'+version+'/'+locale+'/'+personaId+'.mp3':null}
export function coachEditorialRecordingClip(id,locale,index){const r=coachEditorialRecording(id,locale);return r&&Number.isInteger(index)&&index>=0&&index<r.segments.length?{provider:'gemini_tts_free',personaId:r.personaId,locale,voiceName:r.voiceName,text:r.segments[index],preview:false}:null}
