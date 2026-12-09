// Account-selected editorial descriptions, not raw user text or system prompts.
import {COACH_CHARACTER_V4_FIELDS} from './coach-character-v4.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {getCoachStylePassport} from './coach-style-passports.mjs'
const LEGACY_CHARACTER_FIELDS=Object.freeze(['archetype','style','workStyle','mission','emotionalTone','signatureQuestion'])
export const COACH_CHARACTER_FIELDS=Object.freeze([...LEGACY_CHARACTER_FIELDS,...COACH_CHARACTER_V4_FIELDS])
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
const labels={archetype:'Symbolic archetype',style:'Communication style',workStyle:'Working manner',mission:'Coaching emphasis',emotionalTone:'Emotional tone',signatureQuestion:'Optional example question',philosophy:'Character philosophy',values:'Character values',relationshipRole:'Role in dialogue',expression:'Signature expression'}
// Keep legacy and v4 passport fields in separate revision-bound records for rollback.
export function readCoachCharacterChoicesWithExtensions(record,extension,personaId,version){
 const base=readCoachCharacterChoices(record,personaId,version),extra=readCoachCharacterChoices(extension,personaId,version)
 if(Object.keys(extra).some(k=>!COACH_CHARACTER_V4_FIELDS.includes(k)))throw Error('MY_COACH_SKILLS_INVALID')
 return {...base,...extra}
}
export function nextCoachCharacterChoicesWithExtensions(record,extension,personaId,choices,version){
 if(!validCoachCharacterChoices(choices))throw Error('MY_COACH_SKILLS_INVALID')
 const base=Object.fromEntries(Object.entries(choices).filter(([key])=>LEGACY_CHARACTER_FIELDS.includes(key)))
 const extra=Object.fromEntries(Object.entries(choices).filter(([key])=>COACH_CHARACTER_V4_FIELDS.includes(key)))
 return {base:nextCoachCharacterChoices(record,personaId,base,version),v4:nextCoachCharacterChoices(extension,personaId,extra,version)}
}
export function coachCharacterV4DefaultsInstruction(personaId,locale='en'){
 const p=getCoachStylePassport(personaId),lang=localeFor(locale)
 if(!p)return ''
 return COACH_CHARACTER_V4_FIELDS.map(field=>labels[field]+': '+p[field][lang]).join(' ')
}
const characterStyleHeader='ACCOUNT-SELECTED CHARACTER STYLE: These reviewed editorial descriptions replace conflicting optional baseline descriptions, not the coach identity, locked voice, language, methods, safety, privacy, consent, course checkpoints, protocol or timing. Use the selected numerical skill intensities within this manner; numerical personal qualities govern conflicting optional temperament descriptions. Values express the fictional character’s perspective, never impose values on the client. Archetypes are metaphors; any example question is optional and must fit the current dialogue and one-question limit.'
export function coachCharacterInstruction(personaId,choices={},locale='en'){
 const resolved=resolveCoachCharacter(personaId,choices,locale)
 if(!resolved)return ''
 const changed=COACH_CHARACTER_FIELDS.filter(field=>choices[field]&&choices[field]!==personaId)
 if(!changed.length)return ''
 return [characterStyleHeader,...changed.map(field=>labels[field]+': '+resolved[field])].join('\n')
}
// A previously compiled policy may already contain an account-selected style.
// Replace only exact reviewed rows following the compiler-owned header.
// Do not remove neighboring authored instructions or accept arbitrary text.
function stripCharacterStyleBlocks(text){
 const lines=text.split('\n')
 if(!lines.includes(characterStyleHeader))return text
 const known=COACH_CHARACTER_FIELDS.map(field=>new Set(PUBLIC_COACH_PERSONA_IDS.flatMap(id=>['en','ru','es'].map(locale=>labels[field]+': '+getCoachStylePassport(id)[field][locale]))))
 const result=[]
 for(let i=0;i<lines.length;i++){
  if(lines[i]!==characterStyleHeader){result.push(lines[i]);continue}
  let end=i,fieldIndex=-1
  while(end+1<lines.length){
   const next=known.findIndex((values,j)=>j>fieldIndex&&values.has(lines[end+1]))
   if(next<0)break
   fieldIndex=next;end++
  }
  if(end===i)result.push(lines[i])
  else i=end
 }
 return result.join('\n')
}
export function withCoachCharacterPreference(persona,choices){
 if(!persona||typeof persona.systemInstructions!=='string'||!PUBLIC_COACH_PERSONA_IDS.includes(persona.personaId))return persona
 const selected=choices||{}
 if(!validCoachCharacterChoices(selected))return persona
 const instruction=coachCharacterInstruction(persona.personaId,selected,persona.locale)
 const base=stripCharacterStyleBlocks(persona.systemInstructions)
 const next=[base,instruction].filter(Boolean).join('\n')
 if(next===persona.systemInstructions)return persona
 return Object.freeze({...persona,systemInstructions:next})
}
