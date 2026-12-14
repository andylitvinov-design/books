import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'

// Public course identities. Stored sessions, purchases, workbooks and their IDs have separate lifecycles.
// Product display names are intentionally identical in every locale; IDs remain stable.
export const BASIC_COACHING_TITLE = 'Basic Coaching'
export const BASIC_INTERVIEW_TITLE = 'Basic Interview'
const locales = ['en', 'ru', 'es']
function course(id, sessionCount, en, ru, es) {
  return Object.freeze({id, sessionCount, title: Object.freeze({en, ru, es})})
}
const courses = [
  course('acquaintance', null, 'Get to know me', 'Знакомство', 'Conóceme'),
  course('clarity', 3, BASIC_COACHING_TITLE, BASIC_COACHING_TITLE, BASIC_COACHING_TITLE),
  course('goal', 8, 'My Goal — From Vision to Self-Realization', 'Моя цель — от видения к самореализации', 'Mi meta — de la visión a la autorrealización'),
  course('anti-stress', 3, 'Anti-Stress: Grounding', 'Антистресс: опора', 'Antiestrés: apoyo'),
  course('anti-stress-skills', null, 'Anti-Stress: Key Skills', 'Антистресс: ключевые навыки', 'Antiestrés: habilidades clave'),
  course('self-discovery', 16, 'Personality Assessment', 'Диагностика параметров личности', 'Evaluación de la personalidad'),
  course('express-relax', 7, 'Express Relax', 'Экспресс-релакс', 'Relax exprés'),
]
export const COACH_COURSE_IDS = Object.freeze(courses.map(item => item.id))
const byId = new Map(courses.map(item => [item.id, item]))

// Only for public discovery. A saved business workbook or historical four-session protocol
// must still be opened using its own original record and route.
export function canonicalCoachCourseId(id) {
  if (id === 'business') return 'goal'
  return byId.has(id) ? id : null
}
export function coachCourseDefinition(id) {
  return byId.get(canonicalCoachCourseId(id)) || null
}
export function coachCourseTitle(id, locale = 'en') {
  return coachCourseDefinition(id)?.title[locales.includes(locale) ? locale : 'en'] || ''
}
export function coachCourseDetailsHref(locale, id, coach) {
  const canonical = canonicalCoachCourseId(id)
  if (!canonical || !locales.includes(locale)) return null
  const path = '/' + locale + '/my-coach/programs/' + canonical
  return PUBLIC_COACH_PERSONA_IDS.includes(coach) ? path + '?coach=' + coach : path
}
export function coachCourseEntryHref(locale, id, coach) {
  const canonical = canonicalCoachCourseId(id)
  if (!canonical || !locales.includes(locale)) return null
  const root = '/' + locale
  const selected = PUBLIC_COACH_PERSONA_IDS.includes(coach) ? coach : 'mira'
  const dialogue = root + '/coaching/sessions?coach=' + selected
  switch (canonical) {
    case 'acquaintance': return dialogue + '&greetingProgram=acquaintance'
    case 'clarity': return dialogue + '&clarityDay=1'
    case 'goal': return dialogue + '&goalCourse=goal_v2_1'
    case 'anti-stress': return root + '/app/daybook?program=anti-stress'
    case 'anti-stress-skills': return root + '/courses/antistress'
    case 'self-discovery': return root + '/app/daybook/self-discovery?version=13'
    case 'express-relax': return root + '/my-coach/programs/express-relax'
  }
}
