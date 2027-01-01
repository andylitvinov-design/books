// Exact localized variants are offered only when authenticated bootstrap verifies their DB rows.
import {V14_LOCALIZED_PINS} from '../../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_EDITIONS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {getDefinitionById} from '../assessments/definitions.js'
import {NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'
import {buildExplorerEntries} from '../assessments/test-explorer.js'
export function v14LocalizedEntries(en,localized,locale,registeredIds=[],{selfDiscovery=false}={}){
 const ready=new Set(Array.isArray(registeredIds)?registeredIds:[])
 let nativeEntries
 return localized.map(e=>{
  if(NATIVE_COURSE_COMPLETION_PINS[e.key]){
   nativeEntries??=buildExplorerEntries({locale,audience:'account',localizedAssessmentIds:[...ready]})
   return nativeEntries.find(entry=>entry.key===e.key)||e
  }
  const pin=V14_LOCALIZED_PINS[locale]?.[e.key]||(selfDiscovery&&locale==='ru'?V14_REUSED_RU_EDITIONS[e.key]?.pin:null)
  const base=en.find(x=>x.key===e.key)
  if(!pin||!ready.has(pin.id)||!base?.selectable||base.rightsStatus!=='cleared'||base.free!==true)return e
  return {...base,definition:getDefinitionById(pin.id),guestEligible:false,starterEligible:false,explicitOptIn:true}
 })
}
export const v14RussianEntries=(en,ru,ids)=>v14LocalizedEntries(en,ru,'ru',ids)
