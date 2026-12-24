// Active Free Express protocol identity is independent of the shared transport topic.
import {GUIDED_IMMERSION_LIVE_COURSE_IDS,GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_RELEASE} from './express-relax-guided-immersion.mjs'
import {CAESAR_MINI_PROTOCOL} from './caesar-mini-relax.mjs'
import {EXPRESS_RELAX_ARTS} from './express-relax-arts.mjs'
import {readExpressScenarioReleaseMarker,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
export const EXPRESS_PROTOCOL_EDITION='hh-express-relax-preferences-v4'
export const EXPRESS_PROTOCOL_FIELD_IDS=Object.freeze(['start_permission','coach_reflection','opening_preference','neutral_anchor','practice_permission','practice_feedback'])
export const EXPRESS_PROTOCOL_IDENTITIES=Object.freeze(EXPRESS_RELAX_ARTS.map(art=>Object.freeze({courseId:'express-relax',lessonId:'express_relax_'+art.id,coachId:art.id,version:EXPRESS_PROTOCOL_EDITION+'-'+art.id})))
export const expressProtocolIdentity=coachId=>EXPRESS_PROTOCOL_IDENTITIES.find(p=>p.coachId===coachId)||null
// The guided course and the separate long-form review share a schema.
// Executability still requires the exact server-side release and locale.
export function attunedExpressProtocolIdentity(coachId,releaseId){
 const ids=releaseId===GUIDED_IMMERSION_RELEASE?GUIDED_IMMERSION_LIVE_COURSE_IDS:releaseId==='express-antistress-20261212-attuned-depth'?GUIDED_IMMERSION_EXISTING_COURSE_IDS:[]
 if(!ids.includes(coachId))return null
 return Object.freeze({courseId:'express-relax',lessonId:'express_relax_'+coachId,coachId,version:EXPRESS_PROTOCOL_EDITION+'-'+coachId})
}
export function attunedExpressProtocolMetadataLine(coachId,locale,releaseId){
 const p=attunedExpressProtocolIdentity(coachId,releaseId)
 return p&&labels[locale]?labels[locale]+': '+p.version+' · '+p.courseId+' · '+p.lessonId:null
}
const labels={ru:'Версия протокола',en:'Protocol version',es:'Versión del protocolo'}
export function expressProtocolMetadataLine(coachId,locale){
 const p=expressProtocolIdentity(coachId)
 return p&&labels[locale]?labels[locale]+': '+p.version+' · '+p.courseId+' · '+p.lessonId:null
}
export function currentExpressProtocolFromNote(note){
 const tags=note?.tags
 if(!Array.isArray(tags)||typeof note.text!=='string'||!labels[note.locale]||!tags.includes('express-relax')||!tags.includes('native-practice')||!tags.includes('relax-preferences'))return null
 const scenarioRelease=readExpressScenarioReleaseMarker(note)
 const lessonTags=tags.filter(tag=>typeof tag==='string'&&tag.startsWith('express_relax_'))
 if(lessonTags.length!==1||tags.includes(CAESAR_MINI_PROTOCOL.lessonId)||tags.some(tag=>String(tag).startsWith('held-express_relax_')))return null
 const p=scenarioRelease===GUIDED_IMMERSION_RELEASE
  ?attunedExpressProtocolIdentity(lessonTags[0].slice('express_relax_'.length),scenarioRelease)
  :EXPRESS_PROTOCOL_IDENTITIES.find(row=>row.lessonId===lessonTags[0])
 if(!p)return null
 if(scenarioRelease!==undefined&&!resolveExpressScenarioRelease(p.coachId,note.locale,scenarioRelease))return null
 const markers=note.text.split('\n\n').filter(line=>Object.values(labels).some(label=>line.startsWith(label+': ')))
 return markers.length===1&&markers[0]===nativeMiniProtocolMetadataLine(p.coachId,note.locale,scenarioRelease)?p:null
}

// No release marker means historical schema. Do not upgrade a Mini in place.
export const nativeMiniProtocolIdentity=(coachId,releaseId)=>releaseId===GUIDED_IMMERSION_RELEASE
 ?attunedExpressProtocolIdentity(coachId,releaseId):coachId==='caesar'?CAESAR_MINI_PROTOCOL:expressProtocolIdentity(coachId)
// Current executable scope is authored practice identity + release, never the
// entire public coach catalogue. Standalone Caesar has no Seven Arts pin.
export function nativeMiniScenarioSupported(coachId,locale,releaseId=undefined){
 const identity=nativeMiniProtocolIdentity(coachId,releaseId)
 return Boolean(identity&&['ru','en'].includes(locale)&&(identity.courseId==='anti-stress-mini'?releaseId===undefined||releaseId===identity.version:resolveExpressScenarioRelease(coachId,locale,releaseId)))
}
export function nativeMiniProtocolMetadataLine(coachId,locale,releaseId){
 const p=nativeMiniProtocolIdentity(coachId,releaseId)
 return p&&labels[locale]?labels[locale]+': '+p.version+' · '+p.courseId+' · '+p.lessonId:null
}
export function currentNativeMiniProtocolFromNote(note){
 const tags=note?.tags
 if(!Array.isArray(tags)||!tags.includes(CAESAR_MINI_PROTOCOL.lessonId))return currentExpressProtocolFromNote(note)
 if(readExpressScenarioReleaseMarker(note)!==undefined||typeof note.text!=='string'||!['ru','en'].includes(note.locale)||!tags.includes('native-practice')||!tags.includes('relax-preferences')||!tags.includes('anti_stress_mini')||tags.includes('express-relax')||tags.some(tag=>String(tag).startsWith('express_relax_')))return null
 const markers=note.text.split('\n\n').filter(line=>Object.values(labels).some(label=>line.startsWith(label+': ')))
 return markers.length===1&&markers[0]===nativeMiniProtocolMetadataLine('caesar',note.locale)?CAESAR_MINI_PROTOCOL:null
}
