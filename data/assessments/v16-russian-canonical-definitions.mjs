// Source-reviewed candidates. Held forms never enter the canonical registry.
// Publication additionally requires the exact DB row and approved RU course gate.
import {deepFreeze} from '../../lib/assessments/contracts.js'
import {V16_RUSSIAN_REVIEW_DEFINITIONS} from './v16-russian-review-definitions.mjs'
import {V16_RU_EDITIONS} from './v16-ru-edition-release.mjs'
export const V16_RU_CANONICAL_IDS=Object.freeze(V16_RU_EDITIONS.filter(e=>e.stage==='review-candidate').map(e=>e.pin.id))
export const V16_RUSSIAN_CANONICAL_DEFINITIONS=deepFreeze(V16_RU_CANONICAL_IDS.map(id=>{
 const definition=V16_RUSSIAN_REVIEW_DEFINITIONS.find(d=>d.id===id)
 if(!definition)throw Error('V16_RU_MISSING_CANONICAL_DEFINITION')
 return definition
}))
