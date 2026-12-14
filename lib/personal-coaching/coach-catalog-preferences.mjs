import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'

// A selection is not enrollment, consent, an entitlement, or a session.
const schema='hh-my-coach-catalog-preferences-v1'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)
const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,79}$/.test(v)
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const invalid=()=>{throw Error('MY_COACH_CATALOG_INVALID')}
export function emptyCatalogPreferences(){return {version:null,favorites:[],courseId:null}}
export function catalogPreferenceView(value){
 if(!value||!(value.version===null||uuid(value.version))||!Array.isArray(value.favorites)||value.favorites.length>64||
    value.favorites.some(v=>!id(v))||new Set(value.favorites).size!==value.favorites.length||
    !(value.courseId===null||id(value.courseId)))invalid()
 return {version:value.version,favorites:value.favorites.filter(v=>PUBLIC_COACH_PERSONA_IDS.includes(v)),courseId:value.courseId}
}
export function readCoachCatalogPreferences(record){
 if(record===undefined)return emptyCatalogPreferences()
 if(!exact(record,['schema','version','favorites','courseId'])||record.schema!==schema||!uuid(record.version))invalid()
 return catalogPreferenceView(record)
}
export function normalizeCoachCatalogWrite(raw){
 if(!raw||!(raw.expectedVersion===null||uuid(raw.expectedVersion)))invalid()
 if(raw.action==='set-favorite'&&exact(raw,['action','expectedVersion','personaId','selected'])&&
    PUBLIC_COACH_PERSONA_IDS.includes(raw.personaId)&&typeof raw.selected==='boolean')
  return {action:raw.action,expectedVersion:raw.expectedVersion,personaId:raw.personaId,selected:raw.selected}
 if(raw.action==='select-course'&&exact(raw,['action','expectedVersion','courseId'])&&id(raw.courseId))
  return {action:raw.action,expectedVersion:raw.expectedVersion,courseId:raw.courseId}
 invalid()
}
export function applyCatalogPreference(view,raw){
 const current=catalogPreferenceView(view),input=normalizeCoachCatalogWrite(raw)
 if(current.version!==input.expectedVersion)throw Error('MY_COACH_CATALOG_CONFLICT')
 if(input.action==='select-course')return {...current,courseId:input.courseId}
 const ids=new Set(current.favorites)
 if(input.selected)ids.add(input.personaId);else ids.delete(input.personaId)
 if(ids.size>64)invalid()
 return {...current,favorites:[...ids]}
}
export function nextCoachCatalogPreferences(record,raw,version){
 if(!uuid(version))invalid()
 return {schema,...applyCatalogPreference(readCoachCatalogPreferences(record),raw),version}
}
export function guestCatalogPreferences(favorites,courseId){
 return {version:null,favorites:Array.isArray(favorites)?[...new Set(favorites.filter(v=>PUBLIC_COACH_PERSONA_IDS.includes(v)))].slice(0,64):[],courseId:id(courseId)?courseId:null}
}
