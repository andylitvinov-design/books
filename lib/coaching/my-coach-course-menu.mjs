// Owner-approved My Coach discovery menu, 2026-12-11.
// Presentation only: preserve the existing canonical course IDs, saved runs,
// provider admission, consent and checkout authority. The historical full catalog
// and the separately owned course history are intentionally not filtered here.
import {coachCourseLaunchHref} from '../coach-course-launch.mjs'
import {expressAnalysisHref} from './express-analysis-intake.mjs'
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS,STANDARD_SCENARIO_SECONDS} from './standard-scenario-public.mjs'
import {goalCoachHref} from './goal-entry-link.mjs'

const copy={
 en:{min:'min',sessions:'sessions',closed:'Closed enrollment',soon:'Coming soon',unavailable:'Not available for this coach',free:'Free',plannedPrice:'planned',items:[
 ['Express Coaching','Clarify your situation, request and goal.'],
 ['Express Relax','Release tension and restore calm.'],
 ['New Year Meditation','Clarify a wish and find an inner resource.'],
 ['Life Coaching','Explore eight areas with the Wheel of Life.'],
 ['Dreams Pro','Turn meaningful aspirations into a practical direction.'],
 ['Relax Pro','Deep relaxation and inner resources.']]},
 ru:{min:'мин',sessions:'сессий',closed:'Закрытая запись',soon:'Скоро',unavailable:'Недоступно для этого коуча',free:'Бесплатно',plannedPrice:'план',items:[
 ['Экспресс-коучинг','Проясните ситуацию, запрос и цель.'],
 ['Экспресс-релакс','Снимите напряжение и восстановите спокойствие.'],
 ['Новогодняя медитация','Проясните желание и найдите внутренний ресурс.'],
 ['Лайф-коучинг','Исследуйте восемь сфер колеса жизненного баланса.'],
 ['Dreams Pro','Превратите мечты в практическое направление.'],
 ['Relax Pro','Глубокое расслабление и внутренние ресурсы.']]},
 es:{min:'min',sessions:'sesiones',closed:'Inscripción cerrada',soon:'Próximamente',unavailable:'No disponible con este coach',free:'Gratis',plannedPrice:'prev.',items:[
 ['Coaching exprés','Aclara tu situación, consulta y objetivo.'],
 ['Relax exprés','Suelta la tensión y recupera la calma.'],
 ['Meditación de Año Nuevo','Aclara un deseo y encuentra un recurso interior.'],
 ['Life Coaching','Explora ocho áreas con la rueda de la vida.'],
 ['Dreams Pro','Convierte tus aspiraciones en una dirección práctica.'],
 ['Relax Pro','Relajación profunda y recursos interiores.']]}
}
export const COACH_MENU_IDS=Object.freeze(['express-coaching','express-relax','new-year-dream-session','life-coaching','dreams-coaching','advanced-anti-stress'])
// The New Year renderer is still held in PR #6479. Only its reviewed registry
// can supply the exact released link; never synthesize a link to an absent route.
export function coachCourseMenuEntries(locale,personaId,programs,newYearEntry=null){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const analysis=expressAnalysisHref(lang,personaId)
 const relax=programs.find(p=>p.id==='express-relax'),life=programs.find(p=>p.id==='basic-coaching')
 const dreams=programs.find(p=>p.id==='dreams-coaching'),proRelax=programs.find(p=>p.id==='advanced-anti-stress')
 const href=p=>p?coachCourseLaunchHref(lang,p.id,personaId):null
 const target='/'+lang+'/my-coach/programs/new-year-dream-session?coach='+encodeURIComponent(personaId)
 const newYearHref=newYearEntry?.id==='new-year-dream-session'&&newYearEntry.href===target?target:null
 const minutes=n=>n+' '+t.min
 const row=(index,art,duration,link,program=null,status=null,price=program?.price??null)=>({id:COACH_MENU_IDS[index],title:t.items[index][0],description:t.items[index][1],art,duration,href:link,program,status,price,priceLabel:price&&program?.available===false?t.plannedPrice+' '+price:price})
 const pro=(index,art,p)=>row(index,art,p?p.count+' '+t.sessions:null,href(p),p,p?.available?null:t.closed)
 // 20 min is the requested coaching/intake format; it is not a claim of a
 // single uninterrupted private voice connection. The existing provider limits
 // and the optional text/review workflow are unchanged.
 return [
  row(0,'clarity',minutes(20),analysis.includes('&coach=')?analysis:null,null,analysis.includes('&coach=')?null:t.unavailable,analysis.includes('&coach=')?t.free:null),
  row(1,'express-relax',minutes(EXPRESS_RELAX_LIVE_TIMING.durationSeconds/60),href(relax),relax,relax?null:t.soon),
  row(2,'health',null,newYearHref,null,newYearHref?null:t.soon),
  row(3,'goal',life?minutes(life.durationMinutes):null,href(life),life,life?null:t.soon),
  pro(4,'business',dreams),
  pro(5,'anti-stress',proRelax),
  ...declarativeCoachMenuEntries(lang,personaId)
 ]
}

export function declarativeCoachMenuEntries(locale,personaId){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const root='/'+lang+'/coaching/sessions?coach='+encodeURIComponent(personaId)
 const session=topic=>({id:topic.id,title:topic.title[lang],href:goalCoachHref(root,topic.id)})
 const duration=STANDARD_SCENARIO_SECONDS/60+' '+t.min
 const item=(id,title,description,sessions,priceLabel=null)=>({id,title,description,art:'goal',duration:sessions.length>1?sessions.length+' × '+duration:duration,
  href:sessions[0].href,program:null,status:null,price:priceLabel,priceLabel,sessions})
 return [
  ...STANDARD_SCENARIO_GROUP.sessions.map(topic=>item(topic.id,topic.title[lang],topic.description[lang],[session(topic)])),
  ...STANDARD_PROGRAM_GROUPS.map(group=>item(group.id,group.title[lang],group.description[lang],group.sessions.map(session),t.free))
 ]
}
