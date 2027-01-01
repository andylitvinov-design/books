/** Optional client-authored goal reflection inside the existing encrypted goal.
 * No inference from scores, no second profile, no external evidence reference.
 * A confirmed reflection is a statement accepted by its author, not a clinical fact.
 */
import {AppError,onlyKeys,text,requireDate,canonicalJSON} from '../assessments/contracts.js'
// Stage 1: reader/preservation compatible release only. Do not turn this on
// before this exact compatibility build is deployed and verified as the
// minimum safe recovery target. The old snapshot validator rejects goalMap.
export const GOAL_MAP_WRITES_ENABLED=false
export const GOAL_MAP_VERSION=1
export const GOAL_MAP_FIELDS=Object.freeze(['desire','conflict','limitingBelief','scenario','resource','developmentDirection'])
const L=(en,ru,es)=>Object.freeze({en,ru,es})
export const GOAL_MAP_LABELS=Object.freeze({
 desire:L('Desire','Желание','Deseo'),conflict:L('Conflict','Конфликт','Conflicto'),limitingBelief:L('Limiting belief','Ограничивающее убеждение','Creencia limitante'),
 scenario:L('Recurring pattern','Сценарий','Patrón recurrente'),resource:L('Resource','Ресурс','Recurso'),developmentDirection:L('Development direction','Вектор развития','Dirección de desarrollo'),
})
export function normalizeGoalMap(value){
 onlyKeys(value,['version','entries'])
 if(value.version!==GOAL_MAP_VERSION)throw new AppError('INVALID_GOAL_MAP_VERSION')
 onlyKeys(value.entries,GOAL_MAP_FIELDS)
 const entries={}
 for(const field of GOAL_MAP_FIELDS){
  if(!Object.hasOwn(value.entries,field))continue
  const row=value.entries[field]
  onlyKeys(row,['text','kind','source','recordedAt'])
  if(!['client-confirmed','working-hypothesis'].includes(row.kind)||row.source!=='client')throw new AppError('INVALID_GOAL_MAP_EVIDENCE')
  const phrase=text(row.text,2000)
  if(!phrase)throw new AppError('INVALID_GOAL_MAP_TEXT')
  entries[field]={text:phrase,kind:row.kind,source:'client',recordedAt:requireDate(row.recordedAt)}
 }
 return {version:GOAL_MAP_VERSION,entries}
}
// Old clients omit this field; do not erase prior owner-entered reflections.
// A deliberately supplied map replaces only the map in the canonical goal,
// by the same existing revision and idempotency contract.
// Guard at the repository boundary, not the shared reader/validator. Recovery
// builds must still read existing maps and preserve them on ordinary edits.
export function admitGoalMapWrite(input,previous,{enabled=GOAL_MAP_WRITES_ENABLED}={}){
 if(!enabled&&Object.hasOwn(input,'goalMap')){
  if(!previous||!Object.hasOwn(previous,'goalMap')||
    canonicalJSON(normalizeGoalMap(input.goalMap))!==canonicalJSON(normalizeGoalMap(previous.goalMap)))
   throw new AppError('GOAL_MAP_ROLLOUT_PENDING',409)
 }
 return preserveGoalMap(input,previous)
}
export function preserveGoalMap(input,previous){
 if(Object.hasOwn(input,'goalMap'))return input
 if(previous&&Object.hasOwn(previous,'goalMap'))return {...input,goalMap:normalizeGoalMap(previous.goalMap)}
 return input
}
// UI edits never promote text to a confirmed reflection implicitly. A new or
// edited entry is a hypothesis until the person deliberately selects otherwise.
export function editGoalMapEntry(map,field,change,now=new Date().toISOString()){
 if(!GOAL_MAP_FIELDS.includes(field))throw new AppError('INVALID_GOAL_MAP_FIELD')
 onlyKeys(change,['text','kind'])
 const current=map?normalizeGoalMap(map):{version:GOAL_MAP_VERSION,entries:{}}
 // Preserve raw trailing spaces in the live draft; the canonical saver trims.
 if(map?.entries)for(const field of GOAL_MAP_FIELDS)if(Object.hasOwn(map.entries,field)&&current.entries[field])current.entries[field]={...current.entries[field],text:map.entries[field].text}
 const entries={...current.entries},prior=entries[field]
 if(Object.hasOwn(change,'text')){
  const phrase=text(change.text,2000)
  if(!phrase){delete entries[field];return {version:GOAL_MAP_VERSION,entries}}
  if(change.text!==prior?.text)entries[field]={text:change.text,kind:'working-hypothesis',source:'client',recordedAt:requireDate(now)}
  return {version:GOAL_MAP_VERSION,entries}
 }
 if(!prior||!['client-confirmed','working-hypothesis'].includes(change.kind))throw new AppError('INVALID_GOAL_MAP_EVIDENCE')
 if(prior.kind!==change.kind)entries[field]={...prior,kind:change.kind,recordedAt:requireDate(now)}
 return {version:GOAL_MAP_VERSION,entries}
}
