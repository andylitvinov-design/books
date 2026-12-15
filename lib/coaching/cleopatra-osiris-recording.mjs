import {createHash} from 'node:crypto'
import {CLEOPATRA_GREETING_VERSION,CLEOPATRA_VOICE_IDENTITY} from './cleopatra-editorial-audio.mjs'

// Exact approved Egypt RU v2 opening+attunement, historical reading, and return.
export const OSIRIS_RECORDING_ID='cleopatra-osiris-practice-v2'
const segments=Object.freeze([
 "Сегодня мы обращаемся к Осирису. Эта практика о том, что может вернуться к жизни без спешки.\n\nПочувствуйте поверхность под собой. Представьте тёмную землю у Нила. В ней ещё ничего не видно, но семя уже лежит в почве. Что в вашей жизни пока не требует усилия, а просит времени? Можно не отвечать. Побудьте немного с этим образом.",
 "Слава Осирису Уннеферу, великому богу, обитающему в Абидосе, царю вечности, владыке непреходящего, чьё бытие длится миллионы лет. Старший сын Нут, рождённый от Геба, владыка корон Юга и Севера, владыка высокой Белой короны, князь богов и людей.\n\nДа пребудет в покое твоё сердце в загробном мире: твой сын Гор утверждён на твоём престоле. Ты увенчан как владыка Бусириса и правитель Абидоса.",
 "Почувствуйте, как тело опирается на поверхность. Заметьте звуки вокруг. Если глаза были закрыты, откройте их, когда будет удобно. Возьмите с собой только то, что вам сейчас пригодится."
])
const item=Object.freeze({id:OSIRIS_RECORDING_ID,personaId:'cleopatra',locale:'ru',voiceName:'Callirrhoe',voiceVersion:'v16',segments,
 version:'profile-meditation-v2-'+createHash('sha256').update(JSON.stringify([OSIRIS_RECORDING_ID,'ru','cleopatra','Callirrhoe','v16',segments,[4,35]])).digest('hex')})
export function osirisPracticeRecording(){
 return CLEOPATRA_GREETING_VERSION===item.voiceVersion&&CLEOPATRA_VOICE_IDENTITY.voice===item.voiceName?item:null
}
