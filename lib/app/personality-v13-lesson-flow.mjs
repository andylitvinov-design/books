import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from './personality-assessment-v13.mjs'
import {V14_COURSE_MODULES as v14Modules} from './personality-v14-course.mjs'
import {v13LibraryHref} from './personality-v13-journey.mjs'
import {v13LanguagePins,v13AutomaticResumePin,v13HasSavedMeasurement} from './personality-v13-language.mjs'
export const parseV13Lesson=value=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=16?value:typeof value==='string'&&/^(?:[1-9]|1[0-6])$/.test(value)?Number(value):null
export function v13Lesson(number){
 const n=parseV13Lesson(number)
 if(!n)return null
 const moduleIndex=Math.floor((n-1)/4),index=(n-1)%4
 const lesson=modules[moduleIndex]?.lessons[index]
 return lesson?{number:n,moduleIndex,lesson}:null
}
export function v14Lesson(number){
 const n=parseV13Lesson(number)
 if(!n)return null
 const moduleIndex=Math.floor((n-1)/4),lesson=v14Modules[moduleIndex]?.lessons[(n-1)%4]
 return lesson?{number:n,moduleIndex,lesson}:null
}
export function v13LessonForSlot(slotId){
 return v14Modules.flatMap((m,mi)=>m.lessons.map((l,i)=>({number:mi*4+i+1,lesson:l}))).find(r=>r.lesson.tests.some(s=>s.slotId===slotId))?.number||null
}
export function v13LessonForDefinition(def,number){
 const matches=row=>row&&row.lesson.tests.some(s=>s.registryStatus==='registered-reference'&&s.definitionKey===def?.key&&s.pins.some(p=>p.id===def.id&&p.version===def.version&&p.locale===def.instrumentLocale&&p.translationVersion===def.translationVersion&&p.scoringVersion===def.scoringVersion&&p.contentHash===def.contentHash&&p.questionCount===def.questions?.length))
 return [v14Lesson(number),v13Lesson(number)].find(matches)||null
}
// Only exact, selectable, free, already-cleared pins may be launched. History alone never advances a lesson.
export function nextV13Practice(lesson,progress,confirmed,locale,entries,skipped=[]){
 if(!confirmed||!lesson)return null
 const core=new Set((lesson.basicTests||lesson.tests).map(slot=>slot.slotId))
 const eligible=lesson.tests.map((slot,index)=>({slot,index,record:progress.get(slot.slotId),pins:v13LanguagePins(slot.pins.filter(p=>v13LibraryHref(slot,p,locale,entries[p.locale]||[])),locale)})).filter(row=>!skipped.includes(row.slot.slotId)&&row.pins.length)
 // Automatically resume only a test without a verified saved measurement.
 // Older drafts/retakes stay available through explicit controls, not the lesson flow.
 const row=eligible.find(r=>v13AutomaticResumePin(r.pins,locale,r.record))||eligible.find(r=>core.has(r.slot.slotId)&&!v13HasSavedMeasurement(r.record))
 if(!row)return null
 return {...row,preferred:row.pins.find(p=>p.locale===locale)||null}
}
