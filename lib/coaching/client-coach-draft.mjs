import {studioVoices} from './coach-studio-voices.mjs'
import {COACH_STUDIO_ID} from './coach-studio-draft.mjs'
import {COACH_MODULE_METHODS} from './coach-modules/passport-contract.mjs'
import {COACH_SKILL_KEYS} from './coach-skill-catalog.mjs'

// Private authoring only. Existing approved voice references are candidates
// for a new coach, not a grant to use a provider or copy another identity.
export const CLIENT_COACH_LOCALES=Object.freeze(['ru','en'])
export const CLIENT_COACH_TONES=Object.freeze(['warm','calm','direct','energetic'])
export const CLIENT_COACH_PACES=Object.freeze(['slow','balanced','brisk'])
const plain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null))
const only=(v,keys)=>plain(v)&&Object.keys(v).every(k=>keys.includes(k))
const bounded=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/u.test(v)&&(!required||Boolean(v.trim()))
const voiceRegister=register=>{
 const r=String(register||'').toLowerCase()
 return /\b(?:female|feminine|soprano|contralto)\b/u.test(r)?'feminine':
  /\b(?:male|masculine|baritone|tenor|bass)\b/u.test(r)?'masculine':'unspecified'
}
export function clientCoachVoiceOptions(locale,register='all'){
 if(!CLIENT_COACH_LOCALES.includes(locale)||!['all','masculine','feminine','unspecified'].includes(register))return []
 return (studioVoices[locale]||[]).map(row=>({name:row.name,register:row.register,group:voiceRegister(row.register)}))
  .filter(row=>register==='all'||row.group===register)
}
export const CLIENT_COACH_PHOTO_MAX_BYTES=16384
export function validClientCoachPhoto(value){
 // Client-only and server-safe shape; actual JPEG decode/re-encode occurs on server.
 return value===null||typeof value==='string'&&value.length>12&&value.length<=Math.ceil(CLIENT_COACH_PHOTO_MAX_BYTES/3)*4&&value.length%4===0&&/^\/9j\/[A-Za-z0-9+/]+={0,2}$/u.test(value)
}
const approvedVoice=(locale,name)=>clientCoachVoiceOptions(locale).some(row=>row.name===name)
export function normalizeClientCoachDraft(input){
 if(!only(input,['id','revision','name','description','voices','tone','pace','methods','skillScores','photoJpeg'])||
  typeof input.id!=='string'||!COACH_STUDIO_ID.test(input.id)||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=2147483647||
  !bounded(input.name,80,true)||!bounded(input.description,600)||!only(input.voices,CLIENT_COACH_LOCALES)||
  !CLIENT_COACH_TONES.includes(input.tone)||!CLIENT_COACH_PACES.includes(input.pace)||
  !Array.isArray(input.methods)||!input.methods.length||input.methods.length>COACH_MODULE_METHODS.length||
  new Set(input.methods).size!==input.methods.length||!input.methods.every(m=>COACH_MODULE_METHODS.includes(m))||
  (Object.hasOwn(input,'photoJpeg')&&!validClientCoachPhoto(input.photoJpeg))||!only(input.skillScores,COACH_SKILL_KEYS)||Object.values(input.skillScores).some(v=>!Number.isSafeInteger(v)||v<1||v>10))throw Error('CLIENT_COACH_DRAFT_INVALID')
 const voices={}
 for(const locale of CLIENT_COACH_LOCALES){
  if(!Object.hasOwn(input.voices,locale))continue
  const name=input.voices[locale]
  if(typeof name!=='string'||!approvedVoice(locale,name))throw Error('CLIENT_COACH_VOICE_INVALID')
  voices[locale]=name
 }
 return {id:input.id,revision:input.revision,kind:'client_coach_v1',name:input.name.trim(),
  description:input.description.trim(),voices,tone:input.tone,pace:input.pace,
  methods:[...input.methods],skillScores:{...input.skillScores},...(Object.hasOwn(input,'photoJpeg')?{photoJpeg:input.photoJpeg}:{}),visibility:'private'}
}
const phrases=Object.freeze({
 ru:Object.freeze({
  warm:'Здравствуйте. Спасибо, что вы здесь. Давайте начнём с того, что для вас сейчас важно.',
  calm:'Здравствуйте. Давайте сделаем небольшую паузу и спокойно начнём.',
  direct:'Здравствуйте. Давайте определим вашу цель и выберем следующий шаг.',
  energetic:'Здравствуйте! Давайте найдём интересную цель и начнём двигаться к ней.',
 }),
 en:Object.freeze({
  warm:'Hello. I am glad we are talking. Let us start with what matters to you right now.',
  calm:'Hello. Let us take a brief pause and begin calmly.',
  direct:'Hello. Let us identify your goal and choose the next step.',
  energetic:'Hello! Let us find an exciting goal and start moving towards it.',
 }),
})
export function clientCoachSamplePhrase(locale,tone){
 return CLIENT_COACH_LOCALES.includes(locale)&&CLIENT_COACH_TONES.includes(tone)?phrases[locale][tone]:null
}
export function clientCoachPreviewMatchesDraft(preview,draft,locale){
 return Boolean(preview&&draft&&CLIENT_COACH_LOCALES.includes(locale)&&
  preview.coachId===draft.id&&preview.revision===draft.revision&&preview.locale===locale&&
  typeof draft.voices?.[locale]==='string'&&preview.voiceName===draft.voices[locale]&&
  preview.tone===draft.tone&&preview.pace===draft.pace&&preview.admitted===false&&preview.visibility==='private'&&
  preview.phrase===clientCoachSamplePhrase(locale,draft.tone))
}
// Use only a server-owned saved record and authenticated owner. The result
// has no prompt, media URL, access token, public identity or provider permit.
// Description/name are display data, not runtime instructions or sample text.
export function clientCoachPreviewCandidate(row,{owner,revision,locale}={}){
 if(!owner||row?.ownerId!==owner||row.content?.kind!=='client_coach_v1'||row.content?.visibility!=='private'||
  row.revision!==revision||!Number.isSafeInteger(revision)||revision<1||!CLIENT_COACH_LOCALES.includes(locale))return null
 const {kind,visibility,...input}=row.content
 // A release receipt belongs to the saved row, not an input object's claim.
 if(input.id!==row.id||input.revision!==revision)return null
 let draft
 try{draft=normalizeClientCoachDraft(input)}catch{return null}
 const voiceName=draft.voices[locale]
 if(!voiceName)return null
 return {coachId:row.id,revision,locale,voiceName,tone:draft.tone,pace:draft.pace,
  phrase:clientCoachSamplePhrase(locale,draft.tone),admitted:false,visibility:'private'}
}

