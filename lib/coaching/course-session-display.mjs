import {coachCourseSessionCount} from '../coach-program-comparison.mjs'
import {COACH_ACQUAINTANCE_TARGET_SECONDS} from './coach-acquaintance.mjs'
import {CLARITY_COURSE_SECONDS} from './clarity-course.mjs'
import {GOAL_V2_GROUP,goalV2Blueprint} from './my-goal-v2.mjs'
import {ANTI_STRESS_SESSION_SECONDS} from './anti-stress-course.mjs'
import {expressRelaxCatalogDurationSeconds} from './express-relax-catalog.mjs'

// Use the authored session contracts, not a global coach timer or the total course length.
const localized={
 en:{upTo:'up to',each:'min each',minutes:'min',lessons:'lessons',approx:'about',selfPaced:'No fixed sessions · self-paced',unknownCount:'Session count pending',unknownTime:'duration pending'},
 ru:{upTo:'до',each:'мин',minutes:'мин',lessons:'занятий',approx:'около',selfPaced:'Без фиксированных сессий · свой темп',unknownCount:'Количество сессий уточняется',unknownTime:'длительность уточняется'},
 es:{upTo:'hasta',each:'min por sesión',minutes:'min',lessons:'lecciones',approx:'aprox.',selfPaced:'Sin sesiones fijas · a tu ritmo',unknownCount:'Número de sesiones por confirmar',unknownTime:'duración por confirmar'}
}
const goalMinutes=()=> {
 const durations=GOAL_V2_GROUP.sessions.map(s=>goalV2Blueprint(s.id)?.durationSeconds)
 return durations.length&&durations.every(n=>Number.isFinite(n)&&n>0&&n===durations[0])?durations[0]/60:null
}
export function coachCourseSessionSummary(locale,course){
 const lang=Object.hasOwn(localized,locale)?locale:'en'
 const t=localized[lang]
 if(course.publicFormat){
  if(course.summary)return course.summary
  const duration=lang==='ru'&&course.count>1?'по '+course.durationMinutes+' '+t.each:course.durationMinutes+' '+(course.count>1?t.each:t.minutes)
  return coachCourseSessionCount(lang,course.count)+' · '+duration
 }
 if(course.id==='self-discovery')return '16 '+t.lessons+' · '+t.approx+' 5–10 '+t.minutes
 // The Key Skills landing describes 14 self-guided lessons, often about 5–12 min, not live coach sessions.
 if(course.id==='anti-stress-skills')return '14 '+t.lessons+' · '+t.approx+' 5–12 '+t.minutes
 // Acquaintance is one optional encounter per coach, not a fixed multi-session enrollment.
 const count=course.id==='acquaintance'?1:course.count
 const mins=course.previewOnly&&Number.isFinite(course.durationMinutes)?course.durationMinutes:course.id==='acquaintance'?COACH_ACQUAINTANCE_TARGET_SECONDS/60:
  course.id==='clarity'?CLARITY_COURSE_SECONDS/60:
  course.id==='goal'?goalMinutes():
  course.id==='anti-stress'?ANTI_STRESS_SESSION_SECONDS/60:
  course.id==='express-relax'?expressRelaxCatalogDurationSeconds(lang)/60:null
 const countLabel=coachCourseSessionCount(lang,count)||t.unknownCount
 if(!Number.isFinite(mins)||mins<=0)return countLabel+' · '+t.unknownTime
 const duration=course.id==='acquaintance'?t.upTo+' '+mins+' '+t.minutes:
  lang==='ru'&&count>1?'по '+mins+' '+t.each:mins+' '+(count>1?t.each:t.minutes)
 return countLabel+' · '+duration
}
