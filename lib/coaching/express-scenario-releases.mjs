// Runtime admission is deliberately separate from the source archive.
// Only an executable, owner-approved release can be selected. The two rejected
// rewrites are documentation/history and must never become provider prompts.
export const ORIGINAL_EXPRESS_SCENARIO_RELEASE='express-antistress-20261205-original'
export const ACTIVE_EXPRESS_SCENARIO_RELEASE=ORIGINAL_EXPRESS_SCENARIO_RELEASE
const catalog=Object.freeze({
 [ORIGINAL_EXPRESS_SCENARIO_RELEASE]:Object.freeze({
  id:ORIGINAL_EXPRESS_SCENARIO_RELEASE,
  sourceCommit:'8eaad9bf5f480f1135add849c80e837e71c16ff8',
  protocolEdition:'hh-express-relax-preferences-v4',
  coachIds:Object.freeze(['mira','max','harry','genie','alex','sofia','merlin']),
  locales:Object.freeze(['ru','en'])
 })
})
export const EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS=Object.freeze(Object.keys(catalog))
export function resolveExpressScenarioRelease(coachId,locale,id=ACTIVE_EXPRESS_SCENARIO_RELEASE){
 if(typeof id!=='string'||!Object.hasOwn(catalog,id))return null
 const r=catalog[id]
 return r.coachIds.includes(coachId)&&r.locales.includes(locale)?r:null
}
const prefix='Scenario release: '
export function expressScenarioReleaseLine(id){
 if(!Object.hasOwn(catalog,id))throw Error('EXPRESS_SCENARIO_RELEASE_INVALID')
 return prefix+id
}
// undefined means historical unmarked record, null means malformed marker.
// Unknown syntactically valid IDs are returned as-is and denied by resolution.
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
 if(spec?.compactExpress!==true)return marker===undefined
 if(spec.releaseId===undefined)return marker===undefined // legacy outbox only
 if(!resolveExpressScenarioRelease(spec.coachId,spec.locale,spec.releaseId))return false
 return marker===spec.releaseId||(marker===undefined&&spec.releaseId===ORIGINAL_EXPRESS_SCENARIO_RELEASE)
}
