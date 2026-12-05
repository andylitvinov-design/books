// Basic Coaching V8: only confirmed, same-session 0–10 self-ratings.
import {parseProtocolRating} from './protocol-rating.mjs'
export const BASIC_GOAL_MEASURED_VERSION='hh-clarity-day-one-v8-measured'
export const BASIC_GOAL_MEASURED_RELEASE='clarity-20261205-measured-goal'
export const BASIC_GOAL_METRICS=Object.freeze([
 {id:'goal_clarity_score',label:{en:'Goal clarity',ru:'Ясность цели',es:'Claridad de la meta'}},
 {id:'path_clarity_score',label:{en:'Path clarity',ru:'Ясность пути',es:'Claridad del camino'}},
 {id:'action_readiness_score',label:{en:'Readiness to act',ru:'Готовность действовать',es:'Disposición a actuar'}}
].map(m=>Object.freeze({...m,label:Object.freeze(m.label)})))
export const BASIC_GOAL_SCORE_FIELDS=Object.freeze(BASIC_GOAL_METRICS.flatMap(m=>[m.id+'_before',m.id+'_after']))
export const isBasicGoalMetric=id=>BASIC_GOAL_SCORE_FIELDS.includes(id)
export const basicGoalScore=(id,quote)=>isBasicGoalMetric(id)?parseProtocolRating(quote,{min:0,max:10}):null
const substance=['priority','needs','vision','why','goal','success','options','chosen_path','people','resources','obstacle','next','timing',
 'outer_body_health','outer_emotional_wellbeing','outer_relationships','outer_career_business','outer_finance','outer_personal_growth','outer_lifestyle','outer_meaning_purpose']
export function basicGoalMetricCanRecord(id,lookup){
 if(!isBasicGoalMetric(id))return true
 const explored=substance.some(key=>lookup(key)?.status==='confirmed')||lookup('balance_consent')?.status==='confirmed'
 return id.endsWith('_before')?!explored:explored
}
const confirmed=r=>r?.scenarioVersion===BASIC_GOAL_MEASURED_VERSION&&!r.archived&&r.status==='confirmed'&&
 ['client_reviewed_quote','server_verified'].includes(r.source)
const index=r=>Number.isInteger(r?.sourceTurnIndex)?r.sourceTurnIndex:Number.isInteger(r?.turnIndex)?r.turnIndex:null
export function basicGoalMeasurements(rows=[],locale='en'){
 if(!Array.isArray(rows)||!rows.some(r=>r?.scenarioVersion===BASIC_GOAL_MEASURED_VERSION&&!r.archived))return null
 const active=rows.filter(confirmed),get=id=>active.find(r=>r.id===id)
 const explored=active.filter(r=>substance.includes(r.id)||r.id==='balance_consent').map(index).filter(n=>n!==null)
 const first=explored.length?Math.min(...explored):null,last=explored.length?Math.max(...explored):null
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 return BASIC_GOAL_METRICS.map(m=>{
  const a=get(m.id+'_before'),b=get(m.id+'_after'),aIndex=index(a),bIndex=index(b)
  // Never reconstruct a baseline from a later answer, an independent journal,
  // a different scenario, a missing transcript index, or an out-of-order pair.
  const before=aIndex!==null&&(first===null||aIndex<first)?basicGoalScore(a.id,a.quote):null
  const after=bIndex!==null&&last!==null&&bIndex>last?basicGoalScore(b.id,b.quote):null
  const change=before!==null&&after!==null&&aIndex<bIndex?after-before:null
  return {id:m.id,label:m.label[lang],before,after,change,scaleMin:0,scaleMax:10}
 })
}

// Display-only labels. Keep the exact authored question and registry label
// untouched: the latter is part of the immutable stored review contract.
const checklistLabels=Object.freeze({
 vision:{en:'Desired future',ru:'Образ будущего',es:'Futuro deseado'},
 chosen_path:{en:'Chosen path',ru:'Выбранный путь',es:'Camino elegido'},
 people:{en:'People and support',ru:'Люди и поддержка',es:'Personas y apoyo'}
})
export function basicGoalChecklistLabel(id,label,locale,version){
 if(![BASIC_GOAL_MEASURED_VERSION,'hh-clarity-day-one-v7-goal'].includes(version)||
    typeof label!=='string'||!/[?¿]/u.test(label)||!Object.hasOwn(checklistLabels,id))return label
 return checklistLabels[id][locale]||checklistLabels[id].en
}
