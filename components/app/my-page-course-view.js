import {BookOpen,Briefcase,Flower2,MessageCircle,Target} from 'lucide-react'
import {coachCourseEntryHref,coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {savedCoachCourseTitle} from '@/lib/app/my-page-courses.mjs'
import {clarityMyPageRunHref} from '@/lib/coaching/clarity-resume-scope.mjs'
import {goalV2DaybookHref} from '@/lib/profile/profile-daybook-route.mjs'

const ASSESSMENTS={
 en:{self:'Self-discovery',business:'Business Effectiveness',detail:'Business assessments · 16 lessons',lessons:'16 lessons',results:'Course results',history:'All test results',coverage:'Test catalogue'},
 ru:{self:'Самопознание',business:'Бизнес-эффективность',detail:'Бизнес-тестирование · 16 занятий',lessons:'16 занятий',results:'Результаты курса',history:'Все результаты тестов',coverage:'Каталог тестов'},
 es:{self:'Autoconocimiento',business:'Eficacia empresarial',detail:'16 lecciones prácticas · pruebas en español pendientes',lessons:'16 lecciones',results:'Resultados del curso',history:'Todos los resultados de pruebas',coverage:'Catálogo de pruebas'}
}
export const COURSE_COPY={
 en:{assessments:ASSESSMENTS.en,title:'My Courses',all:'All my courses',loading:'Loading your courses…',empty:'No courses started yet.',partial:'Some course history is unavailable or incomplete.',retry:'Try again',growth:'Personal course',calm_balance:'Calm & Balance',business_focus:'Focus & Productivity',confidence:'Confidence & Inner Strength',reiki:'Reiki Practitioner',business:'90-day business programme',coach:'My Coach',run:'Course',session:'Session',minutes:'min',lessons:'lessons',days:'days',slides:'Saved position',saved:'Saved sessions',active:'Continue',paused:'Paused',setup:'Continue setup',completed:'Completed',closed:'Archived',unknown:'Progress unavailable',progress:'Course progress',time:'Coaching time',review:'Open history'},
 ru:{assessments:ASSESSMENTS.ru,title:'Мои курсы',all:'Все мои курсы',loading:'Загружаем ваши курсы…',empty:'Вы ещё не начали ни одного курса.',partial:'Часть истории курсов недоступна или загружена не полностью.',retry:'Повторить',growth:'Персональный курс',calm_balance:'Антистресс',business_focus:'Фокус и продуктивность',confidence:'Уверенность и опора',reiki:'Практик Рейки',business:'Бизнес-программа на 90 дней',coach:'Мой коуч',run:'Курс',session:'Сессия',minutes:'мин',lessons:'уроков',days:'дней',slides:'Сохранённая позиция',saved:'Сохранённые сессии',active:'Продолжить',paused:'На паузе',setup:'Продолжить настройку',completed:'Завершён',closed:'В архиве',unknown:'Прогресс недоступен',progress:'Прогресс курса',time:'Время коучинга',review:'Открыть историю'},
 es:{assessments:ASSESSMENTS.es,title:'Mis cursos',all:'Todos mis cursos',loading:'Cargando tus cursos…',empty:'Todavía no has iniciado ningún curso.',partial:'Parte del historial de cursos no está disponible o está incompleto.',retry:'Reintentar',growth:'Curso personal',calm_balance:'Antiestrés',business_focus:'Enfoque y productividad',confidence:'Confianza y fortaleza interior',reiki:'Practicante de Reiki',business:'Programa empresarial de 90 días',coach:'Mi coach',run:'Curso',session:'Sesión',minutes:'min',lessons:'lecciones',days:'días',slides:'Posición guardada',saved:'Sesiones guardadas',active:'Continuar',paused:'En pausa',setup:'Continuar configuración',completed:'Completado',closed:'Archivado',unknown:'Progreso no disponible',progress:'Progreso del curso',time:'Tiempo de coaching',review:'Abrir historial'}
}
export function courseView(c,locale,t=COURSE_COPY[locale]){
 const root='/'+locale,appRoot='/'+(locale==='es'?'en':locale)+'/app'
 const fallback=c.done===null||c.total===null?'':c.done+'/'+c.total
 switch(c.kind){
  case 'self-discovery':{
   // These measurements cover the full catalogue. Keep that history separate
   // from the current course and its own results.
   const assessment=t.assessments
   return {
    title:assessment.self,
    detail:[assessment.coverage,fallback?fallback+' '+({en:'tests',ru:'тестов',es:'pruebas'}[locale]):'',c.axes+'/16 '+({en:'axes',ru:'осей',es:'ejes'}[locale])].filter(Boolean).join(' · '),
    href:coachCourseEntryHref(locale,'self-discovery'),
    historyHref:root+'/app/daybook/self-discovery?theme=all&view=results',Icon:BookOpen
   }
  }
  case 'goal':return {art:/health|здоров|salud|well.?being/i.test(c.title)?'health':/money|деньг|финанс|dinero|finanz/i.test(c.title)?'money':'goal',title:c.title,detail:c.progress?c.progress.completedWeeks+'/8 '+({en:'practice sessions completed',ru:'сессий с выполненными практиками',es:'sesiones con prácticas completadas'})[locale]:'',href:c.progress?.next?goalV2DaybookHref(root+'/app',c.id,c.progress.next.week,c.progress.next.step):goalV2DaybookHref(root+'/app',c.id),Icon:Target}
  case 'growth':return {art:c.courseId==='anti-stress-skills'||c.presetId==='calm_balance'?'antistress':'growth',title:coachCourseTitle(c.courseId,locale)||t[c.presetId]||t.growth,detail:fallback?fallback+' '+t.lessons:'',href:appRoot+'/course?view=courses&courseId='+encodeURIComponent(c.id),Icon:BookOpen}
  case 'reiki':return {title:t.reiki,detail:fallback?(c.state==='completed'?fallback+' · '+t.completed:t.slides+' · '+fallback):'',href:root+'/academy/principles-of-energywork/learn'+(c.slideId?'?slide='+encodeURIComponent(c.slideId):''),Icon:Flower2}
  case 'business-coaching':return {art:'business',title:c.title?.[locale],detail:fallback+' '+t.lessons,href:root+'/app/daybook/business?businessRunId='+encodeURIComponent(c.id)+(c.day?'&week='+c.day:''),Icon:Briefcase}
  case 'business':return {title:t.business,detail:fallback+' '+t.days,href:appRoot+'/business',Icon:Briefcase}
  case 'clarity':{
   const href=clarityMyPageRunHref(locale,c)
   return href?{title:coachCourseTitle('clarity',locale)+' · '+t.run+' '+c.ordinal,detail:[c.day?t.session+' '+c.day+'/3':'',t.time+' '+Math.floor(c.done/60000)+'/60 '+t.minutes].filter(Boolean).join(' · '),href,Icon:MessageCircle}:null
  }
  case 'legacy':{
   return {art:c.group==='antistress'?'antistress':'clarity',title:savedCoachCourseTitle(c.group,locale)||t.coach,detail:t.saved+' · '+c.done,href:appRoot+'/my-coaching-plan?tab=reports',Icon:['goal','goal_v2'].includes(c.group)?Target:MessageCircle}
  }
  case 'therapy':return {art:'antistress',title:coachCourseTitle('anti-stress',locale),detail:[c.day?t.session+' '+c.day+'/3':'',Math.floor(c.done/60000)+'/45 '+t.minutes].filter(Boolean).join(' · '),href:appRoot+'/my-coaching-plan?tab=reports&antiStressRun='+encodeURIComponent(c.id),Icon:Flower2}
  default:return null
 }
}
