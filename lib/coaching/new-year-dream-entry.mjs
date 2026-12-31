// Public editorial entry; neither provider admission nor practice consent.
import {NEW_YEAR_DREAM_ID,newYearDreamScenario} from './new-year-dream-session.mjs'
import {meditationLiveEntry} from './meditation-live-entry.mjs'
export const NEW_YEAR_DREAM_TOPIC=Object.freeze({id:NEW_YEAR_DREAM_ID,programId:NEW_YEAR_DREAM_ID,number:1,
 title:Object.freeze(Object.fromEntries(['ru','en','es'].map(locale=>[locale,newYearDreamScenario(locale).title]))),
 description:Object.freeze({ru:'Откройте пространство возможностей, позвольте желанию проявиться и найдите внутренний ресурс.',en:'Open a space of possibilities, allow a wish to emerge and explore an inner resource.',es:'Abre un espacio de posibilidades, permite que surja un deseo y explora un recurso interior.'})})
export function newYearDreamCard(locale='en'){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 return {title:NEW_YEAR_DREAM_TOPIC.title[lang],description:NEW_YEAR_DREAM_TOPIC.description[lang],duration:lang==='ru'?'10–15 мин':'10–15 min',price:({ru:'Бесплатно',en:'Free',es:'Gratis'})[lang],credits:0}
}
export function newYearDreamHref(locale,coach){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 return '/'+lang+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach='+encodeURIComponent(coach)
}

// Discovery only. Navigating cannot grant mic access, a provider session or recovery.
export function newYearDreamVoiceHref(locale,coach){
 return meditationLiveEntry(NEW_YEAR_DREAM_ID,locale,coach)?.href??null
}
