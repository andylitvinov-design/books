// Account-selected editorial descriptions, not raw user text or system prompts.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {getCoachStylePassport} from './coach-style-passports.mjs'
export const COACH_CHARACTER_FIELDS=Object.freeze(['archetype','style','workStyle','mission','emotionalTone','signatureQuestion'])
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const localeFor=locale=>['en','ru','es'].includes(locale)?locale:'en'
export function validCoachCharacterChoices(value){
 return object(value)&&Object.keys(value).length<=COACH_CHARACTER_FIELDS.length&&Object.entries(value).every(([field,id])=>COACH_CHARACTER_FIELDS.includes(field)&&PUBLIC_COACH_PERSONA_IDS.includes(id)&&!!getCoachStylePassport(id)?.[field]?.en)
}
export function coachCharacterOptions(personaId,field,locale='en'){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(personaId)||!COACH_CHARACTER_FIELDS.includes(field))return []
 const lang=localeFor(locale)
 return [personaId,...PUBLIC_COACH_PERSONA_IDS.filter(id=>id!==personaId)].map(id=>({id,text:getCoachStylePassport(id)[field][lang]}))
}
export function resolveCoachCharacter(personaId,choices={},locale='en'){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(personaId)||!validCoachCharacterChoices(choices))return null
 const lang=localeFor(locale)
 return Object.freeze(Object.fromEntries(COACH_CHARACTER_FIELDS.map(field=>[field,getCoachStylePassport(choices[field]||personaId)[field][lang]])))
}
// Optional property of the same encrypted account envelope; historical v1
// skill records stay readable. Binding to the skill version prevents stale reuse.
export function readCoachCharacterChoices(record,personaId,version){
 if(record===undefined||version===null)return {}
 if(!object(record)||Object.keys(record).length>PUBLIC_COACH_PERSONA_IDS.length)throw Error('MY_COACH_SKILLS_INVALID')
 const entry=record[personaId]
 if(entry===undefined)return {}
 if(!object(entry)||Object.keys(entry).length!==2||typeof entry.version!=='string'||!validCoachCharacterChoices(entry.choices))throw Error('MY_COACH_SKILLS_INVALID')
 return entry.version===version?{...entry.choices}:{}
}
export function nextCoachCharacterChoices(record,personaId,choices,version){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(personaId)||!validCoachCharacterChoices(choices)||typeof version!=='string')throw Error('MY_COACH_SKILLS_INVALID')
 const next={...(record||{})}
 const selected=Object.fromEntries(Object.entries(choices).filter(([,id])=>id!==personaId))
 if(Object.keys(selected).length)next[personaId]={version,choices:selected}
 else delete next[personaId]
 return next
}
const labels={archetype:'Symbolic archetype',style:'Communication style',workStyle:'Working manner',mission:'Coaching emphasis',emotionalTone:'Emotional tone',signatureQuestion:'Optional example question'}
export function coachCharacterInstruction(personaId,choices={},locale='en'){
 const resolved=resolveCoachCharacter(personaId,choices,locale)
 if(!resolved)return ''
 const changed=COACH_CHARACTER_FIELDS.filter(field=>choices[field]&&choices[field]!==personaId)
 if(!changed.length)return ''
 return ['ACCOUNT-SELECTED CHARACTER STYLE: These reviewed editorial descriptions replace conflicting optional baseline descriptions, not the coach identity, locked voice, language, methods, safety, privacy, consent, course checkpoints, protocol or timing. Use the selected numerical skill intensities within this manner. Archetypes are metaphors; any example question is optional and must fit the current dialogue and one-question limit.',...changed.map(field=>labels[field]+': '+resolved[field])].join('\n')
}
export function withCoachCharacterPreference(persona,choices){
 if(!persona||typeof persona.systemInstructions!=='string')return persona
 const instruction=coachCharacterInstruction(persona.personaId,choices||{},persona.locale)
 if(!instruction)return persona
 return Object.freeze({...persona,systemInstructions:persona.systemInstructions+'\n'+instruction})
}
