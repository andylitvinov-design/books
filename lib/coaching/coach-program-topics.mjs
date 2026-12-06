import {goalV2TopicById} from './my-goal-v2.mjs'
// The program selection is an editorial direction, not an enrollment or progress update.
// Thematic Clarity and Business groups below are retained for historical four-session records.
// Existing coaching session IDs retain their original four-session meaning.
import {LEGACY_BUSINESS_SYLLABUS} from '../app/business-daybook.mjs'

const locales=['en','ru','es']
const copy=(en,ru,es)=>Object.freeze({en,ru,es})
const CLARITY_SYLLABUS={
 en:[['Discover yourself','Understand your current situation, wishes and needs.'],['Understand what is happening','Explore facts, feelings, needs and available support.'],['Restore energy and support','Identify gentle practices and resources for your wellbeing.'],['Choose your next direction','Review changes and define one achievable next step.']],
 ru:[['Познать себя','Исследуйте текущее состояние, желания и потребности.'],['Понять, что происходит','Разберите факты, чувства, потребности и доступную поддержку.'],['Восстановить силы и опору','Найдите бережные практики и ресурсы для своего состояния.'],['Выбрать направление','Оцените изменения и определите один реалистичный следующий шаг.']],
 es:[['Conócete','Explora tu situación actual, deseos y necesidades.'],['Comprende lo que ocurre','Explora hechos, emociones, necesidades y apoyo disponible.'],['Recupera energía y apoyo','Identifica prácticas suaves y recursos para tu bienestar.'],['Elige tu próximo rumbo','Revisa los cambios y define un siguiente paso alcanzable.']]
}
const goalTitle={
 en:['Find Your Goal', 'Ignite Motivation', 'Build an Action Plan', 'Activate Resources', 'Overcome Inner Blocks', 'Find New Opportunities', 'Accelerate Toward the Goal', 'Results & New Perspectives'],
 ru:['Найти свою цель', 'Зажечь мотивацию', 'Построить план', 'Активировать ресурсы', 'Преодолеть препятствия', 'Найти возможности', 'Ускорение к цели', 'Итоги и новые перспективы'],
 es:['Encuentra tu meta', 'Encender la motivación', 'Construir un plan', 'Activar recursos', 'Superar obstáculos', 'Encontrar posibilidades', 'Acelerar hacia la meta', 'Resultados y nuevas perspectivas']
}
const goalDetail={
 en:['Clarify your desired outcome', 'Reconnect with your inner why', 'Choose your next practical actions', 'Find your energy and support', 'Work with obstacles gently', 'Discover new options and solutions', 'Strengthen what works and adjust your next actions', 'Reflect on results and choose what comes next'],
 ru:['Что конкретно я хочу получить', 'Зачем мне это важно', 'Мои следующие действия', 'Моя энергия, люди и поддержка', 'Мягкая работа со страхами', 'Новые пути и решения', 'Усилить работающие действия и скорректировать план', 'Оценить результаты и выбрать дальнейшее направление'],
 es:['Aclarar el resultado deseado', 'Reconectar con tu porqué', 'Planificar los próximos pasos', 'Encontrar energía y apoyo', 'Abordar bloqueos con cuidado', 'Explorar nuevas soluciones', 'Reforzar lo que funciona y ajustar las acciones', 'Revisar resultados y elegir el siguiente rumbo']
}
const goalIds=['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration']
const entries=(group,ids,read)=>Object.freeze(ids.map((id,index)=>Object.freeze({
 id:group+'_'+id,programId:group,number:index+1,
 title:Object.freeze(Object.fromEntries(locales.map(l=>[l,read(l,index)[0]]))),
 description:Object.freeze(Object.fromEntries(locales.map(l=>[l,read(l,index)[1]])))
})))
export const INTRODUCTORY_COACH_SESSION_ID='introductory'
export const INTRODUCTORY_COACH_SESSION=Object.freeze({
 id:INTRODUCTORY_COACH_SESSION_ID,
 title:copy('Introductory session','Вводная сессия','Sesión introductoria'),
 description:copy('Clarify your request, get acquainted and optionally review your personal profile.',
  'Познакомьтесь, проясните запрос и при желании исследуйте личный профиль.',
  'Aclara tu petición, conoce al coach y revisa tu perfil personal si lo deseas.')
})
export const COACH_PROGRAM_GROUPS=Object.freeze([
 Object.freeze({id:'clarity',title:copy('Clarity · archived topics','Ясность · архивные темы','Claridad · temas de archivo'),
  sessions:entries('clarity',['discover','understand','support','direction'],(l,i)=>CLARITY_SYLLABUS[l][i])}),
 Object.freeze({id:'goal',title:copy('Goal Achievement (Business Coaching)','Достижение цели (бизнес-коучинг)','Logro de la meta (coaching empresarial)'),
  sessions:entries('goal',goalIds,(l,i)=>[goalTitle[l][i],goalDetail[l][i]])}),
 Object.freeze({id:'business',title:copy('Business · archived topics','Бизнес · архивные темы','Negocios · temas de archivo'),
  sessions:entries('business',['strategy','design','transformation','execution'],(l,i)=>LEGACY_BUSINESS_SYLLABUS[l][i])})
])
export const COACH_PROGRAM_SESSIONS=Object.freeze(COACH_PROGRAM_GROUPS.flatMap(group=>group.sessions))

export function goalTopicById(id){
 return goalV2TopicById(id)||COACH_PROGRAM_SESSIONS.find(topic=>topic.programId==='goal'&&topic.id===id)||null
}

// Preserve a registered thematic session when choosing another coach.
export function goalCoachHref(href,id){
 if(!goalTopicById(id)||typeof href!=='string'||!/^\/(?:en|ru|es)\/(?:my-coach|coaching\/sessions)(?:\?|$)/.test(href))return href
 const url=new URL(href,'https://local.invalid')
 if(url.searchParams.has('clarityDay')||url.searchParams.has('courseRunId'))return href
 url.searchParams.set('goalCourse',id)
 return url.pathname+url.search
}

// The generic portrait now defaults to a course. An explicit request to talk
// with a coach opens the ordinary conversation while retaining any course choice.
export function introductoryCoachHref(href) {
  if (typeof href !== 'string' || !/^\/(?:en|ru|es)\/coaching\/sessions\?/.test(href)) return href
  const url = new URL(href, 'https://local.invalid')
  const selected = ['clarityDay', 'courseRunId', 'goalCourse', 'greetingProgram', 'greetingTopic']
  if (!url.searchParams.has('coach') || selected.some(key => url.searchParams.has(key))) return href
  url.searchParams.set('greetingProgram', 'clarity')
  url.searchParams.set('greetingTopic', INTRODUCTORY_COACH_SESSION_ID)
  return url.pathname + url.search + url.hash
}
