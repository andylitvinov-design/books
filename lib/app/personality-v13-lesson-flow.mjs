import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from './personality-assessment-v13.mjs'
import {v13LibraryHref} from './personality-v13-journey.mjs'
export const parseV13Lesson=value=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=16?value:typeof value==='string'&&/^(?:[1-9]|1[0-6])$/.test(value)?Number(value):null
export function v13Lesson(number){
 const n=parseV13Lesson(number)
 if(!n)return null
 const moduleIndex=Math.floor((n-1)/4),index=(n-1)%4
 const lesson=modules[moduleIndex]?.lessons[index]
 return lesson?{number:n,moduleIndex,lesson}:null
}
export function v13LessonForSlot(slotId){
 return modules.flatMap((m,mi)=>m.lessons.map((l,i)=>({number:mi*4+i+1,lesson:l}))).find(r=>r.lesson.tests.some(s=>s.slotId===slotId))?.number||null
}
export function v13LessonForDefinition(def,number){
 const row=v13Lesson(number)
 return row&&row.lesson.tests.some(s=>s.registryStatus==='registered-reference'&&s.definitionKey===def?.key&&s.pins.some(p=>p.id===def.id&&p.version===def.version&&p.locale===def.instrumentLocale&&p.translationVersion===def.translationVersion&&p.scoringVersion===def.scoringVersion&&p.contentHash===def.contentHash&&p.questionCount===def.questions?.length))?row:null
}
// Only exact, selectable, free, already-cleared pins may be launched. History alone never advances a lesson.
export function nextV13Practice(lesson,progress,confirmed,locale,entries){
 if(!confirmed||!lesson)return null
 const eligible=lesson.tests.map((slot,index)=>({slot,index,record:progress.get(slot.slotId),pins:slot.pins.filter(p=>v13LibraryHref(slot,p,locale,entries[p.locale]||[]))})).filter(row=>row.pins.length&&!row.record?.measured?.length)
 const row=eligible.find(r=>r.record?.started?.length)||eligible[0]
 if(!row)return null
 return {...row,preferred:row.pins.find(p=>p.locale===locale)||null}
}
