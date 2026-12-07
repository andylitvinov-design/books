// Account-owned, versioned, explicit style choices. No conversation data or inferred traits.
import {validCoachCharacterChoices} from '../coaching/coach-character-preferences.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {COACH_SKILL_KEYS,validCoachSkillOverrides} from '../coaching/coach-dialogue-skills.mjs'
export const COACH_SKILL_PREF_SCHEMA='hh-coach-skill-preferences-v1'
const modes=['relax','money','balanced']
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const version=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(v)
const fail=()=>{throw Error('MY_COACH_SKILLS_INVALID')}
export function validCoachSkillScope(personaId,mode){return PUBLIC_COACH_PERSONA_IDS.includes(personaId)&&modes.includes(mode)}
const keyFor=(personaId,mode)=>{if(!validCoachSkillScope(personaId,mode))fail();return personaId+':'+mode}
function profiles(record){
 if(record===undefined)return {}
 if(!exact(record,['schema','profiles'])||record.schema!==COACH_SKILL_PREF_SCHEMA||!object(record.profiles)||Object.keys(record.profiles).length>24)fail()
 for(const [key,value] of Object.entries(record.profiles)){
  const [id,mode,...extra]=key.split(':')
  if(extra.length||!validCoachSkillScope(id,mode)||!exact(value,['version','settings'])||!version(value.version)||!(value.settings===null||validCoachSkillOverrides(value.settings)))fail()
 }
 return record.profiles
}
export function readCoachSkillPreference(record,personaId,mode){
 const key=keyFor(personaId,mode),all=profiles(record)
 let p=all[key]
 // Legacy v1 records may contain only one format. Reuse an unambiguous
 // prior choice, but never guess between distinct legacy profiles.
 if(!p){
  const candidates=modes.map(m=>all[keyFor(personaId,m)]).filter(v=>v?.settings)
  if(candidates.length===1)p=candidates[0]
 }
 return p?{version:p.version,settings:p.settings}:{version:null,settings:null}
}
export function normalizeCoachSkillWrite(raw){
 if(!object(raw)||!['save','clear'].includes(raw.action)||raw.confirmed!==true||!validCoachSkillScope(raw.personaId,raw.mode)||!(raw.expectedVersion===null||version(raw.expectedVersion))||!exact(raw,raw.action==='save'?['action','confirmed','personaId','mode','expectedVersion','settings',...(Object.hasOwn(raw,'characteristics')?['characteristics']:[])]:['action','confirmed','personaId','mode','expectedVersion']))fail()
 if(raw.action==='save'&&(!validCoachSkillOverrides(raw.settings)||Object.keys(raw.settings).length!==COACH_SKILL_KEYS.length||Object.hasOwn(raw,'characteristics')&&!validCoachCharacterChoices(raw.characteristics)))fail()
 return raw
}
export function nextCoachSkillPreferences(record,input,nextVersion){
 const raw=normalizeCoachSkillWrite(input),prior=readCoachSkillPreference(record,raw.personaId,raw.mode)
 if(prior.version!==raw.expectedVersion)throw Error('MY_COACH_SKILLS_CONFLICT')
 if(!version(nextVersion))fail()
 // Single logical account+character preset, mirrored into the three existing
 // v1 keys for rolling-release compatibility. One atomic write/version makes
 // stale edits from any format conflict and clear removes every format.
 const next={...profiles(record)},entry={version:nextVersion,settings:raw.action==='save'?{...raw.settings}:null}
 for(const mode of modes)next[keyFor(raw.personaId,mode)]=entry
 return {schema:COACH_SKILL_PREF_SCHEMA,profiles:next}
}

// Rollback-safe storage: the original v1 record retains its 24 legacy axes.
// Additional choices stay in a sibling encrypted envelope field, bound to
// the same scope revision. Old-build edits or clears invalidate stale extras.
const extendedAxisKeys=Object.freeze(['session_flexibility','sexuality'])
function extendedProfiles(record){
 const values=profiles(record)
 for(const p of Object.values(values))if(p.settings&&Object.keys(p.settings).some(k=>!extendedAxisKeys.includes(k)))fail()
 return values
}
function combinedSkillRecord(record,extensionRecord){
 const main=profiles(record),extra=extendedProfiles(extensionRecord)
 if(record===undefined)return undefined
 return {schema:COACH_SKILL_PREF_SCHEMA,profiles:Object.fromEntries(Object.entries(main).map(([key,p])=>{
  const ext=extra[key]
  return [key,{version:p.version,settings:p.settings===null?null:{...p.settings,...(ext?.version===p.version&&ext.settings?ext.settings:{})}}]
 }))}
}
export function readCoachSkillPreferenceWithExtensions(record,extensionRecord,personaId,mode){
 return readCoachSkillPreference(combinedSkillRecord(record,extensionRecord),personaId,mode)
}
export function nextCoachSkillPreferencesWithExtensions(record,extensionRecord,input,nextVersion){
 const next=nextCoachSkillPreferences(combinedSkillRecord(record,extensionRecord),input,nextVersion)
 const main={},extra={}
 for(const [key,p] of Object.entries(next.profiles)){
  if(p.settings===null){main[key]={version:p.version,settings:null};continue}
  const legacySettings={},newSettings={}
  for(const [k,v] of Object.entries(p.settings))(extendedAxisKeys.includes(k)?newSettings:legacySettings)[k]=v
  main[key]={version:p.version,settings:legacySettings}
  if(Object.keys(newSettings).length)extra[key]={version:p.version,settings:newSettings}
 }
 return {base:{schema:COACH_SKILL_PREF_SCHEMA,profiles:main},extensions:{schema:COACH_SKILL_PREF_SCHEMA,profiles:extra}}
}
