import {STAGES} from './app/daybook-stages.mjs'
import {GOAL_V2_GROUP,GOAL_V2_WEEKS} from './coaching/my-goal-v2.mjs'
// Stage art IDs remain presentation-only; session identities and copy are v2.
const COPY={
 en:{heading:'8 stages to my goal',subtitle:'From vision to self-realization.',week:'Session',practice:'In this session',result:'Your takeaway',benefits:'What you’ll gain',benefitsList:[['Clarity & direction','Choose a meaningful goal'],['Personal power','Discover your inner resources'],['Real-world action','Create concrete change'],['New horizons','Review outer and inner progress']]},
 ru:{heading:'8 этапов к моей цели',subtitle:'От видения к самореализации.',week:'Сессия',practice:'На этом занятии',result:'Ваш итог',benefits:'Что даст программа',benefitsList:[['Ясность и направление','Выбрать осмысленную цель'],['Личная сила','Раскрыть внутренние ресурсы'],['Действия','Создавать реальные изменения'],['Новые горизонты','Оценить внешний и внутренний прогресс']]},
 es:{heading:'8 etapas hacia mi meta',subtitle:'De la visión a la autorrealización.',week:'Sesión',practice:'En esta sesión',result:'Tu resultado',benefits:'Qué conseguirás',benefitsList:[['Claridad y dirección','Elegir una meta significativa'],['Poder personal','Descubrir tus recursos internos'],['Acción real','Crear cambios concretos'],['Nuevos horizontes','Revisar el progreso externo e interno']]}
};
export function getGoalLanding(locale='en'){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang];
 return {...t,lessons:GOAL_V2_GROUP.sessions.map((s,i)=>({id:STAGES[i]?.id??'review',sessionId:s.id,number:s.number,title:s.title[lang],subtitle:s.description[lang],points:GOAL_V2_WEEKS[i].steps.map(p=>p.title[lang]),outcome:s.outcome[lang]}))};
}
