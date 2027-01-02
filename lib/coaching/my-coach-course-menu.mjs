// Owner-approved My Coach discovery menu, 2026-12-11.
// Presentation only: preserve the existing canonical course IDs, saved runs,
// provider admission, consent and checkout authority. The historical full catalog
// and the separately owned course history are intentionally not filtered here.
import {coachCourseTitle,BASIC_COACHING_TITLE,BASIC_INTERVIEW_TITLE} from './course-catalog.mjs'
import {COACH_MENU_IDS} from './coach-profile-navigation.mjs'
export {COACH_MENU_IDS} from './coach-profile-navigation.mjs'
import {coachCourseLaunchHref} from '../coach-course-launch.mjs'
import {expressAnalysisHref} from './express-analysis-intake.mjs'
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE, resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
import {scenarioModuleIds,scenarioModuleMenuEntry} from './scenario-module-catalog.mjs'

import {STANDARD_SCENARIO_GROUP,ADDITIONAL_PROGRAM_GROUPS,DREAMS_PROGRAM,STANDARD_SCENARIO_SECONDS} from './standard-scenario-public.mjs'
import {goalCoachHref} from './goal-entry-link.mjs'
import {boundariesLessonVoiceEntry} from './meditation-live-entry.mjs'

const copy={
 en:{min:'min',session:'session',sessions:'sessions',each:'min each',pending:'To be confirmed',closed:'Closed enrollment',soon:'Coming soon',unavailable:'Not available for this coach',free:'Free',plannedPrice:'planned',items:[
 [BASIC_INTERVIEW_TITLE,'Prepare your request for a personal written review by Andrey.'],
 [coachCourseTitle('express-relax','en'),'Release tension and restore calm.'],
 ['New Year Meditation','Clarify a wish and find an inner resource.'],
 [BASIC_COACHING_TITLE,'Clarify a goal with the Wheel of Life and choose a practical first step.'],
 ['Dreams Pro','Turn meaningful aspirations into a practical direction.'],
 ['Relax Pro','Deep relaxation and inner resources.'],['Love Coaching · 18+','Imagination, sensual self-awareness and personal boundaries.']]},
 ru:{min:'мин',session:'сессия',sessions:'сессий',each:'мин',pending:'Уточняется',closed:'Закрытая запись',soon:'Скоро',unavailable:'Недоступно для этого коуча',free:'Бесплатно',plannedPrice:'план',items:[
 [BASIC_INTERVIEW_TITLE,'Подготовьте материалы для личного письменного анализа Андрея.'],
 [coachCourseTitle('express-relax','ru'),'Снимите напряжение и восстановите спокойствие.'],
 ['Новогодняя медитация','Проясните желание и найдите внутренний ресурс.'],
 [BASIC_COACHING_TITLE,'Проясните цель через колесо жизненного баланса и выберите первый шаг.'],
 ['Dreams Pro','Превратите мечты в практическое направление.'],
 ['Relax Pro','Глубокое расслабление и внутренние ресурсы.'],['Коучинг любви · 18+','Воображение, чувственное самопознание и личные границы.']]},
 es:{min:'min',session:'sesión',sessions:'sesiones',each:'min por sesión',pending:'Por confirmar',closed:'Inscripción cerrada',soon:'Próximamente',unavailable:'No disponible con este coach',free:'Gratis',plannedPrice:'prev.',items:[
 [BASIC_INTERVIEW_TITLE,'Prepara tu consulta para una revisión personal escrita de Andrey.'],
 [coachCourseTitle('express-relax','es'),'Suelta la tensión y recupera la calma.'],
 ['Meditación de Año Nuevo','Aclara un deseo y encuentra un recurso interior.'],
 [BASIC_COACHING_TITLE,'Aclara una meta con la rueda de la vida y elige un primer paso real.'],
 ['Dreams Pro','Convierte tus aspiraciones en una dirección práctica.'],
 ['Relax Pro','Relajación profunda y recursos interiores.'],['Coaching de amor · 18+','Imaginación, autoconocimiento sensorial y límites personales.']]}
}
// Free guided entry requires the exact registered same-coach renderer.
// It does not admit private live voice.
export function coachCourseMenuEntries(locale,personaId,programs,newYearEntry=null){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const analysis=expressAnalysisHref(lang,personaId)
 const analysisHref=analysis.includes('&coach=')?analysis:null
 const relax=programs.find(p=>p.id==='express-relax'),life=programs.find(p=>p.id==='basic-coaching')
 const dreams=programs.find(p=>p.id==='dreams-coaching'),proRelax=programs.find(p=>p.id==='advanced-anti-stress')
 const href=p=>p?coachCourseLaunchHref(lang,p.id,personaId):null
 // The Spanish guide is not a voice release; keep its separate link intact.
 const expressRelease=lang==='es'?null:resolveExpressScenarioRelease(personaId,lang,FRESH_EXPRESS_SCENARIO_RELEASE)
 const relaxHref=lang==='es'||expressRelease?href(relax):null
 const relaxStatus=!relax?t.soon:relaxHref?null:t.unavailable
 const guided= id=>scenarioModuleMenuEntry(id,lang,personaId,id==='new-year-dream-session'?newYearEntry:null)
 const minutes=n=>n+' '+t.min
 const countText=n=>!Number.isInteger(n)?t.pending:n+' '+(n===1?t.session:lang==='ru'&&n>=2&&n<=4?'сессии':t.sessions)
 const summary=(count,duration,price)=>[countText(count),duration||t.pending,price||t.pending].join(' · ')
 const row=(index,art,duration,link,program=null,status=null,price=program?.price??null,count=program?.count??null)=> {
  const priceLabel=price&&program?.available===false?t.plannedPrice+' '+price:price
  const perSession=count>1&&Number.isFinite(program?.durationMinutes)?(lang==='ru'?'по ':'')+program.durationMinutes+' '+t.each:duration
  const variants=(program?.variants||[]).map(v=>({...v,summary:summary(v.count,(lang==='ru'?'по ':'')+v.durationMinutes+' '+t.each,program.available===false?t.plannedPrice+' '+v.price:v.price)}))
  return {id:COACH_MENU_IDS[index],title:t.items[index][0],description:t.items[index][1],art,duration,href:link,program,status,price,priceLabel,count,summary:summary(count,perSession,priceLabel),variants}
 }
 const pro=(index,art,p)=>row(index,art,p?minutes(p.durationMinutes):null,href(p),p,p?.available?null:t.closed)
 // 20 min is the requested coaching/intake format; it is not a claim of a
 // single uninterrupted private voice connection. The existing provider limits
 // and the optional text/review workflow are unchanged.
 return [
  row(0,'clarity',minutes(20),analysisHref,null,analysisHref?null:t.unavailable,analysisHref?t.free:null,1),
  row(1,'express-relax',minutes((expressRelease?.durationSeconds??EXPRESS_RELAX_LIVE_TIMING.durationSeconds)/60),relaxHref,relax,relaxStatus),
  // The published price and a registered same-coach entry are independent.
  guided('new-year-dream-session')??row(2,'health',minutes('10–15'),null,null,t.soon,t.free,1),
  row(3,'goal',life?minutes(life.durationMinutes):null,href(life),life,life?null:t.soon),
  {...pro(4,'business',dreams),title:'Dreams Coaching',sessions:dreams?.available&&DREAMS_PROGRAM?DREAMS_PROGRAM.sessions.map(topic=>({
   id:topic.id,title:topic.title[lang],href:goalCoachHref('/'+lang+'/coaching/sessions?coach='+encodeURIComponent(personaId),topic.id)
  })):[]},
  pro(5,'anti-stress',proRelax),
  ...(programs.some(p=>p.id==='erotic-fantasies')?[row(6,'love',minutes(programs.find(p=>p.id==='erotic-fantasies').durationMinutes),href(programs.find(p=>p.id==='erotic-fantasies')),programs.find(p=>p.id==='erotic-fantasies'),programs.find(p=>p.id==='erotic-fantasies').planned)]:[]),
  ...scenarioModuleIds.filter(id=>id!=='new-year-dream-session').map(guided).filter(Boolean),
  ...declarativeCoachMenuEntries(lang,personaId)
 ]
}

export function declarativeCoachMenuEntries(locale,personaId){
 return projectMenu(locale,personaId,STANDARD_SCENARIO_GROUP.sessions,ADDITIONAL_PROGRAM_GROUPS)
}

// A private registration supplies localized text only. It cannot declare a
// price, a route or enrollment. Never fall back to an unrelated base URL.
export function previewRegisteredMenuEntry(locale,topic){
 if(!['ru','en'].includes(locale)||!topic?.title?.[locale]||!topic.description?.[locale])return null
 return projectMenu(locale,null,[topic],[],true)[0]
}

function projectMenu(locale,personaId,topics,groups,preview=false){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const root='/'+lang+'/coaching/sessions?coach='+encodeURIComponent(personaId)
 const session=topic=>({id:topic.id,title:topic.title[lang],href:preview?null:goalCoachHref(root,topic.id)})
 const duration=STANDARD_SCENARIO_SECONDS/60+' '+t.min
 const item=(id,title,description,sessions,priceLabel=preview?null:t.free)=>{
  const count=sessions.length
  const unit=lang==='ru'?(count%10===1&&count!==11?t.session:count%10>=2&&count%10<=4&&(count<12||count>14)?'сессии':t.sessions):count===1?t.session:t.sessions
  const perSession=count>1?(lang==='ru'?'по ':'')+STANDARD_SCENARIO_SECONDS/60+' '+t.each:duration
  return {id,title,description,art:'goal',count,variants:[],summary:[count+' '+unit,perSession,priceLabel??t.pending].join(' · '),duration,
  href:sessions[0].href,program:null,status:null,price:priceLabel,priceLabel,sessions}
 }
 return [
  ...topics.map(topic=>item(topic.id,topic.title[lang],topic.description[lang],[session(topic)])),
  ...groups.map(group=>item(group.id,group.title[lang],group.description[lang],group.sessions.map(topic=>group.access==='personal-boundaries-v1'?
   {...session(topic),href:boundariesLessonVoiceEntry(topic.id,lang,personaId)?.href??null}:session(topic)),
   group.access==='personal-boundaries-v1'?{ru:'1–3 бесплатно, 4–8 за 20 USD',en:'1–3 free, 4–8 for USD 20',es:'1–3 gratis, 4–8 por 20 USD'}[lang]:t.free))
 ]
}

