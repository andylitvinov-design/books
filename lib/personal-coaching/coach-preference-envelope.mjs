import {validCoachVoicePreferences,normalizeCoachVoicePreferences} from '../coaching/coach-voice-preferences.mjs'
// Keep newly admitted persona settings out of the original eight-coach
// encrypted preference records, so an older build can still read and write them.
import {COACH_MODULE_REGISTRY as registry} from '../coaching/coach-module-admission.mjs'
import {coachModulePreferenceKey,coachModuleStylePreferenceKey,splitCoachModuleChoices} from './coach-module-preference-keys.mjs'
import {readCoachSkillPreferenceWithExtensions,nextCoachSkillPreferencesWithExtensions,normalizeCoachSkillWrite} from './coach-skill-preferences.mjs'
import {readCoachCharacterChoicesWithExtensions,nextCoachCharacterChoicesWithExtensions,readCoachCharacterChoices,nextCoachCharacterChoices,validCoachCharacterChoices} from '../coaching/coach-character-preferences.mjs'
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const fail=()=>{throw Error('MY_COACH_SKILLS_INVALID')}
const storageKeys=['myCoachSkillPreferences','myCoachSkillExtensionPreferences','myCoachSkillV4Preferences','myCoachCharacteristicPreferences','myCoachCharacteristicV4Preferences']
function scopedStore(envelope,personaId){
 if(!registry.get(personaId))return envelope||{}
 if(!registry.isAdmitted(personaId))fail()
 const scope=envelope?.[coachModulePreferenceKey(personaId)]
 if(scope===undefined)return {}
 if(!object(scope)||Object.keys(scope).some(key=>!storageKeys.includes(key)))fail()
 const profileIds=new Set(['relax','money','balanced'].map(mode=>personaId+':'+mode))
 // Each scoped record belongs only to its module; reject cross-profile data.
 for(const [key,value] of Object.entries(scope)){
  if(!object(value))fail()
  if(key.includes('Skill')){
   if(!object(value.profiles)||Object.keys(value.profiles).some(id=>!profileIds.has(id)))fail()
  }else if(Object.keys(value).some(id=>id!==personaId))fail()
 }
 return scope
}
export function readCoachPreferenceEnvelope(envelope,personaId,mode){
 const store=scopedStore(envelope,personaId)
 const skill=readCoachSkillPreferenceWithExtensions(store.myCoachSkillPreferences,store.myCoachSkillExtensionPreferences,personaId,mode,store.myCoachSkillV4Preferences)
 const characteristics=readCoachCharacterChoicesWithExtensions(store.myCoachCharacteristicPreferences,store.myCoachCharacteristicV4Preferences,personaId,skill.version)
 // Other modules' references live in separate revision-bound overlays.
 // A save by an older release changes the skill version, invalidating stale overlays.
 for(const id of registry.admittedIds){
  if(id===personaId)continue
  const overlay=readCoachCharacterChoices(envelope?.[coachModuleStylePreferenceKey(personaId,id,Boolean(registry.get(personaId)))],personaId,skill.version)
  if(Object.values(overlay).some(value=>value!==id))fail()
  for(const [field,value] of Object.entries(overlay)){if(Object.hasOwn(characteristics,field))fail();characteristics[field]=value}
 }
 const voiceRecord=envelope?.myCoachVoicePreferences?.[personaId]
 let voicePreferences={}
 if(voiceRecord!==undefined){
  if(!object(voiceRecord)||Object.keys(voiceRecord).length!==2||typeof voiceRecord.version!=='string'||!validCoachVoicePreferences(voiceRecord.values))fail()
  if(voiceRecord.version===skill.version)voicePreferences=normalizeCoachVoicePreferences(voiceRecord.values)
 }
 return {...skill,characteristics,...(Object.keys(voicePreferences).length?{voicePreferences}:{})}
}
export function nextCoachPreferenceEnvelope(envelope,input,nextVersion){
 const raw=normalizeCoachSkillWrite(input)
 const store=scopedStore(envelope,raw.personaId)
 const current=readCoachPreferenceEnvelope(envelope,raw.personaId,raw.mode)
 const choices=raw.action==='clear'?{}:(raw.characteristics??current.characteristics)
 if(!validCoachCharacterChoices(choices))fail()
 const isolated=Boolean(registry.get(raw.personaId))
 const {base:localChoices,overlays}=splitCoachModuleChoices(registry,raw.personaId,choices)
 const split=nextCoachSkillPreferencesWithExtensions(store.myCoachSkillPreferences,store.myCoachSkillExtensionPreferences,raw,nextVersion,store.myCoachSkillV4Preferences)
 const charSplit=nextCoachCharacterChoicesWithExtensions(store.myCoachCharacteristicPreferences,store.myCoachCharacteristicV4Preferences,raw.personaId,localChoices,nextVersion)
 const records={myCoachSkillPreferences:split.base,myCoachSkillExtensionPreferences:split.extensions,myCoachSkillV4Preferences:split.v4,myCoachCharacteristicPreferences:charSplit.base,myCoachCharacteristicV4Preferences:charSplit.v4}
 const patch=isolated?{[coachModulePreferenceKey(raw.personaId)]:records}:records
 for(const id of registry.admittedIds){
  if(id===raw.personaId)continue
  const key=coachModuleStylePreferenceKey(raw.personaId,id,isolated),selected=overlays[id]
  patch[key]=nextCoachCharacterChoices(envelope?.[key],raw.personaId,selected,nextVersion)
 }
 const voicePreferences=raw.action==='clear'?{}:normalizeCoachVoicePreferences(raw.voicePreferences??current.voicePreferences??{})
 const voiceRecords={...(envelope?.myCoachVoicePreferences||{})}
 if(Object.keys(voicePreferences).length)voiceRecords[raw.personaId]={version:nextVersion,values:voicePreferences}
 else delete voiceRecords[raw.personaId]
 if(envelope?.myCoachVoicePreferences!==undefined||Object.keys(voiceRecords).length)patch.myCoachVoicePreferences=voiceRecords
 return patch
}
