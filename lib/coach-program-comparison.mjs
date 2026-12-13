import {variedRestCourseCard} from './coaching/express-relax-varied-practices.mjs'
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_PACING,guidedImmersionPractice} from './coaching/express-relax-guided-immersion.mjs'
import {resolveExpressScenarioRelease} from './coaching/express-scenario-releases.mjs'
import {PUBLIC_COACH_OFFER_IDS,NEW_COACH_OFFER_IDS,publicCoachOffers} from './coaching/public-coach-offers.mjs'
import {INNER_POWER_ID,innerPowerPreview} from './coaching/inner-power.mjs'
import {PERSONALITY_ASSESSMENT_V8,PERSONALITY_MODULES} from './app/personality-assessment-v8.mjs'
import {PSYCHOSOMATICS_ID,psychosomaticsPreview} from './coaching/psychosomatics-product.mjs'
import {EXPRESS_RELAX_LESSONS} from './coaching/express-relax.mjs'
import {COACH_COURSE_IDS, coachCourseTitle, coachCourseDefinition} from './coaching/course-catalog.mjs'
import {COACH_PROGRAM_GROUPS} from './coaching/coach-program-topics.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_SCENARIO_SECONDS} from './coaching/standard-scenario-public.mjs'
import {CLARITY_SYLLABUS} from './app/clarity-program.mjs'
import {coachPromotionalPricing} from './coaching/course-promotional-pricing.mjs'
import {deepAntiStressCopy} from './coaching/deep-anti-stress-product.mjs'

// The owner-approved offer comparison. Paid prices are planned course prices,
// not payment SKUs, entitlement grants, previous selling prices or checkout.
export const COACH_PROGRAM_PREVIEW_PRICE_EUR=19.90
export const COACH_COMPARISON_IDS=COACH_COURSE_IDS
export const COACH_COMPARISON_LOCALES=Object.freeze(['en','ru','es'])
const COPY={
 en:{
  title:'Programs & details',subtitle:'Compare coaching paths and choose the best fit.',back:'Back to My Coach',language:'Interface language',startHere:'Start here',free:'Free',start:'Start Free Program',sessions:'sessions',
  terms:'Three free workbook days with planned AI coaching sessions of up to 20 minutes. Session access and the daily limit remain governed by My Coach.',
  priceNote:'Prices shown are planned total course prices. Paid enrollment is not open yet.',preview:'Program preview · enrollment not yet open',draft:'Proposed session outline · enrollment not yet open',
  love:['Love Coaching','Relationships and emotional clarity.'],
  health:['Health Coaching','Energy, balance and everyday wellbeing.'],
  loveRows:['Relationship goals','Needs and values','Emotional awareness','Personal boundaries','Communication and listening','Recurring relationship patterns','Connection and intimacy','Integration and next steps'],
  healthRows:['Wellbeing goals','Life balance and energy','Daily routines','Stress and relaxation','Rest and sleep habits','Supportive resources','Sustainable actions','Review and next steps'],
  healthNote:'Coaching supports everyday habits and reflection; it is not medical advice or treatment.'
 },
 ru:{
  title:'Программы и подробности',subtitle:'Сравните программы коучинга и выберите свою.',back:'Назад в My Coach',language:'Язык интерфейса',startHere:'Начните здесь',free:'Бесплатно',start:'Начать бесплатную программу',sessions:'сессий',
  terms:'Три бесплатных дня практики и плановые AI-сессии до 20 минут. Доступ и дневной лимит определяются правилами My Coach.',
  priceNote:'Указана плановая стоимость всего курса. Запись на платные программы пока не открыта.',preview:'Программа · запись пока не открыта',draft:'Предварительный план сессий · запись пока не открыта',
  love:['Коучинг любви','Отношения и эмоциональная ясность.'],
  health:['Коучинг здоровья','Энергия, баланс и повседневное благополучие.'],
  loveRows:['Цели в отношениях','Потребности и ценности','Осознание эмоций','Личные границы','Общение и умение слушать','Повторяющиеся сценарии','Близость и контакт','Интеграция и следующие шаги'],
  healthRows:['Цели благополучия','Баланс жизни и энергия','Повседневные привычки','Стресс и расслабление','Отдых и привычки сна','Ресурсы поддержки','Устойчивые действия','Итоги и следующие шаги'],
  healthNote:'Коучинг помогает осмыслять привычки и состояние; не заменяет медицинскую помощь.'
 },
 es:{
  title:'Programas y detalles',subtitle:'Compara los programas y elige el adecuado para ti.',back:'Volver a My Coach',language:'Idioma de la interfaz',startHere:'Empieza aquí',free:'Gratis',start:'Empezar programa gratis',sessions:'sesiones',
  terms:'Tres días gratuitos de práctica y sesiones de coaching IA previstas de hasta 20 minutos. El acceso y el límite diario se rigen por My Coach.',
  priceNote:'Los precios son importes previstos para el curso completo. La inscripción de pago aún no está abierta.',preview:'Vista del programa · inscripción aún no disponible',draft:'Plan provisional de sesiones · inscripción aún no disponible',
  love:['Coaching de amor','Relaciones y claridad emocional.'],
  health:['Coaching de salud','Energía, equilibrio y bienestar cotidiano.'],
  loveRows:['Metas en las relaciones','Necesidades y valores','Conciencia emocional','Límites personales','Comunicación y escucha','Patrones recurrentes','Conexión e intimidad','Integración y próximos pasos'],
  healthRows:['Metas de bienestar','Equilibrio vital y energía','Rutinas diarias','Estrés y relajación','Descanso y hábitos de sueño','Recursos de apoyo','Acciones sostenibles','Balance y próximos pasos'],
  healthNote:'El coaching apoya los hábitos cotidianos y la reflexión; no sustituye la atención médica.'
 }
}
export const COACH_VISIBLE_PROGRAM_IDS=PUBLIC_COACH_OFFER_IDS
export const COACH_LAUNCH_IDS=Object.freeze([...COACH_COURSE_IDS,...NEW_COACH_OFFER_IDS,PSYCHOSOMATICS_ID,INNER_POWER_ID,'business','love','health'])
const courseCopy={
 en:{
  subtitle:'Choose your coaching or self-guided course.',details:'View course',practice:'Open practices',open:'Open course',session:'Start session',meet:'Meet your coach',
  acquaintance:'Meet your coach, share what matters to you and choose what to save in your profile.',
  clarity:'Clarify what you want and define your goal.',
  goal:'Work toward your goal through eight business coaching sessions.',
  'anti-stress':'Explore grounding, calm and personal resources in three sessions.',
  'anti-stress-skills':'Practise everyday skills for managing stress.', 'self-discovery':'Four independent modules, 16 lessons, 48 activities, four personal passports and optional questionnaires. Educational self-assessment, not a clinical diagnosis.',
  'express-relax':'Seven Arts of Relaxation. Choose a coach and try a five-minute guided practice at your own pace.',
  stressRows:['My Ground','My Calm','My Resource']
 },
 ru:{
  subtitle:'Выберите курс с коучем или программу для самостоятельной работы.',details:'О курсе',practice:'Открыть практики',open:'Открыть курс',session:'Начать сессию',meet:'Познакомиться с коучем',
  acquaintance:'Познакомьтесь с коучем, расскажите о важном и выберите, что сохранить в профиле.',
  clarity:'Проясните, чего вы хотите, и сформулируйте цель.',
  goal:'Продвигайтесь к своей цели за восемь сессий бизнес-коучинга.',
  'anti-stress':'Исследуйте свою опору, спокойствие и ресурсы за три сессии.',
  'anti-stress-skills':'Освойте повседневные навыки работы со стрессом.', 'self-discovery':'Четыре самостоятельных модуля, 16 занятий, 48 заданий, четыре паспорта и программы развития. Самооценка, не клиническая диагностика.',
  'express-relax':'Семь искусств расслабления. Выберите коуча и попробуйте пятиминутную практику в своём темпе.',
  stressRows:['Моя опора','Моё спокойствие','Мой ресурс']
 },
 es:{
  subtitle:'Elige un curso de coaching o un programa de trabajo personal.',details:'Ver curso',practice:'Abrir prácticas',open:'Abrir curso',session:'Iniciar sesión',meet:'Conoce a tu coach',
  acquaintance:'Conoce a tu coach, comparte lo que te importa y elige qué guardar en tu perfil.',
  clarity:'Aclara qué quieres y define tu meta.',
  goal:'Avanza hacia tu meta a lo largo de ocho sesiones de coaching empresarial.',
  'anti-stress':'Explora tu apoyo, tu calma y tus recursos en tres sesiones.',
  'anti-stress-skills':'Practica habilidades cotidianas para gestionar el estrés.', 'self-discovery':'Cuatro módulos independientes, 16 lecciones, 48 actividades, cuatro pasaportes y planes. Autoevaluación, no diagnóstico clínico.',
  'express-relax':'Siete artes de la relajación. Elige un coach y prueba una práctica de cinco minutos a tu ritmo. Voz en directo en ruso e inglés.',
  stressRows:['Mi apoyo','Mi calma','Mi recurso']
 }
}
export function coachCourseSessionCount(locale,count){
 if(!Number.isInteger(count)||count<1)return null
 const unit=locale==='ru'?({one:'сессия',few:'сессии',many:'сессий'})[new Intl.PluralRules('ru').select(count)]:
  locale==='es'?(count===1?'sesión':'sesiones'):(count===1?'session':'sessions')
 return count+' '+unit
}
// Project only the admitted five-minute edition. Editorial translations and
// longer scripts do not change the course roster, timing or launch links.
export function expressRelaxCatalogCard(coachId,locale,release=resolveExpressScenarioRelease(coachId,locale)){
 const current=variedRestCourseCard(coachId,locale)
 if(!current||release?.id!==GUIDED_IMMERSION_RELEASE||release.durationSeconds!==GUIDED_IMMERSION_PACING.durationSeconds||
   !release.coachIds?.includes(coachId)||!release.locales?.includes(locale))return current
 const practice=guidedImmersionPractice(coachId,locale)
 return practice?.status==='course'?{title:practice.title,description:practice.perspective,methodId:practice.method}:current
}
export function getCoachProgramComparison(locale='en'){
 const lang=COACH_COMPARISON_LOCALES.includes(locale)?locale:'en'
 const copy=COPY[lang]
 const t=courseCopy[lang]
 const money=value=>new Intl.NumberFormat(lang==='en'?'en-IE':lang==='es'?'es-ES':'ru-RU',{style:'currency',currency:'EUR'}).format(value)
 const goal=COACH_PROGRAM_GROUPS.find(group=>group.id==='goal')
 const data={
  acquaintance:{},
  clarity:{rows:CLARITY_SYLLABUS[lang].map(([title,description])=>({title,description})),price:coachPromotionalPricing('clarity',lang).currentPrice,available:true},
  goal:{rows:goal.sessions.map(s=>({title:s.title[lang],description:s.description[lang]})),price:money(19.99)},
  'anti-stress':{title:deepAntiStressCopy(lang).title,description:deepAntiStressCopy(lang).intro,rows:t.stressRows.map(title=>({title})),price:coachPromotionalPricing('anti-stress',lang).currentPrice},
  'anti-stress-skills':{},
  'self-discovery':{rows:PERSONALITY_ASSESSMENT_V8.map(row=>({title:row.title[lang],description:PERSONALITY_MODULES[row.module-1].title[lang]+' · '+row.stages.map(stage=>stage.title[lang]).join(' · ')})),price:copy.free,available:true},
  'express-relax':{price:coachPromotionalPricing('express-relax',lang).currentPrice,rows:EXPRESS_RELAX_LESSONS.map(row=>{
   const card=expressRelaxCatalogCard(row.coachId,lang)??{title:row.title[lang],description:row.description[lang],methodId:row.methodId}
   return {coachId:row.coachId,...card}
  })}
 }
 return {lang,copy:{...copy,...t,start:t.details},programs:COACH_COURSE_IDS.map(id=>({
  id,title:coachCourseTitle(id,lang),description:t[id],count:coachCourseDefinition(id).sessionCount,rows:[],price:null,available:false,...data[id],promotion:coachPromotionalPricing(id,lang)
 }))}
}
// Keep historical course identities and direct launch routes intact; public discovery is deliberately narrower.
export function getVisibleCoachPrograms(locale='en'){
 const result=getCoachProgramComparison(locale)
 return {...result,programs:publicCoachOffers(result.lang,result.programs.find(p=>p.id==='express-relax'))}
}
// Course discovery includes current authored standalone sessions. Keep the
// legacy product/checkout roster and coach menu source unchanged.
export function getDiscoverableCoachPrograms(locale='en'){
 const result=getVisibleCoachPrograms(locale),lang=result.lang
 const standard=STANDARD_SCENARIO_GROUP.sessions.map(s=>({
  id:s.id,title:s.title[lang],description:s.description[lang].split(/(?<=[.!?])\s+/u)[0],
  count:1,durationMinutes:STANDARD_SCENARIO_SECONDS/60,price:result.copy.free,
  available:true,publicFormat:true,artId:'clarity',rows:[],standardSession:true
 }))
 return {...result,programs:[...result.programs,...standard]}
}
export function legacyCoursePreview(locale,id){
 if(!['love','health'].includes(id)||!COACH_COMPARISON_LOCALES.includes(locale))return null
 const copy=COPY[locale],rows=copy[id+'Rows'].map(title=>({title}))
 const price=new Intl.NumberFormat(locale==='en'?'en-IE':locale,{style:'currency',currency:'EUR'}).format(COACH_PROGRAM_PREVIEW_PRICE_EUR)
 return {id,title:copy[id][0],description:copy[id][1],count:rows.length,rows,price,available:false,draft:true}
}
