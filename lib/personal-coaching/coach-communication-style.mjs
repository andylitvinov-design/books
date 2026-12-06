// User-selected delivery settings, never a psychological profile or consent.
export const COACH_COMMUNICATION_STYLE_SCHEMA='hh-coach-communication-style-v1'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const version=v=>typeof v==='string'&&uuid.test(v)
const level=v=>Number.isInteger(v)&&v>=1&&v<=5
const invalid=()=>{throw Error('MY_COACH_STYLE_INVALID')}
export function normalizeCoachCommunicationStyle(v){
 if(!exact(v,['warmth','directness','pace','depth'])||!level(v.warmth)||!level(v.directness)||
 !['slow','balanced','fast'].includes(v.pace)||!['light','balanced','deep'].includes(v.depth))invalid()
 return Object.freeze({warmth:v.warmth,directness:v.directness,pace:v.pace,depth:v.depth})
}
export function readCoachCommunicationStyle(record){
 if(record===undefined)return {version:null,settings:null}
 if(!exact(record,['schema','version','settings'])||record.schema!==COACH_COMMUNICATION_STYLE_SCHEMA||!version(record.version))invalid()
 return {version:record.version,settings:record.settings===null?null:normalizeCoachCommunicationStyle(record.settings)}
}
export function normalizeCoachCommunicationWrite(raw){
 if(!object(raw)||!['save','clear'].includes(raw.action)||raw.confirmed!==true||
 !(raw.expectedVersion===null||version(raw.expectedVersion))||
 !exact(raw,raw.action==='save'?['action','confirmed','expectedVersion','settings']:['action','confirmed','expectedVersion']))invalid()
 return {action:raw.action,expectedVersion:raw.expectedVersion,settings:raw.action==='save'?normalizeCoachCommunicationStyle(raw.settings):null}
}
export function nextCoachCommunicationStyle(record,input,nextVersion){
 const next=normalizeCoachCommunicationWrite(input),prior=readCoachCommunicationStyle(record)
 if(prior.version!==next.expectedVersion)throw Error('MY_COACH_STYLE_CONFLICT')
 if(!version(nextVersion))invalid()
 return {schema:COACH_COMMUNICATION_STYLE_SCHEMA,version:nextVersion,settings:next.settings}
}
