// Source-owned reviewed self-report for the EXISTING encrypted progress
// journal. No AI, free text, raw answers, course credit, or account identifiers.
import {SEX_GUIDED_VERSION,sexGuidedEntry,sexGuidedSchemeKey} from './sex-coaching-guided-catalog.mjs'
import {SEX_COACHING_TRACKS,SEX_COACHING_RESOURCE_OUTLINES} from './sex-coaching-curriculum.mjs'
import {sexGuidedMayVisit,sexGuidedChoiceAllowed,sexGuidedPairedMeasures} from './sex-coaching-guided-flow.mjs'

export const SEX_GUIDED_REVIEW_TYPE='sex-guided-review'
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const integer=v=>Number.isInteger(v)&&v>=0&&v<=10
const keys=['type','sessionId','sourceVersion','adultConfirmed','storageConsent','measurements']
const schemeFor=id=>sexGuidedEntry({start:sexGuidedSchemeKey(id)})?.scheme||null
const dimensions=s=>s.questions.filter(q=>q.metric?.phase==='before').map(q=>q.metric)
export function normalizeSexGuidedReview(input){
 if(!exact(input,keys)||input.type!==SEX_GUIDED_REVIEW_TYPE||input.sourceVersion!==SEX_GUIDED_VERSION||input.adultConfirmed!==true||input.storageConsent!==true)return null
 const s=schemeFor(input.sessionId)
 if(!s||!Array.isArray(input.measurements)||input.measurements.length>8)return null
 const allowed=dimensions(s),seen=new Map()
 for(const row of input.measurements){
  if(!Array.isArray(row)||row.length!==3||typeof row[0]!=='string'||!allowed.some(a=>a.id===row[0])||
    seen.has(row[0])||!integer(row[1])||!integer(row[2]))return null
  seen.set(row[0],[row[0],row[1],row[2]])
 }
 // Normalize to the authored order. No calculated delta, text, or score claim
 // is accepted from the caller. An empty list is completion-only self-report.
 return {type:SEX_GUIDED_REVIEW_TYPE,sessionId:s.scenarioId,sourceVersion:SEX_GUIDED_VERSION,adultConfirmed:true,storageConsent:true,
  measurements:allowed.filter(a=>seen.has(a.id)).map(a=>seen.get(a.id))}
}
// Browser-only projection of a finished, locally reviewed traversal. Server
// revalidates the compact self-report shape, not a claimed verified traversal.
export function sexGuidedReviewEvent(sessionId,answers,{adultConfirmed,storageConsent,includeMeasurements}={}){
 const s=schemeFor(sessionId)
 if(!s||!plain(answers)||adultConfirmed!==true||storageConsent!==true||typeof includeMeasurements!=='boolean')return null
 const byId=new Map(s.questions.map(q=>[q.id,q]))
 for(const id of Object.keys(answers)){
  const q=byId.get(id)
  if(!q||!sexGuidedMayVisit(q,answers)||!sexGuidedChoiceAllowed(q,answers[id]))return null
 }
 if(s.questions.some(q=>sexGuidedMayVisit(q,answers)&&!Object.hasOwn(answers,q.id)))return null
 return normalizeSexGuidedReview({type:SEX_GUIDED_REVIEW_TYPE,sessionId,sourceVersion:SEX_GUIDED_VERSION,adultConfirmed,storageConsent,
  measurements:includeMeasurements?sexGuidedPairedMeasures(s.questions,answers).map(p=>[p.id,p.before,p.after]):[]})
}
export function sexGuidedReviewLabel(event,locale='en'){
 const value=normalizeSexGuidedReview(Object.fromEntries(keys.map(k=>[k,event?.[k]])))
 if(!value)return null
 const s=schemeFor(value.sessionId),lang=['ru','en','es'].includes(locale)?locale:'en'
 const prefix={en:'Self-reported reflection completed',ru:'Самостоятельная рефлексия завершена (самоотчёт)',es:'Reflexión completada (autoinforme)'}[lang]
 const labels=new Map(dimensions(s).map(m=>[m.id,m.label[lang]]))
 return prefix+' · '+s.name[lang]+(value.measurements.length?' · '+value.measurements.map(([id,b,a])=>labels.get(id)+': '+b+'/10 → '+a+'/10 ('+(a-b>0?'+':'')+(a-b)+')').join('; '):'')
}
export function sexGuidedNextLesson(sessionId){
 const lists=[...SEX_COACHING_TRACKS.map(t=>t.sessions),SEX_COACHING_RESOURCE_OUTLINES]
 for(const list of lists){
  const i=list.findIndex(s=>s.id===sessionId)
  if(i>=0)return list[i+1]?{id:list[i+1].id,title:list[i+1].title}:null
 }
 return null
}
export function sexGuidedReviewTracks(events,locale='en'){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 const completed=new Set()
 for(const event of events||[]){
  const normalized=normalizeSexGuidedReview(Object.fromEntries(keys.map(k=>[k,event?.[k]])))
  if(normalized)completed.add(normalized.sessionId)
 }
 const tracks=[...SEX_COACHING_TRACKS.map(t=>({id:t.id,title:t.title,sessions:t.sessions})),{id:'sex_resources',title:{en:'Resource practices',ru:'Ресурсные практики',es:'Prácticas de recursos'},sessions:SEX_COACHING_RESOURCE_OUTLINES}]
 return tracks.map(t=>{
  const next=t.sessions.find(s=>!completed.has(s.id))
  return {id:t.id,title:t.title[lang],total:t.sessions.length,reviewed:t.sessions.filter(s=>completed.has(s.id)).length,
   next:next?{id:next.id,title:next.title[lang]}:null}
 })
}
