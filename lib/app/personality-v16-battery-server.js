import 'server-only'
import {buildV16CourseBattery,resolveV16BatteryTarget} from './personality-v16-course-battery.mjs'
import {compileV16Course} from './personality-v16-modular.mjs'
import {buildExplorerEntries} from '../assessments/test-explorer.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {compileV16RussianCourse,buildV16RussianRegistryEntries} from './personality-v16-russian-release.mjs'
import {v16LessonNavigation} from './personality-v16-lesson-navigation.mjs'

// Must be called within the existing authenticated account transaction AFTER its
// account/session check and server revision assignment. Never take revision,
// actor or eligibility from browser input. No writes and no parallel results.
export async function readV16CourseBattery(db,actor,assigned,{locale='en',canonicalGate,entriesByLocale,approvedRussianDefinitionIds=[]}={}){
 if(!actor?.id||!assigned?.revision||assigned.accountId!==actor.id||typeof canonicalGate!=='function')throw Error('V16_BATTERY_AUTHORITY_REQUIRED')
 if(assigned.locale==='ru'&&locale!=='ru')throw Error('V16_RU_ASSIGNMENT_LOCALE_MISMATCH')
 const course=locale==='ru'?compileV16RussianCourse(assigned):compileV16Course(assigned.revision)
 const ids=[...new Set(course.active.flatMap(p=>p.method.pins.map(pin=>pin.id)))]
 const rows=ids.length?(await db.query("select id,definition_key,definition_version,instrument_locale,translation_version,scoring_version,content_hash,status,definition,questions from app.assessment_versions where id=any($1::uuid[]) and status='published'",[ids])).rows:[]
 // The RU path derives entries exclusively from the canonical server registry; no browser or review-only definitions.
 const entries=locale==='ru'?{ru:buildV16RussianRegistryEntries(buildExplorerEntries({locale:'en',audience:'account'}),getDefinitionById,approvedRussianDefinitionIds)}:entriesByLocale||Object.fromEntries(['en','ru','es'].map(language=>[language,buildExplorerEntries({locale:language,audience:'account'})]))
 return buildV16CourseBattery(course,{assignedRevision:course.number,locale,owner:actor.id,entriesByLocale:entries,publishedRows:rows,canonicalGate:(placement,pin,entry,row)=>canonicalGate(actor,placement,pin,entry,row)})
}

// Shared lesson view for intro, inline question runner and results. The same
// assigned revision and verified owner-bound result projection are mandatory.
export function v16CourseLessonView(course,battery,lessonNumber,locale,options){
 if(course.number!==battery.revision||battery.locale!==locale||options?.assignedRevision!==course.number||course.catalogRelease!==battery.catalogRelease)throw Error('V16_BATTERY_REVISION_MISMATCH')
 const lesson=battery.modules.flatMap(m=>m.lessons).find(l=>l.number===lessonNumber)
 if(!lesson)throw Error('V16_BATTERY_UNKNOWN_LESSON')
 const navigation=v16LessonNavigation(course,lessonNumber,locale,{...options,availablePlacementIds:lesson.tests.filter(t=>t.available).map(t=>t.placementId)})
 return {lesson,navigation}
}

// Re-read the assigned revision and canonical admission for EVERY launch,
// never trust a prior view model or a target supplied by the client.
export async function readV16LaunchTarget(db,actor,assigned,selection,authority){
 const battery=await readV16CourseBattery(db,actor,assigned,authority)
 return resolveV16BatteryTarget(battery,selection)
}
