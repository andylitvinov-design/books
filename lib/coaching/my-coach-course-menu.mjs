// Owner-approved My Coach discovery menu, 2026-12-11.
// Presentation only: preserve the existing canonical course IDs, saved runs,
// provider admission, consent and checkout authority. The historical full catalog
// and the separately owned course history are intentionally not filtered here.
import {coachCourseTitle} from './course-catalog.mjs'
import {coachCourseLaunchHref} from '../coach-course-launch.mjs'
import {expressAnalysisHref} from './express-analysis-intake.mjs'
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'
import {scenarioModuleCards} from './scenario-module-catalog.mjs'

import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS,STANDARD_SCENARIO_SECONDS} from './standard-scenario-public.mjs'
import {goalCoachHref} from './goal-entry-link.mjs'

const copy={
 en:{min:'min',session:'session',sessions:'sessions',each:'min each',pending:'To be confirmed',closed:'Closed enrollment',soon:'Coming soon',unavailable:'Not available for this coach',free:'Free',plannedPrice:'planned',guided:'Guided practice · no live voice',items:[
 ['Express Coaching','Clarify your situation, request and goal.'],
 [coachCourseTitle('express-relax','en'),'Release tension and restore calm.'],
 ['New Year Meditation','Clarify a wish and find an inner resource.'],
 ['Life Coaching','Explore eight areas with the Wheel of Life.'],
 ['Dreams Pro','Turn meaningful aspirations into a practical direction.'],
 ['Relax Pro','Deep relaxation and inner resources.'],['Love Coaching · 18+','Imagination, sensual self-awareness and personal boundaries.']]},
 ru:{min:'мин',session:'сессия',sessions:'сессий',each:'мин',pending:'Уточняется',closed:'Закрытая запись',soon:'Скоро',unavailable:'Недоступно для этого коуча',free:'Бесплатно',plannedPrice:'план',guided:'Практика по сценарию · без живого диалога',items:[
 ['Экспресс-коучинг','Проясните ситуацию, запрос и цель.'],
 [coachCourseTitle('express-relax','ru'),'Снимите напряжение и восстановите спокойствие.'],
 ['Новогодняя медитация','Проясните желание и найдите внутренний ресурс.'],
 ['Лайф-коучинг','Исследуйте восемь сфер колеса жизненного баланса.'],
 ['Dreams Pro','Превратите мечты в практическое направление.'],
 ['Relax Pro','Глубокое расслабление и внутренние ресурсы.'],['Коучинг любви · 18+','Воображение, чувственное самопознание и личные границы.']]},
 es:{min:'min',session:'sesión',sessions:'sesiones',each:'min por sesión',pending:'Por confirmar',closed:'Inscripción cerrada',soon:'Próximamente',unavailable:'No disponible con este coach',free:'Gratis',plannedPrice:'prev.',guided:'Práctica guiada · sin voz en directo',items:[
 ['Coaching exprés','Aclara tu situación, consulta y objetivo.'],
 [coachCourseTitle('express-relax','es'),'Suelta la tensión y recupera la calma.'],
 ['Meditación de Año Nuevo','Aclara un deseo y encuentra un recurso interior.'],
 ['Life Coaching','Explora ocho áreas con la rueda de la vida.'],
 ['Dreams Pro','Convierte tus aspiraciones en una dirección práctica.'],
 ['Relax Pro','Relajación profunda y recursos interiores.'],['Coaching de amor · 18+','Imaginación, autoconocimiento sensorial y límites personales.']]}
}
export const COACH_MENU_IDS=Object.freeze(['express-coaching','express-relax','new-year-dream-session','life-coaching','dreams-coaching','advanced-anti-stress','erotic-fantasies'])
// A guided scenario enters all three pickers only from the reviewed source
// registry with its dedicated route. This does not grant private live voice.
export function coachCourseMenuEntries(locale,personaId,programs,newYearEntry=null){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const analysis=expressAnalysisHref(lang,personaId)
 const analysisHref=analysis.includes('&coach=')?analysis:null
 const relax=programs.find(p=>p.id==='express-relax'),life=programs.find(p=>p.id==='basic-coaching')
 const dreams=programs.find(p=>p.id==='dreams-coaching'),proRelax=programs.find(p=>p.id==='advanced-anti-stress')
 const href=p=>p?coachCourseLaunchHref(lang,p.id,personaId):null
 const target='/'+lang+'/my-coach/programs/new-year-dream-session?coach='+encodeURIComponent(personaId)
 const registered= scenarioModuleCards(lang,personaId).find(card=>card.id==='new-year-dream-session')
 const supplied=newYearEntry??registered
 const newYearHref=registered?.href===target&&supplied?.id===registered.id&&supplied.href===target?target:null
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
  row(1,'express-relax',minutes(EXPRESS_RELAX_LIVE_TIMING.durationSeconds/60),href(relax),relax,relax?null:t.soon),
  // Editorial contract NEW_YEAR_DREAM_SESSION_20261208: one planned 10–15 minute session; no approved price yet.
  row(2,'health',minutes('10–15'),newYearHref,null,newYearHref?t.guided:t.soon,null,1),
  row(3,'goal',life?minutes(life.durationMinutes):null,href(life),life,life?null:t.soon),
  pro(4,'business',dreams),
  pro(5,'anti-stress',proRelax),
  ...(programs.some(p=>p.id==='erotic-fantasies')?[row(6,'love',minutes(programs.find(p=>p.id==='erotic-fantasies').durationMinutes),href(programs.find(p=>p.id==='erotic-fantasies')),programs.find(p=>p.id==='erotic-fantasies'),programs.find(p=>p.id==='erotic-fantasies').planned)]:[]),
  ...declarativeCoachMenuEntries(lang,personaId)
 ]
}

export function declarativeCoachMenuEntries(locale,personaId){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const root='/'+lang+'/coaching/sessions?coach='+encodeURIComponent(personaId)
 const session=topic=>({id:topic.id,title:topic.title[lang],href:goalCoachHref(root,topic.id)})
 const duration=STANDARD_SCENARIO_SECONDS/60+' '+t.min
 const item=(id,title,description,sessions,priceLabel=t.free)=>{
  const count=sessions.length
  const unit=lang==='ru'?(count%10===1&&count!==11?t.session:count%10>=2&&count%10<=4&&(count<12||count>14)?'сессии':t.sessions):count===1?t.session:t.sessions
  const perSession=count>1?(lang==='ru'?'по ':'')+STANDARD_SCENARIO_SECONDS/60+' '+t.each:duration
  return {id,title,description,art:'goal',count,variants:[],summary:[count+' '+unit,perSession,priceLabel].join(' · '),duration,
  href:sessions[0].href,program:null,status:null,price:priceLabel,priceLabel,sessions}
 }
 return [
  ...STANDARD_SCENARIO_GROUP.sessions.map(topic=>item(topic.id,topic.title[lang],topic.description[lang],[session(topic)])),
  ...STANDARD_PROGRAM_GROUPS.map(group=>item(group.id,group.title[lang],group.description[lang],group.sessions.map(session),t.free))
 ]
}
