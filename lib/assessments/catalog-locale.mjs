import {MONITORING_CATALOG} from '../../data/assessments/catalog.js'
import {V14_LOCALIZED_IDS} from '../../data/assessments/v14-localized-pins.mjs'
import {V16_RU_CANONICAL_IDS} from '../../data/assessments/v16-russian-canonical-definitions.mjs'
import {CATALOG_RU_IDS} from '../../data/assessments/catalog-ru-20261210.mjs'
import {NATIVE_COURSE_COMPLETION_IDS,NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
import {getAssessmentDefinition} from './definitions.js'
// No guest promotion, course-only bypass, or inferred translation from a translated title.
export const ACCOUNT_LOCALIZED_IDS=Object.freeze([...new Set([...NATIVE_COURSE_COMPLETION_IDS,...V14_LOCALIZED_IDS,...CATALOG_RU_IDS,...MONITORING_CATALOG.flatMap(item=>Object.values(item.publishedDefinitionByLocale||{}).map(pin=>pin.id)),...MONITORING_CATALOG.flatMap(item=>item.publishedDefinitionId?[item.publishedDefinitionId]:[]),...MONITORING_CATALOG.flatMap(item=>{
 if(!item.startable||item.rightsStatus!=='cleared'||item.instrumentLocale==='dynamic')return []
 try{const d=getAssessmentDefinition(item.key,item.version,'ru');return V16_RU_CANONICAL_IDS.includes(d.id)?[]:[d.id]}catch{return []}
})])])
export function resolveCatalogDefinition(item,locale,{audience='guest',localizedAssessmentIds=null}={}){
 if(!item?.startable)return null
 if(item.publishedDefinitionByLocale){
  if(audience!=='account'||item.access!=='account'||item.rightsStatus!=='cleared')return null
  const pin=Object.hasOwn(item.publishedDefinitionByLocale,locale)?item.publishedDefinitionByLocale[locale]:null
  if(!pin||!Array.isArray(localizedAssessmentIds)||!localizedAssessmentIds.includes(pin.id))return null
  try{
   const definition=getAssessmentDefinition(item.key,pin.version,pin.locale)
   return definition.id===pin.id&&definition.contentHash===pin.contentHash?definition:null
  }catch{return null}
 }
 const native=NATIVE_COURSE_COMPLETION_PINS[item.key]
 if(native){
  if(audience!=='account'||!Array.isArray(localizedAssessmentIds)||item.rightsStatus!=='cleared')return null
  const requested=native[locale==='ru'?'ru':'en']
  const pin=requested&&localizedAssessmentIds.includes(requested.id)?requested:
   native.en&&localizedAssessmentIds.includes(native.en.id)?native.en:null
  if(!pin)return null
  const definition=getAssessmentDefinition(item.key,pin.version,pin.locale)
  return definition.id===pin.id&&definition.contentHash===pin.contentHash?definition:null
 }
 if(item.publishedDefinitionId&&(audience!=='account'||!localizedAssessmentIds?.includes(item.publishedDefinitionId)))return null
 const language=locale==='ru'||(locale==='es'&&item.key==='brs')?locale:'en'
 if(language!=='en'&&audience==='account'&&item.rightsStatus==='cleared'&&item.instrumentLocale!=='dynamic'){
  try{const d=getAssessmentDefinition(item.key,item.version,language);if(!V16_RU_CANONICAL_IDS.includes(d.id)&&Array.isArray(localizedAssessmentIds)&&localizedAssessmentIds.includes(d.id))return d}catch{}
 }
 try{return getAssessmentDefinition(item.key,item.version,item.instrumentLocale==='dynamic'?language:item.instrumentLocale)}catch{return null}
}
export function localizeCatalogCard(item,definition,locale){
 if(locale!=='ru'||item.instrumentLocale!=='en'||definition?.instrumentLocale!=='ru')return item
 return {...item,title:{...item.title,ru:definition.title},description:{...item.description,ru:definition.source?.languageNote||definition.title}}
}
