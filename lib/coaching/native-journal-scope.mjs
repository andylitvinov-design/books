// A native attempt's course/coach/language binding cannot be reassigned by
// editing a journal note. Only navigation, rating, review and elapsed tags vary.
// This guard does not authenticate an answer, give course credit or prevent
// the owner from explicitly deleting a note.
import {currentExpressProtocolFromNote} from './express-relax-protocol-identity.mjs'
import {readExpressScenarioReleaseMarker,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
const stable=tag=>['native-practice','relax-preferences','fictional','express-relax','acquaintance_public'].includes(tag)||
 /^(?:express_relax_[A-Za-z0-9_-]+|native-coach-[A-Za-z0-9_-]+|native-dialogue-[A-Za-z0-9_-]+|anti_stress_[A-Za-z0-9_-]+|clarity_day_[1-3])$/u.test(tag)
const binding=entry=>{
 if(!Array.isArray(entry?.tags))return null
 if(entry.tags.includes('express-analysis'))return JSON.stringify({kind:entry.kind,locale:entry.locale,goalId:entry.goalId,timezone:entry.timezone,localDay:entry.localDay,tags:[...entry.tags].sort()})
 if(!entry.tags.includes('native-practice'))return null
 return JSON.stringify({kind:entry.kind,locale:entry.locale,goalId:entry.goalId,timezone:entry.timezone,localDay:entry.localDay,tags:entry.tags.filter(stable).sort()})
}
export function assertNativeJournalScenarioMarker(entry){
 if(!entry?.tags?.includes('native-practice'))return entry
 const marker=readExpressScenarioReleaseMarker(entry)
 if(marker===undefined)return entry
 const identity=currentExpressProtocolFromNote(entry)
 if(!identity||!resolveExpressScenarioRelease(identity.coachId,entry.locale,marker))throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')
 return entry
}
export function assertNativeJournalScopeUnchanged(previous,next){
 if(binding(previous)!==binding(next))throw Error('NATIVE_JOURNAL_SCOPE_INVALID')
 assertNativeJournalScenarioMarker(next)
 if(previous?.tags?.includes('native-practice')&&previous.tags.includes('express-relax')){
  const before=readExpressScenarioReleaseMarker(previous),after=readExpressScenarioReleaseMarker(next)
  if(before===null||after===null)throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')
  if(before!==undefined||after!==undefined){
   const oldIdentity=currentExpressProtocolFromNote(previous),newIdentity=currentExpressProtocolFromNote(next)
   if(!oldIdentity||!newIdentity||oldIdentity.lessonId!==newIdentity.lessonId||oldIdentity.version!==newIdentity.version||
      !resolveExpressScenarioRelease(newIdentity.coachId,next.locale,after)||
      before!==after)throw Error('NATIVE_JOURNAL_SCENARIO_INVALID')
  }
 }
 return next
}
