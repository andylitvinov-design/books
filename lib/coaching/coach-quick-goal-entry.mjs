import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
// Navigation only; existing private admission owns eligibility and consent.
export const QUICK_GOAL_SESSION='goal_result'
export const QUICK_LIFE_NATIVE_SESSION='clarity_day_1'
export const QUICK_COACHING_LABELS=Object.freeze({
 en:Object.freeze({life:'Life Coaching',goal:'Goal Coaching'}),
 ru:Object.freeze({life:'Коучинг жизни',goal:'Коучинг цели'}),
 es:Object.freeze({life:'Coaching de vida',goal:'Coaching de metas'})
})
export function quickGoalCoachingHref(locale,personaId){
 if(!['ru','en','es'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(personaId))return null
 return '/'+locale+'/coaching/sessions?coach='+encodeURIComponent(personaId)+'&goalCourse='+QUICK_GOAL_SESSION+'&entry=goal-coaching'
}
export function isQuickGoalCoachingQuery(query){
 if(!query||typeof query!=='object')return false
 const rows=typeof query.entries==='function'?[...query.entries()]:Object.entries(query)
 const values=new Map()
 for(const [key,value] of rows){
  if(values.has(key)||typeof value!=='string'||!['coach','goalCourse','entry','hh_resume','auth'].includes(key))return false
  values.set(key,value)
 }
 if(values.has('hh_resume')&&values.get('hh_resume')!=='my-coach-action')return false
 if(values.has('auth')&&!['failed','cancelled'].includes(values.get('auth')))return false
 return values.get('entry')==='goal-coaching'&&values.get('goalCourse')===QUICK_GOAL_SESSION&&PUBLIC_COACH_PERSONA_IDS.includes(values.get('coach'))
}
