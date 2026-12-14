import {NEW_COACH_OFFER_IDS,publicCoachOffer} from './coaching/public-coach-offers.mjs'
import {COACH_COMPARISON_IDS,COACH_LAUNCH_IDS,COACH_COMPARISON_LOCALES,getCoachProgramComparison,legacyCoursePreview,coachCourseSessionCount} from './coach-program-comparison.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './coaching/persona-registry.mjs'
import {CLARITY_TASKS} from './app/clarity-program.mjs'
import {canonicalCoachCourseId,coachCourseDetailsHref} from './coaching/course-catalog.mjs'
import {daybookGames} from './app/daybook-games.mjs'
import {INNER_POWER_ID,innerPowerPreview} from './coaching/inner-power.mjs'
import {PSYCHOSOMATICS_ID,psychosomaticsPreview} from './coaching/psychosomatics-product.mjs'
import {deepAntiStressCopy} from './coaching/deep-anti-stress-product.mjs'
import {STANDARD_SCENARIO_GROUP} from './coaching/standard-scenario-public.mjs'
import {goalCoachHref} from './coaching/goal-entry-link.mjs'

const COPY={
 en:{back:'My Coach',daybook:'My Daybook',meet:'Meet Your Coach',choose:'Choose another coach',all:'All Coaches',fewer:'Show carousel',start:'Start Your Course with {name}',details:'About this course',plan:'Session plan',unavailable:'Enrollment is not open yet',mira:'Gentle clarity and support for your next step.',clarity:'3 sessions to gain clarity, see your situation from a new perspective, and set your goal.'},
 ru:{back:'Мой коуч',daybook:'Мой дневник',meet:'Познакомьтесь с коучем',choose:'Выберите другого коуча',all:'Все коучи',fewer:'Свернуть список',start:'Начать курс · {name}',details:'О курсе',plan:'План сессий',unavailable:'Запись пока не открыта',mira:'Мягкая поддержка и ясность для вашего следующего шага.',clarity:'3 сессии, чтобы прояснить ситуацию, лучше понять себя и определить цель.'},
 es:{back:'Mi coach',daybook:'Mi diario',meet:'Conoce a tu coach',choose:'Elige otro coach',all:'Todos los coaches',fewer:'Ver carrusel',start:'Empieza tu curso con {name}',details:'Sobre este curso',plan:'Plan de sesiones',unavailable:'La inscripción aún no está abierta',mira:'Claridad y apoyo para tu próximo paso.',clarity:'3 sesiones para ganar claridad, comprender tu situación y definir tu meta.'}
}
export const normalizeLaunchCoach=id=>typeof id==='string'&&PUBLIC_COACH_PERSONA_IDS.includes(id)?id:'mira'
export function coachCourseLaunchHref(locale,program,coach){
 if(!COACH_COMPARISON_LOCALES.includes(locale))return null
 // Current standalone modules have an existing thematic entry, not a product
 // landing or checkout. No coach is a chooser intent; never silently pick one.
 if(STANDARD_SCENARIO_GROUP.sessions.some(s=>s.id===program)){
  const root=typeof coach==='string'&&PUBLIC_COACH_PERSONA_IDS.includes(coach)
   ?'/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coach):'/'+locale+'/my-coach'
  return goalCoachHref(root,program)
 }
 if(!COACH_LAUNCH_IDS.includes(program))return null
 const id=canonicalCoachCourseId(program)
 if(id)return coachCourseDetailsHref(locale,id,coach)
 const path='/'+locale+'/my-coach/programs/'+program
 return typeof coach==='string'&&PUBLIC_COACH_PERSONA_IDS.includes(coach)?path+'?coach='+encodeURIComponent(coach):path
}
export function getCoachCourseLaunch(locale,program){
 if(!COACH_COMPARISON_LOCALES.includes(locale)||!COACH_LAUNCH_IDS.includes(program))return null
 const {lang,copy,programs}=getCoachProgramComparison(locale)
 const original=NEW_COACH_OFFER_IDS.includes(program)?publicCoachOffer(lang,program):program===INNER_POWER_ID?innerPowerPreview(lang):program===PSYCHOSOMATICS_ID?psychosomaticsPreview(lang):programs.find(p=>p.id===canonicalCoachCourseId(program))||legacyCoursePreview(locale,program)
 const deep=original.id==='anti-stress'?deepAntiStressCopy(lang):null
 const course=deep?{...original,title:deep.title,description:deep.intro}:original
 return {lang,course,copy:{...COPY[lang],practice:copy.practice,open:copy.open,session:copy.session,meetAction:copy.meet,language:copy.language,terms:copy.terms,preview:copy.preview,draft:copy.draft,healthNote:copy.healthNote,priceNote:copy.priceNote,sessions:copy.sessions},
  intro:original.previewOnly?[original.duration,original.description].join(' · '):deep?[deep.duration,deep.intro].join(' · '):[coachCourseSessionCount(lang,course.count),course.description].filter(Boolean).join(' · ')}
}

export function courseLaunchNeighbor(id,direction){
 const index=COACH_COMPARISON_IDS.indexOf(id)
 if(index<0||![-1,1].includes(direction))return null
 return COACH_COMPARISON_IDS[(index+direction+COACH_COMPARISON_IDS.length)%COACH_COMPARISON_IDS.length]
}
export function courseLaunchPresentation(lang,course){
 const title=course.title
 const clarity=course.id==='clarity'
 const duration=course.previewOnly?course.duration:clarity?({en:course.count+' sessions of 20 minutes',ru:course.count+' сессии по 20 минут',es:course.count+' sesiones de 20 minutos'})[lang]:coachCourseSessionCount(lang,course.count)
 const count=clarity?CLARITY_TASKS[lang].reduce((n,tasks,i)=>n+tasks.length+daybookGames(lang,i+1).length,0):0
 const bonus=clarity?({en:count+' Daybook practices',ru:'Практик в дневнике: '+count,es:count+' prácticas en el diario'})[lang]:null
 return {title,duration,price:course.price,bonus}
}
