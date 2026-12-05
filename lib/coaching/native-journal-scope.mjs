// A native attempt's course/coach/language binding cannot be reassigned by
// editing a journal note. Only navigation, rating, review and elapsed tags vary.
// This guard does not authenticate an answer, give course credit or prevent
// the owner from explicitly deleting a note.
import {currentExpressProtocolFromNote} from './express-relax-protocol-identity.mjs'
import {readExpressScenarioReleaseMarker,ORIGINAL_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
const stable=tag=>['native-practice','relax-preferences','fictional','express-relax','acquaintance_public'].includes(tag)||
 /^(?:express_relax_[A-Za-z0-9_-]+|native-coach-[A-Za-z0-9_-]+|anti_stress_[A-Za-z0-9_-]+|clarity_day_[1-3])$/u.test(tag)
const binding=entry=>{
 if(!Array.isArray(entry?.tags)||!entry.tags.includes('native-practice'))return null
 return JSON.stringify({kind:entry.kind,locale:entry.locale,goalId:entry.goalId,timezone:entry.timezone,localDay:entry.localDay,tags:entry.tags.filter(stable).sort()})
}
export function assertNativeJournalScenarioMarker(entry){
 if(entry?.tags?.includes('native-practice')&&entry.tags.includes('express-relax')){
  const marker=readExpressScenarioReleaseMarker(entry)
  if(marker!==undefined){const identity=currentExpressProtocolFromNote(entry);if(!identity||!resolveExpressScenarioRelease(identity.coachId,entry.locale,marker))throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')}
 }
 return entry
}
export function assertNativeJournalScopeUnchanged(previous,next){
 assertNativeJournalScenarioMarker(next)
 if(binding(previous)!==binding(next))throw Error('NATIVE_JOURNAL_SCOPE_INVALID')
 if(previous?.tags?.includes('native-practice')&&previous.tags.includes('express-relax')){
  const before=readExpressScenarioReleaseMarker(previous),after=readExpressScenarioReleaseMarker(next)
  const oldIdentity=currentExpressProtocolFromNote(previous),newIdentity=currentExpressProtocolFromNote(next)
  if(before===null||after===null||before!==after&&!(before===undefined&&after===ORIGINAL_EXPRESS_SCENARIO_RELEASE&&oldIdentity&&newIdentity&&oldIdentity.version===newIdentity.version&&oldIdentity.lessonId===newIdentity.lessonId&&resolveExpressScenarioRelease(newIdentity.coachId,next.locale,after)))throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')
  if(after!==undefined&&(!oldIdentity||!newIdentity||oldIdentity.version!==newIdentity.version||oldIdentity.lessonId!==newIdentity.lessonId||!resolveExpressScenarioRelease(newIdentity.coachId,next.locale,after)))throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')
 }
 return next
}
