// A native attempt's course/coach/language binding cannot be reassigned by
// editing a journal note. Only navigation, rating, review and elapsed tags vary.
// This guard does not authenticate an answer, give course credit or prevent
// the owner from explicitly deleting a note.
const stable=tag=>['native-practice','relax-preferences','fictional','express-relax','acquaintance_public'].includes(tag)||
 /^(?:express_relax_[A-Za-z0-9_-]+|native-coach-[A-Za-z0-9_-]+|native-dialogue-[A-Za-z0-9_-]+|anti_stress_[A-Za-z0-9_-]+|clarity_day_[1-3])$/u.test(tag)
const binding=entry=>{
 if(!Array.isArray(entry?.tags))return null
 if(entry.tags.includes('express-analysis'))return JSON.stringify({kind:entry.kind,locale:entry.locale,goalId:entry.goalId,timezone:entry.timezone,localDay:entry.localDay,tags:[...entry.tags].sort()})
 if(!entry.tags.includes('native-practice'))return null
 return JSON.stringify({kind:entry.kind,locale:entry.locale,goalId:entry.goalId,timezone:entry.timezone,localDay:entry.localDay,tags:entry.tags.filter(stable).sort()})
}
export function assertNativeJournalScopeUnchanged(previous,next){
 if(binding(previous)!==binding(next))throw Error('NATIVE_JOURNAL_SCOPE_INVALID')
 return next
}
