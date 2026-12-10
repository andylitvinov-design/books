import {ACCOUNT_LOCALIZED_IDS} from '../assessments/catalog-locale.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {V14_LOCALIZED_IDS} from '../../data/assessments/v14-localized-pins.mjs'
// Only instrument metadata, no answers or result rows.
export function registeredV14LocalizedIds(rows){
 const allowed=new Set(V14_LOCALIZED_IDS)
 return (Array.isArray(rows)?rows:[]).filter(row=>{
  if(!allowed.has(row?.id)||row.status!=='published')return false
  const d=getDefinitionById(row.id)
  return row.content_hash===d.contentHash&&canonicalJSON(row.definition)===canonicalJSON(d)
 }).map(r=>r.id)
}

// Broader account picker evidence; old V14 callers and exact pin lists stay unchanged.
export function registeredAccountLocalizedIds(rows){
 const allowed=new Set(ACCOUNT_LOCALIZED_IDS)
 return (Array.isArray(rows)?rows:[]).filter(row=>{
  if(!allowed.has(row?.id)||row.status!=='published')return false
  const d=getDefinitionById(row.id)
  return row.content_hash===d.contentHash&&canonicalJSON(row.definition)===canonicalJSON(d)
 }).map(r=>r.id)
}
