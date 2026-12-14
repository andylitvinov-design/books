// My Wellbeing, separate practice version; no modifications of existing test registry or journals.
// Source: Pfizer PHQ/GAD original forms, free reproduction; Russian PHQ-9 official form.
// GAD-7 uses existing HH Russian definition, separately unvalidated. WHO-5 score is imported, not reproduced.
export const PHQ_RU=[
'Вам не хотелось ничего делать',
'У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности',
'Вам было трудно заснуть, у Вас был прерывистый сон, или Вы слишком много спали',
'Вы были утомлены, или у Вас было мало сил',
'У Вас был плохой аппетит, или Вы переедали',
'Вы плохо о себе думали: считали себя неудачником (неудачницей), или были в себе разочарованы, или считали, что подвели свою семью',
'Вам было трудно сосредоточиться (например, на чтении газеты или на просмотре телепередач)',
'Вы двигались или говорили настолько медленно, что окружающие это замечали? Или, наоборот, Вы были настолько суетливы или взбудоражены, что двигались гораздо больше обычного',
'Вас посещали мысли о том, что Вам лучше было бы умереть, или о том, чтобы причинить себе какой-нибудь вред'
]
export const PHQ_ANCHORS_RU=['Ни разу','Несколько дней','Более недели','Почти каждый день']
export function sumComplete(answers,length,max=3){
 if(!Array.isArray(answers)||answers.length!==length)return null
 for(let i=0;i<length;i++)if(!Number.isInteger(answers[i])||answers[i]<0||answers[i]>max)return null
 return answers.reduce((a,b)=>a+b,0)
}
export function level(key,value){
 if(value===null)return null
 if(key==='who')return value<52?1:0
 if(key==='phq')return value<5?0:value<10?1:value<15?2:value<20?3:4
 if(key==='gad')return value<5?0:value<10?1:value<15?2:3
 return null
}
export function importedWho(raw){
 if(typeof raw!=='string'||!/^(0|[1-9][0-9]?)$/.test(raw))return null
 const n=Number(raw);return n<=25?n*4:null
}
export function safety(answers){return Number.isInteger(answers?.[8])&&answers[8]>=1}
// One committed answer selects the next screen using the NEW value, never stale React state.
export function wellbeingAnswerTransition(steps,cursor,answers,value){
 const step=steps[cursor]
 if(step?.kind!=='question'||value!==null&&(!Number.isInteger(value)||value<0||value>3))return null
 const safetyItem=step.stage===0&&step.i===8
 if(safetyItem&&value===null&&safety(answers[0]))return null
 const updated=answers.map((list,i)=>i===step.stage?list.map((v,j)=>j===step.i?value:v):list)
 const hold=safetyItem&&safety(updated[0])
 const next=steps[cursor+1]?.kind==='impact'&&!updated[0].some(v=>v>0)?cursor+2:cursor+1
 return {answers:updated,cursor:hold?cursor:next}
}
export const ranges={phq:[0,5,10,15,20,28],gad:[0,5,10,15,22],who:[0,52,101]}

export const WELLBEING_REPORT_TAG='hh-wellbeing-ru-v1'
const REPORT_MARKER='\nHH_WELLBEING_RU_V1\n'
const maxima=[27,21,100]
const validValues=v=>Array.isArray(v)&&v.length===3&&maxima.every((max,i)=>v[i]===null||Number.isInteger(v[i])&&v[i]>=0&&v[i]<=max&&(i!==2||v[i]%4===0))&&v.some(n=>n!==null)
export function wellbeingSnapshot(values,measuredAt){
 if(!validValues(values)||typeof measuredAt!=='string'||!Number.isFinite(Date.parse(measuredAt))||new Date(measuredAt).toISOString()!==measuredAt)return null
 return {version:1,locale:'ru',values:[...values],measuredAt,sources:['phq9-pfizer-russia','gad7-hh-ru-v1','who5-2024-self-entered']}
}
export function wellbeingReportText(snapshot,{observation='',action='',plan=''}={}){
 if(!wellbeingSnapshot(snapshot?.values,snapshot?.measuredAt)||snapshot.version!==1||snapshot.locale!=='ru')throw Error('INVALID_WELLBEING_REPORT')
 const lines=['Моё самочувствие · личный отчёт V13.1','Самопроверка, не диагноз. WHO-5 — итог, введённый пользователем.','Дата: '+snapshot.measuredAt,...['PHQ-9','GAD-7','WHO-5'].map((label,i)=>label+': '+(snapshot.values[i]===null?'не измерено':snapshot.values[i]+'/'+maxima[i]))]
 for(const [label,value] of [['Моё открытие',observation],['Выбранный шаг',plan],['Следующее действие',action]])if(typeof value==='string'&&value.trim())lines.push(label+': '+value.trim().slice(0,600))
 return lines.join('\n')+REPORT_MARKER+JSON.stringify(wellbeingSnapshot(snapshot.values,snapshot.measuredAt))
}
export function readWellbeingReport(entry){
 if(entry?.kind!=='note'||entry.locale!=='ru'||!Array.isArray(entry.tags)||!entry.tags.includes(WELLBEING_REPORT_TAG)||typeof entry.id!=='string'||!Number.isSafeInteger(entry.revision)||entry.revision<1||typeof entry.text!=='string')return null
 try{const at=entry.text.lastIndexOf(REPORT_MARKER);if(at<0)return null
 const r=JSON.parse(entry.text.slice(at+REPORT_MARKER.length)),canonical=wellbeingSnapshot(r.values,r.measuredAt)
 if(!canonical||r.version!==1||r.locale!=='ru'||JSON.stringify(r.sources)!==JSON.stringify(canonical.sources))return null
 return {...canonical,id:entry.id}
 }catch{return null}
}
export function previousWellbeingReport(entries,excludeId){
 return (entries||[]).map(readWellbeingReport).filter(r=>r&&r.id!==excludeId).sort((a,b)=>Date.parse(b.measuredAt)-Date.parse(a.measuredAt)||b.id.localeCompare(a.id))[0]||null
}
export function wellbeingChanges(current,previous){
 if(!validValues(current)||!validValues(previous))return [null,null,null]
 return current.map((value,i)=>value===null||previous[i]===null?null:value-previous[i])
}
