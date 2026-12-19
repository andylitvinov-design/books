import {coachCourseEntryHref,coachCourseTitle} from '../coaching/course-catalog.mjs'
import {coachChannelHref} from '../coaching/goal-entry-link.mjs'
import {coachSessionHref,localCoachText,normalizeCoachSettings,PUBLIC_COACH_PERSONAS} from '../coaching/persona-registry-public.mjs'
import {COURSE_CHAT_IDS,courseChatCourse} from './course-chat.mjs'

const localeIds=['ru','en','es']
const reiki={ru:'Практик Рейки',en:'Reiki Practitioner',es:'Practicante de Reiki'}
export function chatNewCourseOptions(locale){
 if(!localeIds.includes(locale))return []
 return [
  {id:'tests',title:{ru:'Тесты',en:'Tests',es:'Pruebas'}[locale],href:'/'+locale+'/app/tests',photo:'/images/holistic-house/course-start-heron.webp',openTestChat:true},
  ...COURSE_CHAT_IDS.map(id=>({...courseChatCourse(id,locale),resolveNext:true})),
  ...['anti-stress-skills','express-relax','goal','clarity'].map(id=>({id,title:coachCourseTitle(id,locale),href:coachCourseEntryHref(locale,id)})),
  {id:'reiki',title:reiki[locale],href:'/'+locale+'/academy/reiki/free-practitioner-course'}
 ].filter(x=>x.title&&x.href)
}
export function chatNewCoachOptions(locale){
 if(!localeIds.includes(locale))return []
 return PUBLIC_COACH_PERSONAS.flatMap(coach=>{
  if(!coach?.id)return []
  const href=coachChannelHref(coachSessionHref(locale,coach.id,normalizeCoachSettings(coach.id)),'written-chat')
  const title=localCoachText(coach.name,locale)
  return href&&title?[{id:coach.id,title,href}]:[]
 })
}
