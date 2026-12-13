// Active Free Express protocol identity is independent of the shared transport topic.
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_RELEASE} from './express-relax-guided-immersion.mjs'
import {CAESAR_MINI_PROTOCOL} from './caesar-mini-relax.mjs'
import {EXPRESS_RELAX_ARTS} from './express-relax-arts.mjs'
import {readExpressScenarioReleaseMarker,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
export const EXPRESS_PROTOCOL_EDITION='hh-express-relax-preferences-v4'
export const EXPRESS_PROTOCOL_FIELD_IDS=Object.freeze(['start_permission','coach_reflection','opening_preference','neutral_anchor','practice_permission','practice_feedback'])
export const EXPRESS_PROTOCOL_IDENTITIES=Object.freeze(EXPRESS_RELAX_ARTS.map(art=>Object.freeze({courseId:'express-relax',lessonId:'express_relax_'+art.id,coachId:art.id,version:EXPRESS_PROTOCOL_EDITION+'-'+art.id})))
export const expressProtocolIdentity=coachId=>EXPRESS_PROTOCOL_IDENTITIES.find(p=>p.coachId===coachId)||null
// Only unpublished common editions use this candidate registry. Do not
// relabel a historical Mini note or admit an executable runtime release here.
export function attunedExpressProtocolIdentity(coachId,releaseId){
 if(![GUIDED_IMMERSION_RELEASE,'express-antistress-20261212-attuned-depth'].includes(releaseId)||!GUIDED_IMMERSION_EXISTING_COURSE_IDS.includes(coachId))return null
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
 const matches=EXPRESS_PROTOCOL_IDENTITIES.filter(p=>tags.includes(p.lessonId))
 if(matches.length!==1||tags.includes(CAESAR_MINI_PROTOCOL.lessonId))return null
 const p=matches[0],scenarioRelease=readExpressScenarioReleaseMarker(note)
 if(scenarioRelease!==undefined&&!resolveExpressScenarioRelease(p.coachId,note.locale,scenarioRelease))return null
 const markers=note.text.split('\n\n').filter(line=>Object.values(labels).some(label=>line.startsWith(label+': ')))
 return markers.length===1&&markers[0]===expressProtocolMetadataLine(p.coachId,note.locale)?p:null
}

// Caesar's independent Mini protocol is not a Seven Arts lesson or course credit.
export const nativeMiniProtocolIdentity=coachId=>coachId==='caesar'?CAESAR_MINI_PROTOCOL:expressProtocolIdentity(coachId)
export function nativeMiniProtocolMetadataLine(coachId,locale){
 const p=nativeMiniProtocolIdentity(coachId)
 return p&&labels[locale]?labels[locale]+': '+p.version+' · '+p.courseId+' · '+p.lessonId:null
}
export function currentNativeMiniProtocolFromNote(note){
 const tags=note?.tags
 if(!Array.isArray(tags)||!tags.includes(CAESAR_MINI_PROTOCOL.lessonId))return currentExpressProtocolFromNote(note)
 if(readExpressScenarioReleaseMarker(note)!==undefined||typeof note.text!=='string'||!['ru','en'].includes(note.locale)||!tags.includes('native-practice')||!tags.includes('relax-preferences')||!tags.includes('anti_stress_mini')||tags.includes('express-relax')||EXPRESS_PROTOCOL_IDENTITIES.some(p=>tags.includes(p.lessonId)))return null
 const markers=note.text.split('\n\n').filter(line=>Object.values(labels).some(label=>line.startsWith(label+': ')))
 return markers.length===1&&markers[0]===nativeMiniProtocolMetadataLine('caesar',note.locale)?CAESAR_MINI_PROTOCOL:null
}
