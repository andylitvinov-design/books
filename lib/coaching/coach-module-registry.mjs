// Lightweight, release-pinned admission registry for new coaching personas.
// No provider, database, user-controlled flags, or session-side I/O.
const LOCALES=Object.freeze(['ru','en','es'])
const GATES=Object.freeze(['mediaStaged','visualDeviceAccepted','acousticReviewed','runtimeWired','publicAdmission'])
const own=(obj,key)=>Object.hasOwn(obj,key)
const plain=obj=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))
function invariant(ok,code){if(!ok)throw Error(code)}
// Exact owner voice release is independent of visual production. A new voice
// or presentation version must never inherit a previous approval.
function validApprovalDay(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day.startsWith('0000-'))return false
 const time=Date.parse(day+'T00:00:00.000Z')
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day
}
function voiceOnlyReceipt(value,version,voices){
 if(value===undefined)return null
 invariant(plain(value)&&Object.keys(value).length===4&&value.approvedBy==='owner'&&
  validApprovalDay(value.approvedOn)&&LOCALES.some(l=>voices[l]!==null)&&
  value.presentationVersion===version&&plain(value.voices)&&Object.keys(value.voices).length===LOCALES.length&&
  LOCALES.every(l=>own(value.voices,l)&&value.voices[l]===voices[l]),'COACH_MODULE_VOICE_RELEASE_INVALID')
 return Object.freeze({approvedBy:'owner',approvedOn:value.approvedOn,presentationVersion:version,voices})
}
export function createCoachModuleRegistry(definitions){
 invariant(Array.isArray(definitions),'COACH_MODULE_LIST_INVALID')
 const byId=new Map()
 for(const d of definitions){
  invariant(plain(d)&&typeof d.id==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(d.id)&&!['constructor','prototype','__proto__'].includes(d.id)&&!byId.has(d.id),'COACH_MODULE_ID_INVALID')
  invariant(typeof d.version==='string'&&d.version.trim().length>0&&typeof d.presentationVersion==='string'&&/^v[1-9][0-9]*$/.test(d.presentationVersion),'COACH_MODULE_VERSION_INVALID')
  invariant(plain(d.voices)&&Object.keys(d.voices).length===LOCALES.length&&LOCALES.every(l=>own(d.voices,l)&&(d.voices[l]===null||(typeof d.voices[l]==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(d.voices[l])))),'COACH_MODULE_VOICES_INVALID')
  invariant(plain(d.gates)&&Object.keys(d.gates).length===GATES.length&&GATES.every(k=>own(d.gates,k)&&typeof d.gates[k]==='boolean'),'COACH_MODULE_EVIDENCE_INVALID')
  const voices=Object.freeze(Object.fromEntries(LOCALES.map(l=>[l,d.voices[l]])))
  const gates=Object.freeze(Object.fromEntries(GATES.map(k=>[k,d.gates[k]])))
  const motionBlockedBy=Object.freeze(GATES.filter(k=>gates[k]!==true))
  const voiceRelease=voiceOnlyReceipt(d.voiceRelease,d.presentationVersion,voices)
  const hasVoice=LOCALES.some(l=>voices[l]!==null)
  const motionAdmitted=motionBlockedBy.length===0&&hasVoice
  const admitted=hasVoice&&(motionAdmitted||voiceRelease!==null)
  const blockedBy=voiceRelease?Object.freeze([]):motionBlockedBy
  byId.set(d.id,Object.freeze({id:d.id,version:d.version,presentationVersion:d.presentationVersion,voices,gates,voiceRelease,blockedBy,admitted,motionBlockedBy,motionAdmitted}))
 }
 const get=id=>typeof id==='string'?byId.get(id)??null:null
 const isAdmitted=id=>get(id)?.admitted===true
 const ids=Object.freeze([...byId.keys()])
 const admittedIds=Object.freeze(ids.filter(isAdmitted))
 const motionAdmittedIds=Object.freeze(ids.filter(id=>get(id)?.motionAdmitted===true))
 const voiceAllowed=(id,locale,voiceName)=>{const m=get(id);return m?.admitted===true&&LOCALES.includes(locale)&&m.voices[locale]!==null&&(voiceName===undefined||voiceName===m.voices[locale])}
 const project=fn=>Object.freeze(Object.fromEntries(admittedIds.map(id=>{
  const value=fn(get(id));invariant(value!==undefined&&value!==null,'COACH_MODULE_PROJECTION_MISSING');return [id,value]
 })))
 return Object.freeze({get,isAdmitted,ids,admittedIds,motionAdmittedIds,project,voiceAllowed,
  entry:(id,value)=>isAdmitted(id)?{[id]:value}:{},
  voiceOptions:id=>isAdmitted(id)?Object.freeze([...new Set(Object.values(get(id).voices).filter(Boolean))]):Object.freeze([]),
  voiceAdmission:profile=>{const m=get(profile?.personaId);return !m?null:voiceAllowed(m.id,profile.locale,profile.voiceName)&&typeof profile.voiceName==='string'&&profile.presentationVersion===m.presentationVersion?'approved-live':'editorial-only'}
 })
}
