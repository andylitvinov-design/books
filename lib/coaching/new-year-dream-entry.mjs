// Public editorial entry; neither provider admission nor practice consent.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID,newYearDreamScenario} from './new-year-dream-session.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {standardScenarioTopic} from './standard-scenario-public.mjs'
export const NEW_YEAR_DREAM_TOPIC=Object.freeze({id:NEW_YEAR_DREAM_ID,programId:NEW_YEAR_DREAM_ID,number:1,
 title:Object.freeze(Object.fromEntries(['ru','en','es'].map(locale=>[locale,newYearDreamScenario(locale).title]))),
 description:Object.freeze({ru:'Проясните желание, найдите внутренний ресурс и выберите первый реальный шаг.',en:'Clarify a wish, explore an inner resource and choose a realistic first step.',es:'Aclara un deseo, explora un recurso interior y elige un primer paso realista.'})})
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
 if(!['ru','en'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(coach)||!standardScenarioTopic(NEW_YEAR_DREAM_LIVE_ID))return null
 const query=new URLSearchParams({coach,goalCourse:NEW_YEAR_DREAM_LIVE_ID})
 return '/'+locale+'/coaching/sessions?'+query
}
