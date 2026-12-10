// Russian-only server-assigned edition projection. Never substitute EN for a missing RU form.
import {canonicalJSON,deepFreeze} from '../assessments/contracts.js'
import {V16_CATALOG,compileV16Course} from './personality-v16-modular.mjs'
import {V16_RU_EDITION_RELEASE,V16_RU_EDITIONS} from '../../data/assessments/v16-ru-edition-release.mjs'
export {V16_RU_EDITION_RELEASE,V16_RU_EDITIONS}
export function exactV16RussianDefinition(edition,d){
 const p=edition?.pin
 return Boolean(p&&d&&d.key===edition.key&&d.id===p.id&&d.instrumentLocale==='ru'&&d.version===p.version&&d.translationVersion===p.translationVersion&&d.scoringVersion===p.scoringVersion&&d.contentHash===p.contentHash&&d.questions?.length===p.questionCount)
}
export function buildV16RussianCatalog(base=V16_CATALOG){
 const byKey=new Map(V16_RU_EDITIONS.map(e=>[e.key,e]))
 return deepFreeze({...base,methods:base.methods.map(method=>{
  const edition=byKey.get(method.key)
  if(edition&&(edition.pin.questionCount!==method.questionCount||!method.pins.some(p=>canonicalJSON(p)===canonicalJSON(edition.sourcePin))))throw Error('V16_RU_SOURCE_PIN_CHANGED')
  return {...method,pins:edition?[edition.pin]:[]}
 })})
}
export function compileV16RussianCourse(assigned){
 if(assigned?.locale!=='ru'||assigned.catalogRelease!==V16_RU_EDITION_RELEASE||!assigned.revision)throw Error('V16_RU_ASSIGNMENT_REQUIRED')
 const c=compileV16Course(assigned.revision,buildV16RussianCatalog())
 return deepFreeze({...c,catalogRelease:V16_RU_EDITION_RELEASE,instrumentLocale:'ru'})
}
export function buildV16RussianRegistryEntries(canonicalEntries,lookup,approvedDefinitionIds=[]){
 if(typeof lookup!=='function')throw Error('V16_RU_CANONICAL_REGISTRY_REQUIRED')
 const approved=new Set(approvedDefinitionIds)
 return V16_RU_EDITIONS.flatMap(edition=>{
  // Held source reviews cannot be waived by a database row or a browser-provided approval.
  if(edition.stage==='source-review-hold'||!approved.has(edition.pin.id))return []
  const matches=canonicalEntries.filter(e=>e.key===edition.key)
  if(matches.length!==1)return []
  const base=matches[0]
  // Retain the existing library's rights/admission/managed-safety and opt-in rules.
  if(!base.selectable||base.free!==true||base.rightsStatus!=='cleared')return []
  let d
  try{d=lookup(edition.pin.id)}catch{return []}
  if(!exactV16RussianDefinition(edition,d))return []
  return [{...base,key:edition.key,title:edition.title,definition:d,guestEligible:false,starterEligible:false,explicitOptIn:base.explicitOptIn===true||edition.stage!=='registered'}]
 })
}
