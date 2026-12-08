// Course completion is not a library score, a guessed count or a mockup state.
export function journeyCards(modules,progress,confirmed,canOpen,nativeAvailable=false,reflections=null,external=()=>null){
 let number=0
 return modules.map((module,mi)=>({module:mi,lessons:module.lessons.map((lesson,index)=>{
  number++
  const states=lesson.tests.map(slot=>({slot,record:confirmed?progress.get(slot.slotId):null,available:confirmed&&canOpen(slot),external:confirmed?external(slot):null}))
  const measured=states.filter(s=>s.record?.measured?.length>0).length
  const done=Boolean(confirmed&&!lesson.provisional&&states.length&&measured===states.length)
  const practiceDone=Boolean(confirmed&&states.length&&states.every(s=>s.record?.measured?.length>0||s.external?.recorded===true))
  const externalRemaining=states.some(s=>s.external&&!s.external.recorded&&!s.record?.measured?.length)
  const native=confirmed&&nativeAvailable&&mi===0&&index===0
  const reflectionAvailable=confirmed&&reflections instanceof Map
  const reflectionDone=reflectionAvailable&&reflections.has(lesson.id)
  const actionableCount=states.filter(s=>s.available&&!s.record?.measured?.length).length
  return {module:mi,index,number,measured,done,practiceDone,total:states.length,actionableCount,unavailable:states.filter(s=>!s.available&&!s.record?.measured?.length).length,started:confirmed&&states.some(s=>s.available&&s.record?.started?.length>0),
    available:confirmed&&(native||reflectionAvailable||states.some(s=>s.available||s.external)),
    reflectionAvailable,reflectionDone,reflectionActionable:reflectionAvailable&&!reflectionDone,
    actionable:confirmed&&!done&&(actionableCount>0||externalRemaining),
    native}
 })}))
}
export function journeyCurrent(cards){
 const all=cards.flatMap(c=>c.lessons)
 return all.find(l=>!l.done&&l.started&&l.available)||all.find(l=>l.actionable)||all.find(l=>l.reflectionActionable)||null
}

// A separate accessible-measurement count never turns a blocked or provisional lesson into completion.
export function journeyMeasurementSummary(cards){
 return cards.flatMap(c=>c.lessons).reduce((sum,l)=>({total:sum.total+l.total,measured:sum.measured+l.measured,remaining:sum.remaining+l.actionableCount,unavailable:sum.unavailable+l.unavailable}),{total:0,measured:0,remaining:0,unavailable:0})
}
