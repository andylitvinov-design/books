import {validCoachModuleSpeechStyle} from '../coach-speech-style-contract.mjs'
import {validCoachModuleMotionManifest} from '../coach-module-media-contract.mjs'
// Source-owned package registration. Existing coaches are never re-admitted by a new flag.
const legacyIds=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie','caesar','lea','noah','iris','ray'])
const own=(v,k)=>Object.hasOwn(v,k)
// Release-owned records must not change after registration. Keep the shared
// skillScores identity for the runtime index, but freeze every nested record.
function freezePackage(value,seen=new WeakSet()){
 if(value&&typeof value==='object'&&!seen.has(value)){seen.add(value);Object.values(value).forEach(v=>freezePackage(v,seen));Object.freeze(value)}
 return value
}
function reserveMotion(id,motion,owners){
 if(!validCoachModuleMotionManifest(motion))throw Error('COACH_PACKAGE_MEDIA_INVALID:'+id)
 for(const asset of Object.values(motion)){
  for(const key of ['path:'+asset.path,'sha256:'+asset.sha256]){
   if(owners.has(key))throw Error('COACH_PACKAGE_MEDIA_REUSED:'+id+':'+owners.get(key))
   owners.set(key,id)
  }
 }
}
const locales=['ru','en','es']
const localized=v=>v&&locales.every(l=>typeof v[l]==='string'&&v[l].trim())
const methods=new Set(['GROW','TGROW','WOOP','OSKAR','Solution-focused','Appreciative inquiry'])
function validPublicProfile(p){
 const {persona,passport,characterV4,compact}=p.publicContent||{}
 return Boolean(persona&&passport&&compact&&['name','role','description','approach','suitable','opening'].every(k=>localized(persona[k]))&&
  Array.isArray(persona.methods)&&persona.methods.length>0&&persona.methods.every(m=>methods.has(m))&&
  locales.every(l=>['goal','reality','resources','options','action'].every(k=>typeof persona.prompts?.[l]?.[k]==='string'&&persona.prompts[l][k].trim()))&&
  ['archetype','style','workStyle','mission','emotionalTone','signatureQuestion','guardrail'].every(k=>localized(passport[k]))&&
  Array.isArray(characterV4)&&characterV4.length===4&&characterV4.every(row=>Array.isArray(row)&&row.length===3&&row.every(v=>typeof v==='string'&&v.trim()))&&
  localized(compact.character)&&localized(compact.quote)&&['tags','focus','features'].every(k=>Array.isArray(compact[k])&&compact[k].length>0&&compact[k].every(localized)))
}
export function createCoachPackageIndex(packages,expectedIds=null){
 if(!Array.isArray(packages)||expectedIds!==null&&(!Array.isArray(expectedIds)||expectedIds.length!==packages.length||expectedIds.some((id,i)=>packages[i]?.id!==id)))throw Error('COACH_PACKAGE_LIST_INVALID')
 const rows=new Map(),mediaOwners=new Map()
 for(const p of packages){
  if(!p||typeof p.id!=='string'||!/^[a-z][a-z0-9-]{1,63}$/.test(p.id)||['constructor','prototype','__proto__'].includes(p.id)||rows.has(p.id)||p.publicContent?.persona?.id!==p.id)throw Error('COACH_PACKAGE_ID_INVALID')
  if(!['new','established'].includes(p.kind)||legacyIds.includes(p.id)!==(p.kind==='established'))throw Error('COACH_PACKAGE_COMPATIBILITY_INVALID:'+p.id)
  if(!validPublicProfile(p))throw Error('COACH_PACKAGE_PUBLIC_CONTENT_INVALID:'+p.id)
  if(p.writtenChat!==undefined){
   const chat=p.writtenChat
   if(!chat||Object.keys(chat).some(k=>!['lead','focus','second','method','program'].includes(k))||!localized(chat.lead)||!localized(chat.focus)||!localized(chat.second)||typeof chat.method!=='string'||!chat.method.trim()||!['clarity','advanced-anti-stress','dreams-coaching'].includes(chat.program))throw Error('COACH_PACKAGE_CHAT_INVALID:'+p.id)
  }
  if(!validCoachModuleSpeechStyle(p.speechStyle))throw Error('COACH_PACKAGE_SPEECH_STYLE_INVALID:'+p.id)
  if(!p.skillScores||Object.keys(p.skillScores).length!==49||Object.values(p.skillScores).some(v=>!Number.isInteger(v)||v<1||v>10))throw Error('COACH_PACKAGE_SKILLS_INVALID:'+p.id)
  if(p.kind==='new'&&(p.admission?.id!==p.id||!/^v(?:1[5-9]|[2-9][0-9]|[1-9][0-9]{2,3})$/.test(p.admission.presentationVersion)||!own(p,'motion')||!p.preview||!['presentation','vocalDirection'].every(k=>typeof p[k]==='function')))throw Error('COACH_PACKAGE_NEW_INCOMPLETE:'+p.id)
  if(p.kind==='established'&&(p.admission!==undefined||!p.compatibility||!p.legacyPresentation))throw Error('COACH_PACKAGE_ESTABLISHED_INVALID:'+p.id)
  // Staged owner-only voice QA is a separate source opt-in, never public admission.
  if(p.ownerAudition!==undefined&&(p.kind!=='new'||typeof p.ownerAudition!=='boolean'))throw Error('COACH_PACKAGE_OWNER_AUDITION_INVALID:'+p.id)
  if(p.archivedGreetingVoices!==undefined){
   const history=p.archivedGreetingVoices
   if(p.kind!=='new'||!history||typeof history!=='object'||Array.isArray(history)||Object.entries(history).some(([version,voices])=>!/^v(?:1[5-9]|[2-9][0-9]|[1-9][0-9]{2,3})$/.test(version)||Number(version.slice(1))>=Number(p.admission.presentationVersion.slice(1))||!voices||typeof voices!=='object'||Array.isArray(voices)||Object.keys(voices).length===0||Object.entries(voices).some(([locale,voice])=>!locales.includes(locale)||typeof voice!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(voice))))throw Error('COACH_PACKAGE_ARCHIVE_IDENTITY_INVALID:'+p.id)
  }
  if(p.kind==='new'){
   // Reserve even held packages' exact assets; no future coach may borrow a
   // different character's portrait or clip, including renamed copies.
   if(p.motion!==null)reserveMotion(p.id,p.motion,mediaOwners)
   else if(p.admission.gates?.mediaStaged===true||p.preview.mediaStaged===true)throw Error('COACH_PACKAGE_MEDIA_INVALID:'+p.id)
  }
  // Reviewed static editorial portraits may be shown before full motion admission.
  // Their identity stays first-party and source-owned; a photo never unlocks Live.
  if(p.kind==='new'&&p.preview.staticMedia!==undefined){
   const m=p.preview.staticMedia,root='/images/holistic-house/my-coach-motion/'+p.id+'/'
   if(!m||Object.keys(m).length!==2||!['poster','directory'].every(k=>{
    const a=m[k]
    return a&&typeof a.path==='string'&&a.path.startsWith(root)&&/^[a-z0-9_-]+\.webp$/.test(a.path.slice(root.length))&&typeof a.sha256==='string'&&/^[a-f0-9]{64}$/.test(a.sha256)
   })||m.poster.path===m.directory.path||m.poster.sha256===m.directory.sha256)throw Error('COACH_PACKAGE_STATIC_MEDIA_INVALID:'+p.id)
   for(const a of Object.values(m))for(const key of ['path:'+a.path,'sha256:'+a.sha256]){
    if(mediaOwners.has(key)&&mediaOwners.get(key)!==p.id)throw Error('COACH_PACKAGE_MEDIA_REUSED:'+p.id+':'+mediaOwners.get(key))
    mediaOwners.set(key,p.id)
   }
  }
  if(p.kind==='new'&&p.preview.mediaStaged===true&&(p.preview.portrait!==p.motion.poster.path||p.preview.motion?.opening!==p.motion.opening.path||p.preview.motion?.listening!==p.motion.listening.path))throw Error('COACH_PACKAGE_PREVIEW_MEDIA_INVALID:'+p.id)
  if(!Array.isArray(p.voiceProfiles)||p.voiceProfiles.length<1||p.voiceProfiles.some(v=>v.personaId!==p.id||v.profileKey!==p.id+'-gemini-'+v.locale||!['ru','en','es'].includes(v.locale))||new Set(p.voiceProfiles.map(v=>v.locale)).size!==p.voiceProfiles.length)throw Error('COACH_PACKAGE_VOICE_INVALID:'+p.id)
  if(p.kind==='new'){
   const locales=Object.entries(p.admission.voices).filter(([,voice])=>voice!==null)
   if(locales.length!==p.voiceProfiles.length||locales.some(([locale,voice])=>!p.voiceProfiles.some(v=>v.locale===locale&&v.voiceName===voice&&v.presentationVersion===p.admission.presentationVersion)||p.presentation(locale)?.approvedVoice!==voice||p.presentation(locale)?.text!==p.preview.greeting?.[locale]))throw Error('COACH_PACKAGE_VOICE_IDENTITY_INVALID:'+p.id)
  }
  rows.set(p.id,freezePackage(p))
 }
 const all=Object.freeze([...rows.values()]),staged=Object.freeze(all.filter(p=>p.kind==='new')),established=Object.freeze(all.filter(p=>p.kind==='established'))
 return Object.freeze({all,staged,established,get:id=>typeof id==='string'?rows.get(id)??null:null})
}
export function createCoachPackageContentRegistry(admission,index){
 const ids=Object.freeze(index.all.map(p=>p.id))
 if(index.staged.length!==admission.ids.length||index.staged.some(p=>!admission.get(p.id)))throw Error('COACH_PACKAGE_ADMISSION_ROSTER_INVALID')
 // Keep existing map insertion order and legacy account/voice/media paths. Only new
 // modules are projected into the appended public roster by the admission registry.
 return Object.freeze({ids,project:admission.project,establishedIds:Object.freeze(index.established.map(p=>p.id))})
}
export function collectCoachRuntimePackages(index,packages){
 if(!Array.isArray(packages))throw Error('COACH_RUNTIME_LIST_INVALID')
 const entries=new Map()
 for(const p of packages){
  if(!p||!index.get(p.id)||entries.has(p.id)||!['coreContent','dialogueContent','openingContent','skillScores'].every(k=>p[k]&&typeof p[k]==='object'))throw Error('COACH_RUNTIME_PACKAGE_INVALID')
  entries.set(p.id,p)
 }
 if(entries.size!==index.all.length||index.all.some(p=>!entries.has(p.id)||entries.get(p.id).skillScores!==p.skillScores))throw Error('COACH_RUNTIME_PACKAGE_ROSTER_INVALID')
 return Object.freeze(Object.fromEntries(index.all.map(p=>[p.id,entries.get(p.id)])))
}
