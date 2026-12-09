// Server-built V16 read model: never use client-supplied admission, registry rows or account identity.
// Published metadata alone is insufficient; all canonical source content and permission gates must match.
import {canonicalJSON} from '../assessments/contracts.js'
import {canLaunchV16} from './personality-v16-modular.mjs'
import {v16MethodTitle} from './personality-v16-russian-labels.mjs'

function pinMatchesDefinition(pin,d,key){
 return Boolean(pin&&d&&d.key===key&&d.id===pin.id&&d.version===pin.version&&d.instrumentLocale===pin.locale&&d.translationVersion===pin.translationVersion&&d.scoringVersion===pin.scoringVersion&&d.contentHash===pin.contentHash&&Array.isArray(d.questions)&&d.questions.length===pin.questionCount)
}
function publishedExactDefinition(pin,row,definition,key){
 return Boolean(row&&row.status==='published'&&row.id===pin.id&&row.definition_key===key&&row.definition_version===pin.version&&row.instrument_locale===pin.locale&&row.translation_version===pin.translationVersion&&row.scoring_version===pin.scoringVersion&&row.content_hash===pin.contentHash&&pinMatchesDefinition(pin,definition,key)&&Array.isArray(row.questions)&&row.questions.length===pin.questionCount&&canonicalJSON(row.definition)===canonicalJSON(definition)&&canonicalJSON(row.questions)===canonicalJSON(definition.questions))
}
export function buildV16CourseBattery(course,{assignedRevision,locale='en',owner=null,entriesByLocale={},publishedRows=[],canonicalGate}={}){
 if(!Number.isSafeInteger(assignedRevision)||course?.number!==assignedRevision)throw Error('V16_BATTERY_REVISION_MISMATCH')
 if(!['ru','en','es'].includes(locale))throw Error('V16_BATTERY_LOCALE')
 const rows=new Map(),duplicateIds=new Set()
 for(const row of publishedRows){if(rows.has(row.id))duplicateIds.add(row.id);rows.set(row.id,row)}
 const modules=course.modules.map(module=>({id:module.id,title:module.title[locale],lessons:module.lessons.map(lesson=>({
  id:lesson.id,number:lesson.number,title:lesson.title[locale],
  tests:lesson.tests.map(placement=>{
   const method=placement.method
   const displayEntry=(entriesByLocale[locale]||[]).find(entry=>entry.key===placement.key)
   const editions=method.pins.map(pin=>{
    const exactEntries=(entriesByLocale[pin.locale]||[]).filter(entry=>entry.key===placement.key&&pinMatchesDefinition(pin,entry.definition,placement.key))
    const entry=exactEntries.length===1?exactEntries[0]:null
    const row=duplicateIds.has(pin.id)?null:rows.get(pin.id)
    const registered=publishedExactDefinition(pin,row,entry?.definition,placement.key)
    let status='definition-unavailable'
    if(entry&&!registered)status='registration-unverified'
    if(registered){
     if(!entry.selectable||entry.free!==true||entry.rightsStatus!=='cleared')status='library-restricted'
     else if(!owner||typeof canonicalGate!=='function')status='admission-unverified'
     else status=canLaunchV16(placement,pin,entry,row,canonicalGate)?'available':'admission-restricted'
    }
    return {definitionId:pin.id,locale:pin.locale,definitionVersion:pin.version,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,questionCount:pin.questionCount,status,requiresExplicitOptIn:entry?.explicitOptIn===true,managedSafety:entry?.managedSafety===true,translationUnvalidated:pin.translationVersion.includes('unvalidated')}
   })
   const available=editions.filter(e=>e.status==='available')
   return {placementId:placement.id,definitionKey:placement.key,order:placement.order,tier:placement.tier,role:method.role,name:method.title,displayName:locale==='ru'?v16MethodTitle(method,locale):(displayEntry?.title||method.title),questionCount:method.questionCount,editions,available:available.length>0,preferredEditionId:available.find(e=>e.locale===locale)?.definitionId||null,requestedLanguageAvailable:available.some(e=>e.locale===locale)}
  })
 }))}))
 const tests=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
 return {revision:assignedRevision,locale,...(course.catalogRelease?{catalogRelease:course.catalogRelease,instrumentLocale:course.instrumentLocale}:{}),modules,totals:{tests:tests.length,questions:tests.reduce((sum,t)=>sum+t.questionCount,0),available:tests.filter(t=>t.available).length,requestedLanguageAvailable:tests.filter(t=>t.requestedLanguageAvailable).length}}
}
export function resolveV16BatteryTarget(battery,{assignedRevision,catalogRelease,lessonId,placementId,definitionId}={}){
 if(!Number.isSafeInteger(assignedRevision)||battery?.revision!==assignedRevision)throw Error('V16_BATTERY_REVISION_MISMATCH')
 if(battery.catalogRelease&&catalogRelease!==battery.catalogRelease)throw Error('V16_BATTERY_EDITION_RELEASE_MISMATCH')
 const lesson=battery.modules.flatMap(m=>m.lessons).find(l=>l.id===lessonId)
 const test=lesson?.tests.find(t=>t.placementId===placementId)
 if(!test)throw Error('V16_BATTERY_UNKNOWN_PLACEMENT')
 // The edition is mandatory, including when the UI has a preferred language.
 if(!definitionId)throw Error('V16_BATTERY_CHOOSE_EDITION')
 const edition=test.editions.find(e=>e.definitionId===definitionId&&e.status==='available')
 if(!edition)throw Error('V16_BATTERY_EDITION_UNAVAILABLE')
 return {revision:assignedRevision,...(battery.catalogRelease?{catalogRelease:battery.catalogRelease}:{}),lessonId,placementId,definitionKey:test.definitionKey,definitionId:edition.definitionId,definitionVersion:edition.definitionVersion,instrumentLocale:edition.locale,translationVersion:edition.translationVersion,scoringVersion:edition.scoringVersion,contentHash:edition.contentHash,questionCount:edition.questionCount}
}
