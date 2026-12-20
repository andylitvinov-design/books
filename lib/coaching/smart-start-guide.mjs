import {ANTI_STRESS_MINI_SECONDS} from './anti-stress-course.mjs'
// The picker and both Gemini transports project the same authored registry.
// Neither user input nor a tool call may supply a route, price or program tree.
import {getVisibleCoachPrograms} from '../coach-program-comparison.mjs'
import {coachCourseLaunchHref} from '../coach-course-launch.mjs'
import {coachCourseMenuEntries} from './my-coach-course-menu.mjs'
import {expressRelaxSessionHref} from './express-relax-completion.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
import {getCoachPersona,localCoachText,PUBLIC_COACH_PERSONA_IDS} from './persona-registry-public.mjs'
import {smartStartFullEntries,smartStartProgramTree} from './scenario-modules/smart-start-program-tree.mjs'
import {smartStartNavigationOptions,smartStartInstruction,smartStartCopy,SMART_START_DESCRIPTOR as descriptor} from './scenario-modules/smart-start.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-session.mjs'
import {meditationLiveEntry} from './meditation-live-entry.mjs'
import {defineCoachScenario,localizeCoachScenario} from './coach-scenario-contract.mjs'

const localized=key=>Object.fromEntries(['ru','en','es'].map(locale=>[locale,smartStartCopy(locale)[key]]))
export const smartStartScenario=defineCoachScenario({
 id:descriptor.id,version:descriptor.release,continuityStageId:'S00',
 maxSeconds:descriptor.advisoryMaxSeconds,reviewFromSeconds:descriptor.typicalMaxSeconds,
 stages:[{id:'S01',title:descriptor.subtitle,startSeconds:0,endSeconds:descriptor.advisoryMaxSeconds,
  topics:[{id:'T01',label:descriptor.subtitle,extractionTarget:descriptor.description,questions:[
   {id:'Q01.1',text:localized('intent')},
   {id:'Q01.2',text:localized('both')},
   {id:'Q01.3',text:{ru:'Сколько времени вы хотели бы уделить этому сегодня?',en:'How much time would you like to spend on this today?',es:'¿Cuánto tiempo te gustaría dedicarle hoy?'}}
  ]}]}]
})

function checkScope(locale,personaId){
 if(!['ru','en','es'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(personaId))throw Error('SMART_START_SCOPE_INVALID')
}

export function smartStartCatalog(locale,personaId,contextScenarioId=null,{nativeOwner=false,clarityLiveReady=false,allowNewLife=true}={}){
 checkScope(locale,personaId)
 nativeOwner=nativeOwner===true&&locale!=='es'
 const programs=getVisibleCoachPrograms(locale).programs
 const entries=smartStartFullEntries(locale,coachCourseMenuEntries(locale,personaId,programs),programs,
   id=>coachCourseLaunchHref(locale,id,personaId))
 const relaxRelease=resolveExpressScenarioRelease(personaId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)
 const choices=smartStartNavigationOptions({locale,coachId:personaId,entries,contextScenarioId,
   practiceOnly:!nativeOwner,relaxHref:!nativeOwner||relaxRelease?expressRelaxSessionHref(locale,personaId):null,
   relaxDurationSeconds:nativeOwner?relaxRelease?.durationSeconds:ANTI_STRESS_MINI_SECONDS})
 // The historic editorial row remains the menu ID, but a Russian/English
 // owner selection now points to the same registered voice module as the
 // canonical public link. This is route intent only, never voice admission.
 if(nativeOwner){
  const seasonal=choices.find(row=>row.id===NEW_YEAR_DREAM_ID&&row.credits===0&&row.href)
  const live=meditationLiveEntry(NEW_YEAR_DREAM_ID,locale,personaId)
  if(seasonal&&live?.target===NEW_YEAR_DREAM_LIVE_ID&&live.href)
   Object.assign(seasonal,{kind:'session',sessionId:live.target,href:live.href})
 }
 // The private Life course is audio-only. The native owner rehearsal
 // and the private relay have independent, server-controlled admissions.
 if(!allowNewLife||(!nativeOwner&&!clarityLiveReady)){
  const life=choices.find(row=>row.id==='life-coaching')
  if(life)Object.assign(life,{href:null,credits:null,status:{
   ru:'Новая голосовая сессия пока недоступна',en:'A new voice session is currently unavailable',es:'Por ahora no hay una nueva sesión de voz disponible'
  }[locale]})
 }
 return {choices,tree:smartStartProgramTree(locale,entries,choices)}
}

// Public coach data only. Both voice and written entry share the same
// persona projection, including newly registered coaches; no private context.
export function smartStartOpeningProfile(locale,personaId){
 const persona=getCoachPersona(personaId)
 if(!persona)return null
 return Object.freeze(Object.fromEntries(['name','role','description','approach'].map(key=>[key,localCoachText(persona[key],locale)])))
}

export function smartStartIntroduction(locale,personaId){
 const profile=smartStartOpeningProfile(locale,personaId)
 const welcome=smartStartCopy(locale).welcome
 if(!profile?.name)return welcome
 const {name,role,approach}=profile
 const identity=({
  ru:'Я — '+name+', ваш AI-коуч.',
  en:"I'm "+name+", your AI coach.",
  es:'Soy '+name+', tu coach de IA.'
 })[locale]||("I'm "+name+", your AI coach.")
 const style=({
  ru:'Мой подход: ',en:'My approach: ',es:'Mi enfoque: '
 })[locale]||'My approach: '
 return [welcome,identity,(approach||role)?style+(approach||role):''].filter(Boolean).join(' ')
}

export function smartStartGuide(locale,personaId,tree){
 checkScope(locale,personaId)
 if(!tree?.length)throw Error('SMART_START_EMPTY')
 const topic=localizeCoachScenario(smartStartScenario,locale).stages[0].topics[0]
 const profile=smartStartOpeningProfile(locale,personaId)
 const {name,role,description,approach}=profile
 return [
  'You are '+name+', the selected Holistic House AI coach. Reply only in '+({ru:'Russian (вы)',en:'English',es:'Spanish'})[locale]+'.',
  smartStartInstruction(locale,tree,{catalogOnly:true}),
  'PUBLIC COACH PROFILE FOR INTRODUCTION: '+[name,role,description,approach].filter(Boolean).join(' | ')+'. Use only these registered facts and the selected character style to express your short friendly introduction in your own natural words. No invented human biography, qualifications, promises or exclusive relationship. Avoid a list of services or a second question.',
  'Only if available time changes which option fits, ask: '+topic.questions[2].text+' Skip this if the choice is already clear.',
  'Choose by the outcome the listener wants. For rest, distinguish a short pause from a longer guided series. For goals, distinguish Basic Interview (voice-first in RU/EN, preparing a request for a personal written review by Andrey), Basic Coaching (a live first step using life balance), and a series about aspirations. Self-paced discovery is for independent reflection. Symbolic work is for reflection, never prediction. Eligibility and consent are handled by the application; do not recite its notices in the conversation.',
  'A practice, guided meditation or self-paced option is independent, without a voice call. A guided meditation follows the selected coach’s authored instructions, not a live conversation. Basic Interview in RU/EN opens its existing protected voice admission, which may require sign-in, recovery and separate consent. Do not promise voice availability before admission. The Spanish written option is explicit and is not a live call. Only a session can be guided by a coach.',
  'If two fit, explain the practical difference briefly and ask one discriminating question (e.g. time available, written or live). If they name a format or change their mind, use the latest choice directly. Answer requests for comparisons before recommending. Acknowledge a correction and clear the old suggestion.',
  'Use only a listed choice key. Sections, variants and curriculum lessons describe content, never launch them as standalone choices. A held choice may be explained only as unavailable. Suggest the closest open alternative with a reason, never silently substitute it. Never read identifiers aloud.',
  'This navigator has only public catalog data. No history, private context, balance or paid authorization is available to you. Ask only about general format preferences. Voice and text are nonpersonal. Redirect private disclosures without repeating them. Stop on refusal or danger. Do not solicit sensitive details or give medical advice.',
  'Confirmation is on the displayed card. A spoken yes does not grant permission. Remind the listener to use the button to open the selected format. An admitted course starts a separate session with its own full time. Selection time is never deducted. Never conduct the course here.'
 ].join('\n')
}

export function smartStartSuggestion(choices,key){
 if(typeof key!=='string'||!key||key==='smart-start')return null
 const matches=choices.filter(row=>(row.sessionId||row.id)===key)
 const [row]=matches
 return matches.length===1&&row.credits===0&&row.href?row:null
}
