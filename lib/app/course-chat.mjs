const locales=['ru','en','es']
export const COURSE_CHAT_IDS=Object.freeze(['self-discovery','business-efficiency'])
const meta={
 'self-discovery':{photo:'my-page-course-stones.webp',title:{ru:'Моё самопознание',en:'My self-discovery',es:'Mi autoconocimiento'},detail:{ru:'Личные тесты и самопознание',en:'Personal assessments and self-discovery',es:'Pruebas personales y autoconocimiento'}},
 'business-efficiency':{photo:'shamanic-cards-business-hd.avif',title:{ru:'Бизнес-навыки',en:'Business Skills',es:'Habilidades empresariales'},detail:{ru:'Профессиональные тесты и практики',en:'Professional assessments and practice',es:'Pruebas y prácticas profesionales'}}
}
export function courseChatCourse(id,locale){
 if(!COURSE_CHAT_IDS.includes(id)||!locales.includes(locale))return null
 const course=meta[id],path='/'+locale+'/app/daybook/'
 return {id,title:course.title[locale],detail:course.detail[locale],photo:'/images/holistic-house/'+course.photo,
  href:id==='self-discovery'?path+'self-discovery?version=13':path+'courses/business-efficiency'}
}
export function courseChatLesson(id,locale,row){
 const course=courseChatCourse(id,locale)
 if(!course||!Number.isInteger(row?.number)||row.number<1||row.number>16||typeof row.title!=='string'||!row.title.trim())return null
 return {number:row.number,title:row.title.trim(),resume:row.resume===true,href:course.href+(id==='self-discovery'?'&':'?')+'lesson='+row.number}
}
export function isCourseChatStartCommand(input,locale){
 if(typeof input!=='string'||input.length>120)return false
 const phrase=input.normalize('NFKC').toLowerCase().trim().replace(/[.!?¡¿…]+$/gu,'').replace(/^[¡¿]+/gu,'').trim().replace(/\s+/gu,' ')
 const commands={ru:/^(?:пройди|пройти|начать|продолжить|давай (?:пройд[её]м|начн[её]м))(?: (?:следующ(?:ее занятие|ую сессию|ий урок)|это занятие|этот урок))?$/u,
 en:/^(?:start|continue|begin|take it|let['’]s (?:start|continue))(?: (?:the )?(?:(?:next|this) )?(?:lesson|session))?$/u,
 es:/^(?:empezar|comenzar|continuar|iniciar|vamos a empezar)(?: (?:la )?(?:siguiente lección|siguiente sesión|lección|sesión))?$/u}
 return Object.hasOwn(commands,locale)&&commands[locale].test(phrase)
}
