// Drafts never count as completed practices.
export const goldenTag=id=>'sd-golden-v1:'+id
export const goldenDraftTag=id=>'sd-draft-v1:'+id
export const goldenChoiceTag=(id,index)=>'sd-choice-v1:'+id+':'+index
export function goldenPracticeState(rows,lesson){
 const latest=(Array.isArray(rows)?rows:[]).filter(row=>row?.kind==='note'&&Number.isSafeInteger(row.revision)&&row.revision>0&&typeof row.id==='string'&&Array.isArray(row.tags)&&row.tags.includes(goldenTag(lesson.id))).slice().sort((a,b)=>(Date.parse(b.updatedAt||b.createdAt)||0)-(Date.parse(a.updatedAt||a.createdAt)||0)||String(b.id).localeCompare(String(a.id)))[0]
 if(!latest)return {stage:1,choice:null,reflection:'',entry:null}
 const choice=lesson.choices.findIndex((_,i)=>latest.tags.includes(goldenChoiceTag(lesson.id,i)))
 if(choice<0)return {stage:1,choice:null,reflection:'',entry:null}
 const reflection=String(latest.text||'').split('\n\n').slice(1).join('\n\n')
 const stage=latest.tags.includes(goldenDraftTag(lesson.id))?2:latest.tags.includes('self-discovery:'+lesson.id)?3:1
 return {stage,choice,reflection,entry:latest}
}
export function goldenPracticeDraft({lesson,locale,choice,reflection,entry,complete,timezone,localDay,id}){
 if(!Number.isInteger(choice)||!lesson.choices[choice]?.[locale])throw Error('INVALID_DISCOVERY_CHOICE')
 return {id:entry?.id||id,revision:entry?.revision||0,text:lesson.title[locale]+': '+lesson.choices[choice][locale]+(reflection.trim()?'\n\n'+reflection.trim():''),tags:[goldenTag(lesson.id),goldenChoiceTag(lesson.id,choice),complete?'self-discovery:'+lesson.id:goldenDraftTag(lesson.id)],kind:'note',locale,timezone,localDay,goalId:null}
}
