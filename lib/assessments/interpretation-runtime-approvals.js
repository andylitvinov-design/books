// Separate additive release; historical 460-row version proofs remain immutable.
import {APPROVED_INTERPRETATION_DIGESTS} from './interpretation-approved-digests.js'
import {COURSE_COMPLETION_INTERPRETATION_DIGESTS,CATALOG_RU_INTERPRETATION_DIGESTS,CBI_RU_INTERPRETATION_DIGESTS,CESD_CATALOG_INTERPRETATION_DIGESTS,CFPB_RU_INTERPRETATION_DIGESTS,GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS,LEADERSHIP_INTERPRETATION_DIGESTS,SCOPED_INTERPRETATION_DIGESTS} from './interpretation-approved-digests-extension.js'
export function combineInterpretationApprovals(historical,extension){
 const map={...historical}
 for(const [key,digest] of Object.entries(extension)){
  const id=JSON.parse(key)
  if(!Array.isArray(id)||id.length!==4||JSON.stringify(id)!==key||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/).test(id[0])||!/^sha256:[a-f0-9]{64}$/.test(id[1])||id[2]!=='2026-10-17.v3'||!['en','ru'].includes(id[3])||!/^sha256:[a-f0-9]{64}$/.test(digest))throw Error('INVALID_SCOPED_INTERPRETATION_APPROVAL')
  if(Object.hasOwn(map,key))throw Error('SCOPED_INTERPRETATION_APPROVAL_COLLISION')
  map[key]=digest
 }
 return Object.freeze(map)
}
export const RUNTIME_APPROVED_INTERPRETATION_DIGESTS=[
 SCOPED_INTERPRETATION_DIGESTS,
 LEADERSHIP_INTERPRETATION_DIGESTS,
 CATALOG_RU_INTERPRETATION_DIGESTS,
 CFPB_RU_INTERPRETATION_DIGESTS,
 GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS,
 CBI_RU_INTERPRETATION_DIGESTS,
 CESD_CATALOG_INTERPRETATION_DIGESTS,
 COURSE_COMPLETION_INTERPRETATION_DIGESTS,
].reduce(combineInterpretationApprovals,APPROVED_INTERPRETATION_DIGESTS)
