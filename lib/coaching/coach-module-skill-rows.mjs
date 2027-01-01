// The lightweight package index owns canonical skill data; no prompt-bank or pilot import.
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
function scores(id,keys){
 const s=COACH_MODULE_PACKAGES.get(id)?.skillScores
 if(!s||keys.some(k=>!Object.hasOwn(s,k)||!Number.isInteger(s[k])||s[k]<1||s[k]>10))throw Error('COACH_MODULE_SKILL_SCORES_INVALID:'+id)
 return s
}
export function assertCoachModuleSkillKeys(keys){
 if(!Array.isArray(keys)||keys.length!==49||new Set(keys).size!==49)throw Error('COACH_MODULE_SKILL_KEYS_INVALID')
 for(const p of COACH_MODULE_PACKAGES.all)if(Object.keys(scores(p.id,keys)).length!==keys.length)throw Error('COACH_MODULE_SKILL_SCORES_INVALID:'+p.id)
}
export function coachModuleSkillRows(keys){return COACH_MODULE_REGISTRY.project(({id})=>{const s=scores(id,keys);return Object.freeze(keys.map(k=>s[k]))})}
export function coachModuleEstablishedSkillRow(id,keys){
 if(COACH_MODULE_PACKAGES.get(id)?.kind!=='established')throw Error('COACH_MODULE_ESTABLISHED_INVALID:'+id)
 const s=scores(id,keys);return Object.freeze(keys.map(k=>s[k]))
}
