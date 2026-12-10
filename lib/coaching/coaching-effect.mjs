// Private first-party self-report, never provider context, course credit or a clinical result.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u
const versions=Object.freeze({life:Object.freeze(['clarity-20261130-timing','hh-coaching-attuned-20261205-v1-native-clarity']),goal:Object.freeze(['hh-goal-g1-v1-20261129'])})
const L=(en,ru,es)=>Object.freeze({en,ru,es})
export const COACHING_EFFECT_LABELS=Object.freeze({
 life:Object.freeze([L('Self-understanding','Понимание себя','Comprensión de uno mismo'),L('Clarity of priority','Ясность приоритета','Claridad de la prioridad'),L('Readiness to act','Готовность действовать','Disposición a actuar')]),
 goal:Object.freeze([L('Goal clarity','Ясность цели','Claridad de la meta'),L('Path clarity','Ясность пути','Claridad del camino'),L('Readiness to act','Готовность действовать','Disposición a actuar')])
})
export const COACHING_EFFECT_EMPTY=Object.freeze([null,null,null])
export const validCoachingEffectScope=(kind,version)=>typeof kind==='string'&&Object.hasOwn(versions,kind)&&versions[kind].includes(version)
export const validCoachingEffectScores=values=>Array.isArray(values)&&values.length===3&&[0,1,2].every(i=>Object.hasOwn(values,i)&&(values[i]===null||Number.isInteger(values[i])&&values[i]>=0&&values[i]<=10))&&values.some(v=>v!==null)
// Reserve UUIDv8 for this exact v4 attempt projection. Different v4 attempts
// cannot share a rating ID; a pre-existing unrelated journal ID fails closed.
export function coachingEffectJournalId(sessionId){
 if(typeof sessionId!=='string'||!uuid.test(sessionId))return null
 return sessionId.slice(0,14)+'8'+sessionId.slice(15)
}
export function normalizeCoachingEffect(input){
 const keys=['type','sessionId','sessionKind','scenarioVersion','before','after']
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==keys.length||!keys.every(k=>Object.hasOwn(input,k))||
  input.type!=='coaching-effect'||!coachingEffectJournalId(input.sessionId)||!validCoachingEffectScope(input.sessionKind,input.scenarioVersion)||
  !['before','after'].every(k=>input[k]===null||validCoachingEffectScores(input[k]))||input.before===null&&input.after===null)return null
 return {type:input.type,sessionId:input.sessionId,sessionKind:input.sessionKind,scenarioVersion:input.scenarioVersion,before:input.before===null?null:[...input.before],after:input.after===null?null:[...input.after]}
}
export function coachingEffectRows(event,locale='en'){
 const value=normalizeCoachingEffect(event&&{type:event.type,sessionId:event.sessionId,sessionKind:event.sessionKind,scenarioVersion:event.scenarioVersion,before:event.before,after:event.after})
 if(!value)return []
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 return COACHING_EFFECT_LABELS[value.sessionKind].map((label,i)=>{
  const before=value.before?.[i]??null,after=value.after?.[i]??null
  return {label:label[lang],before,after,change:before!==null&&after!==null?after-before:null}
 })
}
export function validCoachingEffectTransition(previous,next){
 const value=normalizeCoachingEffect(next)
 if(!value)return false
 if(!previous)return value.before===null||value.after===null
 const old=normalizeCoachingEffect(previous)
 if(!old||old.sessionId!==value.sessionId||old.sessionKind!==value.sessionKind||old.scenarioVersion!==value.scenarioVersion||
  JSON.stringify(old.before)!==JSON.stringify(value.before))return false
 return old.after===null||JSON.stringify(old.after)===JSON.stringify(value.after)
}
