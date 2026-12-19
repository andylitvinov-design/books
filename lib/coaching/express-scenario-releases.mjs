import {VARIED_REST_RELEASE,VARIED_REST_COURSE_IDS} from './express-relax-varied-practices.mjs'
import {DEEP_REST_RELEASE} from './express-deep-rest.mjs'
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_LIVE_COURSE_IDS,GUIDED_IMMERSION_PACING,guidedImmersionPractice} from './express-relax-guided-immersion.mjs'
// Runtime admission and saved dialogue provenance are separate from source archives.
// Unmarked notes and older clients keep the original dialogue and clock.
// Fresh native clients explicitly request the timed, application-cued release.
export const ORIGINAL_EXPRESS_SCENARIO_RELEASE='express-antistress-20261205-original'
export const PREVIOUS_EXPRESS_SCENARIO_RELEASE='express-antistress-20261206-five-minute-attuned'
export const TRUST_FIRST_EXPRESS_SCENARIO_RELEASE='express-antistress-20261207-trust-first'
export const ACTIVE_EXPRESS_SCENARIO_RELEASE=VARIED_REST_RELEASE
export const FRESH_EXPRESS_SCENARIO_RELEASE=GUIDED_IMMERSION_RELEASE
const catalog=Object.freeze({
 [GUIDED_IMMERSION_RELEASE]:Object.freeze({
  id:GUIDED_IMMERSION_RELEASE,
  sourceCommit:'6ce5cfe40e08926f3537a4d4fad24dd8ebefcdfb',
  protocolEdition:'hh-express-relax-preferences-v4',
  durationSeconds:GUIDED_IMMERSION_PACING.durationSeconds,
  coachIds:GUIDED_IMMERSION_LIVE_COURSE_IDS,
  locales:Object.freeze(['ru','en'])
 }),
 [PREVIOUS_EXPRESS_SCENARIO_RELEASE]:Object.freeze({
  id:PREVIOUS_EXPRESS_SCENARIO_RELEASE,
  sourceCommit:'15402a494ce03ebbfcc7f8f22c5bf5c3f146c31c',
  protocolEdition:'hh-express-relax-preferences-v4',
  durationSeconds:300,
  coachIds:Object.freeze(['mira','max','harry','genie','alex','sofia','merlin']),
  locales:Object.freeze(['ru','en'])
 }),
 [TRUST_FIRST_EXPRESS_SCENARIO_RELEASE]:Object.freeze({
  id:TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,
  sourceCommit:'6cecc86f54c939d405d27194ecd28ad968959b9a',
  protocolEdition:'hh-express-relax-preferences-v4',
  durationSeconds:300,
  coachIds:Object.freeze(['mira','max','harry','genie','alex','sofia','merlin']),
  locales:Object.freeze(['ru','en'])
 })
 , [VARIED_REST_RELEASE]:Object.freeze({id:VARIED_REST_RELEASE,sourceCommit:'981b2e52d44c46200eb0207071b167ba8b2e466a',protocolEdition:'hh-express-relax-preferences-v4',durationSeconds:300,coachIds:VARIED_REST_COURSE_IDS,locales:Object.freeze(['ru','en'])})
 , [DEEP_REST_RELEASE]:Object.freeze({id:DEEP_REST_RELEASE,sourceCommit:'ba2b4fe053e05dce6f237db766e7d9c675bf1f1d',protocolEdition:'hh-express-relax-preferences-v4',durationSeconds:300,coachIds:Object.freeze(['mira','max','harry','genie','alex','sofia','merlin']),locales:Object.freeze(['ru','en'])})
})
export const EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS=Object.freeze(Object.keys(catalog))
export function resolveExpressScenarioRelease(coachId,locale,id=ACTIVE_EXPRESS_SCENARIO_RELEASE){
 if(typeof id!=='string'||!Object.hasOwn(catalog,id))return null
 const r=catalog[id]
 return r.coachIds.includes(coachId)&&r.locales.includes(locale)&&(id!==GUIDED_IMMERSION_RELEASE||guidedImmersionPractice(coachId,locale)?.status==='course')?r:null
}
const prefix='Scenario release: '
export function expressScenarioReleaseLine(id){
 if(!Object.hasOwn(catalog,id))throw Error('EXPRESS_SCENARIO_RELEASE_INVALID')
 return prefix+id
}
// undefined means unmarked history; null means malformed. Neither is evidence
// of a particular authored scenario. Explicit unsupported IDs fail closed.
export function readExpressScenarioReleaseMarker(note){
 if(typeof note?.text!=='string')return null
 const lines=note.text.split('\n\n').filter(line=>line.startsWith('Scenario release:'))
 if(!lines.length)return undefined
 if(lines.length!==1||!lines[0].startsWith(prefix))return null
 const id=lines[0].slice(prefix.length)
 return /^[a-z0-9][a-z0-9-]{1,99}$/u.test(id)?id:null
}
export function expressScenarioReleaseMatches(entry,spec){
 const marker=readExpressScenarioReleaseMarker(entry)
 if(spec?.compactExpress!==true||spec.releaseId===undefined)return marker===undefined
 return marker===spec.releaseId&&Boolean(resolveExpressScenarioRelease(spec.coachId,spec.locale,spec.releaseId))
}
