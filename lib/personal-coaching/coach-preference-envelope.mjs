// Keep newly admitted persona settings out of the original eight-coach
// encrypted preference records, so an older build can still read and write them.
import {CARMEN_ADMITTED} from '../coaching/carmen-catalog-profile.mjs'
import {readCoachSkillPreferenceWithExtensions,nextCoachSkillPreferencesWithExtensions,normalizeCoachSkillWrite} from './coach-skill-preferences.mjs'
import {readCoachCharacterChoicesWithExtensions,nextCoachCharacterChoicesWithExtensions,readCoachCharacterChoices,nextCoachCharacterChoices,validCoachCharacterChoices} from '../coaching/coach-character-preferences.mjs'
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const fail=()=>{throw Error('MY_COACH_SKILLS_INVALID')}
const storageKeys=['myCoachSkillPreferences','myCoachSkillExtensionPreferences','myCoachSkillV4Preferences','myCoachCharacteristicPreferences','myCoachCharacteristicV4Preferences']
function scopedStore(envelope,personaId){
 if(personaId!=='carmen')return envelope||{}
 if(!CARMEN_ADMITTED)fail()
 const scope=envelope?.myCoachCarmenPreferences
 if(scope===undefined)return {}
 if(!object(scope)||Object.keys(scope).some(key=>!storageKeys.includes(key)))fail()
 // Each of these records belongs only to Carmen; reject cross-profile data.
 for(const [key,value] of Object.entries(scope)){
  if(!object(value))fail()
  if(key.includes('Skill')){
   if(!object(value.profiles)||Object.keys(value.profiles).some(id=>!/^carmen:(relax|money|balanced)$/.test(id)))fail()
  }else if(Object.keys(value).some(id=>id!=='carmen'))fail()
 }
 return scope
}
export function readCoachPreferenceEnvelope(envelope,personaId,mode){
 const store=scopedStore(envelope,personaId)
 const skill=readCoachSkillPreferenceWithExtensions(store.myCoachSkillPreferences,store.myCoachSkillExtensionPreferences,personaId,mode,store.myCoachSkillV4Preferences)
 const characteristics=readCoachCharacterChoicesWithExtensions(store.myCoachCharacteristicPreferences,store.myCoachCharacteristicV4Preferences,personaId,skill.version)
 // Old releases ignore this sibling record. A legacy save/clear changes its
 // skill revision, so a stale Carmen overlay can never reappear after rollback.
 if(personaId==='carmen'||!CARMEN_ADMITTED)return {...skill,characteristics}
 const overlay=readCoachCharacterChoices(envelope?.myCoachCarmenStylePreferences,personaId,skill.version)
 if(Object.values(overlay).some(id=>id!=='carmen'))fail()
 return {...skill,characteristics:{...characteristics,...overlay}}
}
export function nextCoachPreferenceEnvelope(envelope,input,nextVersion){
 const raw=normalizeCoachSkillWrite(input)
 const store=scopedStore(envelope,raw.personaId)
 const current=readCoachPreferenceEnvelope(envelope,raw.personaId,raw.mode)
 const choices=raw.action==='clear'?{}:(raw.characteristics??current.characteristics)
 if(!validCoachCharacterChoices(choices))fail()
 const isolated=raw.personaId==='carmen'
 const legacyChoices=isolated?choices:Object.fromEntries(Object.entries(choices).filter(([,id])=>id!=='carmen'))
 const overlayChoices=Object.fromEntries(Object.entries(choices).filter(([,id])=>id==='carmen'))
 const split=nextCoachSkillPreferencesWithExtensions(store.myCoachSkillPreferences,store.myCoachSkillExtensionPreferences,raw,nextVersion,store.myCoachSkillV4Preferences)
 const charSplit=nextCoachCharacterChoicesWithExtensions(store.myCoachCharacteristicPreferences,store.myCoachCharacteristicV4Preferences,raw.personaId,legacyChoices,nextVersion)
 const records={myCoachSkillPreferences:split.base,myCoachSkillExtensionPreferences:split.extensions,myCoachSkillV4Preferences:split.v4,myCoachCharacteristicPreferences:charSplit.base,myCoachCharacteristicV4Preferences:charSplit.v4}
 if(isolated)return {myCoachCarmenPreferences:records}
 if(!CARMEN_ADMITTED)return records
 return {...records,myCoachCarmenStylePreferences:nextCoachCharacterChoices(envelope?.myCoachCarmenStylePreferences,raw.personaId,overlayChoices,nextVersion)}
}
