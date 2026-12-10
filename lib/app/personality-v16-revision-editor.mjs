// Shared revision compiler; browser edits do not publish or mutate an assigned curriculum.
import {editV16Revision} from './personality-v16-modular.mjs'
import {V16_RU_EDITIONS} from './personality-v16-russian-release.mjs'
export function prepareV16PublishedRevision(current,expected,changes){
 if(!Number.isSafeInteger(expected)||expected>=2147483647)throw Error('V16_STALE_REVISION')
 const next=editV16Revision(current,expected,changes)
 const old=new Map(current.placements.map(p=>[p.id,p]))
 const editions=new Map(V16_RU_EDITIONS.map(e=>[e.key,e]))
 for(const p of next.placements){
  const prior=old.get(p.id),edition=editions.get(p.key)
  if(p.enabled&&(!edition||(!prior.enabled&&edition.stage==='source-review-hold')))throw Error('V16_RU_EDITION_NOT_READY')
 }
 // A lesson may be intentionally shortened, but the complete default plan
 // and existing enrolled revisions remain immutable.
 if(!next.placements.some(p=>p.enabled&&p.tier==='A'))throw Error('V16_EMPTY_COURSE')
 return next
}
