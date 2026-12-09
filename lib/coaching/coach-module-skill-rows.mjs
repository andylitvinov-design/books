// Both editorial pilots already own their exact V4 scores. Reuse those values.
// Not loaded by the lightweight public admission/ID registry.
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {CARMEN_PILOT} from './pilots/carmen.mjs'
import {CLEOPATRA_PILOT} from './pilots/cleopatra.mjs'
const pilots=Object.freeze({carmen:CARMEN_PILOT,cleopatra:CLEOPATRA_PILOT})
function scores(id,keys){
 const s=pilots[id]?.skillScores
 if(!s||keys.some(k=>!Object.hasOwn(s,k)||!Number.isInteger(s[k])||s[k]<1||s[k]>10))throw Error('COACH_MODULE_SKILL_SCORES_INVALID:'+id)
 return s
}
export function assertCoachModuleSkillKeys(keys){
 if(!Array.isArray(keys)||keys.length!==49||new Set(keys).size!==49)throw Error('COACH_MODULE_SKILL_KEYS_INVALID')
 for(const id of COACH_MODULE_REGISTRY.ids)if(Object.keys(scores(id,keys)).length!==keys.length)throw Error('COACH_MODULE_SKILL_SCORES_INVALID:'+id)
}
export function coachModuleSkillRows(keys){
 return COACH_MODULE_REGISTRY.project(({id})=>{const s=scores(id,keys);return Object.freeze(keys.map(k=>s[k]))})
}
