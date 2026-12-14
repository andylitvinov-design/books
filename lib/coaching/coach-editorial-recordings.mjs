import {CLEOPATRA_GREETING_VERSION,CLEOPATRA_VOICE_IDENTITY} from './cleopatra-editorial-audio.mjs'
// Fixed original Russian hymn. Never accept arbitrary visitor text or voice.
const item=Object.freeze({id:'cleopatra-ra-hymn-v1',personaId:'cleopatra',locale:'ru',version:'editorial-ra-hymn-v1',voiceName:'Callirrhoe',voiceVersion:'v16',
 segments:Object.freeze([
 'Слава тебе, о Ра,\nВладыка света и вечности.\n\nТы восходишь над горизонтом,\nПробуждая землю своим сиянием.',
 'Небеса радуются твоему появлению,\nВоды Нила отражают твоё великолепие.\n\nТвой свет наполняет моё тело,\nТвоё тепло пробуждает моё сердце.',
 'Ты шествуешь по небесам в покое,\nИ бессмертные звёзды поют тебе хвалу.\n\nО Ра, вечно возрождающийся,\nПрекрасный на рассвете и на закате,\nПусть вместе с тобой\nВозродится свет во мне.'
 ]),gaps:Object.freeze([5,5,5]),
 style:'Temple Meditation. Native Russian, mature regal warm velvety feminine lower-middle register, supported audible tone. Preserve Callirrhoe. Read the exact hymn once, 65–70 words/min, quiet 4–6 second pauses between stanzas. No whisper, theatrical delivery, extra words, music or spoken instructions.'})

// Russian translation of selected stanzas from the Papyrus of Ani, as edited
// by E. A. Wallis Budge. Source/credit is metadata and never sent as speech.
export const HISTORICAL_RA_RECORDING_ID='cleopatra-ra-hymn-ani-v1'
const historical=Object.freeze({
 id:HISTORICAL_RA_RECORDING_ID,personaId:'cleopatra',locale:'ru',
 version:'editorial-ra-hymn-ani-v1',voiceName:'Callirrhoe',voiceVersion:'v16',
 source:'https://www.gutenberg.org/cache/epub/28282/pg28282-images.html',
 segments:Object.freeze([
 "Слава тебе, Солнечный Диск, владыка лучей,\nвосходящий над горизонтом день за днём!\nОзари лучами лицо Осириса Ани, торжествующего.\nНа рассвете он поёт тебе хвалу,\nа на закате провожает тебя словами поклонения.",
 "Да взойдёт душа Осириса Ани вместе с тобой на небо.\nДа отплывёт она в утренней ладье,\nда достигнет пристани в вечерней ладье\nи да проложит свой путь среди неустанных звёзд небес.",
 "Хвала тебе, восходящему подобно золоту\nи заливающему мир светом в день своего рождения!\nО великий Свет, сияющий в небесах!\nРазливом Нила ты даёшь силу поколениям людей.\nТы приносишь радость всем землям,\nвсем городам и всем храмам."
 ]),gaps:Object.freeze([3,3,2]),
 style:'Russian ceremonial hymn, not meditation. A regal, graceful, warm and resonant contralto; clear native Russian diction and firm consonants without whispering. Say Ра as one syllable. Open with dignity, sustain the middle stanza, rise into a radiant last stanza. About 75–82 words per minute. Read only the script; no extra words, direction, background or music.'
})
const recordings=Object.freeze([item,historical])
export function coachEditorialRecording(id,locale){return recordings.find(r=>r.id===id&&r.locale===locale&&CLEOPATRA_GREETING_VERSION===r.voiceVersion&&CLEOPATRA_VOICE_IDENTITY.voice===r.voiceName)??null}
export function coachEditorialRecordingKey(personaId,locale,version){return recordings.some(r=>r.personaId===personaId&&r.locale===locale&&r.version===version)?'editorial-recordings/'+version+'/'+locale+'/'+personaId+'.mp3':null}
export function coachEditorialRecordingClip(id,locale,index){const r=coachEditorialRecording(id,locale);return r&&Number.isInteger(index)&&index>=0&&index<r.segments.length?{provider:'gemini_tts_free',personaId:r.personaId,locale,voiceName:r.voiceName,text:r.segments[index],preview:false}:null}
