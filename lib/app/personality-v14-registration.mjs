import {ACCOUNT_LOCALIZED_IDS} from '../assessments/catalog-locale.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {V14_LOCALIZED_IDS} from '../../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_IDS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {NATIVE_COURSE_COMPLETION_IDS} from '../../data/assessments/native-course-completion-v1.mjs'
export const ACCOUNT_PUBLISHED_LOCALIZED_IDS=Object.freeze([...ACCOUNT_LOCALIZED_IDS,...V14_REUSED_RU_IDS])
// Only instrument metadata, no answers or result rows.
export function registeredV14LocalizedIds(rows){
 const allowed=new Set([...V14_LOCALIZED_IDS,...V14_REUSED_RU_IDS])
 return (Array.isArray(rows)?rows:[]).filter(row=>{
  if(!allowed.has(row?.id)||row.status!=='published')return false
  const d=getDefinitionById(row.id)
  return row.content_hash===d.contentHash&&canonicalJSON(row.definition)===canonicalJSON(d)
 }).map(r=>r.id)
}

// Broader account picker evidence; old V14 callers and exact pin lists stay unchanged.
export function registeredAccountLocalizedIds(rows){
 const allowed=new Set(ACCOUNT_PUBLISHED_LOCALIZED_IDS)
 return (Array.isArray(rows)?rows:[]).filter(row=>{
  if(!allowed.has(row?.id)||row.status!=='published')return false
  const d=getDefinitionById(row.id)
  if(NATIVE_COURSE_COMPLETION_IDS.includes(d.id)&&d.instrumentLocale==='ru'){
   const original=getDefinitionById(d.source.translationSourceDefinitionId)
   const stored=rows.find(candidate=>candidate.id===original.id)
   if(original.instrumentLocale!=='en'||original.key!==d.key||original.version!==d.version||
      original.contentHash!==d.source.translationSourceContentHash||stored?.status!=='published'||
      stored.content_hash!==original.contentHash||canonicalJSON(stored.definition)!==canonicalJSON(original))return false
  }
  return row.content_hash===d.contentHash&&canonicalJSON(row.definition)===canonicalJSON(d)
 }).map(r=>r.id)
}
