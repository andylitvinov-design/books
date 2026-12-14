// Named lesson steps are based on the actual curriculum, not the number of phases.
// A saved external form is recorded, not a verified canonical measurement.
export function completedV13RailSlots(lesson,progress,confirmed,isExternalRecorded=()=>false){
 if(!confirmed)return []
 return lesson.tests.filter(slot=>{
  const record=progress.get(slot.slotId)
  return Boolean(record?.measured?.length||record?.history?.length||isExternalRecorded(slot))
 }).map(slot=>slot.slotId)
}
export function v13LessonRail(lesson,locale,{welcomed=false,activeSlotId=null,completedSlotIds=[]}={}){
 const edges=({ru:['Приветствие','Результаты'],en:['Welcome','Results'],es:['Bienvenida','Resultados']})[locale]||['Welcome','Results']
 const labels=[edges[0],...lesson.tests.map(slot=>slot.name),edges[1]]
 const index=lesson.tests.findIndex(slot=>slot.slotId===activeSlotId)
 const stage=!welcomed?1:index<0?labels.length:index+2
 const done=new Set(completedSlotIds)
 const completed=welcomed?[1,...lesson.tests.flatMap((slot,i)=>done.has(slot.slotId)&&i+2!==stage?[i+2]:[])]:[]
 return {labels,stage,completed}
}
