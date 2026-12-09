// Literal first-party capture only. A raw draft never proves correctness,
// consent, completed practice, memory eligibility or a provider entitlement.
import {AppError,onlyKeys,requireUUID,canonicalJSON} from '../assessments/contracts.js'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'

export const NATIVE_DRAFT_SCHEMA='HH_NATIVE_DRAFT_V1'
export const NATIVE_DRAFT_TAG='native-draft-v1'
export const NATIVE_DRAFT_MAX_TEXT=20000
export const isNativeDraftSource=value=>value?.nativeDraft!==undefined||Array.isArray(value?.tags)&&value.tags.includes(NATIVE_DRAFT_TAG)
const scopeKeys=['schema','sessionId','program','courseSessionId','coachId','locale','version','releaseId','chunkIndex']
const identifier=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/u.test(value)
const invalid=()=>{throw new AppError('NATIVE_DRAFT_INVALID',400)}
const courseMatches=(program,id)=>program==='anti-stress'?/^anti_stress_(?:mini|ground|calm|resource)$/u.test(id):
 program==='clarity'?/^clarity_day_[1-3]$/u.test(id):program==='acquaintance'&&id==='acquaintance_public'
const literal=value=>typeof value==='string'&&value.trim().length>0&&value.length<=8000&&!value.includes('\u0000')
const labels={
 ru:{title:'Черновой протокол · требует проверки',coach:'Коуч',client:'Клиент',part:'Часть',interrupted:'прервано',fragment:'распознанный фрагмент · черновик',incomplete:'незавершённое распознавание · требует уточнения',rejected:'Распознавание последнего ответа не подтверждено; требуется уточнение.'},
 en:{title:'Draft protocol · awaiting review',coach:'Coach',client:'Client',part:'Part',interrupted:'interrupted',fragment:'recognized fragment · draft',incomplete:'incomplete recognition · clarification required',rejected:'Recognition of the latest answer is unconfirmed; clarification is required.'},
 es:{title:'Protocolo borrador · pendiente de revisión',coach:'Coach',client:'Cliente',part:'Parte',interrupted:'interrumpido',fragment:'fragmento reconocido · borrador',incomplete:'reconocimiento incompleto · requiere aclaración',rejected:'El reconocimiento de la última respuesta no está confirmado; requiere aclaración.'},
}
function render(value){
 const t=labels[value.locale]
 return [t.title,t.coach+': '+value.coachId+' · '+t.part+' '+(value.chunkIndex+1),
  ...value.events.map(event=>[
   '['+event.sequence+'] '+new Date(event.atMs).toISOString(),
   ...(event.client!==undefined?[t.client+(event.inputIncomplete?' ('+t.incomplete+')':event.inputFinal?' ('+t.fragment+')':'')+': '+event.client]:[]),
   ...(event.coach!==undefined?[t.coach+(event.coachInterrupted?' ('+t.interrupted+')':'')+': '+event.coach]:[]),
   ...(event.inputRejected?[t.rejected]:[]),
  ].join('\n'))].join('\n\n')
}
export function normalizeNativeDraft(value,{locale=value?.locale,kind='note',goalId=null}={}){
 try{onlyKeys(value,[...scopeKeys,'events']);requireUUID(value.sessionId)}catch{invalid()}
 if(scopeKeys.some(key=>!Object.hasOwn(value,key))||value.schema!==NATIVE_DRAFT_SCHEMA||kind!=='note'||goalId!==null||
    !['en','ru','es'].includes(locale)||value.locale!==locale||!PUBLIC_COACH_PERSONA_IDS.includes(value.coachId)||
    !identifier(value.courseSessionId)||!courseMatches(value.program,value.courseSessionId)||!identifier(value.version)||
    !(value.releaseId===null||identifier(value.releaseId))||!Number.isInteger(value.chunkIndex)||value.chunkIndex<0||value.chunkIndex>63||
    !Array.isArray(value.events)||!value.events.length||value.events.length>512)invalid()
 let previous=null
 const events=value.events.map(event=>{
  try{onlyKeys(event,['sequence','atMs','client','coach','coachInterrupted','inputFinal','inputRejected','inputIncomplete'])}catch{invalid()}
  if(!Number.isSafeInteger(event.sequence)||event.sequence<1||!Number.isSafeInteger(event.atMs)||event.atMs<0||event.atMs>8640000000000000||
     previous!==null&&event.sequence!==previous+1||event.client===undefined&&event.coach===undefined&&event.inputRejected!==true||
     event.client!==undefined&&!literal(event.client)||event.coach!==undefined&&!literal(event.coach)||
     event.coachInterrupted!==undefined&&(event.coachInterrupted!==true||event.coach===undefined)||
     event.inputFinal!==undefined&&(event.inputFinal!==true||event.client===undefined||event.coach!==undefined)||
     event.inputIncomplete!==undefined&&(event.inputIncomplete!==true||event.client===undefined||event.coach!==undefined||event.inputFinal!==undefined||event.inputRejected!==undefined)||
     event.inputRejected!==undefined&&(event.inputRejected!==true||event.client!==undefined||event.coach!==undefined||event.inputFinal!==undefined))invalid()
  previous=event.sequence
  return {sequence:event.sequence,atMs:event.atMs,...(event.client!==undefined?{client:event.client}:{}),
   ...(event.coach!==undefined?{coach:event.coach}:{}),...(event.coachInterrupted?{coachInterrupted:true}:{}),
   ...(event.inputFinal?{inputFinal:true}:{}),...(event.inputRejected?{inputRejected:true}:{}),...(event.inputIncomplete?{inputIncomplete:true}:{})}
 })
 const result={...Object.fromEntries(scopeKeys.map(key=>[key,value[key]])),events}
 if(render(result).length>NATIVE_DRAFT_MAX_TEXT)invalid()
 return result
}
export function renderNativeDraft(value){return render(normalizeNativeDraft(value))}
export function nativeDraftExtends(previous,next){
 if(previous===undefined&&next===undefined)return true
 if(previous===undefined||next===undefined)return false
 try{
  const before=normalizeNativeDraft(previous),after=normalizeNativeDraft(next)
  return scopeKeys.every(key=>before[key]===after[key])&&before.events.length<=after.events.length&&
   before.events.every((event,index)=>canonicalJSON(event)===canonicalJSON(after.events[index]))
 }catch{return false}
}
